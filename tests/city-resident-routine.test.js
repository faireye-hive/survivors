import test from 'node:test';
import assert from 'node:assert/strict';
import {createTownLife,updateTownLife,saveTownWallet,loadTownWallet} from '../src/world/TownLife.js';
import {TOWN_RESIDENTS,TOWN_GOODS,TOWN_TICK_SECONDS,tradeTownGood,stepTownEconomy} from '../src/world/TownEconomy.js';
import {cityRoom,stepCityPeople,cityPresence,cityWalkHeight,cityGround,CITY_STATIONS,cityRiverX} from '../src/world/SantuarioCity.js';
import {guildClerk,guildClerkOpen} from '../src/world/Guild.js';
import {writeCalendar,readCalendar,VALLEY_DAY_SECONDS} from '../src/world/ValleyClock.js';
import {Game} from '../src/engine/Game.js';
import {occupationPose} from '../src/render/three/TownChoreography.js';
const by=Object.fromEntries(TOWN_RESIDENTS.map(r=>[r.id,r]));
const outputs={water:'bento',grain:'ana',meat:'cira',hide:'cira',herbs:'davi',fibre:'davi',wood:'elsa',ore:'felix',
 meals:'joao',clothes:'gia',medicine:'nara',swords:'hugo',armour:'hugo',bows:'ines',arrows:'ines'};
const required={ana:['farm','harvest'],bento:['drawWater','haulWater'],cira:['hunt'],davi:['sweep','gather'],elsa:['chop','haulWood'],
 felix:['mine'],gia:['sew','housekeep'],hugo:['hammer','sharpen'],ines:['fletch'],joao:['cook'],lia:['sell'],mara:['teach'],nara:['heal']};
function advance(t,room,dt){
 updateTownLife(t,dt,{presence:cityPresence(room)});
 stepCityPeople(room,t,dt);t.economy.onsite=cityPresence(room);
}

test('cinco dias no Novo Santuário: produção e comércio exigem presença física dos 13 residentes',()=>{
 const t=createTownLife(),room=cityRoom({yaw:0},{home:true}),e=t.economy,dt=.25;stepCityPeople(room,t,0);
 const records=Object.fromEntries(TOWN_RESIDENTS.map(r=>[r.id,{duties:new Set(),days:new Set(),market:0,slept:false,moved:false}]));
 let productionTicks=0,tradeTicks=0;
 for(let i=0;i<5*VALLEY_DAY_SECONDS/dt;i++){
  const before=cityPresence(room),positions=room.people.map(p=>[p.x,p.z]),prior=e.tick,produced={...e.stats.produced};
  advance(t,room,dt);
  if(e.tick!==prior){
   for(const [good,qty] of Object.entries(e.stats.produced)){
    if(qty>(produced[good]??0)){const id=outputs[good];assert.equal(before[id],by[id].work,good);productionTicks++;}
   }
   for(const item of e.history.filter(x=>x.tick===e.tick&&['buy','sell'].includes(x.action))){
    assert.equal(before[item.who],'market',item.who);assert.equal(before.lia,'market');tradeTicks++;
   }
  }
  const occupied=new Set();
  room.people.forEach((p,j)=>{
   const s=records[p.id],position=p.x+':'+p.z;
   assert.ok(Math.hypot(p.x-positions[j][0],p.z-positions[j][1])<=2.2*dt+1e-8,p.id);
   assert.notEqual(cityWalkHeight({x:p.x*50,y:p.z*50,h:cityGround(p.x,p.z)+.055},p.x,p.z),null,p.id+' colidiu');
   if(p.moving){assert.equal(e.onsite[p.id],null);assert.ok(p.visible);assert.ok(['walk','haulWood','haulWater'].includes(p.duty));s.moved=true;}
   else{
    assert.equal(e.onsite[p.id],p.cityTarget);assert.equal(p.cityNode,p.cityTarget);
    // Destinos estacionários distintos na feira e casas.
    if(p.cityNode==='market'||p.cityNode.startsWith('home-')){assert.ok(!occupied.has(position),p.id+' sobreposto');occupied.add(position);}
    if(p.cityNode===by[p.id].work&&e.residents[p.id].activity.kind==='work'&&e.residents[p.id].activity.onsite)s.days.add(Math.floor(e.tick/96));
    if(p.cityNode==='market')s.market++;
    if(!p.visible){assert.equal(p.cityNode,by[p.id].home);s.slept=true;}
   }
   if(p.carrying){assert.equal(p.cityTarget,'market');assert.ok(e.residents[p.id].cargo[p.carrying]>0);}
   if(p.visible)s.duties.add(p.duty);
  });
 }
 assert.ok(productionTicks>0&&tradeTicks>0);
 for(const [id,s] of Object.entries(records)){
  assert.ok(s.days.size>=5,id+' trabalha em todos os dias completos');
  assert.ok(s.market>0&&s.slept&&s.moved,id);
  for(const duty of [...required[id],'eat','drink'])assert.ok(s.duties.has(duty),id+': '+duty);
 }
 assert.ok(e.residents.davi.sweptDay&&e.residents.gia.homeKeptDay);
 assert.ok(e.stats.npcSales>0&&e.stats.npcBuys>0&&e.stats.lessons>=5);
 for(const good of Object.keys(TOWN_GOODS))assert.ok(e.stats.produced[good]>0,good);
});

test('feira fechada para Lia em trânsito; reservas e oficina aguardam a chegada do NPC',()=>{
 const t=createTownLife(),room=cityRoom({yaw:0},{home:true});stepCityPeople(room,t,0);
 const e=t.economy,n=e.residents.hugo,old=t.people.find(p=>p.id==='hugo'),city=room.people.find(p=>p.id==='hugo');
 Object.assign(old,{node:'forge',route:[],target:'forge',plannedDuty:'hammer'});
 Object.assign(n,{lastCraft:-1,visit:null,stock:{water:2,meals:2,ore:6,wood:4,hide:2},thirst:62,hunger:60});
 e.tick=34;e.carry=0;city.cityNode=null;city.cityTarget='forge';
 const presence=cityPresence(room);assert.equal(presence.hugo,null);
 updateTownLife(t,TOWN_TICK_SECONDS,{presence});
 assert.deepEqual(n.cargo,{});assert.equal(n.stock.ore,6);assert.equal(n.stock.water,2);assert.equal(n.stock.meals,2);
 e.onsite.lia=null;assert.equal(tradeTownGood(e,{coins:40,stock:{}},{side:'buy',good:'water'}).reason,'closed');
 // Even with raw materials, a full granary must not animate a fictitious harvest.
 const a=e.residents.ana;a.cargo.grain=48;a.visit=null;e.onsite.ana='fields';e.field.readyAt=e.tick;
 a.stock={water:2,meals:2};a.hunger=a.thirst=0;
 stepTownEconomy(e,TOWN_TICK_SECONDS);assert.equal(a.activity.duty,'inspect');assert.equal(e.field.harvests,0);
});

test('o Game avança uma única economia ao trocar de mapa e conserva as rotas de reentrada',()=>{
 const town=createTownLife(),room=cityRoom({yaw:0},{home:true}),e=town.economy;stepCityPeople(room,town,0);
 // Use the engine entry points, not a direct clock jump.
 const game={
  town,calendarSavedTick:e.tick,interior:room,input:{consumeKey:()=>false,vector:()=>({x:0,y:0}),reset(){}},
  ui:{update(){}},player:{speed:205},farmTimer:1000,interactionMessageTime:0,
  stepRoom:Game.prototype.stepRoom,updateRoomTarget(){},artCooldown:0
 };
 for(let i=0;i<80;i++)Game.prototype.step.call(game,.25);
 assert.equal(e.tick,30);assert.deepEqual(e.onsite,cityPresence(room));
 const before=room.people.map(p=>[p.x,p.z]);
 game.interior={id:'sewer'};game.stepRoom=()=>{};Game.prototype.step.call(game,.25);
 const after=room.people.map(p=>[p.x,p.z]);assert.ok(after.some((p,i)=>p[0]!==before[i][0]||p[1]!==before[i][1]));
 assert.ok(town.people.every(p=>e.onsite[p.id]===(p.route.length?null:p.node)));
 const returned=cityRoom({yaw:0});stepCityPeople(returned,town,0);
 assert.equal(returned.people,room.people);assert.deepEqual(returned.people.map(p=>[p.x,p.z]),after);
 game.interior=returned;game.stepRoom=Game.prototype.stepRoom;Game.prototype.step.call(game,.25);
 assert.deepEqual(e.onsite,cityPresence(returned));assert.equal(e.tick,30);
 // Calendar and player wallet retain the old save shape and no offline time.
 const ledger=new Map(),storage={getItem:k=>ledger.get(k),setItem:(k,v)=>ledger.set(k,v)};
 assert.ok(writeCalendar(e,storage));assert.ok(saveTownWallet(town.wallet,storage));
 const saved=readCalendar(storage),loaded=createTownLife(saved);
 assert.equal(loaded.economy.tick,e.tick);assert.equal(loaded.economy.carry,e.carry);assert.equal(loadTownWallet(storage).coins,town.wallet.coins);
});

test('Elara trabalha na recepção em horário próprio; margem de Bento permanece seca e acessível',()=>{
 const t=createTownLife();t.economy.tick=28;const clerk=guildClerk(t);assert.ok(guildClerkOpen(t));
 assert.equal(clerk.id,'elara-guild');assert.equal(clerk.moving,false);assert.ok(clerk.visible);assert.notEqual(clerk.duty,'rest');
 t.economy.tick=80;assert.equal(guildClerk(t),null);
 const {x,z}=CITY_STATIONS.water,h=cityGround(x,z);
 assert.notEqual(cityWalkHeight({x:x*50,y:z*50,h},x,z),null);assert.ok(cityRiverX(z)-6.72-x>1.8);
});

test('Cira mira uma presa real antes da captura, sem duplicar produto ou caçar após sair',()=>{
 const t=createTownLife(),room=cityRoom({yaw:0},{home:true}),e=t.economy;
 stepCityPeople(room,t,0);
 const c=room.people.find(p=>p.id==='cira'),n=e.residents.cira;
 let aimed=0,caught=0,prior=e.woodland.game,meat=0;
 for(let i=0;i<360/.25;i++){
  advance(t,room,.25);
  const total=e.stats.produced.meat??0;
  if(c.preyVisible){
   assert.equal(c.cityNode,'hunt');assert.equal(c.duty,'hunt');assert.equal(n.huntPhase,'aim');assert.equal(c.preyCaught,false);
   assert.ok(e.woodland.game>0);assert.equal(occupationPose(c,i*.25,0).action,'hunt');aimed+=.25;
  }
  if(total>meat){assert.ok(aimed>=3.75);assert.equal(total-meat,5);assert.equal(c.cityNode,'hunt');assert.equal(c.preyCaught,true);caught++;}
  if(c.preyCaught)assert.equal(c.preyVisible,false);
  if(c.moving){assert.equal(c.preyVisible,false);assert.equal(c.preyCaught,false);}
  if(e.woodland.game<prior)assert.equal(total-meat,5);
  meat=total;prior=e.woodland.game;
 }
 assert.ok(aimed>=3.75&&caught>0);
 // Interromper o turno de mira enquanto em trânsito deve cancelar a captura.
 const second=createTownLife().economy,m=second.residents.cira;
 second.tick=30;second.carry=0;second.onsite={cira:'hunt'};
 stepTownEconomy(second,TOWN_TICK_SECONDS);
 assert.equal(m.huntPhase,'aim');const available=second.woodland.game;
 second.onsite.cira=null;stepTownEconomy(second,TOWN_TICK_SECONDS);
 assert.equal(m.huntPhase,'search');assert.equal(second.woodland.game,available);
 assert.equal(m.cargo.meat,undefined);
 second.onsite.cira='hunt';stepTownEconomy(second,TOWN_TICK_SECONDS);
 assert.equal(m.huntPhase,'aim');assert.equal(second.woodland.game,available);
 stepTownEconomy(second,TOWN_TICK_SECONDS);assert.equal(m.huntPhase,'caught');
 assert.equal(second.woodland.game,available-1);assert.equal(m.cargo.meat,5);
 stepTownEconomy(second,TOWN_TICK_SECONDS);assert.equal(m.cargo.meat,5);
});
