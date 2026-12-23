import test from 'node:test';
import assert from 'node:assert/strict';
import {BELL_SITES,bellTarget,useBell,cleanBell} from '../src/world/CinderBell.js';
import {loadTownWallet,saveTownWallet,TOWN_WALLET_KEY} from '../src/world/TownLife.js';
import {CINDER_ID,cinderSolid,cinderHeight,CINDER_POINTS,cinderPointNear} from '../src/world/Cinder.js';
import {createBellYard} from '../src/render/three/assets/CinderBell.js';
import {Game} from '../src/engine/Game.js';
const mk=()=>({coins:25,quests:{mainStory:{version:1,step:2,route:null,second:false,echoes:0,ending:null}}});
const run=w=>({state:'playing',town:{wallet:w},player:{hp:59,maxHp:80},interior:{id:CINDER_ID,actor:{},fall:0}});
function pos(room,id){const q=BELL_SITES[id];Object.assign(room.actor,{x:q.x*50,y:(q.z+1)*50});}
const yes=()=>true;
function go(g,id,write=yes){pos(g.interior,id);return useBell(g,id,write);}
function research(g,write=yes,order=['dock','garden']){
 go(g,'tower',write);for(const id of order)go(g,id,write);go(g,'tower',write);
}
test('sino: evidência em qualquer ordem, registro íntegro após recarga e nenhuma interferência na campanha',()=>{
 for(const order of [['dock','garden'],['garden','dock']]){
   const mem=new Map(),st={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},w=mk(),g=run(w),write=w=>saveTownWallet(w,st);
   assert.match(go(g,'garden',write),/sino/);assert.equal(w.quests.cinderBell,undefined);
   go(g,'tower',write);go(g,order[0],write);
   const mid=loadTownWallet(st);assert.equal(mid.quests.cinderBell.marks,order[0]==='dock'?1:2);
   const fresh=run(mid);go(fresh,order[1],write);assert.equal(fresh.town.wallet.quests.cinderBell.gear,false);go(fresh,'tower',write);
   assert.equal(fresh.town.wallet.quests.cinderBell.gear,true);assert.equal(mid.quests.mainStory.step,2);assert.equal(mid.coins,25);
 }
});
test('sino: cancelar a confirmação ao sair, instalar a balsa, transporte seguro de ida e volta e prêmio único',()=>{
 const g=run(mk()),r=g.interior;research(g);go(g,'dock');
 assert.match(bellTarget(r,g.town.wallet).label,/Confirmar definitivamente/);
 Object.assign(r.actor,{x:0,y:0});Game.prototype.updateRoomTarget.call(g);assert.equal(r.bellChoice,null);
 go(g,'dock');assert.equal(g.town.wallet.quests.cinderBell.ending,null);
 assert.match(go(g,'dock'),/10 moedas/);assert.equal(g.town.wallet.quests.cinderBell.ending,'ferry');
 assert.match(go(g,'dock'),/mirante/);assert.equal(r.bellBoatAt,'tower');assert.ok(cinderHeight(r.actor.x/50,r.actor.y/50)!==null);assert.equal(bellTarget(r,g.town.wallet),null);
 assert.match(go(g,'tower'),/estaleiro/);assert.equal(r.bellBoatAt,'dock');assert.equal(g.town.wallet.coins,35);
 go(g,'garden');assert.equal(g.player.hp,59);
});
test('sino: jardim cura de verdade sem multiplicar o ganho; balsa não está disponível neste final',()=>{
 const g=run(mk());research(g);go(g,'garden');go(g,'garden');assert.equal(g.town.wallet.coins,35);
 g.player.hp=80;assert.match(go(g,'garden'),/cheia/);assert.equal(g.interior.bellRest,undefined);
 g.player.hp=59;assert.match(go(g,'garden'),/20/);assert.equal(g.player.hp,79);
 assert.match(go(g,'garden'),/usado/);assert.equal(g.player.hp,79);go(g,'tower');assert.equal(g.interior.bellBoatAt,undefined);
 const h=run(g.town.wallet);h.player.hp=77;go(h,'garden');assert.equal(h.player.hp,80);assert.equal(h.town.wallet.coins,35);
});
test('sino: ações fora de alcance, pausa, queda e falha de gravação não movem o ator nem dão moedas',()=>{
 const g=run(mk());pos(g.interior,'tower');const w=g.town.wallet;
 assert.equal(useBell(g,'garden',yes),null);g.paused=true;assert.equal(useBell(g,'tower',yes),null);g.paused=false;
 g.interior.fall=1;assert.equal(useBell(g,'tower',yes),null);g.interior.fall=0;
 assert.match(useBell(g,'tower',()=>false),/Não foi possível salvar/);assert.equal(w.quests.cinderBell,undefined);
 research(g);go(g,'dock');assert.match(go(g,'dock',()=>false),/Não foi possível salvar/);assert.equal(w.coins,25);assert.equal(w.quests.cinderBell.ending,null);
 g.interior.id='atelier';assert.equal(useBell(g,'dock',yes),null);
});
test('sino: compatibilidade de saves e alvos existentes preservados; pegadas dos objetos e acessos seguros',()=>{
 assert.equal(cleanBell({version:1,marks:8}),null);assert.equal(cleanBell({version:1,marks:0,gear:true,ending:'ferry'}).ending,null);
 const memory=new Map(),st={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
 st.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:15,quests:{cinderBell:{version:9,z:'futuro'}}}));
 const w=loadTownWallet(st);const g=run(w);pos(g.interior,'tower');assert.equal(bellTarget(g.interior,w),null);assert.deepEqual(w.quests.cinderBell,{version:9,z:'futuro'});
 for(const [id,q] of Object.entries(BELL_SITES)){
   const r=run(mk()).interior;pos(r,id);assert.ok(cinderHeight(q.x,q.z+1)!==null);assert.equal(cinderSolid(r.actor.x,r.actor.y,16),false);assert.equal(cinderPointNear(r.actor),undefined);
 }
 for(const q of CINDER_POINTS){const actor={x:q.x*50,y:q.z*50};assert.equal(bellTarget({id:CINDER_ID,actor,fall:0},mk()),null);}
 const relic=BELL_SITES.dock;assert.equal(cinderSolid(relic.x*50,(relic.z-.91)*50,16),true);
});
test('sino: um único lote visual, reusado nos quadros e alterado apenas ao mudar equipamento/serviço',()=>{
 const yard=createBellYard();assert.ok(yard.isMesh);const start=yard.geometry;yard.userData.sync({version:1,marks:3,gear:false,ending:null});assert.equal(yard.geometry,start);
 yard.userData.sync({version:1,gear:true,ending:'care'});const care=yard.geometry;assert.notEqual(care,start);
 yard.userData.sync({version:1,gear:true,ending:'ferry'},'tower');assert.notEqual(yard.geometry,care);assert.ok(yard.geometry.attributes.position.array.every(Number.isFinite));
});
