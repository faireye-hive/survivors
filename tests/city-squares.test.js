import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CITY_SQUARE_TERRACE as TERRA,CITY_SQUARE_BENCHES,CITY_SQUARE_PLANTERS,CITY_SQUARE_CURBS,CITY_SQUARE_POCKETS,citySquareBlocked,citySquareHeight} from '../src/world/CitySquares.js';
import {CITY_STATIONS,CITY_SEWER,CITY_CONTRACT_STOPS,CITY_STORY_WELL,CITY_SPAWN,cityGround,cityWalkHeight} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS,CITY_FAUNA_SPECIES} from '../src/world/CityFauna.js';
import {buildCitySquares} from '../src/render/three/CitySquareScene.js';

function sampleLine(a,b,fn,step=.05){
 const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step);
 for(let i=0;i<=n;i++){let x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;fn(x,z);}
}
const elevation=(x,z)=>citySquareHeight(x,z,cityGround(x,z));
function canWalk(x,z,r=.28){return !citySquareBlocked(x,z,r)&&cityWalkHeight({x:x*50,y:z*50,h:elevation(x,z)+.055},x,z)!==null;}

test('central cross-street, existing interactions and spawn stay physically clear',()=>{
 const targets=[CITY_SPAWN,CITY_SEWER,CITY_STORY_WELL,...Object.values(CITY_STATIONS),...Object.values(CITY_CONTRACT_STOPS)];
 for(const p of targets)assert.ok(canWalk(p.x,p.z),`blocked ${p.x},${p.z}`);
 for(const x of [-2.35,-1.2,0,1.2,2.35])sampleLine([x,-39],[x,39],(x,z)=>assert.ok(!citySquareBlocked(x,z),`central avenue ${x},${z}`));
 for(const z of [-2.35,0,2.35])sampleLine([-12,z],[12,z],(x,z)=>assert.ok(!citySquareBlocked(x,z),`cross street ${x},${z}`));
 // Actual standing places for market NPCs: all continue to be unblocked.
 for(const x of [-10,-9,-8,-7,-6,-5,-4])for(const z of [2,3])assert.ok(!citySquareBlocked(x,z,.35));
});

test('terrace stairs and gentle ramp are continuous playable access routes with real retaining walls',()=>{
 const t=TERRA;
 for(const z of [6.94,7.35,7.76]){
  let last=elevation(6.5,z);
  sampleLine([6.5,z],[9.8,z],(x,z)=>{
   const h=elevation(x,z);assert.ok(canWalk(x,z),`step ${x},${z}`);
   assert.ok(Math.abs(h-last)<=.121,`rise ${h-last}`);last=h;
  });
  assert.equal(last,t.y);
 }
 const s=t.stair;
 for(let i=0;i<s.count;i++)assert.ok(Math.abs(elevation(s.x0+(i+.5)*(s.x1-s.x0)/s.count,7.35)-(.20+(i+1)*.12))<1e-10);
 for(const x of [10.02,10.4,10.78]){
  let last=elevation(x,2.8);
  sampleLine([x,2.8],[x,6.0],(x,z)=>{
   const h=elevation(x,z);assert.ok(canWalk(x,z),`ramp ${x},${z}`);
   assert.ok(Math.abs(h-last)<.015);last=h;
  });
  assert.equal(last,t.y);
 }
 for(const b of CITY_SQUARE_CURBS)assert.ok(citySquareBlocked((b.x0+b.x1)/2,(b.z0+b.z1)/2,0),b.id);
 // Wall collision seals all sides of the terrace except its authored mouths.
 for(let z=t.z0;z<=t.z1;z+=.05)assert.ok(citySquareBlocked(t.x1,z),`east face ${z}`);
 for(let x=t.x0;x<=t.x1;x+=.05)assert.ok(citySquareBlocked(x,t.z1),`south face ${x}`);
 for(const [xa,xb,za,zb] of [[t.x0,t.ramp.x0,t.z0,t.z0],[t.ramp.x1,t.x1,t.z0,t.z0],[t.x0,t.x0,t.z0,t.stair.z0],[t.x0,t.x0,t.stair.z1,t.z1]])
  sampleLine([xa,za],[xb,zb],(x,z)=>assert.ok(citySquareBlocked(x,z)));
 // Clear direct path between the two access mouths on the platform.
 sampleLine([8.36,7.35],[10.25,6.06],(x,z)=>assert.ok(canWalk(x,z),`plaza ${x},${z}`));
 assert.equal(citySquareHeight(-2.6,3,.33),.33); // never change outside
});

test('all five benches and six garden planters have collision but do not touch existing fauna paths or basins',()=>{
 assert.equal(CITY_SQUARE_BENCHES.length,5);
 assert.equal(CITY_SQUARE_PLANTERS.length,6);
 for(const b of [...CITY_SQUARE_BENCHES,...CITY_SQUARE_PLANTERS])assert.ok(citySquareBlocked(b.x,b.z,0),b.id);
 for(const h of CITY_FAUNA_HABITATS){
  for(const w of h.waters)assert.ok(!citySquareBlocked(w.x,w.z,w.radius));
  for(const a of h.animals){
   const r=CITY_FAUNA_SPECIES[a.species].footprint*a.scale;
   for(const [i,p] of a.path.entries())sampleLine(p,a.path[(i+1)%a.path.length],(x,z)=>assert.ok(!citySquareBlocked(x,z,r),a.id),.1);
  }
 }
});

test('four static civic meshes are human-scaled, finite, shadow-light and disposed',()=>{
 const room=new T.Group(),art=buildCitySquares(room);
 assert.equal(art.meshes.length,1+CITY_SQUARE_POCKETS.length);
 assert.equal(art.benchCount,5);assert.equal(art.planterCount,6);
 assert.ok(art.triangles<28000);
 for(const m of art.meshes){
  assert.ok(m.isMesh);assert.equal(m.castShadow,false);
  const p=m.geometry.attributes.position;
  assert.ok([...p.array].every(Number.isFinite));
  m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;
  assert.ok(b.min.x>=-12&&b.max.x<=12);assert.ok(b.min.z>=-10&&b.max.z<=10);
 }
 art.update(0,8);assert.ok(art.meshes.every(m=>m.visible));
 art.update(100,100);assert.ok(art.meshes.every(m=>!m.visible));
 art.dispose();assert.equal(room.children.length,0);
});
