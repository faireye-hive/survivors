import {distanceSquared} from '../core/math.js';
import {RIVER,riverBankOuter,riverX} from './ValleyRiver.js';
import {TRAIL_WATERS} from './ValleyTrails.js';

// The same six-minute day as the town. Seasons, offline time, and the town's
// resources are independent of these small personal habitat cycles.
import {VALLEY_DAY_SECONDS} from './ValleyClock.js';
export const WILDLIFE_DAY=VALLEY_DAY_SECONDS;
const TAU=2*Math.PI, ARRIVAL_SQUARED=2.25;
const nightActive=new Set(['bat','wraith']);
const labels=Object.freeze({
  roaming:'Rondando a toca',seekFood:'Procurando alimento',eating:'Comendo',
  seekWater:'Indo beber água',drinking:'Bebendo água',
  seekDen:'Voltando para a toca',sleeping:'Dormindo na toca',
  alert:'Defendendo território'
});
export function wildlifeActivityLabel(enemy){
  return labels[enemy.territory?.life?.activity]??null;
}
const mod=(x,n)=>((x%n)+n)%n;
const d=(a,b)=>distanceSquared(a,b);
function habitatSeed(home){
  let n=0;
  for(const char of home.id??'')n=Math.imul(n,31)+char.codePointAt(0)|0;
  return mod(n+Math.round(home.x*5+home.y*13),2003)/2003;
}
// Look for a dry spot along the outer bank, not a point inside the water.
// Most dens are far from streams: their local dew/puddle remains abstract.
function naturalWater(home,limit){
  const z=home.y/50,x=home.x/50;
  const targets=[];
  if(z>RIVER.start+2&&z<RIVER.end-2){
    for(const dz of [0,.34,-.34,.75,-.75]){
      const cz=z+dz,cx=riverX(cz),side=x<cx?-1:1;
      targets.push({x:(cx+side*(riverBankOuter(cz,side)+.23))*50,y:cz*50,source:'river'});
    }
  }
  for(const pool of TRAIL_WATERS){
    const dx=x-pool.x,dz=z-pool.z;
    if(Math.hypot(dx,dz)>Math.max(pool.rx,pool.rz)+limit/50+1.5)continue;
    const c=Math.cos(pool.angle),s=Math.sin(pool.angle);
    const angle=Math.atan2((-dx*s+dz*c)/pool.rz,(dx*c+dz*s)/pool.rx);
    for(const delta of [0,.15,-.15,.28,-.28]){
      const a=angle+delta,u=(pool.rx+.75)*Math.cos(a),v=(pool.rz+.75)*Math.sin(a);
      targets.push({x:(pool.x+u*c-v*s)*50,y:(pool.z+u*s+v*c)*50,source:'pool'});
    }
  }
  return targets.filter(p=>d(home,p)<=limit**2).sort((a,b)=>d(home,a)-d(home,b));
}
function nearby(home,angle,radius,source){
  return {x:home.x+Math.cos(angle)*radius,y:home.y+Math.sin(angle)*radius,source};
}
function pickSpot(home,canReach,angle,limit,source){
  for(const r of [limit,limit*.76,limit*.52]){
    for(let i=0;i<8;i++){
      const point=nearby(home,angle+i*TAU/8,r,source);
      if(canReach(home,point))return point;
    }
  }
  return {...home,source:'den'};
}
export function createWildlifeLife(home,type,now,canReach){
  const seed=habitatSeed(home),angle=TAU*seed;
  const limit=Math.min(home.leash?home.leash*.40:92,124);
  const water=naturalWater(home,limit).find(p=>canReach(home,p))
    ??pickSpot(home,canReach,angle+2.1,limit*.83,'dew');
  const food=pickSpot(home,canReach,angle+.25,limit*.91,'forage');
  const sleepingFrom=(nightActive.has(type)?64:236)+40*seed;
  return {limit,seed,angle,den:{x:home.x,y:home.y},food,water,
    sleepingFrom,restDuration:72+seed*22,activity:'roaming',remaining:0,
    hunger:.22+.17*seed,thirst:.30+.16*(1-seed),checkAt:now};
}
export function wildlifeNeeds(life,dt){
  const seconds=Math.min(.25,Math.max(0,dt));
  const sleeping=life.activity==='sleeping';
  life.hunger=Math.min(1,life.hunger+seconds*(sleeping?.004:.010+.002*life.seed));
  life.thirst=Math.min(1,life.thirst+seconds*(sleeping?.007:.015+.003*life.seed));
}
export function setWildlifeActivity(life,activity,time=0){
  life.activity=activity;life.remaining=time;
}
export function restWindow(life,now){
  return mod(now-life.sleepingFrom,WILDLIFE_DAY)<life.restDuration;
}
export function wildlifeGoal(life,actor,home,now,dt,canReach){
  if(restWindow(life,now)){
    if(d(life.den,actor)<=ARRIVAL_SQUARED)setWildlifeActivity(life,'sleeping');
    else setWildlifeActivity(life,'seekDen');
    return {point:life.den,pace:life.activity==='sleeping'?0:.48};
  }
  const job=life.activity;
  if(job==='drinking'||job==='eating'){
    life.remaining-=dt;
    if(life.remaining>0)return {point:job==='drinking'?life.water:life.food,pace:0};
    if(job==='drinking')life.thirst=.11;
    else life.hunger=.14;
    setWildlifeActivity(life,'roaming');
  }
  const need=job==='seekWater'||job==='seekFood'?job:
    life.thirst>=.75?'seekWater':life.hunger>=.72?'seekFood':null;
  if(need){
    const water=need==='seekWater',point=water?life.water:life.food;
    const starting=life.activity!==need;
    setWildlifeActivity(life,need);
    // Only one straight line check on arrival of a need, then at most every
    // few seconds, even if geometry changes while the creature is en route.
    if(starting||now>=life.checkAt){
      life.viaDen=!canReach(actor,point);
      life.checkAt=now+1.9+life.seed;
      if(life.viaDen&&!canReach(life.den,point)){
        life[water?'water':'food']={...life.den,source:'den'};
      }
    }
    const goal=water?life.water:life.food;
    if(life.viaDen&&d(life.den,actor)>ARRIVAL_SQUARED)
      return {point:life.den,pace:.44};
    if(d(goal,actor)>ARRIVAL_SQUARED)return {point:goal,pace:.48};
    setWildlifeActivity(life,water?'drinking':'eating',2.3+life.seed*2);
    return {point:goal,pace:0};
  }
  setWildlifeActivity(life,'roaming');
  const phase=now*.34+life.angle,wander=home.aggressive?13:38;
  return {point:nearby(life.den,phase,wander,'roam'),pace:.29};
}
