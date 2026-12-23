import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildGrassBlades,groundPlateUniform} from '../src/render/three/assets/underfoot/BlenderGround.js';
import {herbarium} from '../src/render/three/assets/underfoot/herbarium.js';
import {addTrailCutMask} from '../src/render/three/assets/TrailCuts.js';
import {MeshStandardMaterial} from 'three';

test('as seis matrizes do Blender têm raiz, têm pigmento e cabem no orçamento anterior',()=>{
  assert.deepEqual(herbarium.map(pair=>pair.map(([,tri])=>tri)),[[35,9],[35,9],[40,9]]);
  for(let t=0;t<3;t++)for(const far of [false,true]){
    const g=buildGrassBlades(t,far),p=g.getAttribute('position'),c=g.getAttribute('color');
    assert.equal(p.count,herbarium[t][Number(far)][1]*3);
    assert.ok(g.boundingBox.min.y<.002&&g.boundingBox.max.y>.08);
    assert.ok(g.boundingBox.max.y<.75&&c.count===p.count);
    assert.ok(new Set(Array.from(c.array)).size>=5);
    g.dispose();
  }
});
test('a estampa é 256² e as duas superfícies recebem a mesma textura sem deslocar vértices',()=>{
  const png=readFileSync(new URL('../src/render/three/assets/underfoot/ground-plates.png',import.meta.url));
  assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
  assert.ok(png.length<64*1024);
  const shaders=[true,false].map((village)=>{
    const m=addTrailCutMask(new MeshStandardMaterial(),village);
    const s={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <clipping_planes_fragment>\n#include <color_fragment>'};
    m.onBeforeCompile(s);assert.equal(s.uniforms.valleyEnabled.value,Number(village));m.dispose();return s;
  });
  assert.equal(shaders[0].uniforms.groundPrint,groundPlateUniform());
  assert.equal(shaders[0].uniforms.groundPrint,shaders[1].uniforms.groundPrint);
  assert.equal((shaders[0].fragmentShader.match(/texture2D\(groundPrint,/g)??[]).length,1);
  assert.ok(!shaders[0].vertexShader.includes('groundPrint'));
});
