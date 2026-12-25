import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {CITY_ANIMAL_POSES,CITY_ANIMAL_SUPPORTS} from '../src/render/three/assets/fauna/CityAnimalPoses.js';
import {CityAnimals} from '../src/render/three/assets/fauna/CityAnimals.js';
const species=['fox','ibex','rabbit','sheep','duck'];
const animal=(sp,id='one',x=0)=>({id,species:sp,x,z:0,ground:.055,yaw:0,scale:1,activity:'roaming',speed:.8,phase:1});
const state=(...animals)=>({elapsed:1,animals}),wait=()=>new Promise(r=>setImmediate(r)),viewer={x:0,z:0};
async function load(url){
 const bytes=await readFile(new URL(url));return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
}
test('every external GLB shares geometry and animates; single far mesh and bounded culling',async()=>{
 for(const sp of species){
  let requests=0;
  const scene=new Group(),sys=new CityAnimals(scene,{load:async url=>{requests++;return load(url);}});
  const a=animal(sp,'a'),b=animal(sp,'b',3);sys.update(state(a,b),viewer);assert.equal(requests,1);assert.equal(sys.stats.fallback,2);
  await new Promise((resolve,reject)=>{let ticks=0;const timer=setInterval(()=>{const m=sys.models.get(sp);if(m?.model){clearInterval(timer);resolve();}else if(++ticks>200||(!m.loading&&!m.model)){clearInterval(timer);reject(Error(sp+' GLB did not load'));}},5);});
  sys.update(state(a,b),viewer);assert.equal(sys.stats.near,2);assert.equal(requests,1);
  const e=sys.entries.get('a'),f=sys.entries.get('b');let geomA,geomB;e.pivot.traverse(n=>{if(n.isMesh&&!geomA)geomA=n.geometry;});f.pivot.traverse(n=>{if(n.isMesh&&!geomB)geomB=n.geometry;});assert.equal(geomA,geomB);
  const leg=e.joints.FL.n,before=leg.quaternion.toArray();a.phase=2;sys.update(state(a,b),viewer);assert.notDeepEqual(leg.quaternion.toArray(),before,sp);
  // The lowest cached real sole support is grounded in the moving pose.
  let low=Infinity;e.pivot.updateMatrixWorld(true);
  for(const k of ['FLK','FRK','HLK','HRK']){const foot=e.joints[k]?.n;if(!foot)continue;
   for(const v of foot.userData.citySupports??[])low=Math.min(low,foot.localToWorld(new Vector3(...v)).y);}
  assert.ok(Math.abs(low-a.ground)<.005,sp+' support '+low);
  sys.update(state(a,b),viewer,true);const still=leg.quaternion.toArray();a.phase=3;sys.update(state(a,b),viewer,true);assert.deepEqual(leg.quaternion.toArray(),still,sp);
  sys.update(state(a,b),{x:35,z:0});assert.equal(sys.stats.far,2);assert.equal(e.pivot.children[0].isMesh,true);assert.equal(sys.visible('a'),true);
  sys.update(state(a,b),{x:60,z:0});assert.equal(sys.stats.visible,0);assert.equal(sys.visible('a'),false);
  sys.update(state(a,b),viewer);assert.equal(sys.stats.near,2);assert.equal(requests,1);sys.update(state(b),viewer);assert.equal(sys.entries.size,1);
  sys.dispose();assert.equal(scene.children.length,0);
 }
});
test('GLB rejection preserves articulated fallback and throttles retries',async()=>{
 const scene=new Group(),a=animal('rabbit');let requests=0;const sys=new CityAnimals(scene,{load:async()=>{requests++;throw Error('offline');}});
 sys.update(state(a),viewer);await wait();sys.update(state(a),viewer);assert.equal(requests,1);assert.equal(sys.stats.fallback,1);assert.ok(sys.visible(a.id));
 const leg=sys.entries.get(a.id).joints.FL.n,before=leg.quaternion.toArray();a.phase=2;sys.update(state(a),viewer);assert.notDeepEqual(leg.quaternion.toArray(),before);
 sys.update(state(),viewer);assert.equal(sys.entries.size,0);assert.equal(sys.visible(a.id),false);sys.dispose();
});
test('dispose rejects late asset mounting and releases geometry',async()=>{
 let resolve;const scene=new Group(),sys=new CityAnimals(scene,{load:()=>new Promise(r=>resolve=r)});
 sys.update(state(animal('fox')),viewer);sys.dispose();const fake=await load(new URL('../assets/bestiario/fox.glb',import.meta.url));let disposed=0;
 fake.scene.traverse(n=>{if(n.isMesh)n.geometry.addEventListener('dispose',()=>disposed++);});resolve(fake);await wait();assert.equal(scene.children.length,0);assert.ok(disposed>0);
});

test('runtime pose constants track the authored Blender source and include meaningful rest and forage',async()=>{
 const raw=JSON.parse(await readFile(new URL('../assets/bestiario/city-rigs.json',import.meta.url),'utf8'));
 for(const [id,rig] of Object.entries(raw.species)){
  assert.deepEqual(CITY_ANIMAL_POSES[id],rig.poses);assert.deepEqual(CITY_ANIMAL_SUPPORTS[id],rig.supports);
  assert.ok(rig.poses.sleep.rootYOffset<-.02,id);
  assert.ok(rig.poses.forage.rotations.Neck[0]>.4,id);
  assert.notDeepEqual(rig.poses.drink.rotations,rig.poses.idle.rotations,id);
 }
});

test('species-specific movement: rabbits bound, birds alternate and waddle, hoofed animals stagger',async()=>{
 const {animalMotionFrame,createAnimalMotion}=await import('../src/render/three/assets/fauna/CityAnimalMotion.js');
 const all=['FL','FR','HL','HR','FLK','FRK','HLK','HRK','Neck','Skull','EarL','EarR','WingL','WingR','Tail'];
 const frame=sp=>animalMotionFrame({...animal(sp),phase:4,activity:'roaming'},2,false,createAnimalMotion(Object.fromEntries(all.map(k=>[k,{}]))));
 const r=frame('rabbit');assert.ok(r.air>.035);assert.equal(r.rotations.FL[0],r.rotations.FR[0]);assert.equal(r.rotations.HL[0],r.rotations.HR[0]);
 const d=frame('duck');assert.ok(d.roll!==0);assert.ok(Math.abs(d.rotations.FL[0]+d.rotations.FR[0])<1e-6);assert.ok(d.rotations.WingL[2]<0);
 const i=frame('ibex'),s=frame('sheep'),f=frame('fox');
 assert.ok(i.rotations.FL.some((v,k)=>Math.abs(v-i.rotations.HL[k])>.05));
 assert.notDeepEqual(s.rotations.HL,i.rotations.HL);assert.equal(f.air,0);
 const reduced=animalMotionFrame({...animal('rabbit'),phase:4},2,true,createAnimalMotion(Object.fromEntries(all.map(k=>[k,{}]))));
 assert.equal(reduced.air,0);assert.equal(reduced.rotations.FL[0],0);
});
test('real rig transitions are eased and planted feet remain above floor throughout all states',async()=>{
 for(const sp of species){
  const sys=new CityAnimals(new Group(),{load});const a=animal(sp);let t=10;
  const update=()=>sys.update({elapsed:t,animals:[a]},viewer);
  update();
  while(sys.models.get(sp).loading)await new Promise(r=>setTimeout(r,5));
  update();assert.equal(sys.stats.near,1);const e=sys.entries.get(a.id);
  const support=()=>{let min=Infinity;e.pivot.updateMatrixWorld(true);for(const k of ['FLK','FRK','HLK','HRK']){
    const foot=e.joints[k]?.n;if(!foot)continue;for(const p of foot.userData.citySupports??[])min=Math.min(min,foot.localToWorld(new Vector3(...p)).y);
   }return min;};
  const angle=()=>e.joints.Skull.n.quaternion.clone();
  const before=angle();a.activity='drinking';a.speed=0;t+=.01;update();assert.ok(before.angleTo(angle())<.001,sp+' transition jump');
  t+=.35;update();assert.ok(before.angleTo(angle())>.11,sp+' neck/head movement');
  for(const mode of ['eating','sleeping','watching','roaming','fleeing']){
   a.activity=mode;a.speed=['roaming','fleeing'].includes(mode)?1:0;
   for(let i=0;i<32;i++){t+=.04;a.phase=i/32*2*Math.PI;update();assert.ok(support()>=a.ground-.003,sp+' '+mode+' clipping');}
  }
  if(sp==='rabbit'){t+=.5;a.phase=4;update();assert.ok(support()>a.ground+.07,'real hop airborne');}
  sys.dispose();
 }
});

test('dense city gardens keep every visible animal within a fixed articulated-rig budget',async()=>{
 const {CITY_RIG_BUDGET,CITY_RENDER_DISTANCE}=await import('../src/render/three/assets/fauna/CityAnimals.js');
 const scene=new Group(),sys=new CityAnimals(scene,{load:async()=>{throw Error('offline');}});
 const animals=Array.from({length:39},(_,i)=>animal('duck','duck-'+i,i*.65));
 sys.update(state(...animals),viewer);
 assert.equal(sys.stats.visible,39);
 assert.equal(sys.stats.fallback,CITY_RIG_BUDGET);
 assert.equal(sys.stats.far,39-CITY_RIG_BUDGET);
 assert.ok(sys.shadow.count<=24);
 assert.ok(sys.visible('duck-38'));
 sys.update(state(...animals),{x:CITY_RENDER_DISTANCE+27,z:0});assert.equal(sys.stats.visible,0);
 await wait();sys.dispose();
});
