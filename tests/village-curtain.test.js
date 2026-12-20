import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Raycaster,Vector3} from 'three';
import {humanoid} from '../src/render/three/Models.js';
import {CURTAIN_SCALE,curtainPlan,createVillageCurtain} from '../src/render/three/VillageCurtain.js';
import {moveAtVillageWall,villageFootprint} from '../src/world/Village.js';

const game=unlocked=>({villageActive:true,campaign:{fortresses:[{}],farm:{unlocked}}});
const release=g=>g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
test('masonry profile matches the playable hero scale',()=>{
  const h=new Box3().setFromObject(humanoid('guardian'),true).getSize(new Vector3()).y;
  assert.ok(h>2.15&&h<2.31);
  assert.ok(CURTAIN_SCALE.wall/h>.74&&CURTAIN_SCALE.wall/h<.84);
  assert.ok(CURTAIN_SCALE.merlon/h>.92&&CURTAIN_SCALE.merlon/h<1.01);
  assert.ok(CURTAIN_SCALE.tallPillar/h>1.16&&CURTAIN_SCALE.tallPillar/h<1.29);
  assert.ok(CURTAIN_SCALE.foot>CURTAIN_SCALE.body);
});
test('both modeled openings allow traversal at the gates, including expansions',()=>{
  for(const state of [game([]),game(['plot-5','plot-6'])]){
    const g=createVillageCurtain(state);g.updateMatrixWorld(true);
    const plan=curtainPlan(state),b=villageFootprint(state);
    const down=new Vector3(0,-1,0);
    const hit=(x,z)=>new Raycaster(new Vector3(x,9,z),down).intersectObject(g.children[0],false);
    for(const [index,gate] of plan.gates.entries()){
      const cs=Math.cos(gate.turn),sn=Math.sin(gate.turn);
      const forward=new Vector3(sn,0,cs);
      for(const dx of [-.73,0,.73]){
        for(const y of [.26,1.45,2.22]){
          const origin=new Vector3(gate.x+cs*dx-sn*1.9,y,gate.z-sn*dx-cs*1.9);
          assert.equal(new Raycaster(origin,forward,0,3.8).intersectObject(g.children[0],false).length,0,
            [index,dx,y]);
        }
      }
      if(index===1){
        const overhead=hit(gate.x,gate.z);
        assert.ok(overhead.length&&overhead.every(h=>h.point.y>=CURTAIN_SCALE.gateClear));
        assert.ok(overhead.some(h=>h.point.y>=4.95));
      }
    }
    assert.ok(hit(-b.right/100,b.bottom/50).length>0);
    assert.ok(hit(b.right/50,3).length>0);
    assert.deepEqual(moveAtVillageWall(state,{x:75,y:b.bottom-6},75,b.bottom+8),{x:75,y:b.bottom+8});
    assert.deepEqual(moveAtVillageWall(state,{x:b.right-6,y:0},b.right+8,0),{x:b.right+8,y:0});
    release(g);
  }
});
test('masonry and lanterns are batched and have finite colored geometry',()=>{
  const a=createVillageCurtain(game([])),b=createVillageCurtain(game(['plot-5','plot-6']));
  for(const g of [a,b]){
    assert.equal(g.children.length,2);
    assert.ok(g.children[0].geometry.attributes.position.count/3<47500);
    for(const m of g.children){
      const p=m.geometry.attributes.position,c=m.geometry.attributes.color,n=m.geometry.attributes.normal;
      assert.equal(p.count,c.count);assert.equal(p.count,n.count);
      assert.ok(m.userData.ownGeometry&&m.userData.ownMaterial);
      assert.ok([p,c,n].every(a=>a.array.every(Number.isFinite)));
    }
    release(g);
  }
});
