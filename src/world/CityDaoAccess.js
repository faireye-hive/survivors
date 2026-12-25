import {CITY_DAO} from './CityDaoSite.js';
import {DAO_PANELS,daoReadTarget} from './DaoRuins.js';
import {RAIN_DEVICES,rainTarget} from './RainArchive.js';
import {CITY_ID,CITY_UNIT,cityGround,cityWalkHeight} from './SantuarioCity.js';

// Interaction points must be reached on foot, and no reading through walls
// or while standing on top of nearby geometry. Valve targets are solid, so
// the final part of their line of approach intentionally ends at their rim.
export function cityDaoTargets(room,wallet){
 if(room?.id!==CITY_ID)return [];
 const p=room.actor,U=CITY_UNIT;
 if(!p||![p.x,p.y,p.h].every(Number.isFinite)||Math.hypot(p.x/U-CITY_DAO.x,p.y/U-CITY_DAO.z)>11||
 Math.abs(p.h-cityGround(p.x/U,p.y/U)-.055)>.25)return [];
 const targets=[];
 for(const panel of DAO_PANELS){
  const t=daoReadTarget(p,panel,CITY_DAO);
  if(t)targets.push({kind:'dao-reading',key:panel.id,...t,label:'E · Ler: '+panel.title});
 }
 if(wallet)for(const device of RAIN_DEVICES){
  const t=rainTarget(p,device,wallet,CITY_DAO);if(t)targets.push(t);
 }
 return targets.filter(t=>{
  const d=t.dist/U,stop=t.kind==='dao-reading'?.32:t.key==='archive'?1.0:.72;
  for(let m=0;m<d-stop;m+=.12){
   const f=m/d;if(cityWalkHeight(p,(p.x+(t.x-p.x)*f)/U,(p.y+(t.y-p.y)*f)/U)===null)return false;
  }
  return true;
 });
}
