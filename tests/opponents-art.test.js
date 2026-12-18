import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ENEMIES } from '../src/data/enemies.js';
import { creature, animateActor, group, part, compileModel, disposeModelResources } from '../src/render/three/Models.js';
import { buildPickup } from '../src/render/three/Opponents.js';

const meshes = root => {
  const result = [];
  root.traverse(node => { if (node.isMesh) result.push(node); });
  return result;
};

test('a horda compartilha geometria compilada sem compartilhar pivôs ou transformações', () => {
  const originalSpecs = JSON.stringify(ENEMIES);
  for (const type of Object.keys(ENEMIES)) {
    const a = creature(type), b = creature(type);
    const aMeshes = meshes(a), bMeshes = meshes(b);
    assert.equal(aMeshes.length, bMeshes.length);
    assert.ok(aMeshes.length <= (type === 'skeleton' || type === 'colossus' ? 16 : 4), type);
    assert.notEqual(a.userData.model, b.userData.model);
    assert.deepEqual(aMeshes.map(node => node.geometry.uuid), bMeshes.map(node => node.geometry.uuid));
    assert.ok(aMeshes.every(node => !node.userData.ownGeometry));
    animateActor(a, {id: 2, vx: 30, vy: 15, facing: .8}, 2.25);
    assert.notEqual(a.userData.model.rotation.y, b.userData.model.rotation.y);
    if (type === 'bat') assert.notEqual(a.userData.wings[0].rotation.z, b.userData.wings[0].rotation.z);
    assert.ok(!new T.Box3().setFromObject(a).isEmpty());
  }
  assert.equal(JSON.stringify(ENEMIES), originalSpecs);
});

test('coletáveis têm pivôs independentes, sem sombras e sem alterar os dados', () => {
  const tools = {group, part, compileModel};
  const kinds = ['xp', 'heal', 'wood', 'stone', 'relic'];
  const counts = kinds.map((kind, index) => {
    const drop = Object.freeze({kind, value: 1, x: index, y: 3, life: 20});
    const first = buildPickup(drop, tools);
    const second = buildPickup({...drop, x: 42}, tools);
    const parts = meshes(first);
    assert.equal(first.userData.pickupKind, kind);
    assert.ok(parts.every(node => !node.castShadow && !node.receiveShadow));
    assert.ok(parts.every(node => !node.userData.ownGeometry));
    assert.deepEqual(parts.map(node => node.geometry.uuid), meshes(second).map(node => node.geometry.uuid));
    assert.notEqual(first.userData.item, second.userData.item);
    assert.equal(drop.life, 20);
    return parts.length;
  });
  assert.equal(counts[0], 1, 'a joia de XP comum precisa de apenas uma malha');
  assert.ok(new Set(counts).size >= 3);
});

test('reiniciar o renderer libera os modelos de referência', () => {
  const spider = creature('spider');
  const geometry = meshes(spider)[0].geometry;
  let disposed = 0;
  geometry.addEventListener('dispose', () => { disposed += 1; });
  disposeModelResources();
  assert.equal(disposed, 1);
  assert.notEqual(meshes(creature('spider'))[0].geometry, geometry);
});
