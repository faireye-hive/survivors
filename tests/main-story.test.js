import test from 'node:test';
import assert from 'node:assert/strict';
import {STORY_WELL,nearStoryWell,cleanStory,endings,finishStory,startStory,storyEvent,storyNotes,storyWellPrompt} from '../src/world/MainStory.js';
import {loadTownWallet,saveTownWallet,TOWN_WALLET_KEY} from '../src/world/TownLife.js';
import {noteQuestEvent,claimQuest} from '../src/world/Quests.js';
import {Game} from '../src/engine/Game.js';
const local=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}};
for(const guide of ['well','gia'])for(const route of ['eco','dao'])for(const end of ['names','paths']){
  test([guide,route,end].join(' / ')+': fatos e moedas persistem sem exigir atividades opcionais',()=>{
    const st=local();let w=loadTownWallet(st);const orig=w.coins;
    assert.equal(storyEvent(w,'temple'),'');assert.equal(startStory(w),true);assert.equal(startStory(w),false);
    const rest=()=>{saveTownWallet(w,st);w=loadTownWallet(st);};
    for(const e of [guide,route,'well','memorial','temple','well']){
      assert.ok(storyEvent(w,e));rest();assert.equal(storyEvent(w,e),'');assert.equal(w.quests.mainStory.route,w.quests.mainStory.step===2?null:route);
    }
    assert.equal(w.coins,orig+12);assert.equal(w.quests.mainStory.echoes,0);
    assert.equal(finishStory(w,end),true);rest();assert.equal(w.quests.mainStory.ending,end);assert.equal(w.coins,orig+44);
    assert.equal(finishStory(w,end),false);assert.equal(finishStory(w,end==='names'?'paths':'names'),false);
    assert.ok(storyNotes(w.quests.mainStory).includes(endings[end].text));
  });
}
test('ações fora de ordem, pistas extras e ecos planetários não pulam capítulos',()=>{
  const w=loadTownWallet(local());startStory(w);
  for(const e of ['memorial','selene','eco','temple'])assert.equal(storyEvent(w,e),'');
  assert.equal(finishStory(w,'names'),false);assert.equal(storyNotes(w.quests.mainStory).length,0);
  for(const e of ['gia','dao','eco'])assert.ok(storyEvent(w,e));assert.equal(w.quests.mainStory.second,true);assert.equal(w.quests.mainStory.step,3);
  for(const e of ['well','memorial','temple','selene','nimbo','ambar'])assert.ok(storyEvent(w,e));
  assert.equal(w.quests.mainStory.step,6);assert.equal(w.quests.mainStory.echoes,7);assert.equal(storyEvent(w,'ambar'),'');
});
test('uma missão anterior e a história podem progredir e pagar na mesma carteira',()=>{
  const st=local();st.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:23,stock:{water:2},quests:{stone:{mask:1}}}));
  let w=loadTownWallet(st);assert.deepEqual(w.quests.stone,{mask:1,claimed:false});assert.equal(w.quests.mainStory,undefined);
  startStory(w);storyEvent(w,'gia');storyEvent(w,'dao');noteQuestEvent(w,'dao:immortality');noteQuestEvent(w,'dao:dao');
  assert.ok(claimQuest(w,'stone'));saveTownWallet(w,st);w=loadTownWallet(st);
  assert.equal(w.quests.mainStory.route,'dao');assert.equal(w.coins,41);assert.equal(w.stock.water,2);assert.ok(w.quests.stone.claimed);
});
test('a campanha não aceita recibos falsos, finais desconhecidos ou só clique distante no poço',()=>{
  assert.equal(cleanStory({version:1,step:8,ending:'names'}),null);
  assert.equal(cleanStory({version:1,step:8,route:'eco',ending:'constructor'}),null);
  const w=loadTownWallet(local());startStory(w);
  assert.ok(nearStoryWell(STORY_WELL));assert.ok(!nearStoryWell({x:0,y:0}));
  assert.ok(storyWellPrompt(w.quests.mainStory));assert.ok(!storyWellPrompt(null));
  const game={state:'playing',player:{x:0,y:0},villageActive:true,town:{wallet:w},nearbyInteraction:{kind:'story-well'}};
  assert.equal(Game.prototype.interact.call(game),false);assert.equal(w.quests.mainStory.step,1);
});
