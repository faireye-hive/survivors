import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RECIPES,KITCHEN,cleanKitchen,nearKitchen,kitchenTier,commitKitchenAction} from '../src/world/CommunityKitchen.js';
import {createTownLife,updateTownLife,loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {QUESTS,questStatus,claimQuest} from '../src/world/Quests.js';
import {createKitchenScenery} from '../src/render/three/KitchenScenery.js';
import {moveAtFacades} from '../src/world/Interiors.js';
function setup(){
  const items=new Map(),s={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v)};
  const life={wallet:loadTownWallet(s)};life.wallet.coins=0;
  const cook=(a,id,echo=false)=>commitKitchenAction(life,a,id,echo,w=>saveTownWallet(w,s)).ok;
  const reload=()=>{life.wallet=loadTownWallet(s);};
  return {cook,reload,life,s,items};
}
test('panela gratuita noturna é persistente; o resgate e a inauguração não se repetem',()=>{
  const {cook,reload,life}=setup();const q=QUESTS.find(q=>q.id==='sopa');
  assert.ok(cook('prepare','welcome'));reload();assert.equal(life.wallet.kitchen.pot,'welcome');
  assert.equal(questStatus(life.wallet,q),'active');assert.equal(cook('pack'),false);
  assert.ok(cook('serve'));reload();assert.equal(kitchenTier(life.wallet.kitchen),1);
  assert.equal(cook('serve'),false);assert.equal(cook('prepare','welcome'),false);
  assert.equal(questStatus(life.wallet,q),'ready');assert.ok(claimQuest(life.wallet,'sopa'));
  assert.equal(claimQuest(life.wallet,'sopa'),false);
});
test('uma receita usa estoque da bolsa uma vez; fechar e reabrir nunca consome de novo',()=>{
  const {cook,reload,life}=setup();
  cook('prepare','welcome');cook('serve');life.wallet.stock.grain=2;life.wallet.stock.water=1;
  assert.ok(cook('prepare','grain'));assert.equal(cook('prepare','grain'),false);
  reload();assert.equal(life.wallet.stock.grain,0);assert.equal(life.wallet.stock.water,0);
  assert.ok(cook('pack'));reload();assert.equal(life.wallet.stock.meals,4);assert.equal(life.wallet.kitchen.served,1);
  assert.equal(cook('pack'),false);assert.equal(cook('prepare','grain'),false);
});
test('escolhas persistentes: servir muda o cenário; receita da gruta depende da descoberta',()=>{
  const {cook,reload,life}=setup();cook('prepare','welcome');cook('serve');
  Object.assign(life.wallet.stock,{water:3,meat:1,herbs:1});cook('prepare','meat');cook('serve');
  assert.equal(kitchenTier(life.wallet.kitchen),2);assert.equal(cook('prepare','echo'),false);
  assert.ok(cook('prepare','echo',true));assert.ok(cook('serve'));reload();
  assert.equal(kitchenTier(life.wallet.kitchen),3);assert.equal(life.wallet.kitchen.menu,2|4);
});
test('quota, erro de gravação e bolsa cheia não perdem ingredientes nem equipados',()=>{
  const {cook,life}=setup();life.wallet.equipment={weapon:'bows'};
  const before=structuredClone(life.wallet);
  assert.equal(commitKitchenAction(life,'prepare','welcome',false,()=>false).ok,false);
  assert.deepEqual(life.wallet,before);cook('prepare','welcome');cook('serve');
  Object.assign(life.wallet.stock,{meals:100,water:1,grain:2});cook('prepare','grain');
  assert.equal(cook('pack'),false);assert.equal(life.wallet.kitchen.pot,'grain');assert.equal(life.wallet.stock.meals,100);
  assert.ok(cook('serve'));assert.deepEqual(life.wallet.equipment,{weapon:'bows'});
});
test('save antigo não cria prato gratuito num clique; save futuro não é sobrescrito',()=>{
  assert.deepEqual(cleanKitchen(),{served:0,menu:0,pot:null,version:1});
  const {cook,life}=setup();assert.equal(cook('serve'),false);life.wallet.kitchen={version:2,extended:true};
  assert.equal(cook('prepare','welcome'),false);assert.equal(life.wallet.kitchen.extended,true);
});
test('fogão acessível do lado de fora; mesa permanente só bloqueia seu tampo, não a passagem',()=>{
  const p={x:KITCHEN.x,y:KITCHEN.y+60};assert.ok(nearKitchen(p));
  assert.equal(nearKitchen({x:0,y:0}),false);
  const front={x:KITCHEN.x+80,y:KITCHEN.y+60},target={x:front.x,y:KITCHEN.y+2};
  assert.ok(moveAtFacades(front,target,14,true).y>target.y);
  assert.equal(moveAtFacades(front,target,14,false).y,target.y);
});
test('no almoço só três dos treze moradores mudam para a mesa; o resto do dia segue normal',()=>{
  const t=createTownLife();t.wallet.kitchen=cleanKitchen({served:1});
  t.economy.tick=47;t.economy.carry=0;updateTownLife(t,3.75);
  const guests=t.people.filter(p=>p.label==='Almoça na mesa comunitária');
  assert.deepEqual(guests.map(p=>p.id),['ana','bento','davi']);
  assert.ok(guests.every(p=>p.target==='kitchen'));assert.equal(t.people.length,13);
  t.economy.tick=53;updateTownLife(t,3.75);assert.equal(t.people.some(p=>p.label==='Almoça na mesa comunitária'),false);
});
test('quatro lotes estáticos de malhas, sem recriar geometria quando a mesa evolui',()=>{
  const s=createKitchenScenery(),meshes=s.group.children,geos=meshes.map(m=>m.geometry);
  for(let i=0;i<4;i++){s.update(i);assert.equal(meshes.filter(m=>m.visible).length,i+1);assert.deepEqual(meshes.map(m=>m.geometry),geos);}
  assert.ok(geos.reduce((n,g)=>n+g.attributes.position.count/3,0)<4000);s.dispose();
});
test('integração com a mochila e RPG: resgatar vale 36 XP uma vez, sem desequipar o arco',async t=>{
  const {getAdventureStatus}=await import('../src/storage/AdventureRpg.js');
  const {cook,reload,life,s}=setup();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:s});t.after(()=>delete globalThis.localStorage);
  life.wallet.stock.bows=1;life.wallet.equipment={weapon:'bows',armor:'travelcoat'};
  cook('prepare','welcome');cook('serve');reload();
  assert.equal(life.wallet.equipment.weapon,'bows');assert.equal(getAdventureStatus().totalXp,0);
  assert.equal(claimQuest(life.wallet,'sopa'),true);saveTownWallet(life.wallet,s);reload();
  assert.equal(getAdventureStatus().totalXp,36);assert.equal(claimQuest(life.wallet,'sopa'),false);
});
