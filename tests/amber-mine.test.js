import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {AMBER_MINE_ID as ID,AMBER_MINE_GUARDS,AMBER_MINE_CACHE,AMBER_MINE_LORE_POINT,AMBER_MINE_LORE,AMBER_MINE_REWARD,AMBER_MINE_RELIC} from '../src/world/AmberMine.js';
import {EXPLORATION_ROOMS,explorationExitNear,explorationRoomSpawn,explorationRoomWalkable,moveInExplorationRoom} from '../src/world/ExplorationRooms.js';
import {EXPLORATION_BY_ID,EXPLORATION_SITES,explorationNear,loadDiscoveries,recordDiscovery,tunnelExitSite} from '../src/world/Exploration.js';
import {CAVE_ENCOUNTERS,beginCaveCombat,caveAttack,caveRecord,caveTarget,collectCaveRelic,stepCaveCombat} from '../src/world/CaveCombat.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {adventureFinds} from '../src/ui/AdventureFinds.js';
import {createAmberMine} from '../src/render/three/assets/AmberMineScenery.js';
import {populateCaveCombat} from '../src/render/three/assets/CaveCombatScenery.js';

function storage(){
 const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
}
const U=50,room=EXPLORATION_ROOMS[ID];
const coords=q=>({x:q.x*U,y:q.z*U});
function path(start,goal,radius=16){
 const q=[{...start,parent:-1}],seen=new Set(),step=21;
 for(let i=0;i<q.length;i++){
  const p=q[i],k=p.x.toFixed(2)+','+p.y.toFixed(2);if(seen.has(k))continue;seen.add(k);
  if(Math.hypot(p.x-goal.x,p.y-goal.y)<28){
   const end=moveInExplorationRoom(ID,p,goal.x-p.x,goal.y-p.y,radius);
   if(Math.hypot(end.x-goal.x,end.y-goal.y)<.01){
    const route=[goal];for(let j=i;j>=0;j=q[j].parent)route.push(q[j]);route.reverse();return route;
   }
  }
  for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const to=moveInExplorationRoom(ID,p,dx,dy,radius);
   if(Math.hypot(to.x-p.x-dx,to.y-p.y-dy)<.01&&!seen.has(to.x.toFixed(2)+','+to.y.toFixed(2)))q.push({...to,parent:i});
  }
 }
 assert.fail('disconnected mine objective '+JSON.stringify(goal));
}
function walk(p,at){
 for(const q of path(p,at)){
  const to=moveInExplorationRoom(ID,p,q.x-p.x,q.y-p.y,16);
  assert.ok(Math.hypot(q.x-to.x,q.y-to.y)<.01);Object.assign(p,to);
 }
}
test('Mina do Âmbar: descoberta e retorno exclusivos do Novo Santuário, nenhum marco fantasma no Vale',()=>{
 const site=EXPLORATION_BY_ID[ID],s=storage(),found=loadDiscoveries(s);
 assert.ok(site.cityOnly);assert.equal(site.room,ID);assert.equal(site.face,'entry');
 assert.equal(EXPLORATION_SITES.some(q=>q.id===ID),false);
 assert.equal(explorationNear({x:0,y:0},site),false);
 assert.equal(recordDiscovery(found,ID,s),true);assert.equal(recordDiscovery(found,ID,s),false);
 assert.deepEqual([...loadDiscoveries(s)],[ID]);assert.equal(tunnelExitSite(ID,'entry'),site);
 assert.equal(explorationExitNear(ID,explorationRoomSpawn(ID)).id,'entry');
});
test('duas galerias e câmara norte: acesso real aos três guardiões, livro e relicário; cisterna intransponível',()=>{
 const entry=explorationRoomSpawn(ID);
 assert.equal(room.water.length,2);
 assert.ok(room.tiles.length>=45);
 assert.ok(AMBER_MINE_LORE.includes('Lente da Aurora'));
 for(const at of [AMBER_MINE_LORE_POINT,...AMBER_MINE_GUARDS,AMBER_MINE_CACHE]){
  const goal=coords(at),r=path(entry,goal);assert.ok(r.length>10);
  assert(explorationRoomWalkable(ID,goal.x,goal.y,24));
 }
 for(const w of room.water)assert.equal(explorationRoomWalkable(ID,w.x*U,w.z*U,16),false);
 assert.ok(AMBER_MINE_GUARDS[0].x<0&&AMBER_MINE_GUARDS[1].x>0&&AMBER_MINE_GUARDS[2].z<AMBER_MINE_LORE_POINT.z);
});
test('combate completo com os guardiões, persistência da derrota, recompensa única e retorno a pé',()=>{
 const s=storage(),w=loadTownWallet(s),g={
  state:'playing',viewMode:'first',attackMode:'manual',gaze:{yaw:0},
  interior:{id:ID,actor:{...explorationRoomSpawn(ID),facing:-Math.PI/2}},town:{wallet:w},
  player:{classId:'guardian',might:1,armor:3,hp:140},weapons:[{id:'blade',level:1}],artCooldown:0
 },write=q=>saveTownWallet(q,s);
 const c=beginCaveCombat(g.interior,w),p=g.interior.actor;
 assert.equal(c.enemies.length,3);assert.deepEqual(c.enemies.map(q=>q.hp),AMBER_MINE_GUARDS.map(q=>q.hp));
 assert.equal(collectCaveRelic(g,ID,write).ok,false,'fora de alcance');
 // Use collision-bound travel to each sentry, then real attacks/cooldown.
 for(let i=0;i<c.enemies.length;i++){
  const e=c.enemies[i];walk(p,{x:e.homeX,y:e.homeY+62});
  const before=e.hp;g.gaze.yaw=Math.PI;
  assert(caveAttack(g,'attack',write));assert.equal(e.hp,before,'golpe de costas não acerta');
  for(let j=0;j<20&&c.attackCooldown>0;j++)stepCaveCombat(g,.1,write);
  for(let hits=0;hits<12&&e.hp>0;hits++){
   g.gaze.yaw=Math.atan2(e.y-p.y,e.x-p.x)+Math.PI/2;
   assert(caveAttack(g,'attack',write));
   for(let j=0;j<20&&c.attackCooldown>0;j++)stepCaveCombat(g,.1,write);
  }
  assert.equal(e.hp,0,e.name);
  assert.equal(caveRecord(loadTownWallet(s),ID).defeated,(1<<(i+1))-1);
  assert.ok(g.player.hp>1,'jogador equipado não deveria precisar recuar');
 }
 walk(p,CAVE_ENCOUNTERS[ID].cache);
 assert.match(caveTarget(g.interior,w).label,/Recuperar/);
 const coins=w.coins;
 assert.equal(collectCaveRelic(g,ID,()=>false).ok,false);assert.equal(w.coins,coins);
 assert(collectCaveRelic(g,ID,write).ok);assert.equal(w.coins,coins+AMBER_MINE_REWARD);
 assert(collectCaveRelic(g,ID,write).ok);assert.equal(w.coins,coins+AMBER_MINE_REWARD);
 assert.ok(adventureFinds(loadTownWallet(s)).some(q=>q.name===AMBER_MINE_RELIC));
 const v={id:ID,actor:explorationRoomSpawn(ID)};beginCaveCombat(v,loadTownWallet(s));
 assert.equal(v.caveCombat.enemies.every(q=>q.hp===0),true);
 walk(p,explorationRoomSpawn(ID));assert.equal(explorationExitNear(ID,p).id,'entry');
});
test('as malhas do poço são finitas, agrupadas, iluminadas e não crescem a cada quadro',()=>{
 const root=createAmberMine(),lights=[],meshes=[];
 root.traverse(o=>{if(o.isMesh)meshes.push(o);if(o.isPointLight)lights.push(o);});
 assert.ok(meshes.length>3&&meshes.length<30);assert.equal(lights.length,7);
 let tris=0;for(const m of meshes){
  const p=m.geometry.getAttribute('position');assert.ok(p.array.every(Number.isFinite));
  tris+=(m.geometry.index?.count??p.count)/3;
 }
 assert.ok(tris<40000,tris+' triângulos');
 const scene=new T.Group(),update=populateCaveCombat(scene,ID),wallet=loadTownWallet(storage());
 const g={interior:{id:ID,actor:explorationRoomSpawn(ID)},town:{wallet}};beginCaveCombat(g.interior,wallet);
 update(g,0,false);const n=scene.children.length;
 update(g,2,true);update(g,4,false);assert.equal(scene.children.length,n);
});
