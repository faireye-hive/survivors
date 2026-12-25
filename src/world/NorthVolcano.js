// The northern pass opens an actual mountain region, not a warp to a planet.
// Reuse the original exact road/terrain simulation and the three celestial
// expeditions so progress and terrain behavior are identical to the old Vale.
import {VOLCANO as V,VOLCANO_UNIT,volcanoHeight,moveOnVolcano,volcanoTrail} from './Volcano.js';
import {CITY_ID,CITY_UNIT,cityGround,cityWalkHeight} from './SantuarioCity.js';
import {NORTH_VOLCANO_PASS} from './NorthVolcanoRoad.js';

export const NORTH_VOLCANO_ID='serra-da-brasa',NORTH_VOLCANO_NAME='Serra de Brasa';
export const NORTH_VOLCANO_RADIUS=45;
export const NORTH_VOLCANO_BOUNDS=Object.freeze({left:V.x-NORTH_VOLCANO_RADIUS,top:V.z-NORTH_VOLCANO_RADIUS,right:V.x+NORTH_VOLCANO_RADIUS,bottom:V.z+NORTH_VOLCANO_RADIUS});
const radial=r=>Object.freeze({x:V.x+r*Math.cos(V.trailStart),z:V.z+r*Math.sin(V.trailStart)});
const [from,control,end,next]=[radial(44),radial(36),volcanoTrail(0),volcanoTrail(.002)];
const tlen=Math.hypot(next.x-end.x,next.z-end.z);
const tangent=Object.freeze({x:(next.x-end.x)/tlen,z:(next.z-end.z)/tlen});
const shoulder={x:end.x-tangent.x*8,z:end.z-tangent.z*8};
export function northVolcanoApproach(t,offset=0){
 const k=1-t,x=k**3*from.x+3*k*k*t*control.x+3*k*t*t*shoulder.x+t**3*end.x,
  z=k**3*from.z+3*k*k*t*control.z+3*k*t*t*shoulder.z+t**3*end.z;
 const dx=3*(k*k*(control.x-from.x)+2*k*t*(shoulder.x-control.x)+t*t*(end.x-shoulder.x)),
  dz=3*(k*k*(control.z-from.z)+2*k*t*(shoulder.z-control.z)+t*t*(end.z-shoulder.z)),d=Math.hypot(dx,dz);
 return {x:x-dz/d*offset,z:z+dx/d*offset,yaw:Math.atan2(dx,-dz)};
}
export const NORTH_VOLCANO_EXIT=Object.freeze(northVolcanoApproach(.075));
export const NORTH_VOLCANO_START=Object.freeze(northVolcanoApproach(.24));
export const NORTH_VOLCANO_APPROACH=Object.freeze(Array.from({length:85},(_,i)=>Object.freeze(northVolcanoApproach(i/84))));
export const northVolcanoGround=(x,z)=>Math.max(0,volcanoHeight(x,z));
const distance=(actor,p)=>Math.hypot(actor.x/VOLCANO_UNIT-p.x,actor.y/VOLCANO_UNIT-p.z);
export function northVolcanoCityTarget(room){
 if(room?.id!==CITY_ID||!room.actor)return null;
 const a=room.actor,p=NORTH_VOLCANO_PASS,x=a.x/CITY_UNIT,z=a.y/CITY_UNIT,d=Math.hypot(x-p.x,z-p.z);
 if(![x,z,a.h].every(Number.isFinite)||d>p.range||Math.abs(a.h-cityGround(x,z)-.055)>.30)return null;
 const n=Math.max(1,Math.ceil(d/.2));
 for(let i=1;i<=n;i++)if(cityWalkHeight(a,x+(p.x-x)*i/n,z+(p.z-z)*i/n)===null)return null;
 return {kind:'north-volcano',x:p.x*CITY_UNIT,y:p.z*CITY_UNIT,dist:d*CITY_UNIT,label:'E · Passo da Serra de Brasa'};
}
export function northVolcanoRoom(city,gaze){
 const p=NORTH_VOLCANO_START;
 return {id:NORTH_VOLCANO_ID,city,actor:{x:p.x*VOLCANO_UNIT,y:p.z*VOLCANO_UNIT,h:northVolcanoGround(p.x,p.z),vx:0,vy:0,facing:NORTH_VOLCANO_START.yaw-Math.PI/2},
  outsideGaze:{...gaze},time:0,hintUntil:10,beaconLatched:false};
}
export function northVolcanoExitNear(actor){return distance(actor,NORTH_VOLCANO_EXIT)<1.8;}
export function northVolcanoBeaconNear(actor){return distance(actor,V)<=1.05;}
export function northVolcanoGaze(){return {yaw:NORTH_VOLCANO_START.yaw,pitch:-.025};}
export function moveInNorthVolcano(actor,dx,dy,radius=14){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/9));let p={x:actor.x,y:actor.y};
 const r=radius/VOLCANO_UNIT,exit=NORTH_VOLCANO_EXIT;
 const bound=(x,y)=>{
  const mx=x/VOLCANO_UNIT,mz=y/VOLCANO_UNIT,ex=mx-exit.x,ez=mz-exit.z;
  const lateral=ex*Math.cos(exit.yaw)+ez*Math.sin(exit.yaw),along=ex*Math.sin(exit.yaw)-ez*Math.cos(exit.yaw);
  return Math.hypot(mx-V.x,mz-V.z)<NORTH_VOLCANO_RADIUS-r&&!(Math.abs(along)<.56+r&&Math.abs(Math.abs(lateral)-2.35)<.62+r);
 };
 for(let i=0;i<n;i++){
  if(bound(p.x+dx/n,p.y))p=moveOnVolcano(p,{x:p.x+dx/n,y:p.y},radius);
  if(bound(p.x,p.y+dy/n))p=moveOnVolcano(p,{x:p.x,y:p.y+dy/n},radius);
 }
 return {...p,h:northVolcanoGround(p.x/VOLCANO_UNIT,p.y/VOLCANO_UNIT)};
}
