import test from 'node:test';
import assert from 'node:assert/strict';
import {useCombatAction,updateCombat} from '../src/systems/Combat.js';
import {updateProgression,xpForLevel} from '../src/systems/Progression.js';
import {applyAdventureSkills} from '../src/data/adventureSkills.js';
import {artFor,readAttackMode,setAttackMode} from '../src/data/combatArts.js';
const foe=(x,y,state='chase',id=1)=>({id,x,y,radius:9,hp:100,maxHp:100,territory:{state}});
const make=(id='guardian',w='blade')=>({mode:'adventure',state:'playing',viewMode:'first',gaze:{yaw:0},attackMode:'manual',
 player:{classId:id,x:0,y:0,hp:100,maxHp:100,level:1,nextXp:38,xp:0,facing:0,might:1,radius:12,magnet:60,speed:200},
 enemies:[],weapons:[{id:w,level:1,cooldown:0}],projectiles:[],effects:[],audio:{play(){}},floatTexts:[],drops:[],elapsed:1,
 addText(){},burst(){},ui:{showLevel(){throw Error('blocking level modal')}}});
test('F swings where the camera looks; misses cost time and no passive attacks in manual mode',()=>{
 const g=make(),front=foe(0,-80),side=foe(75,0,'chase',2),neutral=foe(3,-38,'idle',3);g.enemies=[side,neutral];
 updateCombat(g,.1);assert.equal(side.hp,100);assert.ok(useCombatAction(g,'attack'));assert.equal(side.hp,100);assert.equal(neutral.hp,100);
 g.enemies.push(front);assert.equal(useCombatAction(g,'attack'),false);updateCombat(g,.8);assert.equal(front.hp,100);
 assert.ok(useCombatAction(g,'attack'));assert.equal(front.hp,72);assert.equal(neutral.hp,100);
});
test('all class arts have independent cooldown, feedback, and honor neutral creatures and mastery',()=>{
 for(const [id,w] of [['guardian','blade'],['mage','bolt'],['ranger','dagger']]){
  const g=make(id,w),f=foe(0,-86),b=foe(0,84,'chase',2),n=foe(0,-33,'idle',3);
  g.enemies=[f,b,n];applyAdventureSkills(g.player,{skills:[{id:'technique',rank:2}]});
  assert.ok(useCombatAction(g,'art'));assert.equal(useCombatAction(g,'art'),false);assert.equal(g.artCooldown,artFor(g.player).cooldown);
  assert.equal(g.weapons[0].cooldown,0);updateCombat(g,.22);
  assert.equal(n.hp,100);assert.equal(f.hp,100-Math.round(artFor(g.player).damage*1.2));
  assert.equal(b.hp<100,id==='mage');
 }
});
test('auto mode is optional; explicit casts and autoattacks cannot stack two basic attacks',()=>{
 const g=make('mage','bolt'),e=foe(0,-80);g.enemies=[e];g.attackMode='auto';
 assert.equal(useCombatAction(g,'attack'),false);updateCombat(g,0);assert.equal(g.projectiles.length,1);
 assert.ok(useCombatAction(g,'art'));assert.ok(e.hp<100);
});
test('no actions during menus, indoors, safe fields, death or within protected fortress',()=>{
 for(const patch of [{state:'menu'},{paused:true},{safeZoneOpen:true},{interior:{id:'casa'}},{campaign:{fortresses:[{}]}}]){
  const g=Object.assign(make(),patch);assert.equal(useCombatAction(g,'art'),false);assert.equal(useCombatAction(g,'attack'),false);assert.equal(g.effects.length,0);
 }
 const g=make();g.player.hp=0;assert.equal(useCombatAction(g,'art'),false);
});
test('expedition level-up no longer blocks or stores a second skill point; legacy mode is untouched',()=>{
 const g=make();g.player.xp=xpForLevel(1);updateProgression(g,.01);
 assert.equal(g.player.level,2);assert.equal(g.player.xp,0);assert.equal(g.weapons[0].level,2);
 assert.ok(!g.paused);assert.ok(!g.pauseReason);assert.match(g.interactionMessage,/nível 2/);
 const old=make();old.mode='survival';old.upgrades={};old.player.xp=38;old.ui.showLevel=()=>{};updateProgression(old,.01);assert.equal(old.pauseReason,'level');
});
test('mode preference has a safe fallback and can be changed without a writable storage',()=>{
 assert.equal(readAttackMode(),'manual');const g=make();assert.ok(setAttackMode(g,'auto'));assert.equal(g.attackMode,'auto');assert.ok(!setAttackMode(g,'bad'));
});
