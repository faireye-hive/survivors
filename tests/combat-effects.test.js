import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CombatEffects} from '../src/render/three/CombatEffects.js';

const state = changes => ({player:{x:0,y:0,inv:0,radius:20},weapons:[],projectiles:[],enemyShots:[],
  effects:[],hazards:[],particles:[],enemies:[],elapsed:1,...changes});

test('spore warnings become visibly active without changing ellipse dimensions or simulation state',()=>{
  const scene=new T.Scene(), fx=new CombatEffects(scene,50);
  const hazard=Object.freeze({x:250,y:150,life:2,warmup:.6,radius:100});
  fx.update(state({hazards:[hazard]}),540,1);
  const first=fx.hazards.get(hazard);
  assert.deepEqual(first.position.toArray(),[5,0,3]);
  assert.deepEqual(first.scale.toArray(),[2,1,1.3]);
  assert.equal(first.userData.warning.visible,true);
  assert.equal(first.userData.active.visible,false);
  const active=Object.freeze({...hazard,warmup:0});
  fx.update(state({hazards:[active]}),540,1);
  assert.equal(first.parent,null);
  const next=fx.hazards.get(active);
  assert.deepEqual(next.scale.toArray(),[2,1,1.3]);
  assert.equal(next.userData.warning.visible,false);
  assert.equal(next.userData.active.visible,true);
  assert.ok(next.userData.disk.material.opacity>first.userData.disk.material.opacity);
  fx.destroy();
  assert.equal(scene.children.length,0);
});

test('shot batches and sparks are bounded, with stable telegraphs in reduced motion',()=>{
  const scene=new T.Scene(), motion={matches:false}, fx=new CombatEffects(scene,50,motion);
  const ranged={kind:'bolt',x:45,y:90,vx:0,vy:8,life:1};
  const particle={x:0,y:0,life:.3,duration:.6,radius:3,color:'#e7c98f'};
  const game=state({projectiles:Array.from({length:300},()=>ranged),enemyShots:[{...ranged,kind:'nova'}],
    particles:Array.from({length:300},()=>particle),player:{x:0,y:0,inv:.7,radius:20}});
  const hero=new T.Group();hero.visible=false;
  fx.update(game,540,2,hero);
  assert.equal(fx.shots.bolt[0].count,256);
  assert.equal(fx.shots.bolt[1].count,256);
  assert.equal(fx.shots.enemy[0].count,1);
  assert.equal(fx.particleGeometry.drawRange.count,240);
  assert.equal(fx.hurt.visible,true);
  assert.equal(hero.visible,true);
  const worldMatrix=new T.Matrix4();
  fx.shots.bolt[0].getMatrixAt(0,worldMatrix);
  const position=new T.Vector3().setFromMatrixPosition(worldMatrix).toArray();
  assert.ok(position.every((value,i)=>Math.abs(value-[.9,.65,1.8][i])<.001));

  motion.matches=true;
  fx.update(game,540,2,hero);
  assert.equal(fx.shots.bolt[0].count,256);
  assert.equal(fx.shots.bolt[1].count,0);
  assert.equal(fx.shots.enemy[0].count,1);
  assert.equal(fx.shots.enemy[1].count,0);
  assert.equal(fx.particleGeometry.drawRange.count,42);
  assert.equal(fx.hurt.visible,true);

  fx.update(state(),540,1);
  assert.equal(fx.shots.bolt[0].count,0);
  assert.equal(fx.particleGeometry.drawRange.count,0);
  const disposed=[];
  fx.geometries.edge.addEventListener('dispose',()=>disposed.push('edge'));
  fx.particleMaterial.addEventListener('dispose',()=>disposed.push('sparks'));
  fx.destroy();
  assert.equal(scene.children.length,0);
  assert.deepEqual(disposed,['sparks','edge']);
});

test('slash is grounded on the combat origin and hit glints are visual only',()=>{
  const fx=new CombatEffects(new T.Scene(),50);
  const slash=Object.freeze({kind:'slash',x:210,y:78,radius:100,angle:Math.PI/2,life:.2,duration:.23});
  const enemy=Object.freeze({x:250,y:310,hit:.12,hp:8,radius:24});
  fx.update(state({effects:[slash],enemies:[enemy]}),800,1);
  const node=fx.effects.get(slash);
  assert.deepEqual(node.position.toArray(),[4.2,0,2]);
  assert.deepEqual(node.scale.toArray(),[2,1,2]);
  assert.equal(node.rotation.y,-Math.PI/2);
  assert.ok(node.userData.accent.material.opacity<1);
  assert.equal(fx.hits.count,1);
  fx.update(state(),800,1);
  assert.equal(fx.effects.size,0);
  assert.equal(fx.hits.count,0);
  assert.equal(enemy.hp,8);
  fx.destroy();
});
