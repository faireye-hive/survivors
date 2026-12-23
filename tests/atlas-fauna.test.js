import {test} from 'node:test';
import assert from 'node:assert/strict';
import {creature,animateActor,disposeModelResources} from '../src/render/three/Models.js';
test('fauna usa superfícies indexadas e limites de render sem alterar dimensões do jogo',()=>{
  for(const [type,count,budget] of [['spider',1,4200],['bat',3,3000]]){
    const a=creature(type),meshes=[];
    a.traverse(node=>{if(node.isMesh)meshes.push(node);});
    assert.equal(meshes.length,count);
    let triangles=0;
    for(const m of meshes){
      const g=m.geometry;
      assert.ok(g.index);assert.equal(g.attributes.position.count,g.attributes.color.count);
      assert.ok(Array.from(g.index.array).every(i=>i<g.attributes.position.count));
      assert.ok(Array.from(g.attributes.normal.array).every(Number.isFinite));
      triangles+=g.index.count/3;
    }
    assert.ok(triangles<=budget);
  }
});
test('aranhas compartilham a malha mas não a fase da passada; em repouso os pés não deslizam',()=>{
 const a=creature('spider'),b=creature('spider'),p=a.userData.gait,q=b.userData.gait;
 assert.equal(p.geometry,q.geometry);assert.notEqual(p.morphTargetInfluences,q.morphTargetInfluences);
 assert.equal(p.geometry.morphAttributes.position.length,3);
 const actor={id:3,vx:15,vy:7};
 animateActor(a,actor,.5);
 assert.ok(p.morphTargetInfluences.some(v=>Math.abs(v)>.01));assert.deepEqual(q.morphTargetInfluences,[0,0,0]);
 animateActor(a,actor,.55,{reducedMotion:true});assert.ok(p.morphTargetInfluences.every(v=>v===0));
 animateActor(a,{...actor,vx:0,vy:0},1.2);assert.ok(p.morphTargetInfluences.every(v=>v===0));
});
test('morcego recolhe as asas quando a rotina real indica sono; movimento reduzido é local',()=>{
 const a=creature('bat'),b=creature('bat');
 animateActor(a,{id:2,territory:{life:{activity:'sleeping'}}},.4);
 assert.ok(a.userData.wings[0].rotation.z>.8);assert.equal(Math.abs(b.userData.wings[0].rotation.z),0);
 animateActor(a,{id:2},.52,{reducedMotion:true});assert.ok(Math.abs(a.userData.wings[0].rotation.z)<=.09);
 const old=a.userData.wings[0].children[0].material;let disposed=0;
 old.addEventListener('dispose',()=>disposed++);disposeModelResources();
 assert.equal(disposed,1);
});
