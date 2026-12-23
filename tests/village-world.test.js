import test from 'node:test';
import assert from 'node:assert/strict';
import {insideFortress,crossesFortress,excludeEnemyFromFortresses} from '../src/world/FortressBounds.js';
import {moveAtVillageWall,nearVillageFrontier,VILLAGE_BASE,VILLAGE_PLOTS,villageFootprint} from '../src/world/Village.js';

const game=unlocked=>({villageActive:true,campaign:{fortresses:[{},{}],farm:{unlocked}}});
test('larger village protects the original fields and expands on the saved plot purchase',()=>{
  const base=game([]);
  for(const id of ['plot-1','plot-2','plot-3','plot-4'])assert.ok(insideFortress(base,VILLAGE_PLOTS[id]));
  for(const id of ['plot-5','plot-6']){
    assert.equal(insideFortress(base,VILLAGE_PLOTS[id]),false);
    assert.equal(insideFortress(game([id]),VILLAGE_PLOTS[id]),true);
  }
  assert.equal(villageFootprint(game(['plot-5'])).right-villageFootprint(base).right,335);
  assert.equal(insideFortress(base,{x:1800,y:10}),true);
  assert.equal(insideFortress(base,{x:1800,y:270}),false);
});
test('solid walls permit walking through the south gate and east road only',()=>{
  const base=game([]);
  assert.deepEqual(moveAtVillageWall(base,{x:0,y:340},0,370),{x:0,y:340});
  assert.deepEqual(moveAtVillageWall(base,{x:75,y:340},75,370),{x:75,y:370});
  assert.deepEqual(moveAtVillageWall(base,{x:540,y:100},570,100),{x:540,y:100});
  assert.deepEqual(moveAtVillageWall(base,{x:540,y:0},570,0),{x:570,y:0});
  assert.deepEqual(moveAtVillageWall(game(['plot-5']),{x:540,y:180},570,180),{x:570,y:180});
});
test('moving a wall moves its projectile and creature protection but not the distant survival zone',()=>{
  const point={x:705,y:180},before=game([]),after=game(['plot-5']);
  assert.equal(crossesFortress(before,{x:965,y:180},point),false);
  assert.equal(crossesFortress(after,{x:965,y:180},point),true);
  const monster={...point,type:'slime',radius:16,vx:-110,vy:0};
  assert.equal(excludeEnemyFromFortresses(after,monster,{x:970,y:180}),true);
  assert.equal(insideFortress(after,monster),false);
  assert.equal(nearVillageFrontier(before,{x:620,y:0}),true);
  assert.equal(nearVillageFrontier(before,{x:920,y:0}),false);
});

test('o portão sul liga a vila à fazenda sem interromper a proteção',()=>{
  const state=game([]);
  for(const y of [342,347,350,360,500,1245])assert.ok(insideFortress(state,{x:75,y}));
  const original={x:75,y:340};
  assert.deepEqual(moveAtVillageWall(state,original,75,371),{x:75,y:371});
  assert.deepEqual(moveAtVillageWall(state,{x:580,y:700},627,700),{x:580,y:700});
  assert.deepEqual(moveAtVillageWall(state,{x:75,y:1250},75,1290),{x:75,y:1290});
  assert.equal(insideFortress(state,{x:75,y:1290}),false);
});

test('pátio novo fica dentro dos muros sem engolir expansões ou portões',()=>{
  const base=game([]),b=villageFootprint(base);
  const square={x:-710,y:27};
  assert.ok(insideFortress(base,square));
  assert.equal(insideFortress(base,{x:b.left-10,y:20}),false);
  assert.deepEqual(moveAtVillageWall(base,{x:VILLAGE_BASE.left+20,y:20},VILLAGE_BASE.left-20,20),{x:VILLAGE_BASE.left+20,y:20});
  assert.ok((b.right-b.left)*(b.bottom-b.top)>1.37*1100*700);
});
