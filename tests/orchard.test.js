import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getFarm,farmAction} from '../src/storage/Farm.js';
import {gatherMaterials} from '../src/storage/Campaign.js';
import {ORCHARD_TREES,ORCHARD_STALL,nearbyOrchardTargets} from '../src/world/Orchard.js';
import {FARM_ENTRY,FARM_FIELDS,inFarmland} from '../src/world/Farmland.js';
import {createOrchardScenery} from '../src/render/three/OrchardScenery.js';
const T=1700000000000,MAX=999999;
function memory(t,farm){
  let data=JSON.stringify({farm,region:0,stone:15,wood:10}),failed=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>data,setItem:(_,v)=>{if(failed)throw Error('quota');data=v;}}});
  t.after(()=>delete globalThis.localStorage);
  return {raw:()=>JSON.parse(data),fail:()=>{failed=true;}};
}
const act=(a,id,now)=>farmAction('orchard:'+a,id,now);
test('fazenda antiga: planta trigo, enxerta, explora, colhe exatamente uma safra e entrega a primeira cesta',t=>{
  const db=memory(t,{version:1,lastActionAt:T,inventory:{wheat:1},coins:2});
  assert.equal(getFarm(T).orchard.trees[0].stage,'bare');
  assert.equal(act('graft','pear',T).ok,false);
  assert.equal(farmAction('plant',{plotId:'plot-1',cropId:'wheat'},T).ok,true);
  assert.equal(farmAction('harvest','plot-1',T+18000).ok,true);
  const graft=act('graft','pear',T+18000);assert.ok(graft.ok);assert.equal(graft.farm.inventory.wheat,1);
  assert.equal(act('graft','pear',T+18000).ok,false);
  const tree=graft.farm.orchard.trees[0];assert.equal(tree.stage,'leaf');
  assert.equal(getFarm(tree.readyAt-20000).orchard.trees[0].stage,'bloom');
  assert.equal(act('pick','pear',tree.readyAt-1).ok,false);
  const later=T+30*86400000;
  assert.equal(getFarm(later).orchard.fruit.pear,0);
  assert.equal(act('pick','pear',later).farm.orchard.fruit.pear,3);
  assert.equal(act('pick','pear',later).ok,false);
  assert.equal(act('basket','banca',later).farm.coins,20);
  assert.equal(act('basket','banca',later).ok,false);
  assert.equal(getFarm(T).orchard.trees[1].unlocked,true);
  gatherMaterials(4,2);assert.equal(getFarm(later).orchard.fruit.pear,1);
  assert.equal(db.raw().stone,17);assert.equal(db.raw().farm.manualHarvests,2);
});
test('custos, cotas de enxerto e mudança de ingredientes só após o enxerto',t=>{
  memory(t,{version:1,coins:60,inventory:{wheat:8,carrot:2},orchard:{timers:{pear:T},fruit:{pear:7},deliveries:0}});
  assert.equal(act('graft','apple',T).ok,false);
  assert.equal(act('graft','plum',T).ok,false);
  assert.equal(act('basket','banca',T).farm.orchard.deliveries,1);
  const plum=act('graft','plum',T);assert.ok(plum.ok);
  assert.equal(plum.farm.inventory.carrot,0);assert.equal(plum.farm.coins,66);
  assert.equal(act('basket','banca',T).ok,false);
  let at=T;
  for(let i=0;i<2;i++){
    at+=120000;assert.ok(act('pick','plum',at).ok);assert.ok(act('basket','banca',at).ok);
  }
  const apple=act('graft','apple',at);assert.ok(apple.ok);
  assert.equal(apple.farm.orchard.order.name,'Cesta das três cores');
  assert.equal(act('graft','unknown',at).ok,false);
  assert.ok(act('pick','apple',at+150000).ok);
  const complete=act('basket','banca',at+150000);
  assert.ok(complete.ok);assert.equal(complete.farm.orchard.deliveries,4);
});
test('sem perdas na falha de armazenamento e sem transbordar a carteira ou cesta',t=>{
  const db=memory(t,{version:1,coins:MAX,inventory:{wheat:2},orchard:{timers:{pear:T},fruit:{pear:MAX}}});
  const before=db.raw();
  assert.equal(act('pick','pear',T).ok,false);assert.equal(act('basket','banca',T).ok,false);
  assert.deepEqual(db.raw(),before);db.fail();
  assert.equal(farmAction('plant',{plotId:'plot-1',cropId:'carrot'},T).ok,false);assert.deepEqual(db.raw(),before);
});
test('gravação recusada reverte a colheita, o relógio e os ingredientes',t=>{
  const db=memory(t,{version:1,coins:10,inventory:{wheat:2},orchard:{timers:{pear:T},fruit:{pear:4}}});
  const before=db.raw();db.fail();
  assert.equal(act('pick','pear',T).ok,false);assert.equal(act('basket','banca',T).ok,false);
  assert.deepEqual(db.raw(),before);assert.equal(getFarm(T).orchard.trees[0].stage,'ripe');
});
test('alvos físicos dentro da fazenda não ocupam a entrada nem um canteiro',t=>{
  memory(t,{});const farm=getFarm(T);
  for(const s of [...ORCHARD_TREES,ORCHARD_STALL]){
    assert.ok(inFarmland(s.x,s.y));assert.ok(Math.abs(s.x-FARM_ENTRY.x)>FARM_ENTRY.half+27);
    for(const b of FARM_FIELDS)assert.ok(Math.abs(s.x-b.x)>b.width*25+15||Math.abs(s.y-b.y)>b.depth*25+15);
    assert.equal(nearbyOrchardTargets(farm,s).length,1);
    assert.equal(nearbyOrchardTargets(farm,s)[0].key,s.id);
  }
  assert.deepEqual(nearbyOrchardTargets(farm,{x:0,y:0}),[]);
});
test('quatro draw calls, geometria finita com estágios distintos e descarte de cada estágio',t=>{
  memory(t,{});const base=getFarm(T).orchard,scenery=createOrchardScenery(),refs=new Set();
  for(const stage of ['bare','leaf','bloom','ripe','bare']){
    scenery.update({...base,trees:base.trees.map(v=>({...v,stage}))});
    assert.equal(scenery.root.children.length,4);
    let tri=0;
    for(const m of scenery.root.children){
      const g=m.geometry;refs.add(g);tri+=g.attributes.position.count/3;
      assert.ok(g.attributes.color.array.every(Number.isFinite));assert.ok(g.attributes.position.array.every(Number.isFinite));
    }
    assert.ok(tri<10500,stage+' triangles: '+tri);
  }
  assert.equal(refs.size,13);
  let disposed=0;for(const g of refs)g.addEventListener('dispose',()=>disposed++);
  scenery.dispose();assert.equal(disposed,13);assert.equal(scenery.root.children.length,0);
});
