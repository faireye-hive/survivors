import test from 'node:test';
import assert from 'node:assert/strict';
import {gearQuantity,cleanEquipment,availableForSale,applyEquipment,gearChange} from '../src/data/equipment.js';
import {createTownEconomy,tradeTownGood} from '../src/world/TownEconomy.js';
import {loadTownWallet,saveTownWallet,TOWN_WALLET_KEY} from '../src/world/TownLife.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
test('old wallet migrates without minting town goods or changing missions and money',()=>{
 const s=store();s.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:21,stock:{swords:1,meals:3},quests:{}}));
 const w=loadTownWallet(s);assert.deepEqual(w.equipment,{weapon:null,armor:null});assert.equal(w.coins,21);assert.equal(w.stock.swords,1);assert.equal(w.stock.meals,3);
 assert.equal(gearQuantity('trailblade',w.stock),1);assert.equal(w.stock.trailblade,undefined);assert.equal(gearQuantity('__proto__',{}),0);
});
test('rejects wrong slots, unknown/invalid stock; does not equip or charge on failed saves',()=>{
 assert.deepEqual(cleanEquipment({weapon:'armour',armor:'swords'},{swords:2,armour:3}),cleanEquipment());
 assert.deepEqual(cleanEquipment({weapon:'toString',armor:'armour'},{armour:-2}),cleanEquipment());
 const w=loadTownWallet(store()),p={might:1,armor:2};assert.equal(gearChange(p,w,'swords',()=>true).ok,false);
 assert.equal(gearChange(p,w,'travelcoat',()=>false).ok,false);assert.equal(p.armor,2);assert.equal(w.equipment.armor,null);
 assert.equal(saveTownWallet(w,{setItem(){throw Error('full');}}),false);
});
test('one item per slot; swaps preserve upgrades and restart applies each bonus exactly once',()=>{
 const s=store(),w=loadTownWallet(s),p={might:1.2,armor:3};w.stock.swords=2;
 const change=id=>gearChange(p,w,id,next=>saveTownWallet(next,s));
 assert.equal(change('trailblade').ok,true);assert.equal(change('travelcoat').ok,true);assert.equal(p.armor,4);
 p.might*=1.15;p.armor+=2;assert.equal(change('swords').ok,true);assert.ok(Math.abs(p.might-1.2*1.15*1.14)<1e-8);assert.equal(p.armor,6);
 const fresh={might:1.2,armor:3},r=loadTownWallet(s);applyEquipment(fresh,null,r.equipment);
 assert.ok(Math.abs(fresh.might-1.2*1.14)<1e-8);assert.equal(fresh.armor,4);assert.equal(r.stock.swords,2);
 change('swords');change('travelcoat');assert.ok(Math.abs(p.might-1.2*1.15)<1e-8);assert.equal(p.armor,5);
});
test('trading spares is allowed but selling equipped copy (including a bulk sale) is rejected atomically',()=>{
 const town=createTownEconomy();town.tick=36;
 const w={coins:32,stock:{swords:3},equipment:{weapon:'swords',armor:null}};
 const trade=n=>tradeTownGood(town,w,{side:'sell',good:'swords',quantity:n});
 assert.equal(availableForSale(w,'swords'),2);assert.equal(trade(3).reason,'equipped');assert.equal(w.coins,32);
 assert.equal(trade(2).ok,true);const gold=w.coins;assert.equal(trade(1).reason,'equipped');assert.equal(w.coins,gold);assert.equal(w.stock.swords,1);
 w.equipment.weapon=null;assert.equal(trade(1).ok,true);assert.equal(w.stock.swords,0);
});
