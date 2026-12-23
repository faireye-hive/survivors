import test from 'node:test';import assert from 'node:assert/strict';
import {CONTRACTS,BY_CONTRACT,STOPS,optionalStamp} from '../src/world/ContractCatalog.js';
import {offersFor,clockOrigin,syncBoard,advanceLetter,cleanContracts,takeLetter,payout,settleLetter,cancelLetter,letterKey} from '../src/world/TownContracts.js';
import {boardAction,openBoard,registerContractEvent,completeStop,contractStop} from '../src/world/ContractActions.js';
import {TOWN_WALLET_KEY,loadTownWallet} from '../src/world/TownLife.js';
import {createTownEconomy} from '../src/world/TownEconomy.js';import {EXPLORATION_BY_ID} from '../src/world/Exploration.js';import {SPECIES,fieldPose} from '../src/world/FieldFauna.js';
const store=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};};
const game=(s)=>{const wallet=loadTownWallet(s),economy=createTownEconomy();return {state:'playing',villageActive:true,campaign:{region:0},player:{x:0,y:0},town:{wallet,economy,contractOrigin:clockOrigin(wallet.contracts,economy)}};};
test('as três famílias usam alvos reais, deram variações de percurso e nunca exigem a própria recompensa',()=>{
 for(const spec of CONTRACTS){const variations=new Set();for(let cycle=0;cycle<60;cycle++){const e=optionalStamp({id:spec.id,cycle});variations.add(e.event);
  assert.ok(!spec.steps.some(s=>s.event===e.event));for(const {event} of [...spec.steps,e]){const [group,id,job]=event.split(':');
   if(group==='site')assert.ok(EXPLORATION_BY_ID[id]);else if(group==='stop')assert.ok(STOPS[id]);else if(group==='fauna')assert.ok(SPECIES[id]);else {assert.ok(SPECIES[id]);assert.ok(Array.from({length:200},(_,t)=>fieldPose(id,t*.25).job).includes(job));}}
 }assert.ok(variations.size>=2);}
});
test('mesmo turno e seed = mesma edição; estoque muda urgência; quase mil edições ocupam espaço constante',()=>{
 const e=createTownEconomy(),w={};assert.deepEqual(offersFor(3,e,9),offersFor(3,e,9));assert.notDeepEqual(offersFor(0,e,2),offersFor(0,e,3));
 assert.equal(new Set(offersFor(0,e).map(o=>BY_CONTRACT.get(o.id).kind)).size,3);
 const base=clockOrigin(null,e);syncBoard(w,e,base);const first=structuredClone(w.contracts.offers);e.market.stock.medicine=100;
 assert.equal(syncBoard(w,e,base),false);assert.deepEqual(w.contracts.offers,first);assert.notDeepEqual(offersFor(0,e),first);
 const ids=new Set();for(let k=1;k<=999;k++){e.tick=32*k;syncBoard(w,e,base);w.contracts.offers.forEach(o=>ids.add(o.id));}
 assert.equal(ids.size,CONTRACTS.length);assert.ok(JSON.stringify(w.contracts).length<450);
});
test('depósito só após coleta; guarda a carta atravessando turnos, fecha uma vez, não sobrescreve missões autorais',()=>{
 const s=store();s.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:27,quests:{fair:{mask:1,claimed:false}},stock:{grain:4}}));const g=game(s);
 openBoard(g,s);const b=g.town.wallet.contracts,id=letterKey({cycle:b.cycle,id:b.offers[0].id});assert.ok(boardAction(g,'accept',id,s));assert.ok(!boardAction(g,'claim',id,s));
 const a=g.town.wallet.contracts.active,seq=BY_CONTRACT.get(a.id).steps;assert.ok(!registerContractEvent(g,seq[1].event,s));
 const at=(evt)=>{const p=STOPS[evt.slice(5)];g.player={x:p.x*50,y:p.z*50};};
 at(seq[0].event);assert.ok(completeStop(g,contractStop(g),s));assert.equal(completeStop(g,{key:seq[1].event.slice(5)},s),false);
 const re=game(s);assert.equal(re.town.wallet.contracts.active.step,1);re.town.economy.tick+=96;openBoard(re,s);assert.equal(letterKey(re.town.wallet.contracts.active),id);assert.equal(re.town.wallet.contracts.cycle,3);
 const second=STOPS[seq[1].event.slice(5)];re.player={x:second.x*50,y:second.z*50};assert.ok(completeStop(re,contractStop(re),s));
 const cash=re.town.wallet.coins,amount=payout(re.town.wallet.contracts.active);assert.ok(boardAction(re,'claim',id,s));assert.ok(!boardAction(g,'claim',id,s));
 const saved=game(s).town.wallet;assert.equal(saved.coins,cash+amount);assert.equal(saved.contracts.active,null);assert.deepEqual(saved.quests,{fair:{mask:1,claimed:false}});assert.equal(saved.stock.grain,4);
});
test('desvio é opcional, recebido uma vez; a carteira não duplica ao reabrir, botão velho não cobra outra carta',()=>{
 for(const opt of [false,true]){const w={coins:0},e=createTownEconomy();syncBoard(w,e,clockOrigin(null,e));const b=w.contracts;const key=letterKey({cycle:0,id:b.offers[2].id});assert.ok(takeLetter(b,key));const a=b.active,base=payout(a);
  if(opt){assert.ok(advanceLetter(b,optionalStamp(a).event));assert.ok(!advanceLetter(b,optionalStamp(a).event));}
  for(const step of BY_CONTRACT.get(a.id).steps)assert.ok(advanceLetter(b,step.event));assert.equal(settleLetter(w,key),true);assert.equal(w.coins,base+(opt?3:0));assert.equal(settleLetter(w,key),false);assert.equal(takeLetter(b,key),false);
 }
});
test('cancelamento atravessa reload; nenhuma ação fora da vila, em voo, durante pausa, ou após derrota',()=>{
 const s=store(),g=game(s);openBoard(g,s);const id=letterKey({id:g.town.wallet.contracts.offers[0].id,cycle:0});
 for(const v of [{paused:true},{eagleFlight:{}},{interior:{}},{safeZoneOpen:true},{player:{x:70000,y:0}},{state:'menu'}])assert.ok(!boardAction({...g,...v},'accept',id,s));
 assert.ok(boardAction(g,'accept',id,s));assert.ok(!cancelLetter(g.town.wallet.contracts,'0:nope'));assert.ok(boardAction(g,'cancel',id,s));
 const g2=game(s);openBoard(g2,s);assert.ok(!boardAction(g2,'accept',id,s));g2.town.economy.tick+=32;openBoard(g2,s);assert.ok(!boardAction(g2,'accept',id,s));
});
test('save antigo/sem espaço/versão futura: não inventa pagamento nem destrói o registro',()=>{
 const s=store(),g=game(s);assert.ok(!g.town.wallet.contracts);
 const fail={getItem:()=>null,setItem(){throw Error('quota');}};assert.equal(openBoard(g,fail),false);assert.ok(!g.town.wallet.contracts);
 s.setItem(TOWN_WALLET_KEY,JSON.stringify({coins:19,contracts:{v:9,future:'keep'}}));const f=game(s);assert.equal(openBoard(f,s),false);assert.equal(f.town.wallet.contracts.future,'keep');assert.equal(cleanContracts({v:1,cycle:-1}),null);
});
