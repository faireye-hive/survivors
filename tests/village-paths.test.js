import test from 'node:test';
import assert from 'node:assert/strict';
import { createVillageScenery, villagePathCoverage } from '../src/render/three/VillageScenery.js';
import { villageElevation } from '../src/world/VillageElevation.js';

test('irregular cobbles conform per vertex to the sloping ground, with upward faces',()=>{
  const scenery=createVillageScenery();
  try{
    const ground=scenery.getObjectByName('Village ground');
    const {position,normal}=ground.geometry.attributes;
    let low=0,high=0;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const lift=y-villageElevation(x,z);
      assert.ok(lift>=.0269&&lift<=.0621,`unexpected clearance ${lift} at ${x}, ${z}`);
      assert.ok(normal.getY(i)>0,`flipped ground face at ${x}, ${z}`);
      if(y<.10)low++;
      if(y>1.55)high++;
    }
    assert.ok(low>1000,'the plaza has paved ground');
    assert.ok(high>100,'the approach has cobbles at lookout elevation');
    assert.ok(position.count/3<6400,'paths do not need box side walls');
  }finally{
    scenery.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
});

test('the warm shoulder reaches the workshop, plaza, both gates, Prado and the Mirante ramp',()=>{
  for(const [x,z] of [[-6.58,-1.80],[0,0],[1.5,7.55],[11,.10],[17.7,.12],[14.17,3.35],[12.65,-2.8],[11.49,-7.35],[9.65,-7.60],[7.60,-9.35],[6.15,-7.18],[-12.5,.62],[-14.25,.52]])
    assert.ok(villagePathCoverage(x,z)>.8,`missing dirt shoulder at ${x}, ${z}`);
  assert.equal(villagePathCoverage(-7.15,4.74),0,'the farm terrace is not paved over');
  assert.equal(villagePathCoverage(24,22),0,'the approach does not extend to distant woods');
});
