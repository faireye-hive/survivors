import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {ExpeditionCompass} from '../src/render/three/assets/ExpeditionCompass.js';

test('bússola: caixa + agulha em duas malhas, norte gira para a esquerda ao olhar leste',()=>{
  for(const type of ['guardian','mage','ranger']){
    const c=new ExpeditionCompass(type);let meshes=0;c.hand.traverse(o=>{if(o.isMesh)meshes++;});assert.equal(meshes,2);
    c.pose(1.5,0,0,false,false);const north=c.needle.rotation.z;
    c.pose(1.5,Math.PI/2,0,false,false);assert.ok(Math.abs(c.needle.rotation.z-north-Math.PI/2)<1e-7);
    c.dispose();
  }
});
test('bússola: mira e mapa ficam livres em retrato e paisagem, sem balanço no movimento reduzido',()=>{
  const c=new ExpeditionCompass('guardian');
  for(const a of [390/844,1,16/9]){
    c.pose(a,0,1,true,true);const y=c.hand.position.y;c.pose(a,0,2,true,true);assert.equal(c.hand.position.y,y);
    const b=new Box3().setFromObject(c.hand,true);assert.ok(b.max.x<-.03 && b.max.y<-.1);
    const center=b.getCenter(new Vector3());assert.ok(center.x>-a&&center.y>-.97);
  }
  c.dispose();
});
