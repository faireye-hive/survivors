import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clearNewRoadCover,newRoadCoverBlocked} from '../src/render/three/CityRoadCover.js';
import {CITY_ROAD_LINES} from '../src/world/CityRoads.js';
test('new routes remove baked grass only under actual road ribbons and leave original GLB immutable',async()=>{
 const buf=await readFile(new URL('../public/models/santuario/city.glb',import.meta.url));
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
 model.scene.updateMatrixWorld(true);
 let changed=0,removed=0;
 model.scene.traverse(o=>{
  if(!o.isMesh)return;
  const n=o.geometry.index?.count??o.geometry.attributes.position.count;
  const g=clearNewRoadCover(o);if(!g)return;
  assert.match(o.name,/^static_0[23]\d\d$/);
  assert.equal(o.geometry.index?.count??o.geometry.attributes.position.count,n);
  assert.ok(g.index.count<n);
  changed++;removed+=n-g.index.count;
  const p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<g.index.count;i++){v.fromBufferAttribute(p,g.index.getX(i)).applyMatrix4(o.matrixWorld);assert.equal(newRoadCoverBlocked(v.x,v.z),false);}
  g.dispose();
 });
 assert.ok(changed>0&&removed>50,{changed,removed});
 for(const r of CITY_ROAD_LINES.filter(r=>['trilha-carvoeiros','east-river','rota-pomar-sul','caminho-cais-rio'].includes(r.id)))assert.ok(r.points.every(p=>newRoadCoverBlocked(...p)));
 assert.equal(newRoadCoverBlocked(64,-37),true);assert.equal(newRoadCoverBlocked(64,-39.5),false);
 assert.equal(newRoadCoverBlocked(0,8),false);
});
