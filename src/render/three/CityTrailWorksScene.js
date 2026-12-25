// Walk-over trail litter, repair marks and recovered goods. Geometry is
// grouped into three small static batches per state and culled by distance.
// No invisible barriers, collision edits, point lights or runtime textures.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CITY_TRAIL_SITES,trailCompleted} from '../../world/CityTrailWorks.js';
import {cityGround} from '../../world/SantuarioCity.js';
const color=new T.Color(),up=new T.Vector3(0,1,0),TAU=Math.PI*2;
const wood=['#705038','#866247','#9d7953'],stone=['#8e8979','#aba08a','#77766a'],leaf=['#6c8148','#8d975f','#415835'];
class Batch{
 constructor(s){this.s=s;this.parts=[];}
 ground(x,z){return cityGround(this.s.x+x,this.s.z+z);}
 add(g,c,x,y,z,rx=0,ry=0,rz=0){
  const out=g.index?g.toNonIndexed():g;if(out!==g)g.dispose();
  out.deleteAttribute('uv');out.rotateX(rx);out.rotateY(ry);out.rotateZ(rz);
  out.translate(x,this.ground(x,z)+y,z);color.set(c);
  const rgb=new Float32Array(out.attributes.position.count*3);
  for(let i=0;i<out.attributes.position.count;i++)color.toArray(rgb,i*3);
  out.setAttribute('color',new T.BufferAttribute(rgb,3));this.parts.push(out);
 }
 box(x,y,z,w,h,d,c,ry=0){this.add(new T.BoxGeometry(w,h,d),c,x,y,z,0,ry);}
 disk(x,y,z,r,h,c,n=12){this.add(new T.CylinderGeometry(r*.96,r,h,n),c,x,y,z);}
 rock(x,y,z,r,sx,sy,sz,c){
  const g=new T.IcosahedronGeometry(r,0);g.scale(sx,sy,sz);this.add(g,c,x,y,z,0,.4+x*2);
 }
 twig(x,z,len,angle,c,h=.10){
  const g=new T.CylinderGeometry(.045,.066,len,7);
  const dir=new T.Vector3(Math.cos(angle),0,Math.sin(angle));g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir));
  this.add(g,c,x,h,z);
 }
 finish(){
  const g=mergeGeometries(this.parts);for(const p of this.parts)p.dispose();
  g.computeBoundingSphere();return g;
 }
}
function trailStones(b,s){
 // Two or three ground-level stepping stones off the main lane, each
 // following its own terrain height, guide the eye to the shoulder.
 const dx=s.approach[0]-s.x,dz=s.approach[1]-s.z,d=Math.hypot(dx,dz),ux=dx/d,uz=dz/d;
 for(let i=0;i<3;i++){
  const t=.38+i*.22,shift=(i%2===0?.06:-.08);
  b.rock(dx*t-uz*shift,.015,dz*t+ux*shift,.27,1,.18,.70,stone[i]);
 }
}
function smallLeaves(b,x,z,n,seed){
 for(let i=0;i<n;i++){
  const a=i*2.391+seed,rad=.18+(.12*(i%4));
  b.rock(x+Math.cos(a)*rad,.035+(i%2)*.028,z+Math.sin(a)*rad,.14,.90,.22,.62,leaf[i%3]);
 }
}
function medallion(b,x,z,green=false){
 b.disk(x,.105,z,.26,.045,green?'#6b9275':'#957346',12);
 b.disk(x,.132,z,.215,.016,green?'#d6ce8c':'#cda45e',12);
 b.box(x,.148,z,.31,.018,.047,'#665638',Math.PI/4);
 b.box(x,.149,z,.31,.018,.047,'#665638',-Math.PI/4);
}
function north(b,done){
 // Ancient inscription slab with raised copper rose. Its chipped stones sit
 // below ankle height; the target remains traversable in either state.
 b.box(0,.065,0,1.46,.13,1.06,'#9e9987',.14);
 for(let i=0;i<7;i++){const a=i*TAU/7;b.rock(Math.cos(a)*.78,.04,Math.sin(a)*.57,.18,.8,.45,1,stone[i%3]);}
 if(done){
  b.disk(0,.14,0,.36,.032,'#514d44',12);
  b.disk(0,.162,0,.30,.027,'#bda15b',12);
  for(let i=0;i<8;i++)b.box(Math.sin(i*TAU/8)*.20,.186,Math.cos(i*TAU/8)*.20,i%2?.10:.15,.022,.035,'#725d38',i*TAU/8);
  b.rock(0,.192,0,.08,1,.34,1,'#6ca3a2');
 }else{
  for(let i=0;i<10;i++){
   const a=i*2.399,r=.12+.115*(i%4);
   b.rock(Math.cos(a)*r,.14,Math.sin(a)*r,.20,1,.33,.72,leaf[i%3]);
  }
  smallLeaves(b,-.62,.18,9,1);
 }
}
function west(b,done){
 // A neglected working rest spot; the player puts loose branches into a
 // low compact bundle, not into the middle of the road.
 const n=done?8:14;
 for(let i=0;i<n;i++){
  const x=done?.52+(i%3)*.15:Math.sin(i*2.17)*.78;
  const z=done?-.43+Math.floor(i/3)*.16:Math.cos(i*1.87)*.52;
  b.twig(x,z,done?.8+(i%2)*.08:.34+(i%5)*.12,done?.11:Math.sin(i)*2,wood[i%3],done?.08+(i%2)*.035:.08);
 }
 if(done){medallion(b,-.39,.08,true);for(let i=0;i<4;i++)b.rock(-.45+i*.21,.022,.50,.15,1,.23,.86,stone[i%3]);}
 else{smallLeaves(b,0,.05,13,.2);smallLeaves(b,.57,-.22,11,.8);}
}
function east(b,done){
 // Leather mail satchel lying on boards, water-stained papers and wax.
 // The completed state leaves a tied marker and an empty folded pouch.
 b.box(.02,.043,0,1.02,.075,.74,'#92754f',-.17);
 for(let i=0;i<4;i++)b.box(-.33+i*.22,.089,0,.19,.025,.72,wood[i%3],-.17);
 if(done){
  b.box(.20,.112,-.07,.48,.045,.39,'#5b4230',.12);
  b.box(.20,.145,-.07,.09,.020,.39,'#b79558',.12);
  medallion(b,-.34,.05,true);
  return;
 }
 b.box(.05,.145,0,.60,.16,.40,'#90633e',.12);
 b.box(.05,.231,.03,.61,.038,.32,'#775034',.12);
 b.box(.03,.254,0,.085,.030,.38,'#bf9b58',.12);
 b.box(.04,.276,.085,.13,.032,.065,'#c5af79',.12);
 for(let i=0;i<5;i++){
  b.box(-.46+i*.14,.102,.33+Math.sin(i)*.12,.19,.016,.125,i%2?'#d2bf9a':'#baaf8e',i*.7);
  b.disk(-.46+i*.14,.116,.33+Math.sin(i)*.12,.025,.012,'#914735',8);
 }
}
function makeState(s,done,material){
 const b=new Batch(s);trailStones(b,s);
 if(s.id==='carvoeiros')west(b,done);
 else if(s.id==='marco-vigia')north(b,done);
 else east(b,done);
 const m=new T.Mesh(b.finish(),material);m.name=s.id+(done?' • recuperado':' • por recuperar');
 m.position.set(s.x,0,s.z);m.castShadow=false;m.receiveShadow=true;return m;
}
// Flat painted/brass ring and directional lozenge floating above debris as
// a diegetic quest indicator; gold means work available, green completed.
function signal(s,done,material){
 const b=new Batch(s);const ring=new T.TorusGeometry(.47,.027,5,20);ring.rotateX(-Math.PI/2);
 b.add(ring,done?'#79b79b':'#d6b25e',0,.33,0);
 const d=new T.OctahedronGeometry(.115,0);d.scale(.85,1.25,.85);
 b.add(d,done?'#79b79b':'#d6b25e',0,.64,0);
 const m=new T.Mesh(b.finish(),material);m.name=s.id+' • sinal';m.position.set(s.x,0,s.z);return m;
}
export function buildCityTrailWorks(room){
 const root=new T.Group();root.name='Trilhas · trabalhos recuperáveis';room.add(root);
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
 const markerMaterial=new T.MeshBasicMaterial({vertexColors:true});
 const entries=CITY_TRAIL_SITES.map(s=>{
  const old=makeState(s,false,material),restored=makeState(s,true,material),pending=signal(s,false,markerMaterial),complete=signal(s,true,markerMaterial);
  const meshes=[old,restored,pending,complete];root.add(...meshes);for(const m of meshes)m.visible=false;
  return {s,old,restored,pending,complete,meshes};
 });
 let previous=null,px=Infinity,pz=Infinity;
 function update(x,z,wallet){
  const receipt=CITY_TRAIL_SITES.map(s=>Number(trailCompleted(wallet,s.id))).join('');
  // Completion must swap the visuals immediately even without movement.
  if(receipt===previous&&Math.hypot(x-px,z-pz)<.5)return;
  previous=receipt;px=x;pz=z;
  for(const e of entries){const done=trailCompleted(wallet,e.s.id),d=Math.hypot(x-e.s.x,z-e.s.z);
   e.old.visible=!done&&d<34;e.restored.visible=done&&d<34;
   e.pending.visible=!done&&d<28;e.complete.visible=done&&d<22;
  }
 }
 return {root,entries,update,dispose(){root.removeFromParent();for(const e of entries)for(const m of e.meshes)m.geometry.dispose();material.dispose();markerMaterial.dispose();}};
}
