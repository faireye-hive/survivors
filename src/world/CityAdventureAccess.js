// New Sanctuary mouths lead into the existing adventure rooms. The old map
// still works, but players no longer need to transfer to it to enter them.
import {CITY_ID,CITY_UNIT,cityGround,cityWalkHeight} from './SantuarioCity.js';
import {CITY_ADVENTURE_SITES,CITY_ADVENTURE_BY_ID} from './CityAdventureSites.js';

export function cityAdventureTarget(room,id=null){
  if(room?.id!==CITY_ID||!room.actor)return null;
  const p=room.actor,x=p.x/CITY_UNIT,z=p.y/CITY_UNIT;
  if(![x,z,p.h].every(Number.isFinite)||Math.abs(p.h-cityGround(x,z)-.055)>.30)return null;
  let best=null;
  for(const s of CITY_ADVENTURE_SITES){
    if(id!==null&&s.id!==id)continue;
    const d=Math.hypot(x-s.x,z-s.z),r=s.range??1.8;
    if(d>r||best&&d*CITY_UNIT>=best.dist)continue;
    // No interaction through walls, ledges or the landmark's solid rear.
    const n=Math.max(1,Math.ceil(d/.2));
    let clear=true;
    for(let i=1;i<=n;i++){
      const t=i/n;
      if(cityWalkHeight(p,x+(s.x-x)*t,z+(s.z-z)*t)===null){clear=false;break;}
    }
    if(!clear)continue;
    best={kind:'city-adventure',key:s.id,x:s.x*CITY_UNIT,y:s.z*CITY_UNIT,dist:d*CITY_UNIT,label:'E · '+(s.id==='meteor'?'Descer: ':'Entrar: ')+s.name};
  }
  return best;
}

export function cityAdventureReturnSite(roomId,exitId,originId){
  const id=roomId==='atalho'?(exitId==='far'?'atalho-leste':'atalho-oeste'):originId;
  return CITY_ADVENTURE_BY_ID[id]??null;
}

export function positionAtCityAdventureExit(city,site){
  if(city?.id!==CITY_ID||!site||![site.returnX,site.returnZ].every(Number.isFinite))return false;
  const x=site.returnX,z=site.returnZ,h=cityGround(x,z)+.055;
  if(cityWalkHeight({x:x*CITY_UNIT,y:z*CITY_UNIT,h},x,z)===null)return false;
  Object.assign(city.actor,{x:x*CITY_UNIT,y:z*CITY_UNIT,h,vx:0,vy:0,facing:Math.PI/2-site.yaw});
  return true;
}
