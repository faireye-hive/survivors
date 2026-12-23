import test from 'node:test';
import assert from 'node:assert/strict';
import {adventureStatus,applyAdventureSkills,incomingCreatureDamage} from '../src/data/adventureSkills.js';
import {getAdventureStatus,learnAdventureSkill,SKILL_BOOK_KEY} from '../src/storage/AdventureRpg.js';
import {PROFILE_KEY,getProfile,recordRun} from '../src/storage/Profile.js';
import {farmAction,getFarm} from '../src/storage/Farm.js';
import {CAMPAIGN_KEY,readFarmState} from '../src/storage/Campaign.js';
import {loadDiscoveries,recordDiscovery} from '../src/world/Exploration.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {acceptQuest,noteQuestEvent,claimQuest} from '../src/world/Quests.js';
import {defeatEnemy} from '../src/systems/Combat.js';
import {Game} from '../src/engine/Game.js';
function memory(t,initial={}){
  const values=new Map(Object.entries(initial).map(([k,v])=>[k,JSON.stringify(v)]));
  const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v))};
  Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
  t.after(()=>delete globalThis.localStorage);
  return {storage,values};
}
const rank=id=>getAdventureStatus().skills.find(s=>s.id===id).rank;

test('limiares cumulativos e orçamento de pontos são derivados, inclusive no limite',()=>{
  for(const [defeats,level,xp,next] of [[0,1,0,24],[5,1,20,24],[6,2,0,36],[15,3,0,48],[162,10,0,132],[270,13,0,0]]){
    const s=adventureStatus({defeats});
    assert.deepEqual([s.level,s.xp,s.nextLevelXp,s.skillPoints],[level,xp,next,level-1]);
  }
  assert.equal(adventureStatus({defeats:Infinity,harvests:-2}).totalXp,0);
  const corrupt=adventureStatus({defeats:6},{trail:100,guard:40});
  assert.deepEqual(corrupt.skills.map(s=>s.rank),[1,0,0,0]);
});

test('descoberta e missão contabilizam só uma vez, também em registros já existentes',t=>{
  const {values}=memory(t);
  const discoveries=loadDiscoveries();
  assert.ok(recordDiscovery(discoveries,'eco'));
  assert.equal(recordDiscovery(discoveries,'eco'),false);
  assert.equal(getAdventureStatus().totalXp,24);
  const w=loadTownWallet();acceptQuest(w,'fair');noteQuestEvent(w,'fair:buy');noteQuestEvent(w,'fair:sell');
  saveTownWallet(w);assert.equal(getAdventureStatus().totalXp,24);
  assert.ok(claimQuest(w,'fair'));saveTownWallet(w);
  assert.equal(claimQuest(w,'fair'),false);
  assert.equal(getAdventureStatus().totalXp,60);
  assert.equal(values.has(SKILL_BOOK_KEY),false,'ler não migra nem sobrescreve as fontes');
});

test('ranks exigem pontos, têm teto e guardam somente escolhas de habilidade',t=>{
  const {values,storage}=memory(t);
  assert.equal(learnAdventureSkill('guard'),false);
  recordDiscovery(loadDiscoveries(),'eco');
  assert.equal(learnAdventureSkill('__proto__'),false);
  assert.equal(learnAdventureSkill('guard'),true);
  assert.equal(learnAdventureSkill('guard'),false);
  assert.equal(rank('guard'),1);
  const book=JSON.parse(values.get(SKILL_BOOK_KEY));
  assert.deepEqual(Object.keys(book).sort(),['ranks','version']);
  storage.setItem(PROFILE_KEY,JSON.stringify({bestKills:500}));
  assert.equal(learnAdventureSkill('guard'),true);
  assert.equal(learnAdventureSkill('guard'),true);
  assert.equal(learnAdventureSkill('guard'),false);
  assert.equal(getAdventureStatus().skillPoints,9);
});

test('save futuro, JSON inválido e quota não são sobrescritos como se fossem compras',t=>{
  const {values,storage}=memory(t,{[PROFILE_KEY]:{bestKills:12}});
  for(const sentinel of ['{','{"version":2,"ranks":{}}']){
    storage.setItem(SKILL_BOOK_KEY,sentinel);
    assert.equal(learnAdventureSkill('harvest'),false);
    assert.equal(values.get(SKILL_BOOK_KEY),sentinel);
  }
  values.delete(SKILL_BOOK_KEY);
  storage.setItem=()=>{throw Error('quota');};
  assert.equal(learnAdventureSkill('guard'),false);
  assert.equal(getAdventureStatus().skillPoints,1);
});

test('fazenda: duas colheitas permitem investir sem combate; erro, repetição e ajudante não dão bônus',t=>{
  const {values}=memory(t);
  const plant=(at)=>farmAction('plant',{plotId:'plot-1',cropId:'wheat'},at);
  assert.ok(plant(1000).ok);
  assert.equal(farmAction('harvest','plot-1',2000).ok,false);
  assert.equal(getAdventureStatus().totalXp,0);
  assert.ok(farmAction('harvest','plot-1',19000).ok);
  assert.equal(farmAction('harvest','plot-1',19001).ok,false);
  assert.ok(plant(20000).ok);
  assert.ok(farmAction('harvest','plot-1',38000).ok);
  assert.equal(getAdventureStatus().totalXp,24);
  assert.ok(learnAdventureSkill('harvest'));
  assert.ok(plant(40000).ok);
  assert.equal(farmAction('harvest','plot-1',58000).farm.inventory.wheat,7);
  const c=JSON.parse(values.get(CAMPAIGN_KEY));c.farm.upgrades=['helper'];
  values.set(CAMPAIGN_KEY,JSON.stringify(c));
  assert.ok(plant(60000).ok);
  assert.equal(getFarm(78000).inventory.wheat,9);
  assert.equal(readFarmState().manualHarvests,3);
  assert.equal(getAdventureStatus().totalXp,36);
});

test('abate creditado junto ao ouro uma vez; gravar a expedição não soma o abate de novo',t=>{
  memory(t,{[PROFILE_KEY]:{bestKills:8}});
  const g={kills:0,drops:[],addText(){},burst(){}},enemy={xp:1,x:0,y:0,radius:1};
  defeatEnemy(g,enemy);defeatEnemy(g,enemy);
  assert.equal(g.kills,1);
  assert.equal(getProfile().lifetimeDefeats,9);
  recordRun(1,g.kills);
  assert.equal(getAdventureStatus().totalXp,36);
});

test('efeitos imediatos preservam melhorias temporárias e não acumulam ao reaplicar',t=>{
  memory(t,{[PROFILE_KEY]:{bestKills:50}});
  const game=Object.assign(Object.create(Game.prototype),{player:{speed:208,armor:3,might:1.4}});
  assert.ok(game.learnRpgSkill('trail'));
  assert.equal(game.player.speed,208*1.04);
  game.player.speed*=1.09; // bônus temporário já adquirido nesta expedição
  assert.ok(game.learnRpgSkill('guard'));
  assert.equal(game.player.speed,208*1.04*1.09);
  assert.equal(game.player.might,1.4);
  assert.equal(incomingCreatureDamage(game.player,103),92);
  assert.equal(incomingCreatureDamage(game.player,2),1);
  const newClass={speed:252,armor:0};
  applyAdventureSkills(newClass,game.getRpgStatus());
  assert.equal(newClass.speed,252*1.04);
  assert.equal(newClass.adventureGuard,1);
});
