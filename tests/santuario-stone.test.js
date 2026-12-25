import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {pavementAtlas,gravelAtlas,isGravelMesh,isPavementMesh,applyPavementUV,createSantuarioStone} from '../src/render/three/SantuarioStone.js';

test('paving texture is bounded, deterministic, and has light and dark edge variation',()=>{
 const a=pavementAtlas(),b=pavementAtlas();assert.equal(a.length,256*256*4);assert.deepEqual(a,b);
 let min=255,max=0;for(let i=0;i<a.length;i+=4){min=Math.min(min,a[i]);max=Math.max(max,a[i]);assert.equal(a[i+3],255);}
 assert.ok(max-min>60);assert.ok(max>230);assert.ok(min>85);
});
test('actual city GLB pavement sections get world-aligned UVs, never change the geometry',async()=>{
 const bytes=await readFile(new URL('../public/models/santuario/city.glb',import.meta.url)),g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 g.scene.updateMatrixWorld(true);
 let road=0,other=0,gravel=0;
 g.scene.traverse(o=>{
  if(!o.isMesh||!o.name.startsWith('static_'))return;
  const p=o.geometry.getAttribute('position'),n=p.count;
  if(isGravelMesh(o)){gravel++;return;}if(!isPavementMesh(o)){other++;return;}
  road++;const before=p.array.slice(),idx=o.geometry.index?.array.slice();
  applyPavementUV(o);const uv=o.geometry.getAttribute('uv');
  assert.equal(uv.count,n);assert.ok(uv.array.every(Number.isFinite));assert.deepEqual(p.array,before);
  assert.deepEqual(o.geometry.index?.array,idx);
 });
 assert.ok(road>=10&&road<50,road);assert.ok(other>300);assert.ok(gravel>=10&&gravel<30);
 const s=createSantuarioStone();assert.ok(s.material.map.generateMipmaps);s.dispose();
});

test('gravel texture is repeatable with real tonal variation and no alpha holes',()=>{
 const data=gravelAtlas(),b=gravelAtlas();assert.deepEqual(data,b);let min=255,max=0;
 for(let i=0;i<data.length;i+=4){min=Math.min(min,data[i]);max=Math.max(max,data[i]);assert.equal(data[i+3],255);}
 assert.ok(max-min>65);
});
