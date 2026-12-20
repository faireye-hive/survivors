import test from 'node:test';
import assert from 'node:assert/strict';
import {VILLAGE_BASE} from '../src/world/Village.js';
import { Box3, Vector3 } from 'three';
import { createVillageScenery } from '../src/render/three/VillageScenery.js';

test('vila combina caminhos, construções e luzes em apenas três malhas estáticas',()=>{
  const village=createVillageScenery();
  assert.deepEqual(village.children.map(c=>c.name),['Village ground','Village structure','Village glow']);
  let triangles=0;
  for(const mesh of village.children){
    const attrs=mesh.geometry.attributes;
    triangles+=attrs.position.count/3;
    assert.equal(attrs.color.count,attrs.position.count);
    assert.equal(attrs.normal.count,attrs.position.count);
    assert.ok(attrs.position.array.every(Number.isFinite));
    assert.ok(attrs.normal.array.every(Number.isFinite));
    assert.ok(mesh.userData.ownGeometry&&mesh.userData.ownMaterial);
    mesh.geometry.dispose();mesh.material.dispose();
  }
  assert.ok(triangles<25000);
});

test('calçamento alcança os dois portões sem levar construções para fora da base',()=>{
  const village=createVillageScenery();
  const [paths,houses]=village.children.map(mesh=>new Box3().setFromObject(mesh));
  assert.ok(paths.max.x>11&&paths.max.z>7&&paths.min.x< -15);
  const size=houses.getSize(new Vector3());
  assert.ok(houses.min.x>VILLAGE_BASE.left/50&&houses.max.x<VILLAGE_BASE.right/50&&houses.min.z>VILLAGE_BASE.top/50&&houses.max.z<VILLAGE_BASE.bottom/50);
  assert.ok(size.x>14&&size.z>11&&size.y>3);
});
