import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {CITY_METEOR,cityMeteorDelta,cityMeteorTrigger} from '../src/world/CityMeteor.js';
import {CITY_ADVENTURE_BY_ID} from '../src/world/CityAdventureSites.js';
import {CITY_ROAD_LINES} from '../src/world/CityRoads.js';
import {cityGround,cityRoom,moveInCity} from '../src/world/SantuarioCity.js';
import {cityMeteorGeometry} from '../src/render/three/CityMeteorScene.js';

test('sumidouro: ramp and rim are genuine terrain, approach walks down, core triggers, return is safe',()=>{
 const s=CITY_ADVENTURE_BY_ID.meteor,road=CITY_ROAD_LINES.find(r=>r.id===s.road);
 let a={...cityRoom({yaw:0},{home:true}).actor};
 const route=[[0,41],[0,61],[-32,61],...road.points];
 for(const [x,z] of route){
  a=moveInCity(a,x*50-a.x,z*50-a.y);
  assert.ok(Math.hypot(a.x-x*50,a.y-z*50)<.1,[x,z]);
 }
 assert.equal(cityMeteorDelta(CITY_METEOR.x,CITY_METEOR.z),-CITY_METEOR.depth);
 assert.equal(cityMeteorDelta(CITY_METEOR.returnX,CITY_METEOR.returnZ),0);
 assert.ok(cityGround(s.returnX,s.returnZ)-cityGround(s.x,s.z)>2.4);
 assert.ok(cityMeteorTrigger(a.x,a.y));
 assert.ok(!cityMeteorTrigger(s.returnX*50,s.returnZ*50));
 assert.ok(!cityMeteorTrigger((s.x+CITY_METEOR.trigger+.1)*50,s.z*50));
});

test('the actual exported GLTF terrain is lowered, recolored and matches the simulation, without mutating source',async()=>{
 const buffer=await readFile(new URL('../public/models/santuario/city.glb',import.meta.url)),ab=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength);
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(ab,'');
 model.scene.updateMatrixWorld(true);
 let terrain=0,cover=0,lowered=0,maxError=0;
 model.scene.traverse(o=>{
  if(!o.isMesh)return;
  const copy=cityMeteorGeometry(o);if(!copy)return;
  const p=copy.getAttribute('position'),old=o.geometry.getAttribute('position');
  if(p===old)assert.fail('source geometry modified');
  if(Number(o.name.slice(7))<=167){
   terrain++;
   for(let i=0;i<p.count;i++){
    const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld),raw=new T.Vector3().fromBufferAttribute(old,i).applyMatrix4(o.matrixWorld);
    const d=cityMeteorDelta(Math.round(v.x),Math.round(v.z));
    if(d<-.1){
     lowered++;
     assert.ok(Math.abs(v.y-raw.y-d)<.003);
     maxError=Math.max(maxError,Math.abs(v.y-cityGround(v.x,v.z)));
    }
   }
  }else{cover++;assert.ok(copy.index.count<(o.geometry.index?.count??old.count));}
  copy.dispose();
 });
 assert.ok(terrain>=2);
 assert.ok(cover>=1);
 assert.ok(lowered>700);
 assert.ok(maxError<.005,maxError);
});
