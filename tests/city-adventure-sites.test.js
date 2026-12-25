import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Box3} from 'three';
import {CITY_ADVENTURE_SITES,CITY_ADVENTURE_BY_ID,cityAdventureBlocked,cityAdventureReserve} from '../src/world/CityAdventureSites.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../src/world/CityRoads.js';
import {CITY_UNIT,cityGround,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {buildCityAdventure} from '../src/render/three/CityAdventureScene.js';

test('ten room IDs have walkable entry points, returns and connected road approaches',()=>{
 assert.deepEqual(CITY_ADVENTURE_SITES.map(s=>s.id),['eco','teia','atalho-oeste','atalho-leste','tres-brasas','meteor','mina-ambar','abbey','cistern','estelas']);
 for(const s of CITY_ADVENTURE_SITES){
  assert.equal(CITY_ADVENTURE_BY_ID[s.id],s);assert.equal(cityAdventureBlocked(s.mx,s.mz),s.kind!=='fissure');
  for(const [x,z] of [[s.x,s.z],[s.returnX,s.returnZ]]){
   assert.ok(Number.isFinite(x)&&Number.isFinite(z));assert.equal(cityAdventureBlocked(x,z),false);
   assert.notEqual(cityWalkHeight({x:x*CITY_UNIT,y:z*CITY_UNIT,h:cityGround(x,z)+.055},x,z),null,s.id);
  }
  assert.ok(cityRoadDistance(s.x,s.z)<=0,s.id);const approach=CITY_ROAD_LINES.find(r=>r.id===s.road);assert.ok(approach,s.id);
  const start=approach.points[0];let actor={x:start[0]*CITY_UNIT,y:start[1]*CITY_UNIT,h:cityGround(...start)+.055};
  for(const [x,z] of approach.points)actor=moveInCity(actor,x*CITY_UNIT-actor.x,z*CITY_UNIT-actor.y);
  assert.ok(Math.hypot(actor.x/CITY_UNIT-s.x,actor.y/CITY_UNIT-s.z)<.08,s.id);
 }
});
test('entrance models are real, conserved in scale, and bounded static geometry',()=>{
 const parent=new Group(),built=buildCityAdventure(parent);assert.equal(built.root.children.length,10);
 let total=0;
 for(let i=0;i<CITY_ADVENTURE_SITES.length;i++){
  const s=CITY_ADVENTURE_SITES[i],m=built.root.children[i],box=new Box3().setFromObject(m);
  assert.equal(m.position.x,s.mx);assert.equal(m.position.z,s.mz);assert.equal(m.rotation.y,s.yaw);
  assert.ok(box.max.y-box.min.y>=2,s.id);
  if(s.id==='tres-brasas')assert.ok(box.max.y-box.min.y>=6,'dragon portal remains full-size');
  if(s.kind!=='fissure')for(const x of [box.min.x,box.max.x])for(const z of [box.min.z,box.max.z])assert.ok(cityAdventureReserve(x,z,.3),s.id);
  m.traverse(o=>{if(!o.isMesh)return;assert.equal(o.castShadow,false);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));total+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
 }
 assert.ok(total<17000,total);built.dispose();assert.equal(parent.children.length,0);
});
