import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine/Game.js';
import {QUESTS,acceptQuest,claimQuest,noteQuestEvent,questStatus} from '../src/world/Quests.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';

const local=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
test('quests ignore activity before acceptance, repeats and unlisted event ids',()=>{
  const w=loadTownWallet(local()),[fair,stone]=QUESTS;
  assert.equal(noteQuestEvent(w,'fair:buy'),null);
  assert.equal(acceptQuest(w,'constructor'),false);
  assert.equal(acceptQuest(w,fair.id),true);
  assert.equal(acceptQuest(w,fair.id),false);
  assert.equal(noteQuestEvent(w,'fair:buy').ready,false);
  assert.equal(noteQuestEvent(w,'fair:buy'),null);
  assert.equal(questStatus(w,stone),'available');
  assert.equal(claimQuest(w,fair.id),false);
  assert.equal(w.coins,32);
});
test('every quest survives reload in progress and pays once, with coin and receipt saved together',()=>{
  const store=local();
  let w=loadTownWallet(store),balance=w.coins;
  for(const q of QUESTS){
    acceptQuest(w,q.id);
    const [first,...rest]=q.goals;
    noteQuestEvent(w,first[0]);
    saveTownWallet(w,store);w=loadTownWallet(store);
    assert.equal(questStatus(w,q),'active');
    for(const [event] of rest)noteQuestEvent(w,event);
    assert.equal(questStatus(w,q),'ready');
    assert.equal(claimQuest(w,q.id),true);
    saveTownWallet(w,store);w=loadTownWallet(store);
    assert.equal(questStatus(w,q),'claimed');
    assert.equal(claimQuest(w,q.id),false);
    balance+=q.coins;assert.equal(w.coins,balance);
  }
});
test('old wallets keep coins and goods; corrupted quest data cannot unlock a payout',()=>{
  const store=local();
  saveTownWallet({coins:19,stock:{meals:3},quests:{fair:{mask:99},orcs:{mask:1,claimed:true},unknown:{mask:1}}},store);
  const w=loadTownWallet(store);
  assert.deepEqual(w.quests,{orcs:{mask:1,claimed:false}});
  assert.equal(w.coins,19);assert.equal(w.stock.meals,3);
  saveTownWallet({coins:11,stock:{water:3}},store);
  assert.deepEqual(loadTownWallet(store).quests,{});
  assert.equal(loadTownWallet(store).stock.water,3);
});
test('the game reports progress only for a new goal and does not report it before acceptance',()=>{
  const w=loadTownWallet(local()),game={town:{wallet:w}};
  const emit=event=>Game.prototype.missionEvent.call(game,event);
  assert.equal(emit('site:orcs'),'');
  acceptQuest(w,'orcs');
  assert.match(emit('site:orcs'),/registrado/);
  assert.equal(emit('site:orcs'),'');
  assert.match(emit('orc:commons'),/resgate/);
});
