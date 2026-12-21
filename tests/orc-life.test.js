import test from 'node:test';
import assert from 'node:assert/strict';
import {createOrcLife,ORC_RESIDENTS,stepOrcLife} from '../src/world/OrcLife.js';
import {orcVillageBlocked} from '../src/world/OrcVillage.js';
import {TOWN_DAY_SECONDS} from '../src/world/TownEconomy.js';
const step=(s,seconds,p)=>{
  for(let i=0;i<Math.round(seconds/.2);i++)stepOrcLife(s,.2,undefined,p);
  return s;
};
test('orc families leave home for distinct jobs then return at night',()=>{
  const s=createOrcLife(),home=s.people.map(a=>[a.x,a.z]);
  step(s,110);
  assert.equal(new Set(s.people.map(a=>a.id)).size,ORC_RESIDENTS.length);
  assert.ok(s.people.filter(a=>a.visible).length>=6);
  assert.ok(s.people.every((a,i)=>a.hostile&&a.role.startsWith('orc-')&&!orcVillageBlocked(a.x,a.z,.31)
    && Math.hypot(a.x-home[i][0],a.z-home[i][1])>.8));
  step(s,165);
  for(const [i,a] of s.people.entries()){
    assert.equal(a.activity,'Dormindo');
    assert.equal(a.visible,false);
    assert.ok(Math.hypot(a.x-home[i][0],a.z-home[i][1])<.001);
  }
});
test('food, water, craft and market stock are produced, used and bounded',()=>{
  const s=step(createOrcLife(),2*TOWN_DAY_SECONDS);
  for(const id of ['grain','meat','ore','gear','meals','water','bandage'])assert.ok(s.stats.produced[id]>5,id);
  assert.ok(s.stats.mealsEaten>15&&s.stats.waterDrunk>15&&s.stats.bartered>10);
  assert.ok(Object.values(s.stock).concat(Object.values(s.stalls)).every(n=>Number.isInteger(n)&&n>=0&&n<=48));
  assert.ok(s.people.every(a=>a.hunger<60&&a.thirst<60&&!orcVillageBlocked(a.x,a.z,.31)));
});
test('intruders make the workers withdraw, then jobs resume when they leave',()=>{
  const s=step(createOrcLife(),65),farmer=s.people.find(a=>a.id==='orc:rak');
  assert.ok(farmer.activity.includes('colhendo'));
  const intruder={x:farmer.x,z:farmer.z};
  step(s,2,intruder);
  assert.ok(s.alarmUntil>s.elapsed);
  assert.ok(s.people.some(a=>a.activity==='Fugindo para casa'));
  step(s,72);
  assert.equal(farmer.visible,true);
  assert.ok(farmer.activity.includes('colhendo')||farmer.activity.includes('Bebendo'));
});
test('paused or delayed frames cannot flood the local economy',()=>{
  const s=createOrcLife(),snapshot=structuredClone(s);
  stepOrcLife(s,0,1e9);
  assert.deepEqual(s,snapshot);
  stepOrcLife(s,10_000);
  assert.ok(s.elapsed<=.8&&s.carry<.16);
  assert.equal(s.stats.bartered,0);
});
