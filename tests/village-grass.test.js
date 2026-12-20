import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Vector3} from 'three';
import {buildGrassBlades,GrassCover,grassAtTile,grassReserved} from '../src/render/three/Grass.js';
import {villageElevation} from '../src/world/VillageElevation.js';

test('blade shapes, colors and distance meshes are distinct, grounded and finite',()=>{
  const sizes=[];
  for(let i=0;i<3;i++){
    const near=buildGrassBlades(i),far=buildGrassBlades(i,true);
    assert.equal(near.attributes.position.count/3,i===1?35:40);
    assert.equal(far.attributes.position.count/3,9);
    for(const g of [near,far]){
      assert.ok(g.boundingBox.min.y>=0&&g.boundingBox.max.y<.76);
      for(const name of ['color','normal','position']){
        assert.equal(g.attributes[name].count,g.attributes.position.count);
        assert.ok(g.attributes[name].array.every(Number.isFinite));
      }
      g.dispose();
    }
    sizes.push(near.boundingBox.max.y.toFixed(3));
  }
  assert.equal(new Set(sizes).size,3);
});
test('the village scatter keeps doors, paths, buildings and planted beds clear',()=>{
  for(const [x,z] of [[0,0],[1.5,7],[11,0],[17.7,0],[-2.7,10.96],[7,-9.36],[-6.30,-5.12]])assert.equal(grassReserved(x,z),true);
  const generate=()=>{
    const near=[];
    for(let tx=-11;tx<13;tx++)for(let tz=-10;tz<10;tz++){
      const x=1.92*(tx+.5),z=1.92*(tz+.5);
      near.push(...grassAtTile(tx,tz,x,z,tx<0?'grove':'meadow',true,true));
    }
    return near;
  };
  const patches=generate();
  assert.ok(patches.length>1400);
  assert.deepEqual(patches,generate());
  assert.equal(new Set(patches.map(p=>p.type)).size,3);
  assert.ok(patches.every(p=>!grassReserved(p.x,p.z)));
});
test('local grass is anchored, capped, and does not animate with reduced motion',()=>{
  const root=new Group(),cover=new GrassCover(root);
  cover.begin(0,0,villageElevation);
  for(let tx=-21;tx<21;tx++)for(let tz=-21;tz<21;tz++)
    cover.addTile(tx,tz,tx*1.92,tz*1.92,tx<0?'grove':'meadow',true);
  cover.finish();
  assert.equal(root.children.length,6);
  const p=new Vector3(),m=new Matrix4();
  for(const mesh of root.children){
    assert.ok(mesh.count<=mesh.instanceMatrix.count);
    assert.equal(mesh.castShadow,false);
    for(let i=0;i<mesh.count;i+=41){
      mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);
      assert.ok(Math.abs(p.y-(villageElevation(p.x,p.z)-.011))<.001);
    }
  }
  cover.setWind(34,true);assert.equal(cover.motion.value,0);
  cover.setWind(35,false);assert.equal(cover.wind.value,35);assert.equal(cover.motion.value,1);
  cover.destroy();assert.equal(root.children.length,0);
});
