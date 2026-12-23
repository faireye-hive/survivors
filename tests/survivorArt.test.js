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

test('Atlas: classes mantêm orçamentos próprios de malha e de chamadas', () => {
  for(const type of assets){
    const hero=buildSurvivorHero(type,helpers);
    assert.equal(hero.userData.edition,'atlas-expedition');
    let count=0,triangles=0;
    hero.traverse(o=>{if(o.isMesh){count++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
    const limit=type==='guardian'?16000:7400; // retrato e cabelo tridimensionais exclusivos
    assert.ok(count<=(type==='guardian'?16:19) && triangles<=limit,`${type}: ${count} meshes, ${triangles} triângulos`);
  }
});

test('Guardião: a espada sai da bainha apenas no golpe e o punho acompanha o quadril', async()=>{
  const {animateHero}=await import('../src/render/three/HeroMotion.js');
  const root=buildSurvivorHero('guardian',helpers),{rig}=root.userData;
  assert.equal(root.getObjectByName('sheathed'),rig.sheathed);
  assert.equal(rig.sheathed.parent,rig.torso);
  assert.equal(rig.gear.visible,false);
  assert.equal(rig.sheathed.visible,true);
  animateHero(root,{attackPose:.18,visualAttack:{kind:'blade',facing:0}},.1);
  assert.equal(rig.gear.visible,true);
  assert.equal(rig.sheathed.visible,false);
  animateHero(root,{attackPose:0},.3);
  assert.equal(rig.gear.visible,false);
  assert.equal(rig.sheathed.visible,true);
  animateHero(root,{attackPose:.2,visualAttack:{kind:'aura',facing:0}},.5);
  assert.equal(rig.gear.visible,false);
});

test('Guardião: rosto tem volume, pigmento e normais suaves, sem alterar as outras classes',()=>{
  const g=buildSurvivorHero('guardian',helpers),head=g.userData.rig.head;
  const headMesh=head.children.find(n=>n.isMesh),geom=headMesh.geometry;
  geom.computeBoundingBox();
  const size=geom.boundingBox.getSize(new THREE.Vector3());
  assert.ok(size.x>.25 && size.x<.4 && size.z>.25 && size.y>.34 && size.y<.49);
  const h=new THREE.Box3().setFromObject(g,true).getSize(new THREE.Vector3()).y;
  assert.ok(h/size.y>5.0 && h/size.y<6.5);
  assert.equal(headMesh.material.flatShading,false);
  const color=geom.getAttribute('color'),values=new Set();
  for(let i=0;i<color.count;i++)values.add(Math.round(color.getX(i)*1024));
  assert.ok(values.size>25,'gradientes do rosto conservados após compilar');
  const ranger=buildSurvivorHero('ranger',helpers);
  const r=ranger.userData.rig.head.children.find(n=>n.isMesh);
  assert.equal(r.material.flatShading,true);
  assert.notEqual(r.material,headMesh.material);
});
