import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Scene,Matrix4,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createTownActors} from '../src/render/three/TownActors.js';
import {occupationPose,walkPhase,bucketLanding,strikeTip} from '../src/render/three/TownChoreography.js';
import {npcGait} from '../src/render/three/NpcPose.js';
import {readNpcArt,npcScale} from '../src/render/three/NpcArt.js';
import {guildClerk} from '../src/world/Guild.js';
import {cityRiverX} from '../src/world/SantuarioCity.js';
const jobs=[
 ['ana','farmer','farm'],['bento','water','drawWater'],['cira','hunter','hunt'],['davi','forager','gather'],
 ['elsa','woodworker','chop'],['felix','miner','mine'],['gia','tailor','sew'],['hugo','smith','hammer'],
 ['ines','bowyer','fletch'],['joao','cook','cook'],['lia','merchant','sell'],['mara','teacher','teach'],
 ['nara','healer','heal'],['elara-guild','teacher','scribe']
];
const viewer={x:0,z:0};
const actor=([id,role,duty])=>({id,role,duty,x:3,z:2,visible:true,moving:false,jobPhase:'work',dutyYaw:0,preyVisible:true,preyPoint:{x:3,z:4}});
let artPromise;
const art=()=>artPromise??=(async()=>{
  const path=new URL('../public/models/santuario/',import.meta.url);
  const [bytes,palette]=await Promise.all([readFile(new URL('npcs.glb',path)),readFile(new URL('npcs.json',path),'utf8').then(JSON.parse)]);
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  return readNpcArt(gltf,palette);
})();
function snapshot(root){
 return root.children.filter(m=>m.count).map(m=>[m.name,m.count,Array.from(m.instanceMatrix.array.slice(0,m.count*16))]);
}
test('os 14 moradores têm gesto animado, ferramenta visível e modo reduzido estável no GLB real',async()=>{
 const data=await art();assert.equal(data.size,14);
 for(const job of jobs){
   const p=actor(job),npc=job[0]==='elara-guild'?'elara':job[0],scene=new Scene();
   const a=createTownActors(scene,{artProvider:()=>data,ground:()=>0,waterLevel:()=>-1.28,waterReach:()=>3.2});
   assert.equal(a.update([p],.12,viewer),1,npc);
   const upper=a.root.children.find(m=>m.name.endsWith('blender:'+npc+':upper'));
   assert.ok(upper?.count===1,npc);
   const before=snapshot(a.root);
   const props=before.filter(([name])=>name==='Ofícios · peças'||name==='Ofícios · cabos'||name==='Ofícios · mãos');
   assert.ok(props.length,job[0]);
   assert.equal(a.update([p],.52,viewer),1);
   assert.notDeepEqual(snapshot(a.root),before,job[0]+' pose congelada');
   a.update([p],1,viewer,true);const still=snapshot(a.root);
   a.update([p],9,viewer,true);assert.deepEqual(snapshot(a.root),still,job[0]+' modo reduzido');
   a.update([{...p,x:30}],1,viewer);
   assert.equal(upper.count,0);assert.equal(a.root.children.find(m=>m.name.endsWith('blender:'+npc+':upper_far'))?.count,1);
   a.dispose();
 }
 assert.equal(guildClerk({economy:{tick:40}}).duty,'scribe');
});
test('braços opostos compartilham a fase da passada e todos os pés têm contato também agachados',async()=>{
 const data=await art();
 for(const [id,appearance] of data){
  const rig=appearance.rig??{hipY:.644},sole=appearance.sole;
  for(let k=0;k<48;k++){
    const time=k/13,phase=walkPhase(time,37),o=occupationPose({duty:'walk',moving:true},time,37);
    const gait=npcGait(rig,sole,phase,true,{amplitude:appearance.rig ? .36 : .42});
    assert.ok((o.left[2]-.06)*gait.stride<=1e-8,id);
    for(const crouch of [0,.13,.26]){
      const g=npcGait(rig,sole,phase,true,{amplitude:.36,crouch});
      const ground=[g.stride,-g.stride].map(a=>{const t=a-crouch*2;return g.bob+rig.hipY-crouch*.45+sole.y*Math.cos(t)-(Math.sin(t)>=0?sole.zMax:sole.zMin)*Math.sin(t);});
      assert.ok(Math.abs(Math.min(...ground))<1e-8,id);
      assert.ok(ground.every(h=>h>=-1e-8),id);
    }
  }
 }
});
test('aguadeiro alcança água da cidade sem atravessar margem; alvo de golpe é compartilhado com a pose',()=>{
 const x=61,z=-7,scale=npcScale('bento'),waterLevel=-1.28,rootY=.21;
 const o=occupationPose({duty:'drawWater',jobPhase:'work'},0,0);
 o.cross=-1;o.waterLevel=(waterLevel-rootY)/scale;o.waterReach=(cityRiverX(z)-6-x)/scale;
 const p=bucketLanding(o),worldX=x+p[2]*scale,worldY=rootY+p[1]*scale;
 assert.ok(Math.abs(worldX-cityRiverX(z))<6.1);
 assert.ok(Math.abs(worldY-(waterLevel-.04*scale))<1e-8);
 for(const duty of ['chop','mine'])for(let i=0;i<20;i++){
   const pose=occupationPose({duty,jobPhase:'work'},i/24,0),tip=strikeTip(pose);
   for(let a=0;a<3;a++)assert.ok(Math.abs(pose.left[a]-(pose.right[a]+(tip[a]-pose.right[a])*.27))<1e-8);
 }
});
test('sem presa ou em deslocamento NPC não inventa trabalho; mineração tem alvo fixo',()=>{
 const c=occupationPose({duty:'hunt',preyVisible:false,jobPhase:'work'},1,0);assert.equal(c.action,'inspect');
 assert.equal(occupationPose({duty:'hammer',moving:true,jobPhase:'travel'},1,0).action,'walk');
 const scene=new Scene(),a=createTownActors(scene,{ground:()=>0,quarry:[1,2]});
 const felix={...actor(jobs[5]),x:1,z:2};a.update([felix],.3,viewer);
 const m=a.root.children.find(m=>m.name==='Ofícios · mãos'),mat=new Matrix4();
 m.getMatrixAt(0,mat);const ore=mat.toArray();assert.ok(new Vector3().setFromMatrixPosition(mat).x!==felix.x);
 a.update([{...felix,x:5,z:6,duty:'walk',moving:true}],8,viewer);
 m.getMatrixAt(0,mat);assert.deepEqual(mat.toArray(),ore);
 a.dispose();
});
