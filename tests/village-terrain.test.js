import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {createVillageTerrain} from '../src/render/three/VillageTerrain.js';
import {villageElevation,MIRANTE_PATH} from '../src/world/VillageElevation.js';

const inspect=group=>group.children.flatMap(mesh=>[mesh.geometry.attributes.position.array,mesh.geometry.attributes.color.array]);
const clear=group=>group.children.forEach(({geometry,material})=>{geometry.dispose();material.dispose();});
test('terrain is deterministic and stays within two batched surfaces',()=>{
  const a=createVillageTerrain(),b=createVillageTerrain();
  assert.equal(a.children.length,2);
  const [floor,details]=a.children;
  assert.ok(floor.geometry.index.count/3<44000);
  assert.ok(details.geometry.attributes.position.count/3<2000);
  const box=floor.geometry.boundingBox;
  assert.deepEqual([box.min.x,box.max.x,box.min.z,box.max.z],[-28,32,-24,30]);
  assert.ok(box.min.y<-.035&&box.max.y>2);
  assert.ok(a.children.every(m=>m.userData.ownGeometry&&m.userData.ownMaterial));
  for(const arr of inspect(a))assert.ok(arr.every(Number.isFinite));
  assert.deepEqual(inspect(a),inspect(b));clear(a);clear(b);
});
test('rendered ground matches feet at the plot terrace and on the Mirante ramp',()=>{
  const group=createVillageTerrain(),floor=group.children[0];
  const ray=new Raycaster(),down=new Vector3(0,-1,0);floor.updateMatrixWorld(true);
  const height=(x,z)=>{
    ray.set(new Vector3(x,6,z),down);
    return ray.intersectObject(floor,false)[0]?.point.y??NaN;
  };
  for(const [x,z] of [[-2.7,10.96],[9.9,21.8],[14.1,3.6],[0,0],[7,-9.36]]){
    assert.ok(Math.abs(height(x,z)-villageElevation(x,z))<.034,[x,z,height(x,z)]);
  }
  for(let i=1;i<MIRANTE_PATH.length;i++){
    const [a,b]=MIRANTE_PATH[i-1],[c,d]=MIRANTE_PATH[i];
    for(let t=0;t<=1;t+=.125){
      const x=a+t*(c-a),z=b+t*(d-b),difference=height(x,z)-villageElevation(x,z);
      assert.ok(difference>=-.043&&difference<=.026,[x,z,difference]);
    }
  }
  clear(group);
});
