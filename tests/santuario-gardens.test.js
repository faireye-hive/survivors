import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {gardenPlants,safeGardenPoint,buildSantuarioGardens} from '../src/render/three/SantuarioGardens.js';
import {CITY_LOTS,cityGround} from '../src/world/SantuarioCity.js';
test('border flowers are deterministic, grounded and keep lot approaches free',()=>{
 const plants=gardenPlants();assert.ok(plants.length>=250&&plants.length<=768);
 assert.deepEqual(plants,gardenPlants());
 for(const p of plants){
  assert.ok(safeGardenPoint(p.x,p.z));
  assert.equal(p.y,cityGround(p.x,p.z)+.025);assert.ok(p.height<.44);
  for(const l of CITY_LOTS)assert.ok(Math.abs(p.x-l.doorX)>=1.35||Math.abs(p.z-l.doorZ)>=4.5);
 }
 assert.equal(safeGardenPoint(0,0),false);
});
test('garden mesh batches toggle by distance and release only owned assets',()=>{
 const room=new Group(),system=buildSantuarioGardens(room);
 assert.ok(room.children.length<=20);system.update(0,0);
 assert.ok(room.children.some(m=>m.visible));
 system.update(900,900);assert.ok(room.children.every(m=>!m.visible));
 system.dispose();assert.equal(room.children.length,0);
});
