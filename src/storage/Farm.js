import {getAdventureStatus} from './AdventureRpg.js';
import {ADVENTURE_REWARDS,skillRank} from '../data/adventureSkills.js';
import { normalizeOrchard, orchardView, applyOrchard } from './Orchard.js';
import { FARM_FIELDS, FIELD_OBSTACLES } from '../world/Farmland.js';
import { readFarmState, writeFarmState } from './Campaign.js';

const MAX = 999999;
const MAX_WINS = 3;
const CROPS = [
  {id:'wheat',label:'Trigo',durationMs:18000,price:4,yield:2},
  {id:'carrot',label:'Cenoura',durationMs:32000,price:7,yield:2}
];
const PLOTS = [
  ...FARM_FIELDS,
  {id:'plot-5',label:'Prado fértil',unlockCost:70,yieldBonus:1,description:'Uma unidade adicional por colheita.'},
  {id:'plot-6',label:'Horta do Norte',unlockCost:110,description:'Mais cobertura na defesa e outro espaço para plantar.'}
];
const UPGRADES = [
  {id:'irrigation',label:'Irrigação',description:'Reduz em 35% o tempo de crescimento de novos plantios.',cost:35},
  {id:'helper',label:'Ajudante',description:'Colhe cultivos maduros, mesmo fora do jogo. Não replanta nem cobra salário recorrente.',cost:55},
  {id:'tower',label:'Torre sentinela',description:'Libera desafios voluntários com um terreno extra e reforça o Santuário nas expedições.',cost:65}
];
const CONTRACTS = [
  {id:'mill-order',label:'Encomenda do moinho',cropId:'wheat',quantity:4,reward:20},
  {id:'market-order',label:'Encomenda da feira',cropId:'carrot',quantity:4,reward:33}
];
const integer = (n,max=MAX) => Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
const timestamp = n => integer(n,Number.MAX_SAFE_INTEGER-60000);
const find = (items,id) => items.find(item=>item.id===id);
const includes=(list,id)=>Array.isArray(list)&&list.includes(id);
function normalize(raw){
  const unlocked=PLOTS.filter(p=>p.unlockCost&&includes(raw?.unlocked,p.id)).map(p=>p.id);
  // A crop already in an old save keeps its timer and opens its relocated field.
  const cleared=FARM_FIELDS.filter(p=>p.obstacle&&(includes(raw?.cleared,p.id)
    ||(find(CROPS,raw?.planted?.[p.id]?.cropId)&&timestamp(raw.planted[p.id].readyAt)))).map(p=>p.id);
  return {version:1,coins:integer(raw?.coins),manualHarvests:integer(raw?.manualHarvests),unlocked,cleared,orchard:normalizeOrchard(raw?.orchard),
    inventory:Object.fromEntries(CROPS.map(({id})=>[id,integer(raw?.inventory?.[id])])),
    upgrades:UPGRADES.filter(u=>includes(raw?.upgrades,u.id)).map(u=>u.id),
    planted:Object.fromEntries(PLOTS.flatMap(p=>{
      const row=raw?.planted?.[p.id];
      return (!p.unlockCost||unlocked.includes(p.id))&&find(CROPS,row?.cropId)&&timestamp(row.readyAt)
        ? [[p.id,{cropId:row.cropId,readyAt:timestamp(row.readyAt),durationMs:integer(row.durationMs,60000)||find(CROPS,row.cropId).durationMs}]]:[];
    })),wins:integer(raw?.wins,MAX_WINS),lastActionAt:timestamp(raw?.lastActionAt)
  };
}
function addCoins(s,n){
  if(s.coins+n>MAX)return false;
  s.coins+=n;return true;
}
function harvest(s,plot,now,bonus=0){
  const row=s.planted[plot.id],crop=row&&find(CROPS,row.cropId);
  if(!crop||row.readyAt>now)return false;
  const yieldCount=crop.yield+(plot.yieldBonus||0)+bonus;
  if(s.inventory[crop.id]+yieldCount>MAX)return false;
  s.inventory[crop.id]+=yieldCount;delete s.planted[plot.id];return true;
}
function autoHarvest(s,now){
  if(!s.upgrades.includes('helper'))return false;
  let changed=false;
  for(const p of PLOTS)if(harvest(s,p,now))changed=true;
  return changed;
}
function defenseFor(s){
  const tower=s.upgrades.includes('tower'),expanded=s.unlocked.length>0,finished=s.wins>=MAX_WINS;
  const power=(tower?30:0)+(s.unlocked.includes('plot-5')?5:0)+(s.unlocked.includes('plot-6')?12:0)
    +(s.upgrades.includes('helper')?5:0)+(s.upgrades.includes('irrigation')?3:0);
  return {available:!finished&&tower&&expanded,cost:0,reward:finished?0:30+s.wins*15,
    power,target:finished?0:32+s.wins*9,wins:s.wins,
    description:finished?'Todos os desafios desta fronteira foram vencidos.'
      :!tower||!expanded?'Construa a torre e adquira um terreno extra para testar a defesa.'
      :'Teste opcional. Se a defesa não for suficiente, você não perde recursos nem construções.'};
}
function view(s,now){
  return {now,coins:s.coins,inventory:{...s.inventory},orchard:orchardView(s,now),
    crops:CROPS.map(c=>({...c,durationMs:s.upgrades.includes('irrigation')?Math.round(c.durationMs*.65):c.durationMs})),
    plots:PLOTS.map(p=>{
      const row=s.planted[p.id];
      const blocked=Boolean(p.obstacle&&!s.cleared.includes(p.id));
      return {...p,blocked,obstacleLabel:blocked?FIELD_OBSTACLES[p.obstacle]:null,
        locked:blocked||Boolean(p.unlockCost&&!s.unlocked.includes(p.id)),cropId:row?.cropId??null,
        readyAt:row?.readyAt??null,durationMs:row?.durationMs??null,ready:Boolean(row&&row.readyAt<=now)};
    }),upgrades:UPGRADES.map(u=>({...u,owned:s.upgrades.includes(u.id)})),
    contracts:CONTRACTS.map(c=>({...c,available:s.inventory[c.cropId]>=c.quantity})),defense:defenseFor(s)};
}
const clock=(s,now)=>Math.max(s.lastActionAt,timestamp(now));
export function getFarm(now=Date.now()){
  const raw=readFarmState(),s=normalize(raw),at=clock(s,now);
  if(autoHarvest(s,at)){
    s.lastActionAt=at;
    if(!writeFarmState(s))return {...view(normalize(raw),at),saveFailed:true};
  }
  return view(s,at);
}
export function farmAction(action,id,now=Date.now()){
  const farm=getFarm(now),s=normalize(readFarmState()),at=clock(s,now);
  const reject=message=>({ok:false,message,farm});
  let message;
  switch(action){
    case 'plant': {
      const plot=find(PLOTS,id?.plotId),crop=find(farm.crops,id?.cropId);
      if(!plot||!crop||(plot.unlockCost&&!s.unlocked.includes(plot.id)))return reject('Canteiro ou cultura indisponível.');
      if(plot.obstacle&&!s.cleared.includes(plot.id))return reject('Remova o obstáculo antes de plantar.');
      if(s.planted[plot.id])return reject('Este canteiro já está plantado.');
      s.planted[plot.id]={cropId:crop.id,readyAt:timestamp(at+crop.durationMs),durationMs:crop.durationMs};
      message=crop.label+' plantado.';break;
    }
    case 'harvest': {
      const plot=find(PLOTS,id);
      if(!plot||!harvest(s,plot,at,skillRank(getAdventureStatus(),'harvest')))return reject('Nada pronto para colher ou celeiro cheio.');
      s.manualHarvests=Math.min(MAX,s.manualHarvests+1);
      message=`Colheita guardada no celeiro. +${ADVENTURE_REWARDS.harvest} XP de aventura.`;break;
    }
    case 'sell': {
      const crop=find(CROPS,id);
      if(!crop||!s.inventory[crop.id])return reject('Você não tem esse produto para vender.');
      if(!addCoins(s,crop.price))return reject('A carteira está cheia.');
      s.inventory[crop.id]--;message='Venda feita: +'+crop.price+' moedas.';break;
    }
    case 'clear': {
      const plot=find(FARM_FIELDS,id);
      if(!plot?.obstacle||s.cleared.includes(plot.id))return reject('Este talhão já está limpo ou não existe.');
      s.cleared.push(plot.id);message=plot.label+' limpo. Já pode plantar.';break;
    }
    case 'unlock': {
      const plot=find(PLOTS,id);
      if(!plot?.unlockCost||s.unlocked.includes(plot.id))return reject('Terreno indisponível.');
      if(s.coins<plot.unlockCost)return reject('Moedas insuficientes para comprar o terreno.');
      s.coins-=plot.unlockCost;s.unlocked.push(plot.id);message=plot.label+' comprado.';break;
    }
    case 'upgrade': {
      const upgrade=find(UPGRADES,id);
      if(!upgrade||s.upgrades.includes(upgrade.id))return reject('Melhoria indisponível.');
      if(s.coins<upgrade.cost)return reject('Moedas insuficientes para esta melhoria.');
      s.coins-=upgrade.cost;s.upgrades.push(upgrade.id);autoHarvest(s,at);message=upgrade.label+': melhoria instalada.';break;
    }
    case 'contract': {
      const c=find(CONTRACTS,id);
      if(!c||s.inventory[c.cropId]<c.quantity)return reject('Colheita insuficiente para esta encomenda.');
      if(!addCoins(s,c.reward))return reject('A carteira está cheia.');
      s.inventory[c.cropId]-=c.quantity;message='Encomenda entregue: +'+c.reward+' moedas.';break;
    }
    case 'defend': {
      const d=defenseFor(s);
      if(!d.available)return reject(d.description);
      if(d.power<d.target)return reject('A defesa não foi suficiente. Nenhum recurso ou construção foi perdido.');
      if(!addCoins(s,d.reward))return reject('A carteira está cheia.');
      s.wins++;message='Defesa vencida: +'+d.reward+' moedas.';break;
    }
    case 'orchard:graft':case 'orchard:pick':case 'orchard:basket': {
      const rank=action==='orchard:pick'?skillRank(getAdventureStatus(),'harvest'):0;
      const result=applyOrchard(s,action,id,at,rank);
      if(result.error)return reject(result.error);
      message=result.message;
      if(action==='orchard:pick'){
        s.manualHarvests=Math.min(MAX,s.manualHarvests+1);
        message+=' +'+ADVENTURE_REWARDS.harvest+' XP de aventura.';
      }
      break;
    }
    default:return reject('Ação indisponível.');
  }
  s.lastActionAt=at;
  if(!writeFarmState(s))return reject('Não foi possível salvar. Confira o armazenamento do navegador.');
  return {ok:true,message,farm:view(s,at)};
}
