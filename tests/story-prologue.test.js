import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_ID,cityRoom,cityGround,CITY_STORY_WELL} from '../src/world/SantuarioCity.js';
import {GUILD_POINTS,visitGuild} from '../src/world/Guild.js';
import {CITY_TRAIL_SITES,visitCityTrail} from '../src/world/CityTrailWorks.js';
import {CITY_RELICS,visitCityRelic,visitCityRelicArchive} from '../src/world/CityRelics.js';
import {PROLOGUE_ROUTES,PROLOGUE_REWARD,cleanPrologue,prologueState,prologueStatus,prologueObjective,choosePrologueRoute} from '../src/world/StoryPrologue.js';
import {startStory,storyEvent,storyState} from '../src/world/MainStory.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {normalizeQuestLog} from '../src/world/Quests.js';
const storage=()=>{let s;return {getItem:()=>s??null,setItem:(_k,v)=>{s=v;}}};
const actor=(x,z,h=cityGround(x,z)+.055)=>({x:x*50,y:z*50,h,vx:0,vy:0});
function fixture(){
 const store=storage(),g={state:'playing',town:{wallet:loadTownWallet(store),economy:{tick:32}},interior:cityRoom({yaw:0},{home:true})};
 const write=w=>saveTownWallet(w,store), at=(x,z,h)=>{g.interior.actor=actor(x,z,h);};
 const desk=()=>{const p=GUILD_POINTS.desk;at(p.x,p.z,.585);};
 const archive=()=>{const p=GUILD_POINTS.archive;at(p.x,p.z,3.705);};
 const reload=()=>{g.town.wallet=loadTownWallet(store);return g.town.wallet;};
 return {g,write,desk,archive,at,reload};
}
for(const route of Object.keys(PROLOGUE_ROUTES))test('prólogo '+route+': caminho real, registro, entrega na guilda e transição persistente para Gia',()=>{
 const {g,write,desk,archive,at,reload}=fixture();let w=g.town.wallet;
 assert.equal(prologueStatus(w),'available');assert.equal(choosePrologueRoute(w,route),false);
 assert.equal(visitGuild(g,'desk',write).ok,false);desk();
 assert.equal(visitGuild(g,'desk',()=>false).ok,false);assert.equal(prologueState(w),null);
 assert.equal(visitGuild(g,'desk',()=>{throw Error('disk');}).ok,false);assert.equal(prologueState(w),null);
 assert.equal(visitGuild(g,'desk',write).section,'story');w=reload();
 assert.equal(prologueStatus(w),'choose');assert.equal(storyState(w),null);
 assert.equal(choosePrologueRoute(w,'constructor'),false);assert.ok(choosePrologueRoute(w,route));assert.ok(write(w));
 w=reload();assert.equal(prologueStatus(w),'travel');assert.match(prologueObjective(w),route==='vigia'?/Marco da Antiga Vigia/:/Selo de Bronze/);
 assert.equal(choosePrologueRoute(w,route==='vigia'?'selo':'vigia'),false);
 assert.equal(visitGuild(g,'desk',write).changed,false);assert.equal(storyState(w),null);
 if(route==='vigia'){
  const site=CITY_TRAIL_SITES.find(s=>s.id==='marco-vigia');assert.equal(visitCityTrail(g,site.id,write).ok,false);
  at(site.x,site.z);assert.ok(visitCityTrail(g,site.id,write).ok);
 }else{
  const site=CITY_RELICS.find(s=>s.id==='selo-carvoeiro');at(site.x,site.z);assert.ok(visitCityRelic(g,site.id,write).ok);
  assert.equal(prologueStatus(w),'travel','só coletar não conclui a investigação');desk();
  assert.equal(visitCityRelicArchive(g,write).ok,false);archive();assert.ok(visitCityRelicArchive(g,write).ok);
 }
 w=reload();assert.equal(prologueStatus(w),'return');const before=w.coins;
 assert.equal(visitGuild(g,'desk',write).ok,false);desk();
 assert.equal(visitGuild(g,'desk',()=>false).ok,false);assert.equal(w.coins,before);assert.equal(storyState(w),null);
 assert.ok(visitGuild(g,'desk',write).changed);w=reload();assert.equal(prologueStatus(w),'complete');assert.equal(w.coins,before+PROLOGUE_REWARD);
 assert.equal(storyState(w).step,1);assert.equal(visitGuild(g,'desk',write).changed,false);
 assert.equal(w.coins,before+PROLOGUE_REWARD);assert.equal(w.quests['guild-intro'].mask,1);
 at(CITY_STORY_WELL.x,CITY_STORY_WELL.z);assert.ok(storyEvent(w,'well'));assert.ok(write(w));w=reload();
 assert.equal(storyState(w).step,2);assert.equal(prologueStatus(w),'complete');
});
test('saves antigos, vestígios já concluídos e registros inválidos preservados',()=>{
 const {g,write,desk}=fixture(),w=g.town.wallet;startStory(w);storyEvent(w,'gia');desk();
 assert.ok(visitGuild(g,'desk',write).ok);assert.equal(prologueStatus(w),'legacy');assert.equal(prologueState(w),null);assert.equal(storyState(w).step,2);
 const prior=fixture();prior.g.town.wallet.cityTrail={version:1,done:['marco-vigia']};prior.desk();
 assert.ok(visitGuild(prior.g,'desk',prior.write).ok);assert.ok(choosePrologueRoute(prior.g.town.wallet,'vigia'));
 assert.equal(prologueStatus(prior.g.town.wallet),'return');
 assert.equal(cleanPrologue({version:1,route:null,done:true}),null);assert.equal(cleanPrologue({version:1,route:'constructor',done:false}),null);
 assert.deepEqual(normalizeQuestLog({storyPrologue:{version:2,future:'ok'}}).storyPrologue,{version:2,future:'ok'});
});
