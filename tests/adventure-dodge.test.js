import test from 'node:test';
import assert from 'node:assert/strict';
import {beginDodge,beginGuard,guardedDamage,stepGuard,staminaOf,dodgeVector,DODGE_SPEED,STAMINA_MAX,DODGE_COST,GUARD_COST,cancelDodge} from '../src/systems/AdventureDefense.js';
import {useCombatAction,updateCombat} from '../src/systems/Combat.js';
import {updateEnemyShots,updateHazards} from '../src/systems/Enemies.js';
import {beginCaveCombat,stepCaveCombat} from '../src/world/CaveCombat.js';
import {explorationRoomSpawn,explorationRoomWalkable} from '../src/world/ExplorationRooms.js';
import {Game} from '../src/engine/Game.js';

function fixture(){
 const g=Object.assign(Object.create(Game.prototype),{
  mode:'adventure',state:'playing',viewMode:'first',gaze:{yaw:0,pitch:0},attackMode:'manual',
  player:{x:0,y:0,armor:2,hp:100,radius:16,inv:0,facing:0,might:1,speed:205,classId:'guardian'},
  town:{wallet:{coins:32,quests:{},stock:{},equipment:{}}},
  weapons:[{id:'blade',cooldown:0,level:1}],effects:[],projectiles:[],floatTexts:[],enemies:[],enemyShots:[],hazards:[],
  ui:{currentPanel:null,update(){}},audio:{play(){}},input:{vector:()=>({x:1,y:0}),consumeKey:()=>false},
  updateRoomTarget(){},burst(){},addText(){},finish(){}
 });return g;
}
test('finite stamina: recovery begins only after delay; no free dodge or guard',()=>{
 const p={};assert.equal(staminaOf(p),100);
 assert.ok(beginDodge(p,{x:0,y:0},0));assert.equal(p.stamina,STAMINA_MAX-DODGE_COST);
 assert.equal(beginDodge(p,{x:1,y:1},0),false);
 assert.equal(beginGuard(p,0),false);
 stepGuard(p,.5);assert.equal(p.stamina,66);assert.equal(p.dodgePose,0);
 stepGuard(p,.3);assert.equal(p.stamina,66);
 assert.ok(beginDodge(p,{x:1,y:0},0));stepGuard(p,.73);assert.equal(p.stamina,32);
 assert.equal(beginDodge(p,{x:1,y:0},0),false);
 assert.ok(beginGuard(p,0));assert.equal(p.stamina,32-GUARD_COST);
 stepGuard(p,10);assert.equal(staminaOf(p),100);assert.equal(p.guardPose,0);
});
test('dodge locks direction, uses view-relative input, and rejects attacks during impulse',()=>{
 const g=fixture();g.gaze.yaw=Math.PI/2;
 assert.ok(useCombatAction(g,'dodge'));const v=dodgeVector(g.player);
 assert.ok(Math.abs(v.x)<1e-8);assert.ok(Math.abs(v.y-DODGE_SPEED)<1e-8);
 assert.equal(useCombatAction(g,'attack'),false);assert.equal(useCombatAction(g,'art'),false);assert.equal(useCombatAction(g,'guard'),false);
 g.attackMode='auto';g.enemies.push({id:1,x:50,y:0,radius:12,hp:50,territory:{state:'chase'}});
 updateCombat(g,.1);assert.equal(g.enemies[0].hp,50);
 cancelDodge(g.player);assert.equal(dodgeVector(g.player),null);
 stepGuard(g.player,1.2);g.input.vector=()=>({x:0,y:0});
 assert.ok(useCombatAction(g,'dodge'));assert.ok(g.player.dodgeX<-.99);assert.ok(Math.abs(g.player.dodgeY)<1e-8);
});
test('i-frame is only for direct hits, not ground hazards; dodge does not grant generic invincibility',()=>{
 const g=fixture(),p=g.player;
 assert.ok(beginDodge(p,{x:0,y:1},0));
 assert.deepEqual(guardedDamage(p,20,{x:0,y:-1}),{damage:0,blocked:false,dodged:true});
 assert.deepEqual(guardedDamage(p,20,null),{damage:18,blocked:false});
 g.enemyShots.push({x:-60,y:0,vx:300,vy:0,life:1,radius:8,damage:20});
 updateEnemyShots(g,.25);assert.equal(p.hp,100);assert.equal(p.inv,0);
 g.hazards.push({x:0,y:0,radius:55,damage:20,life:3,warmup:0});
 updateHazards(g,.1);assert.equal(p.hp,82);
 stepGuard(p,.35);assert.deepEqual(guardedDamage(p,20,{x:0,y:-1}),{damage:18,blocked:false});
});
test('actual cave step follows collision map and cannot evade from a menu',()=>{
 const g=fixture();g.interior={id:'eco',time:0,actor:{...explorationRoomSpawn('eco'),facing:0}};
 const room=g.interior;beginCaveCombat(room,g.town.wallet);
 const e=room.caveCombat.enemies[0],p=room.actor;
 // Adjacent to a walkable room wall, exercise impulse through existing room collision.
 const actor0={...p};assert.ok(explorationRoomWalkable(room.id,p.x,p.y,g.player.radius));
 assert.ok(useCombatAction(g,'dodge'));
 let moved=0;
 for(let i=0;i<6;i++){
  const before={...p};Game.prototype.stepRoom.call(g,.04);
  assert.ok(explorationRoomWalkable(room.id,p.x,p.y,g.player.radius));
  moved+=Math.hypot(p.x-before.x,p.y-before.y);stepGuard(g.player,.04);
 }
 assert.ok(moved>0);assert.ok(moved<=g.player.speed*.82*DODGE_SPEED*.24+1e-6);
 assert.ok(Math.hypot(p.x-actor0.x,p.y-actor0.y)<=moved+1e-6);
 // A locked direct strike at the hero's present position misses in the window.
 Object.assign(e,{x:p.x,y:p.y,phase:'windup',timer:.01,aimX:p.x,aimY:p.y});
 const hp=g.player.hp;stepCaveCombat(g,.04,()=>true);assert.equal(g.player.hp,hp);assert.match(g.interactionMessage,/Esquiva/);
 g.ui.currentPanel='records';assert.equal(useCombatAction(g,'dodge'),false);
});
test('no dodge in safe areas or other traversal modes',()=>{
 for(const patch of [{mode:'survival'},{paused:true},{eagleFlight:{}},{safeZoneOpen:true},{campaign:{fortresses:[{}]}},{interior:{id:'celestial'}}]){
   const g=Object.assign(fixture(),patch);assert.equal(useCombatAction(g,'dodge'),false);assert.equal(staminaOf(g.player),100);
 }
});
