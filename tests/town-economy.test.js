import test from 'node:test';
import assert from 'node:assert/strict';
import {createTownEconomy,marketOpen,stepTownEconomy,townActivity,townDay,townPrice,townService,townTime,
  TOWN_DAY_SECONDS,TOWN_GOODS,TOWN_RESIDENTS,TOWN_TICK_SECONDS,tradeTownGood} from '../src/world/TownEconomy.js';

function advance(state,seconds){
  for(let t=0;t<seconds;t+=TOWN_TICK_SECONDS)stepTownEconomy(state,Math.min(TOWN_TICK_SECONDS,seconds-t));
}
const cash=state=>state.market.coins+Object.values(state.residents).reduce((sum,r)=>sum+r.coins,0);
test('town rhythm is deterministic across frame rates, with a hard catch-up cap',()=>{
  const one=createTownEconomy(),two=createTownEconomy();
  for(let i=0;i<1440;i++)stepTownEconomy(one,.25);
  for(let i=0;i<360;i++)stepTownEconomy(two,1);
  assert.deepEqual(one,two);
  assert.equal(townDay(one),2);
  assert.deepEqual(townTime(one),{day:2,hour:6,minute:0});
  const before=one.tick;
  assert.equal(stepTownEconomy(one,1e9),8);
  assert.equal(one.tick,before+8);
  assert.equal(stepTownEconomy(one,0),0);
  assert.equal(stepTownEconomy(one,NaN),0);
  assert.equal(townActivity(one,'__proto__'),null);
});
test('independent residents plant, harvest, manufacture, shop, eat, drink, work and sleep',()=>{
  const state=createTownEconomy(),seen=new Map(TOWN_RESIDENTS.map(r=>[r.id,new Set()]));
  const ana=new Set();
  for(let i=0;i<96*5;i++){
    stepTownEconomy(state,TOWN_TICK_SECONDS);
    for(const r of TOWN_RESIDENTS)seen.get(r.id).add(townActivity(state,r.id).kind);
    ana.add(townActivity(state,'ana').label);
  }
  assert.equal(TOWN_RESIDENTS.length,13);
  assert.notEqual(TOWN_RESIDENTS[0].schedule.start,TOWN_RESIDENTS[1].schedule.start);
  for(const kinds of seen.values())for(const k of ['work','market','meal','water','rest'])assert.ok(kinds.has(k),k);
  assert.ok(ana.has('Planta grãos')&&ana.has('Colhe grãos'));
  assert.ok(state.field.harvests>=3&&state.stats.lessons>=3);
  for(const item of Object.keys(TOWN_GOODS))assert.ok(state.stats.produced[item]>0,item);
  assert.ok(state.stats.npcBuys>0&&state.stats.npcSales>0);
});
test('shortages stop recipes that lack inputs and can change the market price',()=>{
  const state=createTownEconomy(),base=townPrice(state,'ore').buy;
  state.market.stock.ore=0;
  assert.ok(townPrice(state,'ore').buy>base);
  // No entity can buy or conjure inputs when they are not supplied.
  state.market.coins=0;
  state.residents.felix.cargo.ore=0;
  state.residents.hugo.stock.ore=0;
  state.residents.hugo.coins=0;
  advance(state,TOWN_DAY_SECONDS*2);
  assert.equal(state.stats.produced.swords,undefined);
  assert.equal(state.stats.produced.armour,undefined);
  assert.ok(state.stats.produced.ore>0&&state.residents.felix.cargo.ore>0);
});
test('a long run keeps stocks bounded, money circulating and basic needs covered',()=>{
  const state=createTownEconomy(),budget=cash(state);
  advance(state,TOWN_DAY_SECONDS*90);
  assert.equal(cash(state),budget);
  for(const n of Object.values(state.residents)){
    assert.ok(n.health>=95,n.id);
    assert.ok(n.coins>=0&&n.hunger>=0&&n.thirst>=0,n.id);
    for(const amount of [...Object.values(n.stock),...Object.values(n.cargo)])
      assert.ok(Number.isInteger(amount)&&amount>=0&&amount<=100,n.id);
  }
  for(const amount of Object.values(state.market.stock))assert.ok(amount>=0&&amount<=100);
  assert.ok(state.market.stock.water>0&&state.market.stock.meals>0);
  assert.ok(state.history.length<=24);
});
test('player buys and sells at the live market and failed trades are atomic',()=>{
  const state=createTownEconomy(),p={coins:100,stock:{}};
  assert.equal(marketOpen(state),false);
  assert.equal(tradeTownGood(state,p,{side:'buy',good:'water'}).reason,'closed');
  advance(state,4*15);
  const budget=cash(state)+p.coins,stock=state.market.stock.water;
  const deal=tradeTownGood(state,p,{side:'buy',good:'water',quantity:2});
  assert.equal(deal.ok,true);
  assert.equal(state.market.stock.water,stock-2);
  assert.equal(p.stock.water,2);
  assert.equal(p.coins,100-deal.coins);
  const before=JSON.stringify([state,p]);
  for(const action of [{side:'buy',good:'water',quantity:0},{side:'sell',good:'water',quantity:3},
    {side:'buy',good:'__proto__'},{side:'sell',good:'wood'}])assert.equal(tradeTownGood(state,p,action).ok,false);
  assert.equal(JSON.stringify([state,p]),before);
  assert.equal(tradeTownGood(state,p,{side:'sell',good:'water',quantity:2}).ok,true);
  assert.equal(state.market.stock.water,stock);
  assert.equal(cash(state)+p.coins,budget);
});
test('healing consumes stock and lessons cannot be repeated on the same day',()=>{
  const state=createTownEconomy(),p={coins:60,stock:{},hp:40,maxHp:95};
  assert.equal(townService(state,p,'mara').reason,'closed');
  advance(state,4*15);
  const budget=cash(state)+p.coins;
  const nurse=state.residents.nara,cargo=nurse.cargo.medicine??0,available=state.market.stock.medicine+cargo;
  assert.equal(townService(state,p,'nara').ok,true);
  assert.equal(p.hp,75);
  assert.equal(state.market.stock.medicine+(nurse.cargo.medicine??0),available-1);
  assert.equal(townService(state,p,'mara').ok,true);
  assert.equal(p.townLessons,1);
  assert.equal(townService(state,p,'mara').reason,'already');
  assert.equal(cash(state)+p.coins,budget);
});
