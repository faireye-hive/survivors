import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {humanoid,creature,animateActor} from '../src/render/three/Models.js';
import {createFortress,createGate} from '../src/render/three/Environment.js';
import {Renderer3D} from '../src/render/three/Renderer3D.js';

function validModel(root){
  let meshes=0;
  root.updateMatrixWorld(true);
  root.traverse(node=>{
    assert.ok(node.matrixWorld.elements.every(Number.isFinite));
    if(node.isMesh){meshes++;assert.ok(node.geometry.attributes.position.count>0);}
  });
  assert.ok(meshes>0);
  const bounds=new T.Box3().setFromObject(root);
  assert.ok(!bounds.isEmpty());assert.ok(bounds.max.y>bounds.min.y);
}
test('as três formas compartilham a hierarquia e conservam pivôs próprios durante a animação',()=>{
  const heroes=['guardian','mage','ranger'].map(form=>humanoid(form));
  for(const hero of heroes){
    validModel(hero);assert.ok(hero.userData.rig);
    const rig=hero.userData.rig,before=rig.left.position.clone();
    animateActor(hero,{vx:100,vy:0,facing:0,attackPose:.13},.2);
    assert.ok(rig.left.position.equals(before));
    assert.notEqual(rig.left.rotation.x,0);assert.notEqual(rig.armR.rotation.x,0);
  }
  // The concept Guardian has a longer femur and narrower stance. Matching
  // coordinates across classes is not a rig contract; symmetric legs and
  // feet remaining grounded through the same IK solver are.
  for(const hero of heroes){
    const {rig}=hero.userData;
    assert.equal(rig.left.parent,rig.right.parent);
    assert.equal(rig.kneeL.parent,rig.left);assert.equal(rig.kneeR.parent,rig.right);
    assert.equal(rig.left.position.y,rig.right.position.y);
    assert.equal(rig.left.position.x,-rig.right.position.x);
  }
  assert.deepEqual(heroes[1].userData.rig.armR.position.toArray(),heroes[2].userData.rig.armR.position.toArray());
});
test('todas as espécies possuem geometria tridimensional e animação finita',()=>{
  for(const type of ['slime','bat','skeleton','spore','spider','wraith','colossus']){
    const model=creature(type);animateActor(model,{id:7,vx:10,vy:40,hit:.1},2);validModel(model);
    if(['slime','bat','spider','spore','wraith'].includes(type))assert.equal(model.userData.rig,undefined);
  }
});
test('fortalezas e portais materializam edifícios, locais vazios e obra em andamento',()=>{
  const label=()=>new T.Group();
  const fort=createFortress(2,{buildings:{tower:2,lumber:1,quarry:0,wall:1},workers:[{role:'guard'}],integrity:85},label);
  assert.equal(fort.position.x,72);assert.ok(fort.userData.project.fill);assert.equal(fort.userData.workers.length,1);validModel(fort);
  validModel(createGate(label,{name:'Veyra',cost:180,wood:25,stone:12}));
});
test('a fortaleza tem perímetro de pedra, portão aberto e volumes próprios para cada instalação',()=>{
  const root=createFortress(0,{buildings:{house:1,tower:1,lumber:1,quarry:1,wall:1},workers:[],integrity:100},()=>new T.Group());
  const names=[];root.traverse(node=>{if(node.name)names.push(node.name);});
  assert.equal(names.filter(name=>name==='Crenellated stone wall').length,5);
  for(const name of ['Open arched gate','Octagonal watchtower','Player shelter','Resource depot','Production workshop'])assert.ok(names.includes(name),name);
  validModel(root);
});
test('etapas de uma torre revelam fundação, fuste e ameias em sequência',()=>{
  const root=createFortress(0,{buildings:{tower:0,lumber:0,quarry:0,wall:0},project:{type:'tower',progress:3,required:10},workers:[],integrity:100},()=>new T.Group());
  const tower=root.userData.constructionAssets[0];
  tower.userData.setProgress(0);
  assert.equal(tower.children[0].visible,false);
  tower.userData.setProgress(.2);
  assert.equal(tower.children[0].visible,true);
  assert.equal(tower.children[1].visible,false);
  tower.userData.setProgress(.9);
  assert.ok(tower.children.every(stage=>stage.visible));
  validModel(root);
});
test('o abrigo revela paredes e telhado por fases próprias',()=>{
  const root=createFortress(0,{buildings:{house:0,tower:0,lumber:0,quarry:0,wall:0},project:{type:'house',progress:3,required:9},workers:[],integrity:100},()=>new T.Group());
  const house=root.userData.constructionAssets[0];
  house.userData.setProgress(.2);
  assert.equal(house.children[0].visible,true);
  assert.equal(house.children[2].visible,false);
  house.userData.setProgress(.8);
  assert.equal(house.children[2].visible,true);
  assert.equal(house.children[3].visible,true);
  assert.equal(house.children[4].visible,false);
  house.userData.setProgress(1);
  assert.ok(house.children.every(stage=>stage.visible));
  validModel(root);
});
test('sincronização remove modelos mortos e expirados sem acumular objetos na cena',()=>{
  const renderer=Object.create(Renderer3D.prototype);renderer.collections=new Map();renderer.scene=new T.Scene();
  renderer.release=root=>renderer.scene.remove(root);
  const a={hp:10},b={hp:5};
  renderer.sync('actors',[a,b],()=>humanoid(),()=>{});assert.equal(renderer.scene.children.length,2);
  a.hp=0;renderer.sync('actors',[a,b],()=>humanoid(),()=>{});assert.equal(renderer.scene.children.length,1);
  renderer.sync('actors',[],()=>humanoid(),()=>{});assert.equal(renderer.scene.children.length,0);
});
