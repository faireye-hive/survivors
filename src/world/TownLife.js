import {normalizeRoadDiscoveries} from './CityRoadDiscoveries.js';
import {normalizeCitySupply} from './CitySupply.js';
import {normalizeCityRelics} from './CityRelics.js';
import {normalizeAerialSurvey} from './AerialSurvey.js';
import {normalizeCityTrail} from './CityTrailWorks.js';
import {readRain} from './RainArchive.js';
import {normalizeBond} from './RangerBond.js';
import {cleanKitchen,kitchenDiners} from './CommunityKitchen.js';
import {cleanEquipment,cleanGearRanks} from '../data/equipment.js';
import {cleanContracts,clockOrigin} from './TownContracts.js';
import {normalizeQuestLog} from './Quests.js';
import {TOWN_RESIDENTS,TOWN_GOODS,createTownEconomy,townActivity,stepTownEconomy} from './TownEconomy.js';

// Authored waypoints are on open streets and in front of buildings. A small
// fixed graph keeps 13 pedestrians away from walls without per-frame searches.
export const TOWN_ANCHORS=Object.freeze({
  'home-west':[-17.1,-10.49], 'home-east':[-3.75,-17.48], 'home-north':[-16.8,-17.07],
  well:[-7.32,-16.37], market:[-8.9,-17.15], fields:[-2.7,9.25],
  forest:[-18.9,-21.4], quarry:[-14.5,-22.07], woodshop:[2.65,-12.06],
  loom:[-17.55,-16.86], forge:[7.92,-14.81], kitchen:[-2.85,-9.82],
  clinic:[-3.08,-17.44], school:[2.75,-18.54], bendWest:[-14.75,-12.43], backWest:[-14.75,-14.65], westPorch:[-14.75,-10.3], plaza:[-10.48,-15.05],
  spine:[-10.43,-10.22], lower:[-10.20,-.03], square:[-3.0,-.32], wellWalk:[-1.98,1.49],
  south:[1.53,2.48], gate:[1.50,6.95], pad:[1.50,8.78],
  west:[-15.87,-15.10], orchard:[-14.05,-16.45], boreal:[-12.2,-22.0],
  hall:[-6.2,-17.1], studio:[-.55,-16.15], porch:[.05,-11.96], corridor:[-.48,-17.17],
  backlot:[-14.05,-22.14], kitchenLane:[-5.2,-9.88], kilnLane:[6.3,-14.92],
  east:[5.35,-14.74], schoolway:[5.31,-17.75],
  northPortal:[-10,-24.8], forestTrail:[-11,-27.2], hunt:[-15.4,-29.9], copse:[-11.2,-30.2],
  eastStreet:[4.25,.02], eastPortal:[11.8,0], riverRoad:[19,0], river:[29,3]
});
const links=[
  ['home-west','westPorch'],['westPorch','bendWest'],['bendWest','backWest'],['backWest','west'],['home-east','hall'],['home-north','orchard'],['well','hall'],['market','hall'],
  ['forest','backlot'],['backlot','boreal'],['quarry','boreal'],['loom','orchard'],['west','orchard'],['west','plaza'],
  ['orchard','boreal'],['boreal','plaza'],['plaza','market'],['plaza','spine'],['hall','clinic'],
  ['spine','lower'],['lower','square'],['square','wellWalk'],['wellWalk','south'],['south','gate'],['gate','pad'],['pad','fields'],
  ['spine','kitchenLane'],['kitchenLane','kitchen'],['boreal','northPortal'],['northPortal','forestTrail'],['forestTrail','hunt'],['forestTrail','copse'],
  ['south','eastStreet'],['eastStreet','eastPortal'],['eastPortal','riverRoad'],['riverRoad','river'],['studio','porch'],['porch','woodshop'],
  ['hall','corridor'],['corridor','studio'],['corridor','school'],['school','schoolway'],['schoolway','east'],['east','kilnLane'],['kilnLane','forge']
];
const by=Object.fromEntries(Object.keys(TOWN_ANCHORS).map(id=>[id,[]]));
for(const [a,b] of links){by[a].push(b);by[b].push(a);}
const lunchSeats=new Map([['ana',0],['bento',1],['davi',2]]);
export function townRoute(from,to){
  if(!by[from]||!by[to])return [];
  const queue=[from],back=new Map([[from,null]]);
  for(let i=0;i<queue.length&&!back.has(to);i++)for(const n of by[queue[i]])
    if(!back.has(n)){queue.push(n);back.set(n,queue[i]);}
  const path=[];
  for(let at=to;at!=null;at=back.get(at))path.unshift(at);
  return path;
}
export const TOWN_WALLET_KEY='cronicas_eter_town_wallet_v1';
export function loadTownWallet(storage){
  try{
    const raw=JSON.parse((storage??globalThis.localStorage)?.getItem(TOWN_WALLET_KEY)??'null');
    if(raw&&Number.isSafeInteger(raw.coins)&&raw.coins>=0){
      return {coins:raw.coins,...(raw.contracts?{contracts:cleanContracts(raw.contracts)}:{}),quests:normalizeQuestLog(raw.quests),equipment:cleanEquipment(raw.equipment,raw.stock),gearRanks:cleanGearRanks(raw.gearRanks,raw.stock),stock:Object.fromEntries(Object.keys(TOWN_GOODS).map(id=>
        [id,Number.isInteger(raw.stock?.[id])?Math.max(0,Math.min(100,raw.stock[id])):0])),
        ...(raw.rangerBond?.version>1?{rangerBond:raw.rangerBond}:normalizeBond(raw.rangerBond)?{rangerBond:normalizeBond(raw.rangerBond)}:{}),
        ...(raw.rainArchive?.version>1?{rainArchive:raw.rainArchive}:readRain(raw.rainArchive)?{rainArchive:readRain(raw.rainArchive)}:{}),
        ...(raw.kitchen?{kitchen:raw.kitchen.version>1?raw.kitchen:cleanKitchen(raw.kitchen)}:{}),
        ...(raw.citySupply?.version>1?{citySupply:raw.citySupply}:normalizeCitySupply(raw.citySupply)?{citySupply:normalizeCitySupply(raw.citySupply)}:{}),
        ...(raw.roadDiscoveries?.version>1?{roadDiscoveries:raw.roadDiscoveries}:normalizeRoadDiscoveries(raw.roadDiscoveries)?{roadDiscoveries:normalizeRoadDiscoveries(raw.roadDiscoveries)}:{}),
        ...(raw.cityTrail?.version>1?{cityTrail:raw.cityTrail}:normalizeCityTrail(raw.cityTrail)?{cityTrail:normalizeCityTrail(raw.cityTrail)}:{}),
        ...(raw.cityRelics?.version>1?{cityRelics:raw.cityRelics}:normalizeCityRelics(raw.cityRelics)?{cityRelics:normalizeCityRelics(raw.cityRelics)}:{}),
        ...(raw.aerialSurvey?.version>1?{aerialSurvey:raw.aerialSurvey}:normalizeAerialSurvey(raw.aerialSurvey)?{aerialSurvey:normalizeAerialSurvey(raw.aerialSurvey)}:{})};
    }
  }catch{}
  return {coins:32,stock:{water:1,meals:1},quests:{},equipment:cleanEquipment(),gearRanks:{}};
}
export function saveTownWallet(wallet,storage){
  try{const target=storage??globalThis.localStorage;if(!target)return false;target.setItem(TOWN_WALLET_KEY,JSON.stringify(wallet));return true;}catch{return false;}
}
export function createTownLife(savedClock=null){
  const economy=createTownEconomy(savedClock);economy.onsite=Object.fromEntries(TOWN_RESIDENTS.map(r=>[r.id,r.home]));stepTownEconomy(economy,3.75);
  const wallet=loadTownWallet();
  return {economy,wallet,contractOrigin:clockOrigin(wallet.contracts,economy),people:TOWN_RESIDENTS.map((r,i)=>{
    const [x,z]=TOWN_ANCHORS[r.home];
    return {id:r.id,name:r.name,role:r.role,title:r.title,x:x+((i%5)-2)*.17,z:z+.1+.12*(i%3),yaw:0,moving:false,visible:true,
      index:i,node:r.home,target:null,route:[],label:'Em casa',duty:'rest',dutyYaw:0,jobPhase:'rest',carrying:null};
  })};
}
export const TOWN_DUTY_YAW=Object.freeze({forge:Math.PI,river:Math.PI/2,copse:-.8,hunt:-.72,fields:1,market:-1.4,
  forest:-1.8,loom:Math.PI,quarry:-1.21,woodshop:Math.PI,kitchen:Math.PI,school:Math.PI,clinic:Math.PI});
const preyPoint=Object.freeze({x:-17.25,z:-27.80});
// Positions shared with fixed props; household duties face the threshold.
const fixedStance=(r)=>r.node==='forge'||r.node==='hunt'||r.node==='copse'||r.node==='river'||r.duty==='housekeep';
const carryType=Object.freeze({water:'water',woodworker:'wood',hunter:'meat',farmer:'grain',miner:'ore',forager:'herbs',tailor:'clothes',smith:'swords',bowyer:'bows',cook:'meals',healer:'medicine'});
function travelling(r,n){
  const key=carryType[r.role];r.carrying=r.target==='market'?(key&&n.cargo[key]>0?key:Object.keys(n.cargo).find(g=>n.cargo[g]>0)??null):null;
  r.duty=r.carrying==='wood'?'haulWood':r.carrying==='water'?'haulWater':'walk';
  r.jobPhase=r.carrying?'carry':'travel';r.dutyYaw=r.yaw;
  r.preyVisible=false;r.preyCaught=false;
  r.label=r.plannedLabel==='Almoça na mesa comunitária'?r.plannedLabel:r.carrying==='wood'?'Leva lenha do bosque à feira':r.carrying==='water'?'Leva baldes do rio à feira':
    r.carrying?'Leva mercadorias à feira':r.target==='river'?'A caminho da margem do rio':
    r.target==='hunt'?'Segue a trilha de caça':r.target==='copse'?'A caminho do bosque':
    r.target==='market'?'A caminho da feira':r.target?.startsWith('home-')?'Volta para casa':'A caminho do destino';

}
// A different loaded settlement can supply its actual presence map. The old
// valley still advances its shadow routes, but cannot authorize city work.
export function updateTownLife(life,dt,{presence=null}={}){
  if(!Number.isFinite(dt)||dt<=0)return;
  const economy=life.economy;
  economy.onsite=presence??Object.fromEntries(life.people.map(r=>[r.id,r.route.length?null:r.node]));
  const ticked=stepTownEconomy(economy,dt)>0;
  for(const r of life.people){
    if(ticked||r.target===null){
      const base=townActivity(economy,r.id);
      const a=lunchSeats.has(r.id)&&kitchenDiners(life.wallet.kitchen,economy.tick)
        ?{location:'kitchen',label:'Almoça na mesa comunitária',duty:'eat'}:base;
      if(a.location!==r.target&&TOWN_ANCHORS[a.location]){
        // Finish reaching the next junction before changing course. No
        // teleporting back to the last node if a need interrupts walking.
        const next=r.route[0]??r.node;
        r.route=townRoute(next,a.location);
        r.target=a.location;
      }
      r.plannedDuty=a.duty;r.plannedLabel=a.label;r.label=a.label;r.sleep=a.label==='Dorme em casa';
    }
    const next=r.route[0];
    if(!next){
      if(!presence)economy.onsite[r.id]=r.node;
      r.label=r.plannedLabel;r.carrying=null;r.duty=r.plannedDuty??'rest';
      r.preyCaught=r.duty==='hunt'&&economy.residents[r.id].huntPhase==='caught';
      r.preyPoint=r.id==='cira'?preyPoint:null;
      r.preyVisible=r.duty==='hunt'&&economy.residents[r.id].huntPhase==='aim'&&economy.woodland.game>0;r.jobPhase=r.duty==='rest'?'rest':'work';
      r.dutyYaw=r.duty==='housekeep'?Math.PI:(TOWN_DUTY_YAW[r.node]??r.yaw);
      r.moving=false;r.visible=!r.sleep;
      // Each resident stops at a slightly different point by doors and stalls.
      const [x,z]=TOWN_ANCHORS[r.node],a=Math.min(1,dt*4);
      const dining=r.node==='kitchen'&&r.label==='Almoça na mesa comunitária';
      r.x+=(x+(dining?.93+lunchSeats.get(r.id)*.54:fixedStance(r)?0:((r.index%5)-2)*.17)-r.x)*a;
      r.z+=(z+(dining?.30:fixedStance(r)?0:.1+.12*(r.index%3))-r.z)*a;
      continue;
    }
    if(!presence)economy.onsite[r.id]=null;
    const [x,z]=TOWN_ANCHORS[next];
    const dx=x-r.x,dz=z-r.z,d=Math.hypot(dx,dz),s=dt*(1.95+.025*(r.index%8));
    r.visible=true;r.moving=d>.04;
    if(d>s){r.x+=s*dx/d;r.z+=s*dz/d;r.yaw=Math.atan2(dx,dz);}
    else{r.x=x;r.z=z;r.node=next;r.route.shift();}
    travelling(r,economy.residents[r.id]);
    if(!presence&&!r.route.length)economy.onsite[r.id]=r.node;
  }
}
export function findTownResident(life,id,player,range=108){
  return life?.people.find(r=>r.id===id&&r.visible&&Math.hypot(player.x-r.x*50,player.y-r.z*50)<=range);
}
