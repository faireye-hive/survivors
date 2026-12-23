// One bounded ledger in the town wallet. The pantry is an introductory gift;
// all repeatable recipes debit the same supplies that Lia sells.
import {acceptQuest,noteQuestEvent} from './Quests.js';
export const KITCHEN = Object.freeze({x:-3.05*50,y:-8.68*50,range:86});
export const nearKitchen = p=>Boolean(p&&Math.hypot(p.x-KITCHEN.x,p.y-KITCHEN.y)<=KITCHEN.range);
const make=(id,name,inputs,bit,detail)=>Object.freeze({id,name,inputs:Object.freeze(inputs),bit,detail});
export const RECIPES=Object.freeze([
  make('welcome','Sopa de boas-vindas',{},0,'João deixou os ingredientes da primeira panela. Não custa moedas.'),
  make('grain','Caldo de grãos',{grain:2,water:1},1,'Uma receita sem carne. A feira de Lia vende grãos e água.'),
  make('meat','Ensopado do caminho',{meat:1,water:1},2,'Carne da feira ou da bolsa; não é preciso caçar.'),
  make('echo','Infusão da Gruta do Eco',{herbs:1,water:1},4,'As marcas de três gotas levam à Gruta do Eco. Examine sua entrada para decifrar a receita.')
]);
const recipe=id=>RECIPES.find(r=>r.id===id);
const integer=(n,cap)=>Number.isSafeInteger(n)?Math.min(cap,Math.max(0,n)):0;
export function cleanKitchen(raw){
  const served=integer(raw?.served,9999),mask=served?integer(raw?.menu,7):0;
  const r=recipe(raw?.pot);
  return {version:1,served,menu:mask,pot:r&&((r.id==='welcome')===(!served))?r.id:null};
}
export function kitchenTier(k){
  return !k?.served?0:k.menu&4?3:(k.menu&3)?2:1;
}
export function kitchenDiners(k,tick){
  const hour=(tick%96)/4;
  return k?.served>0&&hour>=12&&hour<13.25;
}
export function canCook(k,r,hasEcho){
  return Boolean(r&&(r.id==='welcome'?!k.served:k.served>0)&&(r.id!=='echo'||hasEcho));
}
const fail=message=>({ok:false,message});
export function prepareKitchenAction(wallet,action,id,hasEcho=false){
  const k=cleanKitchen(wallet.kitchen),stock={...wallet.stock},quests=structuredClone(wallet.quests??{});
  if(wallet.kitchen?.version>1)return fail('Esta cozinha foi salva por uma versão mais nova.');
  if(action==='prepare'){
    const r=recipe(id);
    if(k.pot||!canCook(k,r,hasEcho))return fail('Receita indisponível agora.');
    for(const [good,n] of Object.entries(r.inputs))if((stock[good]??0)<n)return fail('Faltam ingredientes na bolsa.');
    for(const [good,n] of Object.entries(r.inputs))stock[good]-=n;
    k.pot=id;
    const next={...wallet,stock,quests,kitchen:k};
    if(!k.served){acceptQuest(next,'sopa');noteQuestEvent(next,'sopa:panela');}
    return {ok:true,wallet:next,message:r.name+' está na panela. Escolha como servir.'};
  }
  if(action!=='serve'&&action!=='pack')return fail('Ação desconhecida.');
  if(!k.pot)return fail('Não há nada na panela.');
  const r=recipe(k.pot),first=!k.served;
  if(first&&action==='pack')return fail('A primeira panela inaugura a mesa do bairro.');
  // Sharing feeds neighbours and records a recipe; packing gives supplies instead.
  const portions=action==='pack'?3:0;
  if((stock.meals??0)+portions>100)return fail('A bolsa está cheia. Sirva no bairro ou libere espaço.');
  if(portions)stock.meals=(stock.meals??0)+portions;
  if(action==='serve'){k.served=Math.min(k.served+1,9999);k.menu|=r.bit;}
  k.pot=null;
  const next={...wallet,stock,quests,kitchen:k};
  if(first){
    acceptQuest(next,'sopa');
    noteQuestEvent(next,'sopa:mesa');
  }
  return {ok:true,wallet:next,message:first?'Mesa inaugurada! Resgate a missão no Diário. Há uma inscrição na travessa.':
    action==='pack'?'Você guardou três refeições na bolsa.':'O bairro partilhou a panela. A receita ficou no caderno.'};
}
// Nothing is adopted in memory before the single wallet write succeeds.
export function commitKitchenAction(life,action,id,hasEcho,persist){
  const result=prepareKitchenAction(life.wallet,action,id,hasEcho);
  if(!result.ok)return result;
  if(!persist(result.wallet))return fail('Não foi possível salvar. Sua panela e sua bolsa não mudaram.');
  Object.assign(life.wallet,result.wallet);
  return result;
}
