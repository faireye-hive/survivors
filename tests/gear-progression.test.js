import test from 'node:test';
import assert from 'node:assert/strict';
import {gearRank, gearStats, gearUpgradeOffer, improveGear, nearGearWorkshop, gearChange,
  availableForSale, applyEquipment, cleanGearRanks, GEAR_TIERS} from '../src/data/equipment.js';
import {loadTownWallet, saveTownWallet, TOWN_WALLET_KEY} from '../src/world/TownLife.js';
import {createTownEconomy, tradeTownGood} from '../src/world/TownEconomy.js';
import {activeWeapon} from '../src/data/activeWeapon.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
const setup=()=>({player:{might:1.2,armor:3},wallet:{coins:100,
  stock:{swords:2,bows:1,armour:1,ore:20,hide:20,wood:20,fibre:20},
  equipment:{weapon:null,armor:null},gearRanks:{},quests:{seed:'untouched'}}});
const clone=x=>JSON.parse(JSON.stringify(x));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
test('workshop is physical: Hugo must be nearby and present at forge',()=>{
  const g={town:{economy:{onsite:{hugo:'forge'}}},nearbyTownResident:()=>({node:'forge',moving:false})};
  assert.ok(nearGearWorkshop(g));
  g.nearbyTownResident=()=>null;assert.ok(!nearGearWorkshop(g));
  g.nearbyTownResident=()=>({node:'forge',moving:true});assert.ok(!nearGearWorkshop(g));
  g.nearbyTownResident=()=>({node:'forge',moving:false});g.town.economy.onsite.hugo='market';
  assert.ok(!nearGearWorkshop(g));
});
test('upgrade requires adventure level, location, wallet ownership, costs and successful save',()=>{
  const {wallet:w,player:p}=setup();const original=clone(w),old=clone(p);
  assert.ok(!improveGear(p,w,'swords',1,true,()=>true).ok);
  assert.ok(!improveGear(p,w,'swords',9,false,()=>true).ok);
  assert.ok(!improveGear(p,w,'clothes',9,true,()=>true).ok);
  assert.ok(!improveGear(p,w,'swords',2,true,()=>false).ok);
  assert.deepEqual(w,original);assert.deepEqual(p,old);
  const noCoins={...w,coins:0},noMaterial={...w,stock:{...w.stock,ore:0}};
  assert.ok(!gearUpgradeOffer(noCoins,'swords',2,true).ok);
  assert.ok(!gearUpgradeOffer(noMaterial,'swords',2,true).ok);
  assert.ok(!gearUpgradeOffer(w,'__proto__',99,true).ok);
});
test('tiers cost materials once; live power changes proportionally and ranks survive restart',()=>{
  const {wallet:w,player:p}=setup(),s=store(),save=next=>saveTownWallet(next,s);
  gearChange(p,w,'swords',save);p.might*=1.1;
  close(p.might,1.2*1.14*1.1);
  assert.ok(improveGear(p,w,'swords',2,true,save).ok);
  close(p.might,1.2*1.20*1.1);assert.equal(w.coins,94);assert.equal(w.stock.ore,19);assert.equal(w.stock.hide,19);
  assert.equal(w.stock.swords,2);assert.equal(gearStats('swords',w.gearRanks).tier,'Refinado');
  assert.ok(!improveGear(p,w,'swords',3,true,save).ok);
  assert.ok(improveGear(p,w,'swords',4,true,save).ok);
  close(p.might,1.2*1.28*1.1);
  assert.ok(improveGear(p,w,'swords',7,true,save).ok);
  close(p.might,1.2*1.39*1.1);
  assert.equal(w.coins,60);assert.equal(w.stock.ore,14);assert.equal(w.stock.hide,16);
  assert.ok(!improveGear(p,w,'swords',99,true,save).ok);
  gearChange(p,w,'swords',save);close(p.might,1.2*1.1);
  gearChange(p,w,'swords',save);close(p.might,1.2*1.1*1.39);
  const reload=loadTownWallet(s),fresh={might:1.2,armor:3};
  assert.deepEqual(reload.gearRanks,{swords:3});
  applyEquipment(fresh,null,reload.equipment,{},reload.gearRanks);
  close(fresh.might,1.2*1.39);
  assert.equal(activeWeapon({weapons:[{id:'bolt',level:1,cooldown:0}],town:{wallet:reload}}).id,'sword');
});
test('armor does not boost might; improving an unequipped item affects stats only once equipped',()=>{
  const {wallet:w,player:p}=setup();
  assert.ok(improveGear(p,w,'armour',2,true,()=>true).ok);
  assert.equal(p.armor,3);close(p.might,1.2);
  gearChange(p,w,'armour',()=>true);assert.equal(p.armor,8);
  improveGear(p,w,'armour',4,true,()=>true);assert.equal(p.armor,9);
  gearChange(p,w,'travelcoat',()=>true);assert.equal(p.armor,4);
  gearChange(p,w,'armour',()=>true);assert.equal(p.armor,9);
});
test('improved copy remains bound while extra market stock is tradable; no resale exploit',()=>{
  const {player:p,wallet:w}=setup(),town=createTownEconomy();town.tick=36;
  improveGear(p,w,'swords',2,true,()=>true);
  assert.equal(availableForSale(w,'swords'),1);
  const sell=quantity=>tradeTownGood(town,w,{side:'sell',good:'swords',quantity});
  assert.equal(sell(2).reason,'refined');assert.equal(w.stock.swords,2);
  assert.ok(sell(1).ok);assert.equal(w.stock.swords,1);
  assert.equal(sell(1).reason,'refined');
});
test('old and untrusted saves normalize ranks without inventing purchased gear',()=>{
  const s=store();s.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:12,stock:{swords:1},
    equipment:{weapon:'swords'},gearRanks:{swords:999,bows:2,armour:-3,travelcoat:2.5,trailblade:1,toString:3}}));
  const w=loadTownWallet(s);
  assert.deepEqual(w.gearRanks,{swords:GEAR_TIERS.length-1,trailblade:1});
  assert.deepEqual(cleanGearRanks(null,{}),{});assert.equal(gearRank('nope',{nope:3}),0);
  assert.equal(gearStats('swords',{}).power,14);
});
