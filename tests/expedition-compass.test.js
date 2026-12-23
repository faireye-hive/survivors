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

test('bússola: oito rumos do mapa e do HUD coincidem com o norte físico no mostrador',async()=>{
  const {mapYaw}=await import('../src/ui/MapProjection.js');
  const {atlasDirection}=await import('../src/ui/AtlasCompass.js');
  const c=new ExpeditionCompass('guardian');
  for(const [i,dir] of ['N','NE','E','SE','S','SO','O','NO'].entries()){
    const yaw=i*Math.PI/4;
    c.pose(1.5,yaw,0,false,false);
    const physicalYaw=c.needle.rotation.z+c.hand.rotation.z;
    assert.equal(atlasDirection(physicalYaw),dir);
    assert.equal(atlasDirection(mapYaw({viewMode:'first',gaze:{yaw}},{facing:0})),dir);
  }
  c.pose(.5,NaN,0,false,true);assert.ok(Number.isFinite(c.needle.rotation.z));
  c.dispose();
});

test('bússola: malha do Blender é indexada, metal e tecido distintos, mangas de classe mantêm a mesma forma',()=>{
  const a=new ExpeditionCompass('guardian'),b=new ExpeditionCompass('mage');
  const batches=[a.hand.children[0],a.needle.children[0]];
  assert.ok(batches.every(o=>o.isMesh&&o.geometry.index));
  const triangles=batches.reduce((n,m)=>n+m.geometry.index.count/3,0);
  assert.ok(triangles>0&&triangles<=12500);
  const fixed=a.hand.children[0].geometry;
  const finish=fixed.getAttribute('finish');
  assert.equal(finish.count,fixed.getAttribute('position').count);
  let hasCloth=false,hasMetal=false;
  for(let i=0;i<finish.count;i++){
    hasCloth||=finish.getY(i)===0;hasMetal||=finish.getY(i)>.5;
  }
  assert.ok(hasCloth&&hasMetal);
  const other=b.hand.children[0].geometry;
  assert.deepEqual(fixed.getAttribute('position').array,other.getAttribute('position').array);
  assert.notDeepEqual(fixed.getAttribute('color').array,other.getAttribute('color').array);
  a.dispose();b.dispose();
});
