import test from 'node:test';
import assert from 'node:assert/strict';
import {createCinderWorld} from '../src/render/three/assets/CinderWorld.js';
import {CINDER_LAND,CINDER_POINTS,CINDER_START,cinderHeight,moveInCinder} from '../src/world/Cinder.js';

test('remaster de Cinza usa orçamento fixo de malhas e toda a geometria é finita',()=>{
  const world=createCinderWorld();
  let meshes=0,triangles=0;
  world.traverse(o=>{
    if(!o.geometry)return;
    meshes++;
    const p=o.geometry.getAttribute('position');
    assert.ok(p.array.every(Number.isFinite));
    triangles+=(o.geometry.index?.count??p.count)/3;
  });
  // Keep the previous draw-call budget, even with detailed masonry and roof.
  assert.equal(meshes,33);
  assert.ok(triangles<100000,triangles);
});

test('a ornamentação conserva as passarelas e o acesso aos cinco marcos',()=>{
  const start=[CINDER_START.x,CINDER_START.z];
  const routes={
    lift:[[6.8,62.2]],plaza:[[0,-1.3],[-2.1,-1.3]],
    dock:[[0,7.8],[-50.8,7.8]],garden:[[0,-11.85],[49.4,-11.85]],
    archive:[[0,-56.6]]
  };
  assert.equal(CINDER_LAND.length,9);
  for(const target of CINDER_POINTS){
    let actor={x:start[0]*50,y:start[1]*50};
    for(const [x,z] of routes[target.id]){
      const q=moveInCinder(actor,x*50-actor.x,z*50-actor.y);
      assert.ok(!q.lava, target.id);
      assert.ok(Math.hypot(q.x-x*50,q.y-z*50)<.1,target.id);
      actor=q;
      assert.ok(cinderHeight(x,z)!==null,target.id);
    }
  }
});
