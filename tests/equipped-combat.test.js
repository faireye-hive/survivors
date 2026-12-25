import test from 'node:test';
import assert from 'node:assert/strict';
import {activeWeapon} from '../src/data/activeWeapon.js';
import {useCombatAction,updateCombat} from '../src/systems/Combat.js';
import {beginGuard,guardedDamage,stepGuard} from '../src/systems/AdventureDefense.js';
import {updateEnemies} from '../src/systems/Enemies.js';
import {TERRITORIES} from '../src/data/territories.js';
import {getCampaign} from '../src/storage/Campaign.js';
import {beginCaveCombat,caveAttack,stepCaveCombat} from '../src/world/CaveCombat.js';
import {explorationRoomSpawn} from '../src/world/ExplorationRooms.js';
import {buildExpeditionWeapon,poseExpeditionWeapon,releaseExpeditionWeapon} from '../src/render/three/assets/ExpeditionWeapon.js';

const enemy=(id,x,y)=>({id,x,y,radius:16,hp:100,maxHp:100,territory:{state:'chase'}});
function game(){
 return {mode:'adventure',state:'playing',villageActive:false,viewMode:'first',gaze:{yaw:0},attackMode:'manual',
  player:{x:0,y:0,classId:'mage',facing:-Math.PI/2,might:1,armor:2,hp:100,radius:16,inv:0},
  weapons:[{id:'bolt',level:1,cooldown:0}],town:{wallet:{coins:32,quests:{},stock:{bows:1,swords:1},equipment:{weapon:null}}},
  projectiles:[],enemies:[],enemyShots:[],effects:[],floatTexts:[],drops:[],hazards:[],ui:{currentPanel:null},audio:{play(){}},burst(){},addText(){},finish(){}};
}
test('actual equipped weapon replaces class basic attack; bow travels and hits once',()=>{
 const g=game(),w=g.town.wallet,near=enemy(1,0,-90),far=enemy(2,0,-240);g.enemies=[near,far];
 assert.equal(activeWeapon(g).id,'bolt');
 w.equipment.weapon='trailblade';assert.equal(activeWeapon(g).id,'knife');
 assert.ok(useCombatAction(g,'attack'));assert.equal(near.hp,100,'knife shorter than sword');
 w.equipment.weapon='swords';assert.equal(useCombatAction(g,'attack'),false,'no reset by swapping');
 g.weapons[0].cooldown=0;assert.ok(useCombatAction(g,'attack'));assert.equal(near.hp,69);
 assert.equal(g.player.visualAttack.weapon,'sword');
 g.weapons[0].cooldown=0;w.equipment.weapon='bows';assert.ok(useCombatAction(g,'attack'));
 assert.equal(g.projectiles[0].kind,'bow');assert.equal(near.hp,69);
 updateCombat(g,.2);assert.equal(near.hp,42);assert.equal(far.hp,100);assert.equal(g.projectiles.length,0);
 delete w.stock.bows;assert.equal(activeWeapon(g).id,'bolt');
});
test('guard is directional, one hit only, has recovery, and cannot attack simultaneously',()=>{
 const g=game(),p=g.player;const hp={x:0,y:-40},back={x:0,y:40};
 assert.ok(useCombatAction(g,'guard'));assert.equal(useCombatAction(g,'attack'),false);
 assert.deepEqual(guardedDamage(p,20,back),{damage:18,blocked:false});
 assert.deepEqual(guardedDamage(p,20,hp),{damage:7,blocked:true});
 assert.deepEqual(guardedDamage(p,20,hp),{damage:18,blocked:false});
 assert.equal(beginGuard(p,0),false);stepGuard(p,1.5);assert.ok(beginGuard(p,0));
 g.ui.currentPanel='records';assert.equal(useCombatAction(g,'attack'),false);assert.equal(useCombatAction(g,'guard'),false);
});
test('equipped bow works in the existing cave using clear line and saved defeat mechanics',()=>{
 const g=game();g.town.wallet.equipment.weapon='bows';g.interior={id:'eco',actor:{...explorationRoomSpawn('eco'),facing:-Math.PI/2}};beginCaveCombat(g.interior,g.town.wallet);
 const state=g.interior.caveCombat,e=state.enemies[0];
 Object.assign(g.interior.actor,{x:e.x,y:e.y+135});g.gaze.yaw=0;
 assert.ok(caveAttack(g,'attack',()=>true));assert.equal(e.hp,43);assert.equal(state.trace.kind,'bow');
 state.attackCooldown=0;g.gaze.yaw=Math.PI;assert.ok(caveAttack(g,'attack',()=>true));assert.equal(e.hp,43);
});
test('territorial melee warns before damage and a step out of reach avoids it',()=>{
 const h=TERRITORIES.find(x=>x.id==='esqueleto-abadia'),g=game();
 Object.assign(g,{villageActive:true,campaign:getCampaign(),worldTime:0,elapsed:0,width:1280,height:720});g.player.level=1;
 Object.assign(g.player,{x:h.x,y:h.y+20});
 updateEnemies(g,.05);const e=g.enemies.find(e=>e.territory.id===h.id);assert.ok(e.meleeWindup>0);assert.equal(g.player.hp,100);
 g.player.y+=155;for(let i=0;i<14;i++)updateEnemies(g,.05);assert.equal(g.player.hp,100);
});
test('first-person equipment meshes are finite and posed in a bounded overlay',()=>{
 for(const id of ['knife','sword','bow','blade','dagger','bolt','aura']){
  const f=buildExpeditionWeapon(id,'guardian');
  for(const aspect of [.54,1.6])for(const guard of [0,.5]){poseExpeditionWeapon(f,id,aspect,1,true,false,{attackPose:.15},{guardPose:guard});f.root.updateMatrixWorld(true);f.root.traverse(o=>{if(o.isMesh)assert.ok(o.matrixWorld.elements.every(Number.isFinite));});}
  releaseExpeditionWeapon(f);
 }
});
