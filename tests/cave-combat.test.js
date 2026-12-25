import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CAVE_ENCOUNTERS,caveRecord,caveProgress,cleanCaveCombat,beginCaveCombat,caveTarget,collectCaveRelic,caveAttack,stepCaveCombat} from '../src/world/CaveCombat.js';
import {explorationRoomSpawn,explorationRoomWalkable,moveInExplorationRoom} from '../src/world/ExplorationRooms.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {canUseCombatActions,useCombatAction} from '../src/systems/Combat.js';
import {populateCaveCombat} from '../src/render/three/assets/CaveCombatScenery.js';
function fixture(id='eco'){
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const g={state:'playing',paused:false,attackMode:'manual',viewMode:'first',gaze:{yaw:0},ui:{currentPanel:null},interior:{id,actor:{...explorationRoomSpawn(id),facing:-Math.PI/2}},town:{wallet:loadTownWallet(storage)},player:{hp:100,might:1,armor:0,classId:'guardian'},weapons:[{id:'blade',level:1}],artCooldown:0};
 beginCaveCombat(g.interior,g.town.wallet);
 return {g,storage,write:w=>saveTownWallet(w,storage)};
}
function aim(g,e,offset=62){
 Object.assign(g.interior.actor,{x:e.x,y:e.y+offset});g.gaze.yaw=0;
}
test('cave encounters and caches are reachable from the real entrance with collision',()=>{
 for(const [id,c] of Object.entries(CAVE_ENCOUNTERS)){
  const p=explorationRoomSpawn(id),queue=[p],seen=new Set(),targets=[...c.enemies,c.cache],found=new Set();
  for(let i=0;i<queue.length&&found.size<targets.length;i++){
   const n=queue[i];for(const t of targets)if(Math.hypot(n.x-t.x,n.y-t.y)<34)found.add(t);
   for(const [dx,dy] of [[22,0],[-22,0],[0,22],[0,-22]]){
    const x=n.x+dx,y=n.y+dy,k=x+':'+y;if(seen.has(k)||!explorationRoomWalkable(id,x,y,24))continue;seen.add(k);
    const moved=moveInExplorationRoom(id,n,dx,dy,24);if(Math.hypot(moved.x-x,moved.y-y)<.01)queue.push({x,y});
   }
  }
  assert.equal(found.size,targets.length,id);
 }
});
test('sealed cache, directional combat, cooldown, saved defeat, one-time relic and reload',()=>{
 const {g,storage,write}=fixture(),state=g.interior.caveCombat,e=state.enemies[0],cache=CAVE_ENCOUNTERS.eco.cache;
 Object.assign(g.interior.actor,cache);
 assert.match(caveTarget(g.interior,g.town.wallet).label,/selado/);
 assert.equal(collectCaveRelic(g,'eco',write).ok,false);
 aim(g,e);assert.equal(canUseCombatActions(g),true);
 g.gaze.yaw=Math.PI;assert.equal(caveAttack(g,'attack',write),true);assert.equal(e.hp,e.maxHp);
 assert.equal(caveAttack(g,'attack',write),false);state.attackCooldown=0;
 g.gaze.yaw=0;assert.equal(caveAttack(g,'attack',write),true);assert.equal(e.hp,42);
 state.attackCooldown=0;assert.equal(caveAttack(g,'attack',write),true);assert.equal(e.hp,14);
 state.attackCooldown=0;assert.equal(caveAttack(g,'attack',()=>false),true);assert.equal(e.hp,14);assert.equal(caveRecord(g.town.wallet,'eco').defeated,0);
 state.attackCooldown=0;assert.equal(caveAttack(g,'attack',write),true);assert.equal(e.hp,0);assert.equal(canUseCombatActions(g),false);
 assert.equal(caveRecord(loadTownWallet(storage),'eco').defeated,1);
 assert.equal(collectCaveRelic(g,'eco',write).ok,false,'must reach physical cache');
 Object.assign(g.interior.actor,cache);const coins=g.town.wallet.coins;
 assert.equal(collectCaveRelic(g,'eco',()=>false).ok,false);assert.equal(g.town.wallet.coins,coins);
 assert.equal(collectCaveRelic(g,'eco',write).ok,true);assert.equal(g.town.wallet.coins,coins+12);
 assert.equal(collectCaveRelic(g,'eco',write).ok,true);assert.equal(g.town.wallet.coins,coins+12);
 const restored=loadTownWallet(storage);assert.equal(restored.coins,coins+12);assert.equal(caveProgress(restored)[0].recovered,true);
 const room={id:'eco',actor:explorationRoomSpawn('eco')};beginCaveCombat(room,restored);assert.equal(room.caveCombat.enemies[0].hp,0);
});
test('combat cannot strike through a water gap and no actions work while panel is open',()=>{
 const {g,write}=fixture('eco'),e=g.interior.caveCombat.enemies[0];
 Object.assign(e,{x:132.5,y:-198.75});Object.assign(g.interior.actor,{x:-132.5,y:-198.75});g.weapons[0].id='bolt';g.gaze.yaw=Math.PI/2;
 assert(caveAttack(g,'attack',write));assert.equal(e.hp,e.maxHp);
 g.ui.currentPanel='records';assert.equal(caveAttack(g,'attack',write),false);
});
test('telegraphed hits can be dodged, hit only if remaining in circle, and retreat safely at 1 PV',()=>{
 const {g,write}=fixture(),e=g.interior.caveCombat.enemies[0];aim(g,e);
 stepCaveCombat(g,.1,write);assert.equal(e.phase,'windup');assert.equal(g.player.hp,100);
 Object.assign(g.interior.actor,{x:0,y:430});
 for(let i=0;i<14;i++)stepCaveCombat(g,.1,write);
 assert.equal(g.player.hp,100);
 e.phase='idle';e.timer=0;aim(g,e);stepCaveCombat(g,.1,write);
 for(let i=0;i<14;i++)stepCaveCombat(g,.1,write);
 assert.equal(g.player.hp,90);
 e.phase='idle';e.timer=0;g.player.hp=3;aim(g,e);stepCaveCombat(g,.1,write);
 for(let i=0;i<14;i++)stepCaveCombat(g,.1,write);
 assert.equal(g.player.hp,1);assert.equal(g.interior.actor.y,explorationRoomSpawn('eco').y);
});
test('spiders persist individual defeat, render finite actors, and cache is exposed only after both',()=>{
 const {g,write,storage}=fixture('teia'),state=g.interior.caveCombat;
 aim(g,state.enemies[0]);state.enemies[0].hp=1;
 assert(caveAttack(g,'attack',write));assert.equal(state.enemies[0].hp,0);assert.equal(caveRecord(loadTownWallet(storage),'teia').defeated,1);
 const root=new T.Group(),render=populateCaveCombat(root,'teia');assert.equal(typeof render,'function');
 render(g,1,false);const count=root.children.length;render(g,1.5,false);assert.equal(root.children.length,count);
 assert.equal(caveProgress(g.town.wallet)[1].defeated,1);
 assert.equal(cleanCaveCombat({version:1,records:{teia:{defeated:1,recovered:true}}}).records.teia.recovered,false);
});
