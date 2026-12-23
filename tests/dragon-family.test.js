import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createDragonFamilyMember,animateDragonFamilyMember,disposeDragonFamilyMember,disposeDragonFamilyResources} from '../src/render/three/assets/DragonFamily.js';

test('adult and young: unit nose-to-tail length, grounded feet, complete bind weights, one mesh per animal',()=>{
  for(const [juvenile,budget] of [[false,25000],[true,15500]]){
    const dragon=createDragonFamilyMember(T,{juvenile}),{mesh,bones}=dragon.userData.dragonFamily;
    let count=0;dragon.traverse(o=>{if(o.isMesh)count++;});assert.equal(count,1);assert.equal(mesh.isSkinnedMesh,true);assert.equal(Object.keys(bones).length,18);
    const g=mesh.geometry,p=g.getAttribute('position'),ix=g.getAttribute('skinIndex'),wt=g.getAttribute('skinWeight'),box=g.boundingBox;
    assert.ok(Math.abs((box.max.z-box.min.z)-1)<.001);assert.ok(box.min.y>=-.004 && box.min.y<.02);assert.ok(box.max.z>0);
    assert.ok(g.index.count/3<budget);assert.ok(Math.max(...g.index.array)<p.count);
    assert.equal(g.attributes.color.count,p.count);assert.ok([...g.attributes.normal.array].every(Number.isFinite));
    for(let i=0;i<p.count;i++){assert.ok(ix.getX(i)<18 && ix.getY(i)<18);assert.ok(Math.abs(wt.getX(i)+wt.getY(i)-1)<1e-6);}
    const v=new T.Vector3(),r=new T.Vector3();mesh.updateMatrixWorld(true);mesh.skeleton.update();
    for(let i=0;i<p.count;i+=23)assert.ok(mesh.applyBoneTransform(i,v.fromBufferAttribute(p,i)).distanceTo(r.fromBufferAttribute(p,i))<1e-5);
    disposeDragonFamilyMember(dragon);
  }
});

test('new juveniles share vertex resources without sharing pose; pose is reversible',()=>{
  const a=createDragonFamilyMember(T,{juvenile:true}),b=createDragonFamilyMember(T,{juvenile:true}),p=a.userData.dragonFamily,q=b.userData.dragonFamily;
  assert.equal(p.mesh.geometry,q.mesh.geometry);assert.equal(p.mesh.material,q.mesh.material);assert.notEqual(p.mesh.skeleton,q.mesh.skeleton);
  animateDragonFamilyMember(a,{time:1,mode:'flight'});assert.notEqual(p.bones.wingD.rotation.z,q.bones.wingD.rotation.z);
  animateDragonFamilyMember(a,{time:2,mode:'warn'});assert.ok(p.bones.jaw.rotation.x>.2);
  animateDragonFamilyMember(a,{time:2,mode:'sleep'});assert.ok(p.bones.neck.rotation.x>.4);
  for(const x of [a,b])animateDragonFamilyMember(x,{time:1.5,mode:'idle'});
  for(const key of Object.keys(p.bones))assert.deepEqual(p.bones[key].quaternion.toArray(),q.bones[key].quaternion.toArray());
  for(const x of [a,b])disposeDragonFamilyMember(x);assert.equal(a.children.length,0);
});

test('young is a different sculpt, not a scaled adult; release leaves the other meshes usable',()=>{
  const a=createDragonFamilyMember(T),b=createDragonFamilyMember(T,{juvenile:true});
  const ga=a.userData.dragonFamily.mesh.geometry,gb=b.userData.dragonFamily.mesh.geometry;
  assert.notEqual(ga,gb);assert.ok(gb.index.count<ga.index.count);
  const adultW=ga.boundingBox.max.x-ga.boundingBox.min.x,youngW=gb.boundingBox.max.x-gb.boundingBox.min.x;assert.ok(youngW<adultW);
  let gpuReleases=0;ga.addEventListener('dispose',()=>gpuReleases++);disposeDragonFamilyMember(a);assert.equal(gpuReleases,0);
  animateDragonFamilyMember(b,{time:1,mode:'walk'});assert.ok(b.userData.dragonFamily.bones.foreD.rotation.x!==0);
  disposeDragonFamilyMember(b);disposeDragonFamilyResources(T);assert.equal(gpuReleases,1);
});
