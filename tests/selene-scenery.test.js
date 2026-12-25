import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanetScenery} from '../src/render/three/assets/CelestialPlanets.js';
import {SELENE_LANDMARKS} from '../src/world/SeleneLandmarks.js';
import {EXPEDITIONS,planetHeight,planetSolid} from '../src/world/PlanetExpeditions.js';

test('Selene relief paving avoids dust hazard and is not an invisible barrier',()=>{
  const {room}=createPlanetScenery('selene'),rift=EXPEDITIONS.selene.rifts[0];
  const paving=room.getObjectByName('Selene · lajes desgastadas');
  assert.ok(paving?.isMesh);
  const v=paving.geometry.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i),height=v.getY(i)-planetHeight('selene',x,z);
    assert.ok(height>.025&&height<.09);
    assert.ok(Math.hypot(x-rift.x,z-rift.z)>rift.r);
  }
  assert.ok(!planetSolid('selene',0,8));
  // Routes to puzzle fixtures and the dust-ring detour remain open.
  for(const [x,z] of [[-8,0],[-10,-1.3],[8,1],[10,-5.3],[8,-10],[3,-15],[0,-15.3],[4,-13],[4,2]])assert.ok(!planetSolid('selene',x,z),[x,z]);
});

test('new lunar landmarks are physical and only present on Selene; art is bounded and deterministic',()=>{
  for(const p of SELENE_LANDMARKS){
    assert.ok(planetSolid('selene',p.x,p.z));
    assert.ok(!planetSolid('selene',p.x+p.r+.1,p.z));
    for(const q of EXPEDITIONS.selene.sites)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>p.r+2.35);
  }
  const a=createPlanetScenery('selene').room,b=createPlanetScenery('selene').room;
  const details=a.children.filter(o=>o.name.startsWith('Selene · ')&&o.isMesh);
  assert.ok(details.length<20);
  let tris=0;for(const o of details){
    tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
    const other=b.getObjectByName(o.name);
    assert.deepEqual(o.geometry.attributes.position.array,other.geometry.attributes.position.array);
    if(o.isInstancedMesh)assert.deepEqual(o.instanceMatrix.array,other.instanceMatrix.array);
  }
  assert.ok(tris<10000,tris);
  for(const id of ['nimbo','ambar'])assert.ok(!createPlanetScenery(id).room.getObjectByName('Selene · lajes desgastadas'));
});
