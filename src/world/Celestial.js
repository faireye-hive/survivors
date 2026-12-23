import {AMBAR_PADS,NIMBO_PADS,PLANET_RETURN,PLANETS} from './CelestialRoutes.js';

import {planetHeight,planetSolid} from './PlanetExpeditions.js';

// Horizontal positions in the simulation use world units; the landing model
// and the art both use these same metre measurements.
export const CELESTIAL_ID='celestial';
export const CELESTIAL_NAME='Templos do Firmamento';
export const CELESTIAL_UNIT=50;
export const CELESTIAL_SPEED=6.2;
const room=(id,x,z,y,width,depth,kind)=>Object.freeze({id,x,z,y,width,depth,kind});
export const CELESTIAL_LAYOUT=Object.freeze([
  room('arrival',0,0,0,32,36,'temple'),
  room('stone-1',0,-22,.25,4.4,4.1,'stone'),
  room('stone-2',1.6,-28,.65,4.4,4.1,'stone'),
  room('stone-3',3.5,-34,1.1,4.5,4.2,'stone'),
  room('stone-4',3.5,-40,1.45,4.6,4.2,'stone'),
  room('stone-5',1.8,-46,1.1,4.5,4.2,'stone'),
  room('stone-6',.3,-52,1.65,4.5,4.2,'stone'),
  room('stone-7',1.5,-58,2,4.6,4.2,'stone'),
  room('sanctum',2,-75,2.45,23,26,'temple')
]);
export const CELESTIAL_EXIT=CELESTIAL_LAYOUT.at(-1);
export const CELESTIAL_MAP=Object.freeze([...CELESTIAL_LAYOUT,...NIMBO_PADS,...AMBAR_PADS]);
export const CELESTIAL_GATES=Object.freeze({
  selene:CELESTIAL_EXIT,nimbo:NIMBO_PADS.at(-1),ambar:AMBAR_PADS.at(-1)
});
export const VOLCANO_RETURN=Object.freeze({x:0,z:10});
export const isPlanet=id=>Object.hasOwn(PLANETS,id);
const near=(a,p,range=2.2)=>a.grounded&&Math.abs(a.h-(p.y??0))<.06&&
  Math.hypot(a.x/50-p.x,a.y/50-p.z)<range;
export const celestialGateNear=a=>Object.keys(CELESTIAL_GATES).find(id=>near(a,CELESTIAL_GATES[id]));
export const nearVolcanoReturn=a=>near(a,VOLCANO_RETURN);
export const nearPlanetReturn=a=>near(a,PLANET_RETURN);
export const planetStart=()=>({...celestialStart(),x:PLANET_RETURN.x*50,y:PLANET_RETURN.z*50});
export function moveOnPlanet(a,dt,v,id){
  if(!Number.isFinite(dt)||dt<=0)return;
  const bound=23.55*50,clamp=q=>Math.min(bound,Math.max(-bound,q));
  let x=a.x,y=a.y;
  const n=Math.max(1,Math.ceil(dt*CELESTIAL_SPEED/.3)),step=CELESTIAL_SPEED*50*dt/n;
  for(let i=0;i<n;i++){
    const nx=clamp(x+v.x*step),ny=clamp(y+v.y*step);
    if(!planetSolid(id,nx/50,y/50))x=nx;
    if(!planetSolid(id,x/50,ny/50))y=ny;
  }
  a.h=planetHeight(id,x/50,y/50);
  a.vx=(x-a.x)/Math.max(dt,.001);a.vy=(y-a.y)/Math.max(dt,.001);a.x=x;a.y=y;
}
const gravity=24,jumpImpulse=9.1;
const inside=(s,x,z)=>Math.abs(x-s.x)<=s.width/2&&Math.abs(z-s.z)<=s.depth/2;
export const celestialSurface=(x,z)=>CELESTIAL_MAP.find(s=>inside(s,x,z));
export const celestialStart=()=>({x:0,y:0,h:0,vertical:0,grounded:true,vx:0,vy:0,facing:-Math.PI/2});

const blocked=(x,z)=>{
  for(const s of CELESTIAL_LAYOUT){
    if(s.kind!=='temple')continue;
    const dx=Math.abs(x-s.x),dz=Math.abs(z-s.z),wx=s.width/2-2,wz=s.depth/2-3;
    if(Math.abs(dx-wx)<.7&&dz<=wz+.7&&(s.id!=='arrival'||dz>3.45))return true;
    if(Math.abs(dz-wz)<.7&&dx<wx+.7&&(dx>3.45||(s.id==='arrival'&&z>s.z)))return true;
  }
  return false;
};
export function stepCelestial(a,dt,movement,jump=false){
  if(!Number.isFinite(dt)||dt<=0)return false;
  const count=Math.ceil(dt/(1/100)),d=dt/count;
  const speed=CELESTIAL_SPEED*CELESTIAL_UNIT;
  if(jump&&a.grounded){a.vertical=jumpImpulse;a.grounded=false;}
  const x0=a.x,y0=a.y;
  for(let step=0;step<count;step++){
    const dx=movement.x*speed*d,dz=movement.y*speed*d;
    if(!blocked((a.x+dx)/50,a.y/50))a.x+=dx;
    if(!blocked(a.x/50,(a.y+dz)/50))a.y+=dz;
    const floor=celestialSurface(a.x/50,a.y/50);
    if(a.grounded&&floor&&Math.abs(a.h-floor.y)<.04)continue;
    a.grounded=false;
    const old=a.h;
    a.h+=a.vertical*d-gravity*d*d/2;
    a.vertical-=gravity*d;
    if(floor&&a.vertical<=0&&old>=floor.y-1e-7&&a.h<=floor.y){
      a.h=floor.y;a.vertical=0;a.grounded=true;
    }
    if(a.h< -14)return true;
  }
  a.vx=(a.x-x0)/dt;a.vy=(a.y-y0)/dt;
  return false;
}
