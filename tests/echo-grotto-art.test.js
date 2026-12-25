import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createEchoGrotto} from '../src/render/three/assets/EchoGrotto.js';
import {EXPLORATION_ROOMS,explorationRoomWalkable,moveInExplorationRoom,explorationRoomSpawn,explorationExitNear} from '../src/world/ExplorationRooms.js';
test('Echo grotto is a bounded static art pass with cutaway roof and fixed lights',()=>{
 const g=createEchoGrotto(),meshes=[],lights=[],roofs=[];
 g.traverse(o=>{if(o.isMesh)meshes.push(o);if(o.isLight)lights.push(o);if(o.userData.explorationRoof)roofs.push(o);});
 assert.equal(lights.length,5);assert.equal(roofs.length,1);
 assert.ok(meshes.length<=15);
 let tris=0;
 for(const m of meshes){const p=m.geometry.attributes.position;assert.ok(Array.from(p.array).every(Number.isFinite));tris+=(m.geometry.index?.count??p.count)/3;}
 assert.ok(tris>2000&&tris<12000,tris);
 const b=new T.Box3().setFromObject(g);assert.ok(b.min.y>-.8&&b.max.y<5);
 const roof=new T.Box3().setFromObject(roofs[0]);assert.ok(roof.min.y>=2.2);
 const water=g.getObjectByName('Lago mineral');assert.ok(water);
 assert.ok(new T.Box3().setFromObject(water).max.y<-.39);
});
test('the retained Echo room connects spawn, lake bank, relic and exit',()=>{
 const {x,y}=explorationRoomSpawn('eco'),room=EXPLORATION_ROOMS.eco;
 let p={x,y};for(const [a,b] of [[0,6.625],[0,3.975],[2.65,3.975],[2.65,-1.325],[2.65,-6.625],[2.65,3.975],[0,3.975],[0,9.275]]){
  p=moveInExplorationRoom('eco',p,a*50-p.x,b*50-p.y);
  assert.ok(Math.hypot(p.x-a*50,p.y-b*50)<.001);
 }
 assert.ok(explorationExitNear('eco',p));assert.equal(room.water.length,3);
 for(const w of room.water)assert.equal(explorationRoomWalkable('eco',w.x*50,w.z*50),false);
});
