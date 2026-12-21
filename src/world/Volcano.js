import {meteorDistance,METEOR,meteorTerrain} from './Meteor.js';
import {riverWalkingSurface} from './ValleyRiver.js';
import {trailElevation} from './ValleyTrails.js';
import {villageElevation} from './VillageElevation.js';

export const VOLCANO_UNIT=50;
export const VOLCANO=Object.freeze({
  x:-94,z:-34,foot:28.5,mantle:32.2,crater:9.48,deck:18.25,lava:14.46,
  island:2.45,bridgeFrom:2.15,bridgeTo:10.55,bridgeHalf:1.075,
  trailStart:1.015,bridgeAngle:6.15,trailEndRadius:10.82,trailHalf:2.25
});
export const VOLCANO_NAME='Vulcão da Brasa';
const V=VOLCANO,aEnd=V.bridgeAngle,cEnd=Math.cos(aEnd),sEnd=Math.sin(aEnd);
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export const VOLCANO_BRIDGE_YAW=Math.PI/2-aEnd;

// Broad climb around the flank, then a tangent-continuous bend that faces
// the bridge before the summit. Work in bridge-local axes so its entry is exact.
const bendAngle=-.85,bendRadius=24.5;
const sweep=aEnd+bendAngle-V.trailStart;
const radialRate=(bendRadius-V.foot)/sweep;
const ca=Math.cos(bendAngle),sa=Math.sin(bendAngle);
const bendStart={u:bendRadius*ca,v:bendRadius*sa};
const bendControl={u:bendStart.u+.50*(radialRate*ca-bendRadius*sa),
  v:bendStart.v+.50*(radialRate*sa+bendRadius*ca)};
const landingControl=19;
function roadGeometry(leg,t){
  if(leg===0){
    const a=V.trailStart-aEnd+sweep*t,r=mix(V.foot,bendRadius,t);
    const c=Math.cos(a),s=Math.sin(a);
    return {u:r*c,v:r*s,du:radialRate*c-r*s,dv:radialRate*s+r*c};
  }
  const k=1-t;
  return {
    u:k**3*bendStart.u+3*k*k*t*bendControl.u+3*k*t*t*landingControl+t**3*V.trailEndRadius,
    v:k**3*bendStart.v+3*k*k*t*bendControl.v,
    du:3*(k*k*(bendControl.u-bendStart.u)+2*k*t*(landingControl-bendControl.u)+t*t*(V.trailEndRadius-landingControl)),
    dv:3*(k*k*(bendControl.v-bendStart.v)-2*k*t*bendControl.v)
  };
}
function worldRoadPoint(leg,t){
  const {u,v,du,dv}=roadGeometry(leg,t);
  const dx=du*cEnd-dv*sEnd,dz=du*sEnd+dv*cEnd,len=Math.hypot(dx,dz);
  return {x:V.x+u*cEnd-v*sEnd,z:V.z+u*sEnd+v*cEnd,nx:dz/len,nz:-dx/len};
}
const roadSamples=[];
for(const [leg,count] of [[0,240],[1,80]]){
  for(let i=leg===0?0:1;i<=count;i++){
    const point=worldRoadPoint(leg,i/count),last=roadSamples.at(-1);
    point.s=last?last.s+Math.hypot(point.x-last.x,point.z-last.z):0;
    if(last){
      last.dx=point.x-last.x;last.dz=point.z-last.z;
      last.inv=1/(last.dx**2+last.dz**2);
      last.minX=Math.min(last.x,point.x);last.maxX=Math.max(last.x,point.x);
      last.minZ=Math.min(last.z,point.z);last.maxZ=Math.max(last.z,point.z);
    }
    roadSamples.push(point);
  }
}
export const VOLCANO_ROAD_LENGTH=roadSamples.at(-1).s;

export function volcanoTrail(t,lateral=0){
  const s=clamp(t)*VOLCANO_ROAD_LENGTH;
  let lo=0,hi=roadSamples.length-1;
  while(hi-lo>1){
    const m=(hi+lo)>>1;
    if(roadSamples[m].s<s)lo=m;else hi=m;
  }
  const a=roadSamples[lo],b=roadSamples[hi],f=(s-a.s)/(b.s-a.s);
  const nx=mix(a.nx,b.nx,f),nz=mix(a.nz,b.nz,f),n=Math.hypot(nx,nz);
  return {x:mix(a.x,b.x,f)+lateral*nx/n,z:mix(a.z,b.z,f)+lateral*nz/n};
}
export const VOLCANO_ENTRANCE=Object.freeze(volcanoTrail(0));

// Shared by the ground mesh, visible dirt strip and movement collision.
function projectRoad(x,z){
  let d2=Infinity,along=0;
  for(let i=0;i<roadSamples.length-1;i++){
    const a=roadSamples[i];
    const bx=Math.max(a.minX-x,x-a.maxX,0),bz=Math.max(a.minZ-z,z-a.maxZ,0);
    if(bx*bx+bz*bz>d2)continue;
    const dx=x-a.x,dz=z-a.z;
    const t=clamp((dx*a.dx+dz*a.dz)*a.inv);
    const q=(dx-a.dx*t)**2+(dz-a.dz*t)**2;
    if(q<d2){d2=q;along=mix(a.s,roadSamples[i+1].s,t);}
  }
  return {distance:Math.sqrt(d2),along};
}
export function trailDistance(x,z){return projectRoad(x,z).distance;}
function roadGrade(along){
  const ease=5,length=VOLCANO_ROAD_LENGTH;
  const eased=along<ease?along**2/(2*ease):
    along>length-ease?length-ease-(length-along)**2/(2*ease):along-ease/2;
  return (V.deck-.012)*eased/(length-ease);
}
export function bridgeCoordinates(x,z){
  const dx=x-V.x,dz=z-V.z;
  return {long:dx*cEnd+dz*sEnd,side:dx*sEnd-dz*cEnd};
}
export function onVolcanoBridge(x,z){
  const {long,side}=bridgeCoordinates(x,z);
  return long>=V.bridgeFrom&&long<=V.bridgeTo&&Math.abs(side)<=V.bridgeHalf;
}
export function volcanicDistance(x,z){return Math.hypot(x-V.x,z-V.z);}
export function volcanoCraterRadius(a){
  const mouth=Math.abs(Math.atan2(Math.sin(a-aEnd),Math.cos(a-aEnd)));
  return V.crater+(Math.sin(a*4+.4)*.34+Math.cos(a*7)*.17)*smooth(mouth/.48);
}
export function volcanoMantleRadius(a){
  return V.mantle+1.12*Math.cos(3*a+.31)+.62*Math.sin(6*a+1.9);
}
export function volcanoRock(x,z){
  const dx=x-V.x,dz=z-V.z,r=Math.hypot(dx,dz);
  if(r>V.mantle+2)return 0;
  const a=Math.atan2(dz,dx),edge=volcanoCraterRadius(a);
  if(r<edge+1.02){
    const inside=smooth((r-edge+1.27)/2.29);
    // Level summit lip; the chain bridge is flush with the road.
    return mix(13.08,V.deck-.012,inside);
  }
  const {distance,along}=projectRoad(x,z);
  const gully=(Math.sin(a*6+r*.31)+.55*Math.cos(a*11-r*.63))*.78;
  const shoulder=smooth((r-11)/4)*smooth((30-r)/7);
  const ribs=(1-smooth((volcanoMantleRadius(a)-r)/13))*smooth((30-r)/7)*2.05;
  const peak=Math.max(0,smooth((V.foot-r)/(V.foot-V.trailEndRadius))*(V.deck-.012));
  const relief=Math.max(0,peak+gully*shoulder+ribs);
  return mix(roadGrade(along),relief,smooth((distance-V.trailHalf)/3.4));
}
export function volcanoHeight(x,z){
  if(volcanicDistance(x,z)<V.island||onVolcanoBridge(x,z))return V.deck;
  return volcanoRock(x,z);
}
export function undisturbedElevation(x,z){
  return Math.max(villageElevation(x,z),volcanoHeight(x,z),trailElevation(x,z));
}
export function surfaceElevation(x,z){
  if(meteorDistance(x,z)<METEOR.outer)return meteorTerrain(x,z);
  return riverWalkingSurface(x,z,undisturbedElevation(x,z));
}
export function volcanoWalkable(x,z){
  const r=volcanicDistance(x,z);
  if(r>=V.foot-1.20||r<=V.island||onVolcanoBridge(x,z))return true;
  const a=Math.atan2(z-V.z,x-V.x),edge=volcanoCraterRadius(a);
  if(r>=edge+.91&&r<12.16)return true;
  return r>=edge+.91&&trailDistance(x,z)<=V.trailHalf;
}
export function moveOnVolcano(p,next,radius=14){
  const dx=next.x-p.x,dy=next.y-p.y;
  if(Math.hypot(p.x/VOLCANO_UNIT-V.x,p.y/VOLCANO_UNIT-V.z)>V.mantle+Math.hypot(dx,dy)/VOLCANO_UNIT+1)return next;
  const can=(x,y)=>{
    for(const a of [-radius,radius])for(const b of [-radius,radius])
      if(!volcanoWalkable((x+a)/VOLCANO_UNIT,(y+b)/VOLCANO_UNIT))return false;
    return true;
  };
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/11));
  let {x,y}=p;
  for(let i=0;i<steps;i++){
    if(can(x+dx/steps,y))x+=dx/steps;
    if(can(x,y+dy/steps))y+=dy/steps;
  }
  return {x,y};
}
const quietRadius=(V.foot-.25)*VOLCANO_UNIT;
const qx=V.x*VOLCANO_UNIT,qy=V.z*VOLCANO_UNIT;
export function onVolcanicTrail(game,p){
  return Boolean(game.villageActive)&&(p.x-qx)**2+(p.y-qy)**2<quietRadius**2;
}
export function crossesVolcano(game,a,b){
  if(!game.villageActive)return false;
  const ax=a.x-qx,ay=a.y-qy,dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp(-(ax*dx+ay*dy)/(dx*dx+dy*dy||1));
  return (ax+t*dx)**2+(ay+t*dy)**2<quietRadius**2;
}
export function keepEnemyOffVolcano(game,p){
  if(!onVolcanicTrail(game,p))return false;
  const x=p.x-qx,y=p.y-qy,r=Math.hypot(x,y),d=quietRadius+3;
  p.x=qx+(r?x/r:1)*d;p.y=qy+(r?y/r:0)*d;
  p.vx=0;p.vy=0;
  return true;
}
