import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPLORATION_BY_ID,moveAtExplorationWall} from '../src/world/Exploration.js';
import {
  ORC_UNIT,ORC_VILLAGE,ORC_ANCHORS,ORC_STRUCTURES,ORC_TRAILS,ORC_OBSTACLES,
  moveAtOrcVillage,orcVillageBlocked,orcVillageReserved,orcVillageDetailReserved,routeInOrcVillage
} from '../src/world/OrcVillage.js';
import {createOrcVillageScenery} from '../src/render/three/OrcVillageScenery.js';

const u=ORC_UNIT,world=({x,z})=>({x:x*u,y:z*u});
function assertWalkable(path){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.18);
    let from=world(a);
    for(let j=1;j<=n;j++){
      const t=j/n,next=world({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
      const old=moveAtExplorationWall(from,next,16),now=moveAtOrcVillage(from,old,16);
      assert.ok(Math.hypot(now.x-next.x,now.y-next.y)<1e-6,[a,b,j,n].map(x=>JSON.stringify(x)).join(' '));
      from=now;
    }
  }
}
test('old orc landmark remains reachable, with a distinct road into the hamlet',()=>{
  const site=EXPLORATION_BY_ID.orcs;
  assert.deepEqual({x:site.mx,z:site.mz},ORC_VILLAGE.marker);
  assert.ok(orcVillageReserved(59,2.7));
  assert.equal(orcVillageReserved(0,0),false);
  assert.equal(orcVillageDetailReserved(72,16.75),false);
  assert.ok(orcVillageDetailReserved(68.5,15.35));
  for(const road of ORC_TRAILS)assertWalkable(road.points);
});
test('NPC waypoints route between every job and home without clipping palisades',()=>{
  const locations=Object.values(ORC_ANCHORS);
  for(const from of locations)for(const to of locations){
    assert.ok(!orcVillageBlocked(from.x,from.z,.32));
    const path=routeInOrcVillage(from,to);
    assert.deepEqual(path.at(-1),to);
    assert.ok(path.length<10);
    assertWalkable([from,...path]);
  }
});
test('palisade and buildings block movement without closing the entry and forest exit',()=>{
  const move=(a,b)=>moveAtOrcVillage(world(a),world(b),16);
  assert.ok(move({x:63,z:10},{x:66,z:10}).x<64*u);
  assert.ok(move({x:62,z:4.5},{x:66,z:4.5}).x>64*u);
  assert.ok(move({x:75,z:18.5},{x:75,z:23}).y<20*u);
  assert.ok(move({x:77,z:18.5},{x:77,z:23}).y>20*u);
  assert.ok(move({x:68.75,z:5.46},{x:69,z:2.75}).y>4.08*u);
  for(const s of ORC_STRUCTURES)assert.ok(orcVillageBlocked(s.x,s.z));
  assert.ok(ORC_OBSTACLES.length<=14);
});
test('hamlet uses bounded static geometry without new shadow submissions',()=>{
  const scene=createOrcVillageScenery();
  let meshes=0,triangles=0;
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    if(!o.isMesh)return;
    meshes++;
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    assert.equal(o.castShadow,false);
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    if(o.userData.ownGeometry)o.geometry.dispose();
    if(o.userData.ownMaterial)o.material.dispose();
  });
  assert.ok(meshes<=7&&triangles<14000);
});
