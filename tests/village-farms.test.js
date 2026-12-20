import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createVillageFarms,villageCropStage} from '../src/render/three/VillageFarms.js';

test('o plantio distingue canteiro vazio, broto, madura e terreno fechado',()=>{
  const state={cropId:'wheat',durationMs:1000,readyAt:2000};
  assert.equal(villageCropStage({locked:true,...state},1900),'locked');
  assert.equal(villageCropStage({locked:false},1900),'empty');
  assert.equal(villageCropStage(state,1100),'sprout');
  assert.equal(villageCropStage(state,1600),'wheat-growing');
  assert.equal(villageCropStage(state,2000),'wheat-ripe');
  assert.equal(villageCropStage({...state,cropId:'carrot',ready:true},1500),'carrot-ripe');
});
test('lavoura em escala do mundo reutiliza malhas e libera recursos',()=>{
  const farms=createVillageFarms();
  const now=60000;
  const farm={now,upgrades:[],plots:[
    {id:'plot-1',cropId:'wheat',readyAt:now,ready:true},
    {id:'plot-2',cropId:'wheat',readyAt:now,ready:true},
    {id:'plot-5',locked:true}]};
  const anchors={
    'plot-1':{x:110,y:-33,width:3,elevation:.025},
    'plot-2':{x:285,y:-33},
    'plot-5':{x:650,y:750}};
  farms.update(farm,anchors);
  const [first,second,locked]=farms.group.children;
  assert.equal(farms.group.children.length,3);
  assert.deepEqual(first.position.toArray(),[2.2,.025,-.66]);
  assert.equal(first.scale.x,3/2.75);
  assert.strictEqual(first.geometry,second.geometry);
  assert.notStrictEqual(first.geometry,locked.geometry);
  const gold=first.geometry,bounds=new THREE.Box3().setFromObject(first);
  assert.ok(bounds.max.y>.55);
  assert.ok(gold.getAttribute('position').count<12500);
  assert.ok(gold.getAttribute('color').array.every(Number.isFinite));
  farms.update({...farm,upgrades:[{id:'irrigation',owned:true}]},anchors);
  assert.notStrictEqual(first.geometry,gold);
  assert.strictEqual(farms.group.children[0],first);
  assert.strictEqual(locked.geometry,farms.group.children[2].geometry);
  farms.update({...farm,plots:[{id:'plot-1',ready:true,cropId:'carrot',readyAt:now}]},anchors);
  assert.equal(farms.group.children.length,1);
  assert.equal(first.userData.stage,'carrot-ripe');
  let disposed=0;
  gold.addEventListener('dispose',()=>disposed++);
  farms.dispose();
  assert.equal(farms.group.children.length,0);
  assert.equal(disposed,1);
});
