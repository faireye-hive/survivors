import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildSurvivorHero} from '../src/render/three/assets/SurvivorHero.js';
import {compileModel,group,material,part} from '../src/render/three/Models.js';

const assets = ['guardian', 'mage', 'ranger'];
const helpers = {compileModel,group,material,part};

test('playable hero models share a correctly grounded articulated rig', () => {
  for (const type of assets) {
    const hero=buildSurvivorHero(type,helpers);
    const {rig,model,asset}=hero.userData;
    assert.equal(asset,'survivor-v2');
    assert.equal(rig.left.parent,model);
    assert.equal(rig.right.parent,model);
    assert.equal(rig.kneeL.parent,rig.left);
    assert.equal(rig.kneeR.parent,rig.right);
    assert.equal(rig.footL.parent,rig.kneeL);
    assert.equal(rig.footR.parent,rig.kneeR);
    assert.equal(rig.armL.parent,rig.torso);
    assert.equal(rig.head.parent,rig.torso);
    assert.equal(rig.forearmR.parent,rig.armR);
    assert.equal(rig.gear.parent,rig.forearmR);
    assert.equal(rig.cloakTip.parent,rig.cloak);
    assert.equal(Boolean(rig.scarf),type==='ranger');
    const bounds=new THREE.Box3().setFromObject(hero,true);
    assert.ok(Math.abs(bounds.min.y)<.018,`${type}: ${bounds.min.y}`);
    assert.ok(bounds.max.y>=2.15 && bounds.max.y<=2.85,`${type} height ${bounds.max.y}`);
  }
});

test('each compiled hero has finite meshes and a bounded render cost', () => {
  const silhouetteBounds=new Set();
  for (const type of assets) {
    const hero=buildSurvivorHero(type,helpers);
    let draws=0,triangles=0;
    hero.traverse(mesh=>{
      if(!mesh.isMesh)return;
      draws++;
      const pos=mesh.geometry.getAttribute('position');
      assert.ok(pos.array.every(Number.isFinite));
      triangles+=(mesh.geometry.index?.count??pos.count)/3;
    });
    assert.ok(draws<=28,`${type}: ${draws} meshes`);
    assert.ok(triangles<=16_000,`${type}: ${triangles} triangles`);
    const bounds=new THREE.Box3().setFromObject(hero,true);
    silhouetteBounds.add(bounds.getSize(new THREE.Vector3()).toArray().map(value=>value.toFixed(2)).join('/'));
  }
  assert.equal(silhouetteBounds.size,assets.length);
});

test('Atlas: acessórios acompanham o rig sem aumentar o custo da versão anterior', () => {
  for(const type of assets){
    const hero=buildSurvivorHero(type,helpers);
    assert.equal(hero.userData.edition,'atlas-expedition');
    let count=0,triangles=0;
    hero.traverse(o=>{if(o.isMesh){count++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
    assert.ok(count<=19 && triangles<=7400,`${type}: ${count} meshes, ${triangles} triângulos`);
  }
});
