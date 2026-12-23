import {ORCHARD_TREES,ORCHARD_ORDERS,ORCHARD_STALL,graftCost,orchardTreeHint,orchardRequirements} from '../world/Orchard.js';

const MAX=999999;
const count=(n,max=MAX)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
const stock=(s,id)=>s.orchard.fruit[id]??s.inventory[id]??0;
const affordable=(s,t)=>s.coins>=t.price&&s.inventory.wheat>=t.grain&&s.inventory.carrot>=t.roots;

export function normalizeOrchard(raw){
  const timers={},fruit={};
  for(const {id} of ORCHARD_TREES){
    const ready=count(raw?.timers?.[id],Number.MAX_SAFE_INTEGER);
    if(ready>0)timers[id]=ready;
    fruit[id]=count(raw?.fruit?.[id]);
  }
  return {timers,fruit,deliveries:count(raw?.deliveries)};
}
export function orchardView(s,at){
  const o=s.orchard;
  const trees=ORCHARD_TREES.map(t=>{
    const readyAt=o.timers[t.id]??null,unlocked=o.deliveries>=t.after;
    const stage=!readyAt?'bare':at>=readyAt?'ripe':readyAt-at>t.cycle*.55?'leaf':'bloom';
    return {...t,unlocked,canGraft:!readyAt&&unlocked&&affordable(s,t),stage,readyAt};
  });
  const tier=o.timers.apple?2:o.timers.plum?1:0,order=ORCHARD_ORDERS[tier];
  return {trees,fruit:{...o.fruit},deliveries:o.deliveries,
    order:{...order,available:Object.entries(order.need).every(([id,n])=>stock(s,id)>=n)}};
}
// Mutations participate in one campaign write together with coins, ingredients,
// monotonic clock and fruit. Rejects never mutate or issue partial rewards.
export function applyOrchard(s,action,id,at,bonus=0){
  const view=orchardView(s,at),tree=view.trees.find(t=>t.id===id);
  if(action==='orchard:graft'&&tree){
    if(tree.stage!=='bare')return {error:'A árvore já está enxertada.'};
    if(!tree.unlocked)return {error:orchardTreeHint(tree,at)+'.'};
    if(!tree.canGraft)return {error:'Para enxertar: '+graftCost(tree)+'.'};
    s.coins-=tree.price;s.inventory.wheat-=tree.grain;s.inventory.carrot-=tree.roots;
    s.orchard.timers[id]=Math.min(Number.MAX_SAFE_INTEGER,at+tree.cycle);
    return {message:tree.name+' enxertada. Pode explorar; os frutos esperam por você.'};
  }
  if(action==='orchard:pick'&&tree){
    if(tree.stage!=='ripe')return {error:orchardTreeHint(tree,at)+'.'};
    const amount=tree.yield+count(bonus,3);
    if(s.orchard.fruit[id]+amount>MAX)return {error:'Cesta cheia. Entregue frutas na banca.'};
    s.orchard.fruit[id]+=amount;
    s.orchard.timers[id]=Math.min(Number.MAX_SAFE_INTEGER,at+tree.cycle);
    return {message:'Colheu '+amount+' '+tree.fruit+'. A árvore vai frutificar de novo.'};
  }
  if(action==='orchard:basket'&&id===ORCHARD_STALL.id){
    const {order}=view;
    if(!order.available)return {error:order.name+' pede '+orchardRequirements(order.need)+'.'};
    if(s.coins+order.coins>MAX)return {error:'A carteira está cheia.'};
    for(const [key,n] of Object.entries(order.need)){
      if(Object.hasOwn(s.orchard.fruit,key))s.orchard.fruit[key]-=n;else s.inventory[key]-=n;
    }
    s.coins+=order.coins;
    s.orchard.deliveries=Math.min(MAX,s.orchard.deliveries+1);
    const next=ORCHARD_TREES.find(t=>t.after===s.orchard.deliveries&&!s.orchard.timers[t.id]);
    return {message:order.name+' entregue: +'+order.coins+' moedas.'+(next?' Novo enxerto: '+next.name+'!':'')};
  }
  return {error:'Ação do pomar indisponível.'};
}
