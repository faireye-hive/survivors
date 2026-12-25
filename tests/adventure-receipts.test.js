import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {CITY_RELICS,relicStatus} from '../src/world/CityRelics.js';
import {CAVE_ENCOUNTERS,caveProgress} from '../src/world/CaveCombat.js';
import {AERIAL_SURVEY_SITES,AERIAL_SURVEY_ITEM,aerialSurveyProgress} from '../src/world/AerialSurvey.js';
import {adventureFinds} from '../src/ui/AdventureFinds.js';
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};}
test('a mochila mostra apenas itens recuperados, e as três expedições compartilham a carteira sem perder registros',()=>{
 const s=storage(),w=loadTownWallet(s),ids=CITY_RELICS.map(r=>r.id);
 assert.deepEqual(adventureFinds(w),[]);
 w.coins=109;w.cityRelics={version:1,collected:[...ids,'spoof'],delivered:[ids[0],'spoof']};
 w.aerialSurvey={version:1,mask:(1<<AERIAL_SURVEY_SITES.length)-1,completed:true};
 w.quests={...w.quests,caveCombat:{version:1,records:Object.fromEntries(Object.entries(CAVE_ENCOUNTERS).map(([id,c])=>[id,{defeated:(1<<c.enemies.length)-1,recovered:true}]))},fair:{mask:1,claimed:false}};
 w.cityTrail={version:1,done:['carvoeiros']};
 assert.equal(saveTownWallet(w,s),true);const r=loadTownWallet(s);
 assert.equal(r.coins,109);assert.deepEqual(r.cityTrail.done,['carvoeiros']);
 assert.equal(relicStatus(r,ids[0]),'delivered');assert.equal(relicStatus(r,ids[1]),'carried');
 assert.ok(caveProgress(r).every(q=>q.recovered));assert.equal(aerialSurveyProgress(r).completed,true);
 const items=adventureFinds(r);
 assert.equal(items.length,2+Object.keys(CAVE_ENCOUNTERS).length+1);assert.ok(items.some(q=>q.name===AERIAL_SURVEY_ITEM));
 assert.ok(!items.some(q=>q.id===ids[0]));assert.ok(items.some(q=>q.id===ids[1]));
 assert.equal(r.quests.fair.mask,1);assert.equal(new Set(items.map(q=>q.id)).size,items.length);
 const future={...w,cityRelics:{version:9,opaque:1},aerialSurvey:{version:9,opaque:2},quests:{...w.quests,caveCombat:{version:9,opaque:3}}};
 assert.ok(saveTownWallet(future,s));const q=loadTownWallet(s);
 assert.equal(q.cityRelics.opaque,1);assert.equal(q.aerialSurvey.opaque,2);assert.equal(q.quests.caveCombat.opaque,3);assert.deepEqual(adventureFinds(q),[]);
});
