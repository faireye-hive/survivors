import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CITY_SOUTH_ROADS,SOUTH_DISCOVERY,SOUTH_SOLIDS,southRoadBlocked,southRoadReserve} from '../src/world/CitySouthRoads.js';
import {CITY_ROADS,sampleCityRoad,cityRoadWidth} from '../src/world/CityRoads.js';
import {cityGround,cityWalkHeight,moveInCity,CITY_BOUNDS,CITY_FIELDS} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS} from '../src/world/CityFauna.js';
import {buildCitySouthRoad} from '../src/render/three/CitySouthRoadScene.js';
const at=(x,z)=>({x:x*50,y:z*50,h:cityGround(x,z)+.055});
test('southern rural route links the field trail and east road with a real 80m+ loop',()=>{
 const [road,spur]=CITY_SOUTH_ROADS,km=road.knots;
 assert.ok(CITY_ROADS.includes(road)&&CITY_ROADS.includes(spur));
 assert.deepEqual(km[0],[32,79]);assert.deepEqual(km.at(-1),[58,0]);
 assert.ok(km.reduce((s,p,i)=>s+(i?Math.hypot(p[0]-km[i-1][0],p[1]-km[i-1][1]):0),0)>80);
 for(const r of [road,spur]){
  const pts=sampleCityRoad(r,.25);
  // Every full-width cross-section is clear, including the historic tunnel.
  for(let i=0;i<pts.length;i++){
   const [x,z]=pts[i],p=pts[Math.max(0,i-1)],q=pts[Math.min(pts.length-1,i+1)],dx=q[0]-p[0],dz=q[1]-p[1],d=Math.hypot(dx,dz);
   for(const f of [-.5,-.25,0,.25,.5]){const off=cityRoadWidth(r,x,z)*f,xx=x-dz/d*off,zz=z+dx/d*off;assert.notEqual(cityWalkHeight(at(xx,zz),xx,zz),null,'road edge '+xx+','+zz);}
  }
  let a=at(...pts[0]);
  for(const [x,z] of [...pts,...pts.slice().reverse()]){
   assert.ok(x>CITY_BOUNDS.left&&x<CITY_BOUNDS.right&&z>CITY_BOUNDS.top&&z<CITY_BOUNDS.bottom);
   assert.ok(!CITY_FIELDS.some(f=>Math.abs(x-f.x)<f.w/2&&Math.abs(z-f.z)<f.d/2));
   assert.ok(southRoadReserve(x,z));
   const b=moveInCity(a,x*50-a.x,z*50-a.y);
   assert.ok(Math.hypot(b.x-x*50,b.y-z*50)<.02,'blocked '+x+','+z);
   a=b;
  }
 }
});
test('orchard discovery lies in an open approach; solids and fauna remain valid',()=>{
 assert.equal(southRoadBlocked(SOUTH_DISCOVERY.x,SOUTH_DISCOVERY.z),false);
 for(const s of SOUTH_SOLIDS)assert.ok(southRoadBlocked(s.x,s.z));
 assert.equal(CITY_FAUNA_HABITATS.length,14);
 assert.equal(CITY_FAUNA_HABITATS.reduce((n,h)=>n+h.animals.length,0),39);
 for(const h of CITY_FAUNA_HABITATS)for(const a of h.animals)for(const [x,z] of a.path)assert.equal(southRoadBlocked(x,z),false);
});
test('the orchard and roadside meshes are static, finite and batched',()=>{
 const host=new T.Group(),art=buildCitySouthRoad(host),meshes=[];art.root.traverse(o=>{if(o.isMesh)meshes.push(o);});
 let tris=0;for(const m of meshes){const p=m.geometry.attributes.position;assert.ok(Array.from(p.array).every(Number.isFinite));tris+=(m.geometry.index?.count??p.count)/3;}
 assert.ok(tris>3000&&tris<18000,tris);assert.ok(meshes.length<=12,meshes.length);
 assert.equal(art.root.parent,host);art.dispose();assert.equal(host.children.length,0);
});
