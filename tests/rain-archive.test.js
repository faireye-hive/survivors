import test from 'node:test';
import assert from 'node:assert/strict';
import {commitRain,readRain,useRain,rainTarget,RAIN_DEVICES,RAIN_COINS} from '../src/world/RainArchive.js';
import {DAO_RUINS,daoBlocked} from '../src/world/DaoRuins.js';
import {loadTownWallet,saveTownWallet,TOWN_WALLET_KEY} from '../src/world/TownLife.js';
import {Game} from '../src/engine/Game.js';
import {makeRainArchive} from '../src/render/three/assets/RainArchive.js';
const touch=(w,id,n=1)=>{let r;while(n--)r=useRain(w,id);return r;};
test('arquivo: registros antigos, futuros e inválidos não corrompem a carteira',()=>{
  const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  assert.equal(loadTownWallet(storage).rainArchive,undefined);
  storage.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:61,rainArchive:{version:7,next:'future'}}));
  const w=loadTownWallet(storage);assert.deepEqual(w.rainArchive,{version:7,next:'future'});assert.equal(useRain(w,'archive'),null);
  assert.deepEqual(readRain({version:1,disks:[2,NaN,-1],claimed:true}),{version:1,disks:[2,2,0],opened:false,claimed:false});
});
test('arquivo: os discos guardam a posição independente, a pista não cobra nem apaga resultados e o sinete é único',()=>{
  const w={coins:19,quests:{foo:'unchanged'}};
  assert.match(touch(w,'archive').text,/Nascente/);assert.equal(touch(w,'archive').changed,false);
  touch(w,'vent',2);assert.match(touch(w,'archive').text,/1 de 3/);
  const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};saveTownWallet(w,storage);
  const saved=loadTownWallet(storage);assert.deepEqual(saved.rainArchive.disks,[1,2,2]);assert.equal(saved.coins,19);
  touch(saved,'basin',2);touch(saved,'source',2);assert.match(touch(saved,'archive').text,/tampa/);
  assert.equal(saved.coins,19);assert.equal(useRain(saved,'source'),null);
  assert.match(touch(saved,'archive').text,/12 moedas/);saveTownWallet(saved,storage);
  const restored=loadTownWallet(storage);assert.equal(restored.coins,19+RAIN_COINS);
  assert.deepEqual(restored.rainArchive.disks,[0,1,2]);assert.match(touch(restored,'archive').text,/Duas Margens/);assert.equal(restored.coins,31);
  assert.equal(useRain(saved,'constructor'),null);assert.deepEqual(w.quests,{foo:'unchanged'});
});
test('arquivo: todas as estações alcançáveis numa faixa livre, não atravessáveis; rejeita remoto e interior',()=>{
  const w={coins:3};
  for(const d of RAIN_DEVICES){
    const x=(DAO_RUINS.x+d.x),z=DAO_RUINS.z+d.z;
    assert.equal(daoBlocked(x,z,.23),true);assert.equal(daoBlocked(x,z+1.02,.23),false);
    const near={x:x*50,y:(z+1.02)*50};
    assert.equal(rainTarget(near,d,w).key,d.id);assert.equal(rainTarget({x:0,y:0},d,w),null);
    const g=Object.assign(Object.create(Game.prototype),{state:'playing',villageActive:true,town:{wallet:w},player:near,
      nearbyInteraction:rainTarget(near,d,w),updateInteractionTarget(){},ui:{update(){}},explorationNotice(){}});
    g.interior={id:'caverna'};assert.equal(g.interact(),false);g.interior=null;
    g.player={x:0,y:0};assert.equal(g.interact(),false);g.player=near;g.paused=true;assert.equal(g.interact(),false);g.paused=false;assert.equal(g.interact(),true);
  }
});
test('arquivo: mostrador e nicho refletem o save, sem alocar outra cena nem trocar colisão',()=>{
  const root=makeRainArchive(),meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});
  assert.ok(meshes.length<=8);
  const wheel=root.getObjectByName('Cisterna · disco'),lid=root.getObjectByName('Tampa de ardósia'),seal=root.getObjectByName('Sinete de jade');
  assert.equal(seal.visible,false);assert.equal(lid.rotation.x,0);
  root.userData.sync({version:1,disks:[0,1,2],opened:true,claimed:false});
  assert.ok(Math.abs(wheel.rotation.y+2*Math.PI/3)<1e-8);assert.ok(lid.rotation.x<-.9);assert.equal(seal.visible,true);
  root.userData.sync({version:1,disks:[0,1,2],opened:true,claimed:true});assert.equal(seal.visible,false);
});

test('arquivo: falha de escrita nunca consome o sinete nem credita moedas',()=>{
  const w={coins:50,rainArchive:{version:1,disks:[0,1,2],opened:true,claimed:false}};
  assert.equal(commitRain(w,'archive',()=>false).failed,true);assert.equal(w.coins,50);assert.equal(w.rainArchive.claimed,false);
  assert.ok(commitRain(w,'archive',()=>true).changed);assert.equal(w.coins,62);assert.equal(w.rainArchive.claimed,true);
});
