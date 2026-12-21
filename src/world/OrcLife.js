import {ORC_ANCHORS,ORC_UNIT,ORC_VILLAGE,moveAtOrcVillage,routeInOrcVillage} from './OrcVillage.js';
import {TOWN_DAY_SECONDS} from './TownEconomy.js';

const PULSE=.16,STOCK_MAX=48,HOME_SPEED=1.9,WALK_SPEED=1.4;
const FOOD='commons',WATER='well';
const points=Object.freeze({
  ...ORC_ANCHORS,
  quarry:Object.freeze({x:81.22,z:22.66}),
  kitchen:Object.freeze({x:71.01,z:8.51}),
  treat:Object.freeze({x:75.40,z:9.72})
});
const people=Object.freeze([
  ['rak','Rak','farmer','fields','home-west',6,18.5,.00],
  ['ozha','Ozha','water','well','home-east',5.5,18,.12],
  ['grol','Grol','hunter','forest','home-west',6.25,18.75,-.14],
  ['karuk','Karuk','miner','quarry','home-east',6.75,18.25,-.10],
  ['torga','Torga','smith','forge','home-east',7.25,19,.24],
  ['iseg','Iseg','cook','kitchen','home-west',6,20,.28],
  ['burga','Burga','merchant','market','home-west',7,20.5,-.30],
  ['saz','Saz','healer','treat','home-east',7.5,19.5,-.30]
].map(([id,name,job,work,home,start,end,offset],i)=>Object.freeze({
  id:'orc:'+id,name,job,work,home,start,end,offset,i,role:'orc-'+job
})));
export const ORC_RESIDENTS=people;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hourAt=elapsed=>(6+elapsed/TOWN_DAY_SECONDS*24)%24;
const jobs=Object.freeze({
  fields:'Plantando e colhendo',well:'Buscando água',forest:'Caçando na mata',quarry:'Coletando minério',
  forge:'Trabalhando na forja',kitchen:'Cozinhando',market:'Organizando a feira',treat:'Preparando curativos'
});
const worldPoint=p=>({x:p.x*ORC_UNIT,y:p.z*ORC_UNIT});
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const homePoint=(d)=>({x:points[d.home].x+d.offset,z:points[d.home].z+d.offset*.1});
function location(d,id){
  if(id===d.home)return homePoint(d);
  if(id===FOOD){
    const a=(d.i+.5)*Math.PI/4;
    return {x:points[id].x+Math.cos(a)*.67,z:points[id].z+Math.sin(a)*.67};
  }
  if(id===WATER)return {x:points[id].x+(d.i-3.5)*.135,z:points[id].z};
  return points[id];
}
export function createOrcLife(){
  return {
    elapsed:0,carry:0,alarmUntil:0,fieldReadyAt:null,
    stock:{water:16,grain:5,meat:3,meals:9,ore:2,wood:7,hide:2,gear:0,bandage:0},
    stalls:{gear:0,hide:0},stats:{produced:{},mealsEaten:0,waterDrunk:0,bartered:0},
    people:people.map((p,i)=>({...homePoint(p),id:p.id,name:p.name,role:p.role,faction:'orc',hostile:true,
      yaw:Math.PI,moving:false,visible:false,activity:'Descansando',goal:null,path:[],arrivedAt:0,
      workReadyAt:0,hunger:20+i*3,thirst:12+i*3
    }))
  };
}
function addStock(state,good,count){
  const added=Math.min(STOCK_MAX-state.stock[good],count);
  if(added<1)return false;
  state.stock[good]+=added;
  state.stats.produced[good]=(state.stats.produced[good]??0)+added;
  return true;
}
function recipe(state,cost,out,n){
  if(state.stock[out]>=STOCK_MAX||Object.entries(cost).some(([item,q])=>state.stock[item]<q))return false;
  for(const [item,q] of Object.entries(cost))state.stock[item]-=q;
  return addStock(state,out,n);
}
function gather(state,d,now){
  switch(d.job){
    case 'farmer':
      if(state.fieldReadyAt===null&&state.stock.water>=2){
        state.stock.water-=2;state.fieldReadyAt=now+10;return 4;
      }
      if(state.fieldReadyAt!==null&&state.fieldReadyAt<=now&&addStock(state,'grain',6)){
        state.fieldReadyAt=null;return 9;
      }
      return 3;
    case 'water':addStock(state,'water',8);return 5.3;
    case 'hunter':
      addStock(state,'meat',4);addStock(state,'hide',2);addStock(state,'wood',4);return 15.5;
    case 'miner':addStock(state,'ore',5);return 10.5;
    case 'smith':return recipe(state,{ore:2,wood:1},'gear',1)?9:4;
    case 'cook':return (state.stock.grain>=2?recipe(state,{grain:2,water:1},'meals',5):
      recipe(state,{meat:2,water:1},'meals',5))?6.6:3.3;
    case 'healer':return recipe(state,{hide:1,water:1},'bandage',2)?12:5;
    case 'merchant':{
      // Collect goods from the workers and rotate stalls into the commons.
      // Store separate inventories; the porter's transfer cannot duplicate items.
      let moved=0;
      for(const good of ['gear','hide']){
        if(state.stalls[good]===STOCK_MAX){
          // Worn gear and hides are allocated to the village households.
          state.stalls[good]--;
        }
        if(state.stock[good]>2&&state.stalls[good]<STOCK_MAX){state.stock[good]--;state.stalls[good]++;moved++;}
      }
      state.stats.bartered+=moved;
      return 7;
    }
    default:return 10;
  }
}
function shift(d,h){
  return h>=d.start&&h<d.end;
}
function goalFor(state,a,d,now){
  const h=hourAt(now);
  if(now<state.alarmUntil)return {id:d.home,label:'Recolhendo-se do intruso',hidden:true,flee:true};
  if(h>=21.5||h<5.25)return {id:d.home,label:'Dormindo',hidden:true};
  if(a.thirst>=43&&state.stock.water>0)return {id:WATER,label:'Bebendo água',need:'water'};
  if(a.hunger>=43&&state.stock.meals>0)return {id:FOOD,label:'Comendo na praça',need:'meals'};
  if(shift(d,h))return {id:d.work,label:jobs[d.work],job:true};
  return h>=d.end+.6?{id:d.home,label:'Descansando',hidden:true}:
    {id:'commons',label:'Na praça'};
}
function assign(a,d,goal,now){
  if(a.goal===goal.id)return;
  const p=location(d,goal.id);
  a.goal=goal.id;a.path=routeInOrcVillage(a,p);
  a.arrivedAt=now;a.visible=true;
}
function walk(a,s,fast){
  const p=a.path[0];a.moving=false;
  if(!p)return;
  const d=distance(a,p),f=d>0?Math.min(1,s*(fast?HOME_SPEED:WALK_SPEED)/d):1;
  const to={x:a.x+(p.x-a.x)*f,z:a.z+(p.z-a.z)*f},q=moveAtOrcVillage(worldPoint(a),worldPoint(to));
  if(d>1e-6){
    a.yaw=Math.atan2(to.x-a.x,a.z-to.z);
    a.moving=Math.hypot(a.x*ORC_UNIT-q.x,a.z*ORC_UNIT-q.y)>.0001;
  }
  a.x=q.x/ORC_UNIT;a.z=q.y/ORC_UNIT;
  if(distance(a,p)<.001)a.path.shift();
}
function pulse(state,dt,now,p){
  const {bounds}=ORC_VILLAGE;
  const inHamlet=p&&p.x>bounds.left&&p.x<bounds.right&&p.z>bounds.top&&p.z<bounds.bottom;
  if(inHamlet&&state.people.some(a=>a.visible&&distance(a,p)<4.0))state.alarmUntil=now+13;
  state.people.forEach((a,i)=>{
    const d=people[i];
    a.hunger=clamp(a.hunger+dt*.27,0,100);
    a.thirst=clamp(a.thirst+dt*.44,0,100);
    const goal=goalFor(state,a,d,now),destination=location(d,goal.id);
    assign(a,d,goal,now);
    walk(a,dt,goal.flee);
    const there=distance(a,destination)<.25;
    if(!there){a.visible=true;a.activity=goal.flee?'Fugindo para casa':'A caminho: '+goal.label.toLowerCase();a.arrivedAt=now;return;}
    a.visible=!goal.hidden;a.activity=goal.label;
    if(goal.need&&now-a.arrivedAt>=.8&&state.stock[goal.need]>0){
      state.stock[goal.need]--;
      if(goal.need==='water'){a.thirst=Math.max(0,a.thirst-38);state.stats.waterDrunk++;}
      else {a.hunger=Math.max(0,a.hunger-39);state.stats.mealsEaten++;}
      a.arrivedAt=now;
    }
    if(goal.job&&now>=a.workReadyAt){
      a.workReadyAt=now+gather(state,d,now);
    }
  });
}

// Receives player world {x,y} or view {x,z} (m). Time follows the game clock;
// bounded chunks keep browser resume/large dt from flooding the simulation.
export function stepOrcLife(state,dt,elapsed,player){
  if(!Number.isFinite(dt)||dt<=0)return state;
  const p=Number.isFinite(player?.x)&&Number.isFinite(player?.z)?player:
    Number.isFinite(player?.x)&&Number.isFinite(player?.y)?{x:player.x/ORC_UNIT,z:player.y/ORC_UNIT}:null;
  const t=Math.min(dt,.80);
  const now=Number.isFinite(elapsed)?Math.max(state.elapsed,elapsed):state.elapsed+t;
  state.elapsed=now;
  state.carry=Math.min(.80,state.carry+t);
  while(state.carry+1e-9>=PULSE){
    state.carry-=PULSE;
    pulse(state,PULSE,now-state.carry,p);
  }
  return state;
}
