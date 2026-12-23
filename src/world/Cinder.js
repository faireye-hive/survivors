// Cinder City uses a footprint far larger than the ordinary interior rooms.
// The same deck contours drive elevation, collision and the minimap.
export const CINDER_ID='cinder';
export const CINDER_NAME='Cidade de Cinza';
export const CINDER_UNIT=50;
export const CINDER_FALL_SECONDS=1.62;
export const CINDER_START=Object.freeze({x:0,z:62});
export const CINDER_CHECKPOINT=Object.freeze({x:0,z:19});
export const CINDER_MAP=Object.freeze({left:-74,right:74,top:-73,bottom:78});
export const BELL_SITES=Object.freeze({
  tower:Object.freeze({x:-3.4,z:60.6,level:4.55,name:'Torre do Silêncio'}),
  dock:Object.freeze({x:-47.1,z:12.1,level:0,name:'Estaleiro das Macas'}),
  garden:Object.freeze({x:46.2,z:-13.5,level:0,name:'Posto do Jardim'})
});
const bellSolids=[
  ...[-1,1].map(k=>[BELL_SITES.tower.x+k*.93,BELL_SITES.tower.z-1.05,.32,.44]),
  [BELL_SITES.dock.x,BELL_SITES.dock.z-.91,.94,1.92],
  [BELL_SITES.garden.x,BELL_SITES.garden.z-.90,1.60,.83]];
export const CINDER_LAND=Object.freeze([
  {id:'arrival',kind:'ellipse',x:0,z:59,rx:12,rz:14,height:4.55},
  {id:'arrival-bridge',kind:'rect',left:-2.85,right:2.85,top:22,bottom:51,ramp:true},
  {id:'city',kind:'rect',left:-22,right:22,top:-24,bottom:25,height:0},
  {id:'dock-bridge',kind:'rect',left:-44,right:-21,top:4.9,bottom:10.7,height:0},
  {id:'dock',kind:'ellipse',x:-49,z:8,rx:12,rz:10,height:0},
  {id:'garden-bridge',kind:'rect',left:21,right:43,top:-14.7,bottom:-9,height:0},
  {id:'garden',kind:'ellipse',x:49,z:-12,rx:12,rz:11,height:0},
  {id:'north-bridge',kind:'rect',left:-2.55,right:2.55,top:-51,bottom:-22,height:0},
  {id:'shrine',kind:'ellipse',x:0,z:-56,rx:11,rz:10,height:0}
].map(Object.freeze));
const target=(id,x,z,name,range=1.8)=>Object.freeze({id,x,z,name,range:range*CINDER_UNIT});
export const CINDER_POINTS=Object.freeze([
  target('lift',6.8,62.2,'Elevador do Mirante'),
  target('archive',0,-56.6,'Portal das Cinzas',2.3),
  target('plaza',-2.1,-1.3,'Memorial da Cidade'),
  target('dock',-50.8,8.1,'Cais Petrificado'),
  target('garden',49.4,-12.0,'Jardim das Brasas')
]);
const smooth=q=>{const t=Math.max(0,Math.min(1,q));return t*t*(3-2*t);};
export const cinderRamp=z=>4.55*smooth((z-25)/22);
export const cinderContour=(p,x,z)=>p.kind==='rect'?x>=p.left&&x<=p.right&&z>=p.top&&z<=p.bottom:
  ((x-p.x)/p.rx)**2+((z-p.z)/p.rz)**2<=1;
export function cinderHeight(x,z){
  let h=-Infinity;
  for(const p of CINDER_LAND)if(cinderContour(p,x,z))h=Math.max(h,p.ramp?cinderRamp(z):p.height);
  return Number.isFinite(h)?h:null;
}
export const cinderPointNear=a=>CINDER_POINTS.find(p=>Math.hypot(a.x-p.x*50,a.y-p.z*50)<=p.range);
export function cinderFallHeight(seconds){
  const t=Math.max(0,Math.min(1,seconds/CINDER_FALL_SECONDS));
  return 23*(2*t-t*t);
}
export function moveInCinder(actor,dx,dy,radius=16){
  let {x,y}=actor;
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/11));
  for(let i=0;i<n;i++){
    const nx=x+dx/n,ny=y+dy/n;
    if(!cinderSolid(nx,y,radius))x=nx;
    if(!cinderSolid(x,ny,radius))y=ny;
    if(cinderHeight(x/50,y/50)===null)return {x,y,lava:true};
  }
  return {x,y,lava:false};
}
export function cinderSolid(x,y,radius){
  const r=radius/50,a=x/50,b=y/50;
  return bellSolids.some(([xx,zz,w,d])=>Math.abs(a-xx)<w/2+r&&Math.abs(b-zz)<d/2+r)||CINDER_BUILDINGS.some(p=>a>p.left-r&&a<p.right+r&&b>p.top-r&&b<p.bottom+r);
}
export const CINDER_BUILDINGS=Object.freeze([
  ['gate',-8.8,17.5,3.2,3.7,7.7],['gate',8.8,17.5,3.2,3.7,7.7],
  ['forge',-9,0.9,6.45,5.7,4.35],['works',9.1,8.8,6.43,6.2,4.45],
  ['home',-16.5,13.2,5.15,5.45,4.1],['home',16.6,11.4,5.34,5.21,4.23],
  ['court',-9.7,-6.8,7.15,5.9,5.8],['court',9.7,-6.8,7.15,5.9,5.8],
  ['home',-17.25,-5.75,4.45,5.05,3.94],['home',17.25,-7.45,4.3,4.9,4.1],
  ['keep',-10.5,-18.45,8.1,5.6,8.2],['keep',10.5,-18.45,8.1,5.6,8.2],
  ['tower',-18.25,-16.8,3.2,3.4,6.5],['tower',18.25,-16.8,3.2,3.4,6.5],
].map(([kind,x,z,w,d,h])=>Object.freeze({
  kind,x,z,w,d,h,left:x-w/2-.27,right:x+w/2+.27,top:z-d/2-.27,bottom:z+d/2+.27
})));
