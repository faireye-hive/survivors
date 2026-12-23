import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TERRITORIES} from '../src/data/territories.js';
import {savedHeroClass,saveHeroClass,HERO_CLASS_KEY} from '../src/storage/HeroClass.js';
import {loadTownWallet,saveTownWallet,TOWN_WALLET_KEY} from '../src/world/TownLife.js';
import {bondAction,befriendBat,giveBatSpace,stepFamiliar,releaseBond,bondedHome,lineToAnimal} from '../src/world/RangerBond.js';
import {populateTerritories} from '../src/systems/TerritorialEnemies.js';
const state=()=>{const m=new Map();return {setItem:(k,v)=>m.set(k,v),getItem:(k)=>m.get(k)??null};};
const home=TERRITORIES.find(h=>h.id==='morcego-rio');
function sample(){
 const s=state(),pos={x:home.x,y:home.y},e={...pos,hp:1,type:'bat',territory:{...home,aggressive:false,state:'idle'}};
 const g={state:'playing',mode:'adventure',villageActive:true,worldTime:32,player:{x:pos.x+13,y:pos.y+30,classId:'ranger',facing:.3,level:1},town:{wallet:loadTownWallet(s)},enemies:[e],campaign:{fortresses:[]},farm:{plots:[]}};
 return {s,e,g,write:w=>saveTownWallet(w,s)};
}
test('first contact, food, retreat, trust and release are distinct and atomic',()=>{
 const {e,g,s,write}=sample(),w=g.town.wallet,coins=w.coins;
 assert.equal(bondAction(g,e)?.id,'observe');assert.ok(befriendBat(g,e,'observe',write).ok);
 assert.equal(befriendBat(g,e,'observe',write).ok,false);
 assert.ok(!befriendBat(g,e,'offer',()=>false).ok);assert.equal(w.stock.meals,1);
 assert.ok(befriendBat(g,e,'offer',write).ok);assert.equal(w.stock.meals,0);
 assert.equal(bondAction(g,e).id,'wait');assert.ok(!befriendBat(g,e,'invite',write).ok);
 giveBatSpace(g);assert.equal(g.bondSpace,null);
 const x=g.player.x;g.player.x+=190;giveBatSpace(g);g.player.x=x;
 assert.ok(befriendBat(g,e,'invite',write).ok);assert.equal(g.enemies.length,0);assert.equal(w.coins,coins);
 assert.equal(loadTownWallet(s).rangerBond.stage,3);assert.equal(bondedHome(g),home.id);
 assert.equal(releaseBond(g,()=>false),false);assert.ok(bondedHome(g));assert.ok(releaseBond(g,write));
 assert.equal(loadTownWallet(s).rangerBond,undefined);assert.equal(w.stock.meals,0);assert.equal(g.familiarPosition,null);
});
test('only local, awake, nonaggressive territorial animals are approachable by the correct class',()=>{
 for(const alter of [
   (g,e)=>{g.player.classId='mage';},(g,e)=>{g.paused=true;},(g,e)=>{g.interior={id:'house'};},
   (g,e)=>{g.player.x+=190;},(g,e)=>{g.enemies=[];},(g,e)=>{e.elite=true;},(g,e)=>{e.patrol={};},
   (g,e)=>{e.type='spider';},(g,e)=>{e.territory.aggressive=true;},(g,e)=>{e.territory.life={activity:'sleeping'};},
   (g,e)=>{e.territory.id='inventado';},(g,e)=>{g.enemies.push({...e,territory:{state:'chase'}});},
   (g,e)=>{g.town.wallet.rangerBond={version:2};},(g,e)=>{g.town.wallet.rangerBond={version:1,home:'morcego-bosque',stage:1};},
   (g,e)=>{g.viewMode='first';g.player={...g.player,x:e.x,y:e.y+70};g.gaze={yaw:Math.PI};},
 ]){
   const {g,e,write}=sample();alter(g,e);assert.equal(bondAction(g,e),null);assert.ok(!befriendBat(g,e,'observe',write).ok);
 }
 const {g}=sample();g.campaign.fortresses=[{}];assert.equal(lineToAnimal(g,{x:535,y:-200},{x:568,y:-200}),false);
});
test('old wallets survive; future versions stay read-only for this skill; class preference tolerates unavailable storage',()=>{
 const s=state();s.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:19,stock:{meals:5},kitchen:{version:1,served:3,menu:1}}));
 const w=loadTownWallet(s);assert.equal(w.coins,19);assert.equal(w.stock.meals,5);assert.equal(w.rangerBond,undefined);assert.equal(w.kitchen.served,3);
 s.setItem(TOWN_WALLET_KEY,JSON.stringify({...w,rangerBond:{version:5,something:'new'}}));
 assert.deepEqual(loadTownWallet(s).rangerBond,{version:5,something:'new'});
 for(const id of ['guardian','mage','ranger']){assert.ok(saveHeroClass(id,s));assert.equal(savedHeroClass(s),id);}
 assert.equal(saveHeroClass('constructor',s),false);s.setItem(HERO_CLASS_KEY,'not-a-class');assert.equal(savedHeroClass(s),null);
 assert.equal(saveHeroClass('mage',{setItem(){throw Error();}}),false);
});
test('a saved ally follows once outside combat and remains at home on other classes',()=>{
 const {g}=sample();g.town.wallet.rangerBond={version:1,home:home.id,stage:3};g.enemies=[];
 const visited=[];populateTerritories(g,(_g,type,opt)=>{visited.push(opt.position.id);return null;});
 assert.ok(visited.length>1);assert.ok(!visited.includes(home.id));stepFamiliar(g,.03);
 assert.ok(g.familiarPosition);assert.equal(g.enemies.length,0);g.player.x+=45;stepFamiliar(g,.06);
 assert.ok(Number.isFinite(g.familiarPosition.x));assert.equal(g.enemies.length,0);
 g.player.classId='guardian';stepFamiliar(g,.03);assert.equal(g.familiarPosition.x,home.x);assert.equal(g.familiarPosition.y,home.y);
 g.interior={id:'house'};stepFamiliar(g,.03);assert.equal(g.familiarPosition,null);
});
