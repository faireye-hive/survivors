import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Group,Mesh,BoxGeometry,MeshStandardMaterial,BufferAttribute,Vector3,Matrix4} from 'three';
import {createTownActors} from '../src/render/three/TownActors.js';
import {NPC_IDS,readNpcArt,npcAppearanceId,npcScale,npcCrownHeight} from '../src/render/three/NpcArt.js';
import {validateNpcRig,solveNpcArm,npcGait} from '../src/render/three/NpcPose.js';
import {occupationPose} from '../src/render/three/TownChoreography.js';

function kit(ids=['hugo','lia','elara'],far=false){
  const scene=new Group(),material=new MeshStandardMaterial({vertexColors:true});
  const palette={};
  for(const id of ids){
    palette[id]={skin:'#d2a68d',cloth:'#7698a2'};
    for(const part of ['upper','full','leg'])for(const lod of far?['','_far']:['']){
      const geo=new BoxGeometry(1,1,1);const colors=new Float32Array(geo.attributes.position.count*3).fill(.65);
      geo.setAttribute('color',new BufferAttribute(colors,3));
      const mesh=new Mesh(geo,material);mesh.name='npc_'+id+'_'+part+lod;
      // Decode matrix is deliberately not identity: a quantized GLB can
      // have a distinct local scale/translation on each mesh.
      mesh.position.set(0,.025,0);mesh.scale.setScalar(.5);scene.add(mesh);
    }
  }
  return {scene,palette};
}
const viewer={x:0,z:0},person=(id,role,x=2)=>({id,role,x,z:3,yaw:0,moving:false});
const matrix=new Matrix4(),at=m=>{m.getMatrixAt(0,matrix);return new Vector3().setFromMatrixPosition(matrix);};

test('contrato Blender conserva a geometria e as cores individuais dos 14 moradores, inclusive Elara',()=>{
  const {scene,palette}=kit(NPC_IDS,true),art=readNpcArt({scene},palette);
  assert.equal(art.size,14);assert.equal(npcAppearanceId('elara-guild'),'elara');assert.equal(npcAppearanceId('orc-hugo'),null);
  const data=art.get('lia');assert.ok(data.near.leg.geometry.isBufferGeometry);
  assert.equal(data.cloth,palette.lia.cloth);assert.equal(data.skin,palette.lia.skin);
  assert.ok(data.far.full);
  assert.deepEqual(new Vector3().setFromMatrixScale(data.near.full.decode).toArray(),[.5,.5,.5]);
  assert.notEqual(art.get('hugo').near.full.geometry,data.near.full.geometry);
  delete palette.lia;assert.equal(readNpcArt({scene},palette).has('lia'),false);
  assert.throws(()=>readNpcArt({scene},{}),/ausentes/);
});

test('modelos personalizados instanciados mantêm identificação, passos, cotas, escala e ofícios',()=>{
  const {scene,palette}=kit(),art=readNpcArt({scene},palette),a=createTownActors(new Scene(),{ground:()=>.55,artProvider:()=>art});
  const hugo={...person('hugo','smith'),duty:'hammer',jobPhase:'work',dutyYaw:0};
  const lia={...person('lia','merchant',4),duty:'sell',jobPhase:'work',dutyYaw:0};
  const elara={...person('elara-guild','teacher',6),duty:'teach',jobPhase:'work',dutyYaw:0};
  assert.equal(a.update([hugo,lia,elara],1,viewer),3);
  const meshes=a.root.children,name=n=>meshes.find(m=>m.name.endsWith('blender:'+n));
  for(const id of ['hugo','lia','elara']){
    assert.equal(name(id+':upper').count,1);assert.equal(name(id+':leg').count,2);
    assert.equal(name(id+':upper').geometry,art.get(id).near.upper.geometry);
  }
  assert.ok(Math.abs(at(name('hugo:upper')).y-.55)<.1);
  assert.ok(meshes.some(m=>m.name.endsWith('mangas')&&m.count===6));
  assert.ok(meshes.some(m=>m.name.endsWith('mãos direitas')&&m.count===3));
  assert.ok(meshes.some(m=>m.name.endsWith('cabos')&&m.count>0));
  const leg=name('lia:leg');leg.getMatrixAt(0,matrix);const frame=matrix.toArray();
  a.update([{...lia,moving:true}],.2,viewer);leg.getMatrixAt(0,matrix);
  assert.notDeepEqual(matrix.toArray(),frame);
  a.update([lia],1,viewer,true);leg.getMatrixAt(0,matrix);const rest=matrix.toArray();
  a.update([lia],8,viewer,true);leg.getMatrixAt(0,matrix);assert.deepEqual(matrix.toArray(),rest);
  let disposed=false;art.get('lia').near.leg.geometry.addEventListener('dispose',()=>{disposed=true;});
  a.dispose();assert.equal(disposed,false);
});

test('ausência ou atraso do GLB mantém NPCs do jogo e a atualização não os duplica',()=>{
  const {scene,palette}=kit();let art=null;
  const a=createTownActors(new Scene(),{artProvider:()=>art,ground:()=>0});
  const lia=person('lia','merchant'),orc={...person('lia','orc-merchant',3),faction:'orc'};
  assert.equal(a.update([lia],1,viewer),1);
  const fallback=a.root.children.find(m=>m.name.endsWith('merchant'));assert.equal(fallback.count,1);
  art=readNpcArt({scene},palette);assert.equal(a.update([lia,orc],1,viewer),2);assert.equal(fallback.count,0);
  assert.equal(a.root.children.find(m=>m.name.endsWith('blender:lia:full')).count,1);
  assert.equal(a.root.children.find(m=>m.name.endsWith('orc-merchant')).count,1);
  assert.equal(a.update([{...lia,x:30}],7,viewer),1);assert.equal(fallback.count,0);
  assert.equal(a.root.children.find(m=>m.name.endsWith('blender:lia:full')).count,1);
  a.dispose();
});

test('LOD distante autoral usa a malha simplificada e conserva o identificador',()=>{
  const {scene,palette}=kit(['lia'],true),art=readNpcArt({scene},palette),a=createTownActors(new Scene(),{artProvider:()=>art});
  assert.equal(a.update([person('lia','merchant',31)],0,viewer),1);
  const far=a.root.children.find(m=>m.name.endsWith('blender:lia:full_far'));
  assert.equal(far.count,1);assert.equal(far.geometry,art.get('lia').far.full.geometry);
  assert.equal(a.update([person('lia','merchant',3)],0,viewer),1);assert.equal(far.count,0);
  assert.equal(a.root.children.find(m=>m.name.endsWith('blender:lia:full')).count,1);
  a.dispose();
});

test('a cidade projetada atualiza a fase da profissão e carga sem mudar a economia original',async()=>{
  const {createTownLife}=await import('../src/world/TownLife.js');
  const {cityRoom,stepCityPeople}=await import('../src/world/SantuarioCity.js');
  const {occupationPose}=await import('../src/render/three/TownChoreography.js');
  const town=createTownLife(),room=cityRoom({yaw:0});stepCityPeople(room,town,0);
  const source=town.people.find(p=>p.id==='hugo'),model=room.people.find(p=>p.id==='hugo');
  Object.assign(source,{node:'forge',target:'forge',duty:'hammer',dutyYaw:Math.PI,jobPhase:'work',moving:false,carrying:null});
  const snapshot=JSON.stringify(town.economy);
  stepCityPeople(room,town,0);
  assert.equal(model.jobPhase,'travel');assert.equal(occupationPose(model,0,0).action,'walk');
  stepCityPeople(room,town,200);
  assert.equal(model.jobPhase,'work');assert.equal(model.dutyYaw,Math.PI);
  assert.equal(occupationPose(model,0,0).action,'forge');
  assert.equal(JSON.stringify(town.economy),snapshot);
  source.target='market';source.duty='walk';source.moving=true;source.carrying='ore';
  stepCityPeople(room,town,0);
  assert.equal(model.carrying,'ore');assert.equal(model.jobPhase,'carry');assert.equal(occupationPose(model,0,0).action,'carry');
});

test('o GLB real dos 14 residentes é decodificável, tem LOD e encaixa nas articulações do jogo',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');
  const {Box3}=await import('three');
  const base=new URL('../public/models/santuario/',import.meta.url);
  const [buffer,palette]=await Promise.all([readFile(new URL('npcs.glb',base)),readFile(new URL('npcs.json',base),'utf8').then(JSON.parse)]);
  const bytes=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength);
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,'');
  const art=readNpcArt(gltf,palette);assert.equal(art.size,NPC_IDS.length);
  assert.deepEqual([...art].filter(([,entry])=>entry.rig).map(([id])=>id).sort(),['elara','hugo']);
  const counts=part=>(part.geometry.index?.count??part.geometry.attributes.position.count)/3;
  const box=part=>new Box3().setFromBufferAttribute(part.geometry.getAttribute('position')).applyMatrix4(part.decode);
  for(const [id,entry] of art){
    for(const part of [entry.near.upper,entry.near.full,entry.near.leg,...Object.values(entry.far??{})]){
      const b=box(part);
      assert.ok([b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite),id);
      assert.ok(part.geometry.hasAttribute('normal'),id);
    }
    const upper=box(entry.near.upper),leg=box(entry.near.leg);
    // The artist supplies the new hips; other twelve still use 0.644m.
    const hip=entry.rig?.hipY??.644;
    assert.ok(upper.min.y<hip+leg.max.y-.005&&upper.min.y>.35,JSON.stringify({id,b:upper}));
    assert.ok(upper.max.y>1.6&&upper.max.y<2.05,JSON.stringify({id,b:upper}));
    assert.ok(leg.max.y>-.04&&leg.max.y<.15,JSON.stringify({id,b:leg}));
    assert.ok(Math.abs(leg.min.y+hip)<.07,JSON.stringify({id,b:leg}));
    assert.ok(counts(entry.near.upper)<(entry.rig?36000:18000),id);
    // Character-specific stature is stable across LOD, fallback and reload.
    const scale=entry.rig?1:npcScale(id),height=upper.max.y*scale;
    assert.ok(scale>=.92&&scale<=1.01,id);
    assert.equal(palette[id].scale,scale,id);
    if(entry.rig){
      assert.ok(['elara','hugo'].includes(id),id);
      assert.ok(entry.limbs&&entry.sole,id);
      assert.ok(Math.abs(palette[id].height-height)<.04,id);
      for(let k=0;k<20;k++){
        const gait=npcGait(entry.rig,entry.sole,k/3,true),t=gait.stride;
        const feet=[t,-t].map(angle=>gait.bob+entry.rig.hipY+entry.sole.y*Math.cos(angle)
          -(Math.sin(angle)>=0?entry.sole.zMax:entry.sole.zMin)*Math.sin(angle));
        assert.ok(Math.abs(Math.min(...feet))<1e-7,id);
        const o=occupationPose({duty:id==='hugo'?'hammer':'teach',jobPhase:'work'},k/12,3);
        for(const [side,target] of [[-1,o.left],[1,o.right]]){
          const solved=solveNpcArm(entry.rig,o,side,target);
          assert.ok(Math.abs(Math.hypot(...solved.shoulder.map((v,i)=>v-solved.elbow[i]))-entry.rig.upperLength)<1e-7,id);
          assert.ok(Math.abs(Math.hypot(...solved.elbow.map((v,i)=>v-solved.wrist[i]))-entry.rig.forearmLength)<1e-7,id);
        }
      }
      for(const part of Object.values(entry.limbs)){
        const b=box(part);
        assert.ok([b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite),id);
        assert.ok(part.geometry.hasAttribute('normal'),id);
      }
    }else assert.ok(Math.abs(palette[id].height-npcCrownHeight(id))<.001,id);
    assert.ok(height>=1.64&&height<=1.87,JSON.stringify({id,height}));
    assert.ok(2.17-height>=.30,id); // narrowest new-city home door
    assert.ok(Math.abs((hip+leg.min.y)*scale)<.007,id);
    if(entry.far)assert.ok(Math.abs(box(entry.far.upper).max.y-upper.max.y)*scale<.03,id);
    if(entry.far)for(const part of ['upper','full','leg'])assert.ok(counts(entry.far[part])<counts(entry.near[part]),id);
  }
  assert.ok(buffer.length<8*1024*1024,'download NPCs acima de 8 MiB');
});

test('estatura individual conserva escala real do personagem em proximidade, LOD e falta de asset',()=>{
  assert.equal(npcScale('elara-guild'),.93);
  assert.equal(npcScale('hugo'),1);
  assert.equal(npcScale('elsa'),1); // preserving contact with fixed work fixtures
  assert.equal(npcScale('orc-hugo'),null);
  const {scene,palette}=kit(['elara','hugo'],true);
  const art=readNpcArt({scene},palette);
  let available=null;
  const a=createTownActors(new Scene(),{artProvider:()=>available,ground:()=>0});
  const p=person('elara-guild','teacher');
  a.update([p],0,viewer);
  const scaleOf=m=>{m.getMatrixAt(0,matrix);return new Vector3().setFromMatrixScale(matrix).y;};
  const fallback=a.root.children.find(x=>x.name.endsWith('teacher'));
  assert.ok(Math.abs(scaleOf(fallback)-.93)<1e-6);
  available=art;
  a.update([p],0,viewer);
  const near=a.root.children.find(x=>x.name.endsWith('elara:full'));
  assert.ok(Math.abs(scaleOf(near)-.93*.5)<1e-6);
  a.update([{...p,x:30}],0,viewer);
  const far=a.root.children.find(x=>x.name.endsWith('elara:full_far'));
  assert.ok(Math.abs(scaleOf(far)-scaleOf(near))<1e-6);
  a.dispose();
});

const referenceRig=Object.freeze({hipY:.89,hipX:.115,torsoPivot:.95,shoulderX:.22,shoulderY:1.45,shoulderZ:0,
 upperLength:.29,forearmLength:.27,sleeveWidth:.15,forearmWidth:.1,handScale:[.105,.16,.075],restX:.29,restY:.97});
function referenceKit(id='hugo'){
  const {scene,palette}=kit([id],true);
  palette[id].rig=referenceRig;palette[id].scale=1;
  for(const suffix of ['','_far']){
    const leg=scene.getObjectByName('npc_'+id+'_leg'+suffix);
    leg.scale.set(.18,referenceRig.hipY+.10,.24);leg.position.set(0,(.10-referenceRig.hipY)/2,.045);
  }
  for(const part of ['sleeve','forearm','hand_l','hand_r']){
    const src=scene.children[0],node=new Mesh(src.geometry.clone(),src.material);
    node.name='npc_'+id+'_'+part;scene.add(node);
  }
  return {scene,palette};
}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('IK anatômica preserva comprimentos dos ossos e limita alcance sem separar a palma',()=>{
  assert.ok(validateNpcRig(referenceRig));
  assert.equal(validateNpcRig({...referenceRig,hipY:NaN}),null);
  assert.equal(validateNpcRig({...referenceRig,shoulderY:.5}),null);
  for(const duty of ['hammer','sharpen','teach','drink','walk','rest'])for(let i=0;i<25;i++){
    const o=occupationPose({duty,jobPhase:'work'},i/12,9);
    for(const [side,target] of [[-1,o.left],[1,o.right]]) {
      for(const point of [target,[9,-9,3],[0,0,0]]){
        const {shoulder,elbow,wrist,hand}=solveNpcArm(referenceRig,o,side,point);
        assert.ok([shoulder,elbow,wrist,hand].flat().every(Number.isFinite));
        assert.ok(Math.abs(distance(shoulder,elbow)-referenceRig.upperLength)<1e-8,duty);
        assert.ok(Math.abs(distance(elbow,wrist)-referenceRig.forearmLength)<1e-8,duty);
        assert.ok(Math.abs(distance(wrist,hand)-referenceRig.handScale[1]*.28)<1e-8,duty);
      }
    }
  }
});
test('passo com perna longa conserva uma sola no solo, mesmo com o pé projetado à frente',()=>{
  const sole={y:-referenceRig.hipY,zMin:-.074,zMax:.17};
  for(let i=0;i<100;i++){
    const {stride,bob}=npcGait(referenceRig,sole,i/8,true);
    const heights=[stride,-stride].map(angle=>bob+referenceRig.hipY+sole.y*Math.cos(angle)
      -(Math.sin(angle)>=0?sole.zMax:sole.zMin)*Math.sin(angle));
    assert.ok(heights.every(h=>h>-.000001));
    assert.ok(Math.abs(Math.min(...heights))<1e-8);
    assert.ok(Math.abs(stride)<=.36);
  }
  assert.deepEqual(npcGait(referenceRig,sole,1,false),{stride:0,bob:0});
});
test('braços do Blender seguem as mãos reais no martelo, LOD distante não duplica e fallback preserva moradores',()=>{
  const {scene,palette}=referenceKit(),art=readNpcArt({scene},palette);
  let available=null;
  const a=createTownActors(new Scene(),{ground:()=>0,artProvider:()=>available});
  const hugo={...person('hugo','smith'),duty:'hammer',jobPhase:'work',dutyYaw:0};
  const mesh=suffix=>a.root.children.find(x=>x.name.endsWith(suffix));
  a.update([hugo],1,viewer,true);
  const fallback=mesh('ofício:smith');assert.equal(fallback.count,1);
  available=art;
  a.update([hugo],1,viewer,true);
  assert.equal(fallback.count,0);assert.equal(mesh('blender:hugo:upper').count,1);
  assert.equal(mesh('blender:hugo:leg').count,2);
  const sleeve=mesh('blender:hugo:sleeve'),hand=mesh('blender:hugo:handR');
  assert.equal(sleeve.count,2);assert.equal(hand.count,1);
  assert.equal(sleeve.geometry,art.get('hugo').limbs.sleeve.geometry);
  const pose=occupationPose(hugo,0,0,true),solved=solveNpcArm(referenceRig,pose,1,pose.right);
  const expected=new Vector3(...solved.hand).add(new Vector3(hugo.x,0,hugo.z));
  assert.ok(at(hand).distanceTo(expected)<1e-6);
  const impact=new Vector3(.22+(.20-.22)*pose.strike,1.69+(.89-1.69)*pose.strike,.19+(.55-.19)*pose.strike).add(new Vector3(hugo.x,0,hugo.z));
  const rods=mesh('cabos');
  let hammerFound=false;
  for(let i=0;i<rods.count;i++){
    rods.getMatrixAt(i,matrix);
    const start=new Vector3(0,-.5,0).applyMatrix4(matrix),tip=new Vector3(0,.5,0).applyMatrix4(matrix);
    if(start.distanceTo(expected)<1e-5&&tip.distanceTo(impact)<1e-5)hammerFound=true;
  }
  assert.ok(hammerFound,'a ferramenta não pode se separar da mão nem perder o alvo da bigorna');
  a.update([{...hugo,x:31}],3,viewer,true);
  assert.equal(mesh('blender:hugo:upper_far').count,1);
  assert.equal(mesh('blender:hugo:leg_far').count,2);
  assert.equal(mesh('blender:hugo:upper').count,0);assert.equal(hand.count,0);
  a.update([hugo],3,viewer,true);assert.equal(mesh('blender:hugo:upper_far').count,0);assert.equal(hand.count,1);
  let disposed=false;sleeve.geometry.addEventListener('dispose',()=>{disposed=true;});
  a.dispose();assert.equal(disposed,false);
});
