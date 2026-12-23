import test from 'node:test';
import assert from 'node:assert/strict';
import {AERIE_ID,AERIE_REFUGE,MATRIARCH,NEST,OBSERVATIONS,observationNear,updateNestGuard} from '../src/world/DragonAerie.js';
import {EXPLORATION_BY_ID,explorationBlocked,loadDiscoveries,recordDiscovery} from '../src/world/Exploration.js';
import {EXPLORATION_ROOMS,explorationRoomWalkable,explorationRoomSpawn,explorationExitNear} from '../src/world/ExplorationRooms.js';
import {loadDragonArt} from '../src/render/three/assets/aerie/Delivery.js';
import {buildInteriorScene} from '../src/render/three/InteriorScenes.js';
import {QUESTS,acceptQuest,claimQuest,noteQuestEvent,normalizeQuestLog} from '../src/world/Quests.js';
const actorAt=({x,z})=>({x:x*50,y:z*50,vx:0,vy:0});
const site=EXPLORATION_BY_ID[AERIE_ID];
const inside=p=>explorationRoomWalkable(AERIE_ID,p.x,p.y,16);
test('a bifurcação é distante da cidade, com porta frontal desimpedida e pilares sólidos',()=>{
  assert.ok(Math.hypot(site.mx,site.mz)>60);
  const s=Math.sin(site.yaw),c=Math.cos(site.yaw);
  const fixture=(x,z)=>[(site.mx+x*c+(z-.8)*s)*50,(site.mz-x*s+(z-.8)*c)*50];
  assert.equal(explorationBlocked(...fixture(0,.30),16),false);
  assert.equal(explorationBlocked(...fixture(2.8,-.67),16),true);
  assert.equal(explorationBlocked(...fixture(0,-3),16),true);
  assert.equal(explorationExitNear(AERIE_ID,explorationRoomSpawn(AERIE_ID)).id,'entry');
});
test('as duas pistas e o refúgio são acessíveis sem invadir o ninho; o corpo da matriarca é sólido',()=>{
  for(const point of [AERIE_REFUGE,...OBSERVATIONS]){
    const p=actorAt(point);assert.ok(inside(p));
    assert.ok(Math.hypot(point.x-NEST.x,point.z-NEST.z)>NEST.radius);
  }
  for(const point of OBSERVATIONS)assert.equal(observationNear(actorAt(point)).id,point.id);
  assert.equal(observationNear(actorAt(NEST)),undefined);
  assert.equal(inside(actorAt(MATRIARCH)),false);
  assert.equal(EXPLORATION_ROOMS[AERIE_ID].exits.length,1);
});
test('aviso cancelável, recuo sem dano e sem contador carregado fora do ninho',()=>{
  const room={actor:actorAt(NEST)};room.actor.hp=11;
  assert.equal(updateNestGuard(room,.1),'warning');
  for(let i=0;i<20;i++)assert.equal(updateNestGuard(room,.1),null);
  Object.assign(room.actor,actorAt(OBSERVATIONS[0]));assert.equal(updateNestGuard(room,.1),null);
  assert.equal(room.guardTime,0);
  Object.assign(room.actor,actorAt(NEST));assert.equal(updateNestGuard(room,.1),'warning');
  const events=Array.from({length:80},()=>updateNestGuard(room,.1)).filter(Boolean);
  assert.deepEqual(events,['gust']);assert.equal(room.actor.hp,11);
  assert.deepEqual(room.actor,{...actorAt(AERIE_REFUGE),hp:11});assert.equal(room.guardTime,0);
});
test('a terceira asa só paga uma vez e não altera outros registros de missão',()=>{
  const w={coins:0,quests:{}},q=QUESTS.find(q=>q.id==='dragoes');acceptQuest(w,q.id);
  for(const [event] of q.goals){assert.ok(noteQuestEvent(w,event));assert.equal(noteQuestEvent(w,event),null);}
  w.quests=normalizeQuestLog(w.quests);assert.equal(claimQuest(w,q.id),true);
  assert.equal(claimQuest(w,q.id),false);assert.equal(w.coins,30);
  const db=new Map(),store={setItem:(k,v)=>db.set(k,v),getItem:k=>db.get(k)};
  const d=loadDiscoveries(store);assert.ok(recordDiscovery(d,AERIE_ID,store));
  assert.equal(recordDiscovery(loadDiscoveries(store),AERIE_ID,store),false);
});
test('a família Blender é limitada a três, compartilha a malha juvenil e não gera novos atores ao atualizar',async()=>{
  const load=loadDragonArt();assert.equal(loadDragonArt(),load);await load;
  const {room,cutaway}=buildInteriorScene(AERIE_ID);
  const family=room.children.filter(n=>n.userData.dragonFamily);
  assert.deepEqual(family.map(m=>m.userData.dragonFamily.kind),['adult','juvenile','juvenile']);
  assert.equal(family[1].userData.dragonFamily.mesh.geometry,family[2].userData.dragonFamily.mesh.geometry);
  assert.equal(cutaway.length,1);const children=room.children.length;
  for(let i=0;i<1200;i++)room.userData.updateFamily(i/30,false,(i%5)/3);
  assert.equal(room.children.length,children);
  assert.ok(room.getObjectByName('Aviso da matriarca').visible);room.userData.updateFamily(1,true,0);
  assert.equal(room.getObjectByName('Aviso da matriarca').visible,false);
  let tris=0,meshes=0;room.traverse(n=>{if(n.isMesh){meshes++;tris+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;}});
  assert.ok(meshes<=6&&tris<80000,meshes+' meshes, '+tris+' triangles');
  room.userData.disposeFamily();assert.ok(family.every(n=>!n.userData.dragonFamily));
});
