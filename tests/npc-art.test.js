import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Group,Mesh,BoxGeometry,MeshStandardMaterial,BufferAttribute,Vector3,Matrix4} from 'three';
import {createTownActors} from '../src/render/three/TownActors.js';
import {NPC_IDS,readNpcArt,npcAppearanceId,npcScale,npcCrownHeight} from '../src/render/three/NpcArt.js';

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
  const counts=part=>(part.geometry.index?.count??part.geometry.attributes.position.count)/3;
  const box=part=>new Box3().setFromBufferAttribute(part.geometry.getAttribute('position')).applyMatrix4(part.decode);
  for(const [id,entry] of art){
    for(const part of [entry.near.upper,entry.near.full,entry.near.leg,...Object.values(entry.far??{})]){
      const b=box(part);
      assert.ok([b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].every(Number.isFinite),id);
      assert.ok(part.geometry.hasAttribute('normal'),id);
    }
    const upper=box(entry.near.upper),leg=box(entry.near.leg);
    // The shared pelvis height is 0.644 m. Overlap at the waist is needed
    // during walking, without an upper-body model dangling below the knees.
    assert.ok(upper.min.y<.644+leg.max.y-.005&&upper.min.y>.35,JSON.stringify({id,b:upper}));
    assert.ok(upper.max.y>1.6&&upper.max.y<2.05,JSON.stringify({id,b:upper}));
    assert.ok(leg.max.y>-.04&&leg.max.y<.15,JSON.stringify({id,b:leg}));
    assert.ok(Math.abs(leg.min.y+.644)<.07,JSON.stringify({id,b:leg}));
    assert.ok(counts(entry.near.upper)<18000,id);
    // Character-specific stature is stable across LOD, fallback and reload.
    const scale=npcScale(id),height=upper.max.y*scale;
    assert.ok(scale>=.92&&scale<=1.01,id);
    assert.equal(palette[id].scale,scale,id);
    assert.ok(Math.abs(palette[id].height-npcCrownHeight(id))<.001,id);
    assert.ok(height>=1.64&&height<=1.87,JSON.stringify({id,height}));
    assert.ok(2.17-height>=.30,id); // narrowest new-city home door
    assert.ok(Math.abs((.644+leg.min.y)*scale)<.005,id);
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
