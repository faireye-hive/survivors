import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CAVE_ENCOUNTERS,beginCaveCombat,caveAttack,caveRecord,collectCaveRelic,stepCaveCombat,caveTarget} from '../src/world/CaveCombat.js';
import {spiderWarning,SPIDER_MATRIARCH,avoidSpiderCore} from '../src/world/SpiderBoss.js';
import {explorationRoomSpawn,explorationRoomWalkable,moveInExplorationRoom} from '../src/world/ExplorationRooms.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {beginGuard} from '../src/systems/AdventureDefense.js';
import {populateCaveCombat} from '../src/render/three/assets/CaveCombatScenery.js';

function fixture(){
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const g={state:'playing',paused:false,attackMode:'manual',viewMode:'first',gaze:{yaw:0},ui:{currentPanel:null},interior:{id:'teia',actor:{...explorationRoomSpawn('teia'),facing:-Math.PI/2}},town:{wallet:loadTownWallet(storage)},player:{hp:100,might:1,armor:0,classId:'guardian'},weapons:[{id:'blade',level:1}],artCooldown:0};
 const c=beginCaveCombat(g.interior,g.town.wallet),e=c.enemies[1],p=g.interior.actor;
 // Defeat the ordinary guardian through real combat rather than fabricating a
 // completed record; the subsequent tests isolate the boss encounter.
 Object.assign(p,{x:c.enemies[0].x,y:c.enemies[0].y+62});
 const write=w=>saveTownWallet(w,storage);
 assert(caveAttack(g,'attack',write));c.attackCooldown=0;
 assert(caveAttack(g,'attack',write));c.attackCooldown=0;assert.equal(c.enemies[0].hp,0);
 Object.assign(p,{x:e.x,y:e.y+65,attackPose:0});
 assert(explorationRoomWalkable('teia',p.x,p.y,16));
 return {g,c,e,p,write,storage};
}
function tick(g,write,s){for(let i=0;i<Math.ceil(s/.1);i++)stepCaveCombat(g,.1,write);}
function ready(g,e){e.phase='idle';e.timer=0;g.player.guardPose=0;g.player.guardCooldown=0;g.player.attackPose=0;}
test('Matriarca is a real two-phase boss with frozen, distinct and avoidable warnings',()=>{
 const {g,c,e,p,write}=fixture();
 assert.equal(e.maxHp,196);assert.equal(e.bossStage,1);
 stepCaveCombat(g,.1,write);assert.equal(e.bossPattern,'claw');assert.equal(g.player.hp,100);
 const w=spiderWarning(e);assert.equal(w.x,p.x);assert.equal(w.y,p.y);assert.equal(w.radius,SPIDER_MATRIARCH.strikes.claw.radius);
 // Move south down the reachable gallery, rather than teleport outside.
 for(let i=0;i<10;i++)Object.assign(p,moveInExplorationRoom('teia',p,0,10,16));
 assert(Math.hypot(p.x-w.x,p.y-w.y)>w.radius);tick(g,write,1.3);assert.equal(g.player.hp,100);
 // Come back and use the real frontal guard at the moment of impact.
 Object.assign(p,{x:e.x,y:e.y+65});ready(g,e);stepCaveCombat(g,.1,write);tick(g,write,.9);
 assert(beginGuard(g.player,-Math.PI/2));tick(g,write,.4);assert.equal(g.player.hp,95);assert.equal(g.player.guardPose,0);
 // Land ordinary weapon attacks until the carapace opens.
 ready(g,e);g.gaze.yaw=0;
 for(let i=0;i<4;i++){c.attackCooldown=0;assert(caveAttack(g,'attack',write));}
 assert.equal(e.hp,84);assert.equal(e.bossStage,2);assert.equal(e.phase,'recover');assert.match(g.interactionMessage,/Fase dois/);
 tick(g,write,1.2);assert.equal(e.bossPattern,'web');
 const web=spiderWarning(e);assert.equal(web.x,e.x);assert.equal(web.y,e.y);assert.equal(web.radius,112);assert.equal(web.ground,true);
 // Ground web hits even if a frontal guard is ready.
 assert(beginGuard(g.player,-Math.PI/2));tick(g,write,1.7);assert.equal(g.player.hp,76);
 tick(g,write,1.5);assert.equal(e.bossPattern,'frenzy');
});
test('boss death and reward save atomically; old completed saves stay completed',()=>{
 const {g,c,e,p,write,storage}=fixture();const wallet=g.town.wallet,start=wallet.coins;
 Object.assign(p,CAVE_ENCOUNTERS.teia.cache);assert.match(caveTarget(g.interior,wallet).label,/selado/);
 assert(!collectCaveRelic(g,'teia',write).ok);
 Object.assign(p,{x:e.x,y:e.y+65});
 while(e.hp>28){c.attackCooldown=0;assert(caveAttack(g,'attack',write));}
 const remaining=e.hp;c.attackCooldown=0;assert(caveAttack(g,'attack',()=>false));assert.equal(e.hp,remaining);assert.equal(caveRecord(wallet,'teia').defeated,1);
 c.attackCooldown=0;assert(caveAttack(g,'attack',write));assert.equal(e.hp,0);assert.equal(caveRecord(wallet,'teia').defeated,3);
 Object.assign(p,CAVE_ENCOUNTERS.teia.cache);assert(!collectCaveRelic(g,'teia',()=>false).ok);assert.equal(wallet.coins,start);
 assert(collectCaveRelic(g,'teia',write).ok);assert(collectCaveRelic(g,'teia',write).ok);assert.equal(wallet.coins,start+30);
 const restored=loadTownWallet(storage),room={id:'teia',actor:explorationRoomSpawn('teia')};
 assert.equal(restored.coins,start+30);assert(beginCaveCombat(room,restored).enemies.every(e=>e.hp===0));
 // The warden ID and bit position are unchanged from the prior release.
 assert.equal(CAVE_ENCOUNTERS.teia.enemies[1].id,'warden');assert(caveRecord(restored,'teia').recovered);
});
test('dodge web by crossing the marked perimeter; retreat is safe and rendering stays bounded',()=>{
 const {g,e,p,write}=fixture();e.hp=90;tick(g,write,1.4);assert.equal(e.bossPattern,'web');
 // Move further down the passage, where the web cannot reach.
 for(let i=0;i<12;i++)Object.assign(p,moveInExplorationRoom('teia',p,0,10,16));
 assert(Math.hypot(p.x-e.x,p.y-e.y)>112);tick(g,write,1.7);assert.equal(g.player.hp,100);
 const root=new T.Group(),render=populateCaveCombat(root,'teia');
 Object.assign(p,{x:e.x,y:e.y+65});ready(g,e);e.bossCycle=0;g.player.hp=10;
 stepCaveCombat(g,.1,write);assert.equal(e.bossPattern,'web');
 const count=root.children.length;
 render(g,1,false);render(g,2,true);assert.equal(root.children.length,count);
 for(const o of root.children)assert(o.position.toArray().every(Number.isFinite));
 tick(g,write,1.7);assert.equal(g.player.hp,1);assert.equal(p.y,explorationRoomSpawn('teia').y);assert.equal(e.bossPattern,null);
 assert.equal(caveRecord(g.town.wallet,'teia').defeated,1);
});

test('solid boss body preserves collision, tangential escape and the knife reach',()=>{
 const {g,e}=fixture(),room=g.interior,r=24,limit=e.boss.coreRadius+r;
 const from={x:e.x,y:e.y+95},to=moveInExplorationRoom('teia',from,0,-60,r);
 const n=avoidSpiderCore(room,from,to,r);
 assert(Math.abs(Math.hypot(n.x-e.x,n.y-e.y)-limit)<.02);
 assert(explorationRoomWalkable('teia',n.x,n.y,r));
 assert(limit<65+e.radius,'field knife can still hit from the contact edge');
 const outward=moveInExplorationRoom('teia',n,0,30,r);
 assert.deepEqual(avoidSpiderCore(room,n,outward,r),outward);
 const overlap={x:e.x,y:e.y+35};
 const escape=moveInExplorationRoom('teia',overlap,0,65,r);
 assert.deepEqual(avoidSpiderCore(room,overlap,escape,r),escape);
 const deeper=moveInExplorationRoom('teia',overlap,0,-10,r);
 assert.deepEqual(avoidSpiderCore(room,overlap,deeper,r),overlap);
 e.hp=0;assert.deepEqual(avoidSpiderCore(room,from,to,r),to);
});
