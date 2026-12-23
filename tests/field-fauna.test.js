import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group} from 'three';
import {fieldPose,SPECIES,fieldTarget,loadFieldNotes,observeFieldFauna} from '../src/world/FieldFauna.js';
import {valleyArea} from '../src/world/Valley.js';
import {FieldResidents} from '../src/render/three/assets/fauna/FieldResidents.js';
import {trailBlocked} from '../src/world/ValleyTrails.js';
import {volcanoWalkable,surfaceElevation} from '../src/world/Volcano.js';

const here=(id,t=4)=>{const q=fieldPose(id,t);return {villageActive:true,state:'playing',worldTime:t,fieldNotes:new Set(),player:{x:q.x*50,y:q.z*50}};};
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
test('each mammal stays on dry, traversable habitat; residents have different routines, constant population and continuous walking',()=>{
 for(const id of Object.keys(SPECIES)){
  const jobs=new Set();let prev;
  for(let i=0;i<=480;i++){const p=fieldPose(id,i/4);jobs.add(p.job);
   assert.ok(!trailBlocked(p.x,p.z,.17));assert.ok(volcanoWalkable(p.x,p.z));assert.ok(Number.isFinite(p.yaw));assert.ok(p.speed>=0&&p.speed<=1);
   if(id==='ibex')assert.ok(surfaceElevation(p.x,p.z)>6.9);
   if(prev)assert.ok(Math.hypot(prev.x-p.x,prev.z-p.z)<.3);prev=p;
  }
  assert.equal(jobs.size,4);assert.ok(jobs.has(id==='fox'?'Farejando raízes':'Lambendo o sal da rocha'));
 }
 assert.equal(valleyArea(here('ibex').player),SPECIES.ibex.habitat);assert.equal(valleyArea(here('fox').player),SPECIES.fox.habitat);
 assert.equal(fieldPose('slime',2),null);
});
test('notes require the correct surface, proximity, and active play; not attacks, currency or XP',()=>{
 const s=storage(),g=here('fox');g.enemies=[];g.player.xp=21;
 assert.equal(fieldTarget(g,'ibex'),null);assert.equal(fieldTarget(g,'fox').key,'fox');
 for(const changed of [{interior:{id:'cave'}},{villageActive:false},{safeZoneOpen:true},{paused:true},{state:'menu'},{player:{x:0,y:0}}])assert.equal(observeFieldFauna({...g,...changed},'fox',s),false);
 assert.match(observeFieldFauna(g,'fox',s),/Ficha de campo/);assert.doesNotMatch(observeFieldFauna(g,'fox',s),/Ficha de campo/);
 assert.deepEqual([...loadFieldNotes(s)],['fox']);assert.equal(g.player.xp,21);assert.deepEqual(g.enemies,[]);
 Object.assign(g,here('ibex'),{fieldNotes:loadFieldNotes(s)});assert.match(observeFieldFauna(g,'ibex',s),/Íbex/);assert.deepEqual([...loadFieldNotes(s)],['fox','ibex']);
});
test('damaged saves and storage refusal are safe; old saves and campaign are not patched',()=>{
 for(const value of [undefined,'{}','null','{','[1,"toString",null]'])assert.equal(loadFieldNotes({getItem:()=>value}).size,0);
 const shared=storage(),other=here('ibex');observeFieldFauna(here('fox'),'fox',shared);observeFieldFauna(other,'ibex',shared);assert.deepEqual([...loadFieldNotes(shared)],['fox','ibex']);
 const s={getItem(){return '["fox","fox","outsider"]';},setItem(){throw Error('full');}};
 assert.deepEqual([...loadFieldNotes(s)],['fox']);const g=here('ibex');assert.match(observeFieldFauna(g,'ibex',s),/Só nesta sessão/);assert.ok(g.fieldNotes.has('ibex'));
});
test('both shipped GLBs are indexed, painted and articulated; each resource fits a bounded budget',()=>{
 for(const id of Object.keys(SPECIES)){
  const b=readFileSync(new URL('../assets/bestiario/'+id+'.glb',import.meta.url));
  assert.ok(b.length<=112*1024);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);
  const gl=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));let tris=0;
  for(const mesh of gl.meshes)for(const p of mesh.primitives){assert.ok(p.attributes.COLOR_0!==undefined);tris+=gl.accessors[p.indices].count/3;}
  assert.ok(tris>1300&&tris<4000);assert.equal(gl.materials.length,1);assert.equal(gl.meshes.length,11);
  assert.deepEqual(new Set(gl.nodes.map(n=>n.extras?.joint).filter(Boolean)),new Set(['Torso','Skull','Tail','FL','FR','HL','HR','FLK','FRK','HLK','HRK']));
 }
});
test('no downloads at city center; single in-flight request, detach on camera exit, no late object after dispose',async()=>{
 const scene=new Group();let requests=0,ready;const system=new FieldResidents(scene,()=>{requests++;return new Promise(r=>ready=r);});
 const a=here('fox');const far={...a,player:{x:0,y:0}};system.update(far,()=>0);assert.equal(requests,0);
 system.update(a,()=>0);system.update(a,()=>0);assert.equal(requests,1);
 ready({scene:new Group()});await new Promise(r=>setImmediate(r));system.update(a,()=>0);assert.equal(system.visible('fox'),true);system.update(far,()=>0);assert.equal(system.visible('fox'),false);
 system.update(a,()=>0);assert.equal(requests,1);system.update(here('ibex'),()=>0);assert.equal(requests,2);system.dispose();ready({scene:new Group()});await new Promise(r=>setImmediate(r));assert.equal(scene.children.length,0);
});
