import {loadDragonArt} from '../src/render/three/assets/aerie/Delivery.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPLORATION_SITES,TRAP,loadDiscoveries,recordDiscovery,explorationNear,explorationBlocked,moveAtExplorationWall,tunnelExitSite} from '../src/world/Exploration.js';
import {EXPLORATION_ROOMS,explorationExitNear,explorationRoomSpawn,explorationRoomWalkable,moveInExplorationRoom} from '../src/world/ExplorationRooms.js';
import {VALLEY_PATHS} from '../src/render/three/ValleyPaths.js';
import {createExplorationLandmarks} from '../src/render/three/assets/ExplorationLandmarks.js';
import {createExplorationRoom} from '../src/render/three/assets/ExplorationRooms.js';
import {moveAtValleySurface} from '../src/world/Valley.js';
import {moveAtVillageWall} from '../src/world/Village.js';
import {moveOnVolcano} from '../src/world/Volcano.js';

const g={villageActive:true};
const world=([x,z])=>({x:x*50,y:z*50});
test('os ramais alcançam o local sem afetar estradas, portões ou rios',()=>{
  assert.equal(EXPLORATION_SITES.length,10);
  for(const {id,points} of VALLEY_PATHS){
    let p=world(points[0]);
    for(const pt of points.slice(1)){
      const next=world(pt),n=moveAtVillageWall(g,p,next.x,next.y);
      p=moveAtExplorationWall(p,moveAtValleySurface(p,moveOnVolcano(p,n,16),16),16);
      assert.ok(Math.hypot(p.x-next.x,p.y-next.y)<.19,[id,pt,p]);
    }
    const s=EXPLORATION_SITES.find(s=>s.id===id);
    if(s)assert.ok(explorationNear(p,s)&&!explorationBlocked(p.x,p.y,16));
  }
});
test('salva descobertas sem duplicar e o atalho tem duas saídas diferentes',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const found=loadDiscoveries(storage);
  assert.equal(recordDiscovery(found,'__proto__',storage),false);
  assert.ok(recordDiscovery(found,'orcs',storage));
  assert.equal(recordDiscovery(found,'orcs',storage),false);
  assert.deepEqual([...loadDiscoveries(storage)],['orcs']);
  assert.notEqual(tunnelExitSite('atalho','entry').id,tunnelExitSite('atalho','far').id);
  assert.ok(Math.hypot(tunnelExitSite('atalho','entry').x-tunnelExitSite('atalho','far').x,
    tunnelExitSite('atalho','entry').y-tunnelExitSite('atalho','far').y)>1500);
  for(const [id,room] of Object.entries(EXPLORATION_ROOMS)){
    const start=explorationRoomSpawn(id),exit=explorationExitNear(id,start);
    assert.equal(exit.id,'entry');
    const stack=[room.tiles.find(t=>t.x===exit.x&&t.z===exit.z)],seen=new Set();
    while(stack.length){
      const t=stack.pop();if(seen.has(t))continue;
      seen.add(t);
      for(const q of room.tiles)if(Math.abs(t.row-q.row)+Math.abs(t.col-q.col)===1){
        const result=moveInExplorationRoom(id,{x:t.x*50,y:t.z*50},(q.x-t.x)*50,(q.z-t.z)*50,16);
        if(Math.hypot(result.x-q.x*50,result.y-q.z*50)<.01)stack.push(q);
      }
    }
    const reachable=room.tiles.filter(t=>explorationRoomWalkable(id,t.x*50,t.z*50,16));
    assert.equal(seen.size,reachable.length,id);
  }
});
test('a zona do selo é pequena e as malhas das descobertas são finitas',async()=>{
  await loadDragonArt();
  assert.ok(TRAP.r<TRAP.range);
  const scenes=[createExplorationLandmarks(),...Object.keys(EXPLORATION_ROOMS).map(createExplorationRoom)];
  for(const scene of scenes){
    let meshes=0;
    scene.traverse(n=>{
      if(!n.isMesh)return;
      meshes++;
      assert.ok(n.geometry.attributes.position.array.every(Number.isFinite),n.name);
    });
    assert.ok(meshes>0&&meshes<30);
  }
});
