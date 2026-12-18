import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { World } from '../src/world/World.js';
import { Terrain } from '../src/render/three/Environment.js';

function fixture() {
  const scene=new Scene(), terrain=new Terrain(scene), world=new World(173);
  const game={world,player:{x:0,y:0},campaign:{region:0,fortresses:[{}]}};
  return {scene,terrain,game};
}

test('terrain shares 56×56 vertices, stays level, and disposes its private surface resources',()=>{
  const {scene,terrain,game}=fixture();
  terrain.update(game);
  const floor=terrain.floor,geo=floor.geometry;
  assert.equal(geo.getAttribute('position').count,3136);
  assert.equal(geo.index.count,18150); // 6,050 triangles (not 3,025 individual cubes).
  assert.ok(geo.getAttribute('position').array.every((v,i)=>i%3!==1||Math.abs(v+.035)<.001));
  assert.ok(geo.getAttribute('color').array.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  let releases=0;
  for(const item of [geo,floor.material,floor.material.map])item.addEventListener('dispose',()=>releases++);
  terrain.destroy();
  assert.equal(releases,3);
  assert.equal(scene.children.length,0);
});

test('re-centering the arena does not change color or texture coordinates at a fixed world tile',()=>{
  const {terrain,game}=fixture(),geo=terrain.floor.geometry;
  const sample=(x,z)=>[
    ...geo.getAttribute('color').array.slice((z*56+x)*3,(z*56+x)*3+3),
    ...geo.getAttribute('uv').array.slice((z*56+x)*2,(z*56+x)*2+2)
  ];
  terrain.update(game);
  const center=sample(27,27),colorVersion=geo.getAttribute('color').version;
  game.player.x=95;
  terrain.update(game);
  assert.equal(geo.getAttribute('color').version,colorVersion);
  game.player.x=288;
  terrain.update(game);
  assert.ok(geo.getAttribute('color').version>colorVersion);
  assert.deepEqual(sample(24,27),center);
  assert.equal(terrain.embers.count,2);
  assert.ok(terrain.root.children.filter(mesh=>mesh.isInstancedMesh).every(mesh=>mesh.count<=mesh.instanceMatrix.count));
  terrain.destroy();
});
