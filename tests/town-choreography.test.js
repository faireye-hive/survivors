import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Matrix4,Vector3} from 'three';
import {createTownActors} from '../src/render/three/TownActors.js';
import {riverWaterLevel,inValleyWater} from '../src/world/ValleyRiver.js';
import {surfaceElevation} from '../src/world/Volcano.js';
import {occupationPose,bucketLanding} from '../src/render/three/TownChoreography.js';

test('um ofício não dispara no trajeto, e dois tempos têm gestos próprios com opção de reduzir movimento',()=>{
  const duties=['hammer','sharpen','hunt','chop','drawWater','sweep','housekeep','sell','farm','harvest','gather','mine','sew','fletch','cook','teach','heal','drink','eat'];
  const silhouettes=new Set();
  for(const duty of duties){
    const p={duty,jobPhase:'work'};
    const a=occupationPose(p,.25,42),b=occupationPose(p,.63,42);
    assert.notDeepEqual([a.left,a.right],[b.left,b.right],duty);
    assert.deepEqual(occupationPose(p,.25,42,true),occupationPose(p,62,42,true));
    assert.equal(occupationPose({...p,moving:true},.25,42).action,'walk');
    silhouettes.add(JSON.stringify([a.left,a.right]));
  }
  assert.ok(silhouettes.size>=16);assert.equal(occupationPose({duty:'haulWood',carrying:'wood',moving:true},1,0).action,'carry');
  assert.equal(occupationPose({duty:'hammer',jobPhase:'rest'},1,0).action,'rest');
});
test('a bigorna e a pedra de amolar não andam com o ferreiro; os membros e utensílios são três lotes limitados',()=>{
  const scene=new Scene(),a=createTownActors(scene),hugo={id:'hugo',role:'smith',duty:'hammer',jobPhase:'work',dutyYaw:Math.PI,x:7.92,z:-14.81};
  a.update([hugo],1,{x:9,z:-14});const rigs=a.root.children.filter(m=>m.name.startsWith('Ofícios · ')),rod=rigs.find(m=>m.name.endsWith('cabos'));
  assert.equal(rigs.length,3);const matrix=new Matrix4();rod.getMatrixAt(0,matrix);const stump=matrix.clone();
  const pos=new Vector3().setFromMatrixPosition(stump);assert.ok(Math.abs(pos.z-(-14.81-.56))<.01);
  const oldGeo=rigs.map(m=>m.geometry);
  a.update([{...hugo,duty:'walk',moving:true,x:9,z:-11}],32,{x:9,z:-14});
  rod.getMatrixAt(0,matrix);assert.deepEqual(matrix.toArray(),stump.toArray());
  assert.deepEqual(rigs.map(m=>m.geometry),oldGeo);
  a.update(Array.from({length:35},(_,i)=>({...hugo,id:i,role:'woodworker',duty:'haulWood',carrying:'wood',moving:true,x:i/3})),2,{x:5,z:-12});
  for(const m of rigs){assert.ok(m.count<=m.instanceMatrix.count);assert.equal(m.castShadow,false);}
  a.dispose();assert.equal(scene.children.length,0);
});

test('o balde atravessa a margem e alcança a superfície sem o aguadeiro entrar no rio',()=>{
  const actor={x:29,z:3},height=surfaceElevation(actor.x,actor.z);
  assert.equal(inValleyWater(actor.x,actor.z),false);
  const o=occupationPose({duty:'drawWater',jobPhase:'work'},1.25,0);
  o.waterLevel=riverWaterLevel(actor.z)-height;const [x,y,z]=bucketLanding(o);
  assert.equal(inValleyWater(actor.x+z,actor.z-x),true);
  assert.ok(Math.abs(height+y-riverWaterLevel(actor.z)+.04)<.001);
  assert.equal(occupationPose({duty:'hunt',preyVisible:false},2,0).action,'inspect');
});
