import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAMPAIGN_KEY,getCampaign,advanceConstructions,writeFarmState,raidFortress} from '../src/storage/Campaign.js';
import {getFarm,farmAction} from '../src/storage/Farm.js';
const T=1700000000000;
const plant=id=>({plotId:id,cropId:'wheat'});
function memory(t,initial){
  let value=initial===undefined?null:JSON.stringify(initial);
  let fail=false;
  Object.defineProperty(globalThis,'localStorage',{value:{
    getItem(key){assert.equal(key,CAMPAIGN_KEY);return value;},
    setItem(key,next){assert.equal(key,CAMPAIGN_KEY);if(fail)throw Error('quota');value=next;}
  },configurable:true});
  t.after(()=>delete globalThis.localStorage);
  return {raw:()=>value===null?null:JSON.parse(value),block:()=>{fail=true;}};
}
test('plantio, colheita e venda sobrevivem à recarga sem duplicar',t=>{
  const db=memory(t,{region:0,wood:71,stone:23,metadata:{legacy:true},lastProductionAt:T});
  const start=getFarm(T);
  assert.equal(start.plots.filter(p=>!p.locked).length,1);
  assert.equal(start.crops.length,2);
  assert.equal(farmAction('plant',plant('plot-5'),T).ok,false);
  assert.equal(farmAction('plant',plant('plot-1'),T).ok,true);
  assert.equal(farmAction('plant',plant('plot-1'),T).ok,false);
  assert.equal(farmAction('harvest','plot-1',T+17999).ok,false);
  assert.equal(getFarm(T+18000).plots[0].ready,true);
  assert.equal(farmAction('harvest','plot-1',T+18000).farm.inventory.wheat,2);
  assert.equal(farmAction('harvest','plot-1',T+18000).ok,false);
  assert.equal(farmAction('sell','wheat',T+18000).farm.coins,4);
  assert.equal(getFarm(T+18000).inventory.wheat,1);
  assert.deepEqual({...db.raw(),farm:undefined},{region:0,wood:71,stone:23,metadata:{legacy:true},lastProductionAt:T,farm:undefined});
});
test('obra com cópia antiga da campanha não sobrescreve a fazenda',t=>{
  const db=memory(t,{region:0,wood:15,stone:20,fortresses:[{project:{type:'house',progress:0,required:1},buildings:{house:0},workers:[]}],lastProductionAt:T});
  const old=getCampaign();
  assert.equal(farmAction('plant',plant('plot-1'),T).ok,true);
  advanceConstructions(old,1.1);
  assert.equal(getFarm(T).plots[0].cropId,'wheat');
  assert.equal(db.raw().fortresses[0].buildings.house,1);
});
test('contratos, automação limitada e defesas exclusivamente voluntárias',t=>{
  const db=memory(t,{region:0,fortresses:[{integrity:87,buildings:{tower:2}}],lastProductionAt:T});
  assert.equal(writeFarmState({version:1,coins:450,inventory:{wheat:4},lastActionAt:T}),true);
  assert.equal(farmAction('contract','mill-order',T).farm.coins,470);
  assert.equal(farmAction('contract','mill-order',T).ok,false);
  assert.equal(farmAction('upgrade','irrigation',T).ok,true);
  assert.equal(farmAction('upgrade','irrigation',T).ok,false);
  assert.equal(farmAction('upgrade','helper',T).ok,true);
  assert.equal(farmAction('plant',plant('plot-1'),T-1000).farm.plots[0].readyAt,T+11700);
  assert.equal(getFarm(T+11699).inventory.wheat,0);
  const later=T+5*86400000;
  assert.equal(getFarm(later).inventory.wheat,2);
  assert.equal(getFarm(later).inventory.wheat,2);
  assert.equal(getFarm(later).defense.wins,0);
  assert.equal(farmAction('defend',null,later).ok,false);
  assert.equal(farmAction('unlock','plot-5',later).ok,true);
  assert.equal(farmAction('unlock','plot-5',later).ok,false);
  assert.equal(farmAction('upgrade','tower',later).ok,true);
  assert.equal(farmAction('defend',null,later).farm.defense.wins,1);
  assert.equal(farmAction('defend',null,later).farm.defense.wins,2);
  assert.equal(farmAction('defend',null,later).ok,false);
  assert.equal(farmAction('unlock','plot-6',later).ok,true);
  assert.equal(farmAction('defend',null,later).farm.defense.wins,3);
  assert.equal(farmAction('defend',null,later).ok,false);
  assert.equal(db.raw().fortresses[0].integrity,87);
});
test('falha de gravação não consome saldo ou concede terreno',t=>{
  const db=memory(t);
  assert.equal(writeFarmState({version:1,coins:71,lastActionAt:T}),true);
  db.block();
  const result=farmAction('unlock','plot-5',T);
  assert.equal(result.ok,false);
  assert.equal(result.farm.coins,71);
  assert.equal(result.farm.plots[4].locked,true);
  assert.equal(getFarm(T).coins,71);
});
test('prado fértil aumenta a produção manual e pelo ajudante',t=>{
  memory(t);
  assert.equal(writeFarmState({version:1,coins:125,lastActionAt:T}),true);
  assert.equal(farmAction('unlock','plot-5',T).ok,true);
  assert.equal(farmAction('plant',plant('plot-5'),T).ok,true);
  assert.equal(farmAction('harvest','plot-5',T+18000).farm.inventory.wheat,3);
  assert.equal(farmAction('upgrade','helper',T+18000).ok,true);
  assert.equal(farmAction('plant',{plotId:'plot-5',cropId:'carrot'},T+18000).ok,true);
  assert.equal(getFarm(T+50000).inventory.carrot,3);
  assert.equal(getFarm(T+50000).inventory.carrot,3);
});

test('torre da vila protege o Santuário, sem alterar as outras regiões',t=>{
  const fort={integrity:100,maxIntegrity:100,buildings:{tower:1},workers:[]};
  memory(t,{region:1,fortresses:[fort,fort],lastProductionAt:T});
  assert.equal(raidFortress(0).raid.defense,20);
  assert.equal(writeFarmState({version:1,upgrades:['tower'],lastActionAt:T}),true);
  assert.equal(raidFortress(0).raid.defense,28);
  assert.equal(raidFortress(1).raid.defense,20);
});
test('irrigação não encurta cultivo já plantado',t=>{
  memory(t);
  assert.equal(writeFarmState({version:1,coins:40,lastActionAt:T}),true);
  assert.equal(farmAction('plant',plant('plot-1'),T).ok,true);
  const irrigated=farmAction('upgrade','irrigation',T+5000).farm;
  assert.equal(irrigated.plots[0].durationMs,18000);
  assert.equal(irrigated.plots[0].readyAt,T+18000);
  assert.equal(irrigated.crops[0].durationMs,11700);
});
test('fazenda não sobrescreve uma versão futura do save',t=>{
  const newer={region:0,wood:72,farm:{version:2,coins:100,unknown:['keep']}};
  const db=memory(t,newer);
  assert.equal(farmAction('unlock','plot-5',T).ok,false);
  assert.deepEqual(db.raw(),newer);
});

test('talhões bloqueados exigem limpeza, que é gratuita e persiste',t=>{
  const db=memory(t);
  const initial=getFarm(T);
  assert.equal(initial.plots.filter(p=>p.blocked).length,11);
  assert.equal(farmAction('plant',plant('plot-2'),T).ok,false);
  assert.equal(farmAction('unlock','plot-2',T).ok,false);
  assert.equal(farmAction('clear','plot-5',T).ok,false);
  const cleared=farmAction('clear','plot-2',T);
  assert.equal(cleared.ok,true);
  assert.equal(cleared.farm.coins,0);
  assert.deepEqual(db.raw().farm.cleared,['plot-2']);
  assert.equal(farmAction('clear','plot-2',T).ok,false);
  assert.equal(getFarm(T).plots.find(p=>p.id==='plot-2').blocked,false);
  assert.equal(farmAction('plant',plant('plot-2'),T).ok,true);
  assert.equal(farmAction('harvest','plot-2',T+18000).ok,true);
  assert.equal(getFarm(T+18000).plots.find(p=>p.id==='plot-2').locked,false);
  db.block();
  assert.equal(farmAction('clear','plot-3',T+18000).ok,false);
  assert.equal(getFarm(T+18000).plots.find(p=>p.id==='plot-3').blocked,true);
});

test('mover os canteiros antigos não perde plantio nem compras',t=>{
  memory(t,{farm:{version:1,coins:88,unlocked:['plot-5'],planted:{
    'plot-4':{cropId:'carrot',readyAt:T+1000,durationMs:32000}
  }}});
  const farm=getFarm(T);
  assert.equal(farm.coins,88);
  assert.equal(farm.plots.find(p=>p.id==='plot-4').readyAt,T+1000);
  assert.equal(farm.plots.find(p=>p.id==='plot-5').locked,false);
  assert.equal(farmAction('harvest','plot-4',T+1000).ok,true);
  assert.equal(getFarm(T+1000).plots.find(p=>p.id==='plot-4').locked,false);
});
