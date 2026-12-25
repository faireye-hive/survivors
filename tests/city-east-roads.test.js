import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {EAST_ROADS,EAST_DISCOVERY,EAST_ROAD_SOLIDS,eastRoadBlocked,eastRoadReserve} from '../src/world/CityEastRoads.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../src/world/CityRoads.js';
import {CITY_ID,CITY_BOUNDS,cityRoom,cityGround,cityRiverX,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS,CITY_FAUNA_ANIMALS} from '../src/world/CityFauna.js';
import {buildCityEastRoads} from '../src/render/three/CityEastRoadScene.js';

const east=CITY_ROAD_LINES.filter(r=>EAST_ROADS.some(e=>r.id===e.id));
const go=(a,x,z)=>{
 const q=moveInCity(a,x*50-a.x,z*50-a.y);
 assert.ok(Math.hypot(q.x-x*50,q.y-z*50)<.05,[x,z,q.x/50,q.y/50]);
 return q;
};
test('leste: circuito completo e trilha meridional têm largura, inclinação e conexão reais',()=>{
 let a={...cityRoom({yaw:0},{home:true}).actor},length=0;
 for(const [x,z] of [[0,0],[48,0],[61,0],[79,0],[85,0]])a=go(a,x,z);
 for(const r of east.slice(0,2)){
  let len=0;
  for(let i=0;i<r.points.length;i++){
   const [x,z]=r.points[i],p=r.points[Math.max(0,i-1)],q=r.points[Math.min(r.points.length-1,i+1)],dx=q[0]-p[0],dz=q[1]-p[1],d=Math.hypot(dx,dz);
   for(const f of [-.5,-.25,0,.25,.5]){
    const px=x-dz/d*r.width*f,pz=z+dx/d*r.width*f;
    assert.ok(px>CITY_BOUNDS.left&&px<CITY_BOUNDS.right&&pz>CITY_BOUNDS.top&&pz<CITY_BOUNDS.bottom);
    assert.ok(Math.abs(px-cityRiverX(pz))>9);
    assert.notEqual(cityWalkHeight({x:px*50,y:pz*50,h:cityGround(px,pz)+.055},px,pz),null,[r.id,px,pz]);
   }
   assert.ok(eastRoadReserve(x,z));
   if(i){const v=Math.hypot(x-p[0],z-p[1]);len+=v;assert.ok(Math.abs(cityGround(x,z)-cityGround(...p))/v<.34);}
   a=go(a,x,z);
  }
  length+=len;assert.ok(len>60,len);
  if(r.id==='east-river')assert.ok(Math.hypot(a.x/50-EAST_DISCOVERY.x,a.y/50-EAST_DISCOVERY.z)<.01);
 }
 assert.ok(length>150,length);
 // Return from the farol, then follow the actual Cistern road to the new branch.
 for(const [x,z] of [[101,-5],[99,-3],[96,-1],[92,-.6],[94,8],[95,16]])a=go(a,x,z);
 const south=east[2];let len=0;
 for(let i=0;i<south.points.length;i++){
  const [x,z]=south.points[i],p=south.points[Math.max(0,i-1)],q=south.points[Math.min(south.points.length-1,i+1)],dx=q[0]-p[0],dz=q[1]-p[1],d=Math.hypot(dx,dz);
  for(const f of [-.5,-.25,0,.25,.5]){
   const px=x-dz/d*south.width*f,pz=z+dx/d*south.width*f;
   assert.notEqual(cityWalkHeight({x:px*50,y:pz*50,h:cityGround(px,pz)+.055},px,pz),null,[px,pz]);
  }
  if(i)len+=Math.hypot(x-p[0],z-p[1]);
  a=go(a,x,z);
 }
 assert.ok(len>60,len);
 for(const [x,z] of [...south.points].reverse())a=go(a,x,z);
 assert.ok(Math.hypot(a.x/50-95,a.y/50-16)<.02);
});
test('leste: marcos e colunas têm colisões físicas fora da faixa de caminhada',()=>{
 for(const p of EAST_ROAD_SOLIDS){
  assert.ok(eastRoadBlocked(p.x,p.z));
  assert.equal(cityWalkHeight({x:p.x*50,y:p.z*50,h:cityGround(p.x,p.z)+.055},p.x,p.z),null);
  assert.ok(cityRoadDistance(p.x,p.z)>.28+Math.min(p.w,p.d)/2,[p.x,p.z]);
 }
 assert.equal(CITY_FAUNA_ANIMALS.length,39);
 for(const h of CITY_FAUNA_HABITATS)for(const a of h.animals){
  for(const [x,z] of a.path)assert.ok(!eastRoadBlocked(x,z,.25),a.id);
 }
});
test('leste: cenografia agrupada em lotes estáticos, geometria finita e descarte seguro',()=>{
 const room=new Group(),built=buildCityEastRoads(room);
 let meshes=0,triangles=0;
 built.root.traverse(o=>{
  if(!o.isMesh)return;
  meshes++;const pos=o.geometry.getAttribute('position');assert.ok(pos.array.every(Number.isFinite));assert.equal(o.castShadow,false);assert.ok(o.frustumCulled);
  triangles+=(o.geometry.index?.count??pos.count)/3;
 });
 assert.ok(meshes>6&&meshes<35,meshes);assert.ok(triangles<30000,triangles);
 built.dispose();assert.equal(room.children.length,0);
});
