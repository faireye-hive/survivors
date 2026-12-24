import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_ID,CITY_LOTS,CITY_CONTRACT_STOPS,CITY_STORY_WELL,cityRoom,cityGround,moveInCity,cityWalkHeight,cityInteraction} from '../src/world/SantuarioCity.js';
import {GUILD_LOT,GUILD_CENTRE,GUILD_ART,GUILD_POINTS,guildTarget,guildClerk,guildClerkOpen,visitGuild} from '../src/world/Guild.js';
import {QUESTS,questStatus,claimQuest} from '../src/world/Quests.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {startStory,storyEvent} from '../src/world/MainStory.js';
import {inTown,contractStop,contractStopPoint,completeStop,contractStepText,openBoard,boardAction} from '../src/world/ContractActions.js';
import {BY_CONTRACT} from '../src/world/ContractCatalog.js';
import {getFarm} from '../src/storage/Farm.js';
import {createTownEconomy} from '../src/world/TownEconomy.js';
import {letterKey} from '../src/world/TownContracts.js';
const U=50,step=.2;
const actorAt=(x,z,h=cityGround(x,z)+.055)=>({x:x*U,y:z*U,h,vx:0,vy:0});
const store=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}};
const q=QUESTS.find(q=>q.id==='guild-intro');
function route(start,bounds,goal){
 const k=p=>[Math.round(p.x/U/step),Math.round(p.y/U/step),Math.round(p.h*4)].join(':');
 const queue=[start],seen=new Set([k(start)]);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(goal(p))return p;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=(Math.round(p.x/U/step)+dx)*step,z=(Math.round(p.y/U/step)+dz)*step;
   if(x<bounds[0]||z<bounds[1]||x>bounds[2]||z>bounds[3])continue;
   const a=moveInCity(p,x*U-p.x,z*U-p.y);
   if(Math.abs(a.x-x*U)>.8||Math.abs(a.y-z*U)>.8||seen.has(k(a)))continue;
   seen.add(k(a));queue.push(a);
  }
 }
 return null;
}
function walk(p,x,z){
 const dx=x*U-p.x,dy=z*U-p.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));
 for(let i=0;i<n;i++)Object.assign(p,moveInCity(p,dx/n,dy/n));
 return p;
}
test('a guilda ocupa apenas sobrado-10; patrimônio e rota física desde a praça',()=>{
 const l=CITY_LOTS.find(l=>l.id===GUILD_LOT);
 assert.equal(GUILD_ART.lot,l.id);assert.equal(l.x,GUILD_CENTRE.x);assert.equal(l.z,GUILD_CENTRE.z);assert.ok(GUILD_ART.far<GUILD_ART.near);
 const p=cityRoom({yaw:0},{home:true}).actor;
 walk(p,0,0);walk(p,l.doorX,0);walk(p,l.doorX,l.doorZ);
 assert.ok(Math.hypot(p.x/U-l.doorX,p.y/U-l.doorZ)<.1);
 const b=[l.left-.8,l.top-.8,l.right+.8,l.bottom+.8];
 for(const [key,a] of Object.entries(GUILD_POINTS)){
  const end=route(p,b,n=>Math.hypot(n.x/U-a.x,n.y/U-a.z)<.35&&Math.abs(n.h-l.h-(a.level?3.12:.035))<.15);
  assert.ok(end,key);
  assert.equal(guildTarget({id:CITY_ID,actor:end},{economy:{tick:32}},key).key,key);
 }
});
test('recepção, mural e Atlas são eventos físicos e sobrevivem recarga sem pagamento duplicado',()=>{
 const s=store(),w=loadTownWallet(s),g={state:'playing',town:{wallet:w,economy:{tick:32}},interior:cityRoom({yaw:0},{home:true})};
 const write=n=>saveTownWallet(n,s),at=key=>{const a=GUILD_POINTS[key];g.interior.actor=actorAt(a.x,a.z,.55+(a.level?3.12:.035));};
 assert.equal(visitGuild(g,'desk',write).ok,false);
 at('board');assert.equal(visitGuild(g,'board',write).changed,false);assert.equal(questStatus(w,q),'available');
 at('desk');assert.equal(visitGuild(g,'desk',()=>false).ok,false);assert.equal(questStatus(w,q),'available');
 assert.ok(visitGuild(g,'desk',write).changed);assert.equal(visitGuild(g,'desk',write).changed,false);
 at('archive');assert.equal(visitGuild(g,'desk',write).ok,false);
 at('board');assert.ok(visitGuild(g,'board',write).changed);at('atlas');assert.ok(visitGuild(g,'atlas',write).changed);
 assert.equal(questStatus(w,q),'ready');
 const next=loadTownWallet(s);assert.equal(questStatus(next,q),'ready');assert.ok(claimQuest(next,q.id));assert.equal(next.coins,36);assert.ok(saveTownWallet(next,s));assert.equal(claimQuest(loadTownWallet(s),q.id),false);
 assert.equal(visitGuild(g,'__proto__',write).ok,false);
});
test('escrivã respeita o horário; bilhete de noite e restrição de andar',()=>{
 const a=GUILD_POINTS.desk,room={id:CITY_ID,actor:actorAt(a.x,a.z,.585)};
 assert.ok(guildClerkOpen({economy:{tick:35}}));assert.equal(guildClerk({economy:{tick:86}}),null);
 assert.match(guildTarget(room,{economy:{tick:86}}).label,/bilhete/);
 room.actor.h=3.67;assert.equal(guildTarget(room,{economy:{tick:35}},'desk'),null);
});
test('todas as entregas urbanas estão no térreo alcançável da cidade e não no Vale antigo',()=>{
 const spawn=cityRoom({yaw:0},{home:true}).actor;
 for(const [id,s] of Object.entries(CITY_CONTRACT_STOPS)){
  const p=route(spawn,[-43,-38,43,39],a=>Math.hypot(a.x/U-s.x,a.y/U-s.z)<.35&&a.h<1.5);
  assert.ok(p,id);
  assert.equal(contractStopPoint({interior:{id:CITY_ID}},id),s);
 }
 const st=store(),g={state:'playing',villageActive:true,player:{x:0,y:0},interior:cityRoom({yaw:0},{home:true}),town:{economy:createTownEconomy(),wallet:loadTownWallet(st)}};
 assert.ok(inTown(g));assert.ok(openBoard(g,st));
 const b=g.town.wallet.contracts,o=b.offers.find(o=>BY_CONTRACT.get(o.id).kind==='Malote');
 assert.ok(boardAction(g,'accept',letterKey({...o,cycle:b.cycle}),st));
 const spec=BY_CONTRACT.get(o.id);
 for(const step of spec.steps){
  const id=step.event.slice(5),site=CITY_CONTRACT_STOPS[id];g.interior.actor=actorAt(site.x,site.z);
  assert.match(contractStepText(g,step),new RegExp(site.name));
  const target=contractStop(g);assert.equal(target.key,id);assert.ok(completeStop(g,target,st));
 }
 assert.ok(boardAction(g,'claim',letterKey(g.town.wallet.contracts.active),st));
 assert.equal(boardAction(g,'claim',letterKey(g.town.wallet.contracts.active),st),false);
 g.interior={id:'sewer',actor:{x:0,y:0}};assert.equal(inTown(g),false);
});
test('o bilhete de Gia usa a fonte nova sem alterar os IDs da história',()=>{
 const room=cityRoom({yaw:0},{home:true}),wallet={coins:32,quests:{}};
 startStory(wallet);room.actor=actorAt(CITY_STORY_WELL.x,CITY_STORY_WELL.z);
 assert.equal(cityInteraction(room,{town:{wallet},farm:getFarm(),farmSeed:'wheat'}).kind,'city-story-well');
 assert.ok(storyEvent(wallet,'well'));assert.equal(wallet.quests.mainStory.step,2);
});
