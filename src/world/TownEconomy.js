// Presentation-independent Santuário residents. One in-game day is six minutes
// of active simulation; callers should stop stepping while the game is paused.
import {availableForSale} from '../data/equipment.js';
import {VALLEY_HOUR_SECONDS as HOUR,VALLEY_DAY_SECONDS,VALLEY_TICK_SECONDS,validCalendar,valleyHour} from './ValleyClock.js';
export const TOWN_DAY_SECONDS=VALLEY_DAY_SECONDS,TOWN_TICK_SECONDS=VALLEY_TICK_SECONDS;
const TICKS_PER_DAY=96;
const MAX_TICKS_PER_STEP=8;
const freeze=Object.freeze;
const good=(label,price,stock,target)=>freeze({label,price,stock,target});
export const TOWN_GOODS=freeze({
  water:good('Água',2,32,38), grain:good('Grãos',3,15,22), meat:good('Carne',4,5,14),
  herbs:good('Ervas',3,6,12), fibre:good('Fibras',3,7,12), hide:good('Couro',4,5,10),
  wood:good('Madeira',4,12,18), ore:good('Minério',5,10,12), meals:good('Refeições',6,24,34),
  clothes:good('Roupas',10,1,4), medicine:good('Remédios',11,3,6),
  swords:good('Espadas',20,0,3), armour:good('Armaduras',24,0,3),
  bows:good('Arcos',15,0,3), arrows:good('Flechas',5,0,12)
});
const resident=(id,name,role,title,home,work,start,end,meal)=>freeze({
  id,name,role,title,home,work,schedule:freeze({start,end,meal})
});
export const TOWN_RESIDENTS=freeze([
  resident('ana','Ana','farmer','Agricultora','home-west','fields',6,16,12),
  resident('bento','Bento','water','Aguadeiro','home-east','well',5,15,11.5),
  resident('cira','Cira','hunter','Caçadora','home-north','forest',6,17,13),
  resident('davi','Davi','forager','Coletor','home-west','forest',7,16,12.5),
  resident('elsa','Elsa','woodworker','Madeireira','home-north','woodshop',7,17,12),
  resident('felix','Félix','miner','Mineiro','home-west','quarry',6,16,11.75),
  resident('gia','Gia','tailor','Costureira','home-east','loom',8,17,13.25),
  resident('hugo','Hugo','smith','Ferreiro','home-north','forge',8,18,12.75),
  resident('ines','Inês','bowyer','Arqueira artesã','home-east','woodshop',8,17,12),
  resident('joao','João','cook','Cozinheiro','home-east','kitchen',6,19,12.25),
  resident('lia','Lia','merchant','Comerciante','home-west','market',7,20,13.25),
  resident('mara','Mara','teacher','Mestra','home-north','school',8,17,12.5),
  resident('nara','Nara','healer','Curandeira','home-north','clinic',7,19,13)
]);
const BY_ID=freeze(Object.fromEntries(TOWN_RESIDENTS.map(r=>[r.id,r])));
const STOCK_MAX=100;
const NEED_MAX=100;
const LOG_MAX=24;
const cap=(x,min,max)=>Math.min(max,Math.max(min,x));
const townHour=state=>(state.tick%TICKS_PER_DAY)*.25;
export const townDay=state=>1+Math.floor(state.tick/TICKS_PER_DAY);
export const townTime=state=>{const minutes=Math.floor(valleyHour(state)*60+1e-8)%1440;return {day:townDay(state),hour:Math.floor(minutes/60),minute:minutes%60};};

export function createTownEconomy(savedClock=null){
  // createTownLife primes one economic tick so initial activities are scheduled.
  // Resume one tick before the saved position, without replaying elapsed days.
  const saved=validCalendar(savedClock),tick=saved?savedClock.tick-1:24;
  return {
    tick, clock:tick*TOWN_TICK_SECONDS, carry:saved?savedClock.carry:0, history:[],
    market:{coins:2200,stock:Object.fromEntries(Object.entries(TOWN_GOODS).map(([id,g])=>[id,g.stock]))},
    residents:Object.fromEntries(TOWN_RESIDENTS.map((r,i)=>[r.id,{
      id:r.id,coins:120,stock:{water:2,meals:2},cargo:{},workedAt:-1,lastCraft:-1,
      hunger:8+(i*13)%26,thirst:7+(i*11)%32,health:100,activity:null
    }])),
    field:{seededAt:tick-24,readyAt:tick+16,harvests:0}, stats:{produced:{},npcSales:0,npcBuys:0,playerTrades:0,lessons:0,heals:0}
  };
}
function log(state,action,who,good,items){
  state.history.push({tick:state.tick,action,who,good,items});
  if(state.history.length>LOG_MAX)state.history.shift();
}
export function townPrice(state,good){
  if(!Object.hasOwn(TOWN_GOODS,good))return null;
  const def=TOWN_GOODS[good],n=state.market.stock[good],ratio=cap((def.target-n)/def.target,-1,1);
  const buy=Math.max(2,Math.round(def.price*(1+.30*ratio)));
  return {buy,sell:Math.max(1,Math.floor(buy*.82))};
}
const available=(s,id)=>s?.[id]??0;
const countOk=(x)=>Number.isSafeInteger(x)&&x>=0;
const debit=(stock,id,n)=>{stock[id]=available(stock,id)-n;};
const credit=(stock,id,n)=>{stock[id]=available(stock,id)+n;};

// Both NPCs and the player exchange the same stock and currency; an item
// cannot be sold into a full chest or bought with funds the actor lacks.
function exchange(state,actor,side,good,quantity){
  if(!actor?.stock||!countOk(actor.coins)||!Object.hasOwn(TOWN_GOODS,good)||
    !Number.isInteger(quantity)||quantity<1||quantity>STOCK_MAX)return {ok:false,reason:'invalid'};
  const prices=townPrice(state,good),unit=prices[side];
  if(!unit)return {ok:false,reason:'invalid'};
  const m=state.market,[a,b]=side==='buy'?[m,actor]:[actor,m],total=unit*quantity;
  if(available(a.stock,good)<quantity)return {ok:false,reason:'stock'};
  if(b.coins<total||!Number.isSafeInteger(a.coins+total))return {ok:false,reason:'gold'};
  if(available(b.stock,good)+quantity>STOCK_MAX)return {ok:false,reason:'capacity'};
  debit(a.stock,good,quantity);credit(b.stock,good,quantity);
  b.coins-=total;a.coins+=total;
  return {ok:true,coins:total,quantity,unit};
}
export function marketOpen(state){
  const h=townHour(state);
  return h>=BY_ID.lia.schedule.start&&h<BY_ID.lia.schedule.end;
}
export function tradeTownGood(state,player,{side,good,quantity=1}={}){
  if(!marketOpen(state))return {ok:false,reason:'closed'};
  if(side!=='buy'&&side!=='sell')return {ok:false,reason:'invalid'};
  if(side==='sell'&&player?.stock&&Number.isInteger(quantity)&&quantity>0&&player.equipment&&
    Object.values(player.equipment).includes(good)&&availableForSale(player,good)<quantity)return {ok:false,reason:'equipped'};
  const result=exchange(state,player,side,good,quantity);
  if(result.ok){state.stats.playerTrades++;log(state,side,'player',good,quantity);}
  return result;
}
function buy(state,n,good,upTo){
  const qty=Math.min(upTo,state.market.stock[good],Math.floor(n.coins/townPrice(state,good).buy));
  if(qty>0&&exchange(state,n,'buy',good,qty).ok){
    state.stats.npcBuys+=qty;log(state,'buy',n.id,good,qty);return qty;
  }
  return 0;
}
function cargoSale(state,n){
  // Do not sell what the town already has plenty of. Cargo remains with the
  // producer, which naturally throttles saturated trades without deletion.
  for(const [id,have] of Object.entries(n.cargo)){
    const gap=Math.max(0,TOWN_GOODS[id].target*2-state.market.stock[id]);
    const qty=Math.min(have,gap,Math.floor(state.market.coins/townPrice(state,id).sell));
    if(qty<=0)continue;
    const merchant={id:n.id,coins:n.coins,stock:n.cargo};
    if(exchange(state,merchant,'sell',id,qty).ok){
      n.coins=merchant.coins;state.stats.npcSales+=qty;log(state,'sell',n.id,id,qty);
    }
  }
}
const OUTPUT_LIMIT=48;
function produce(state,n,outputs){
  if(Object.keys(outputs).every(id=>available(n.cargo,id)>=OUTPUT_LIMIT))return false;
  for(const [id,qty] of Object.entries(outputs)){
    const nOut=Math.min(OUTPUT_LIMIT-available(n.cargo,id),qty);
    credit(n.cargo,id,nOut);credit(state.stats.produced,id,nOut);
  }
  return true;
}
function craft(state,n,inputs,outputs){
  if(Object.keys(outputs).every(id=>available(n.cargo,id)>=OUTPUT_LIMIT))return false;
  // Restock phase happens at the market, not teleported from the workplace.
  if(Object.entries(inputs).some(([id,qty])=>available(n.stock,id)<qty+Number(id==='water')))return false;
  if(!produce(state,n,outputs))return false;
  for(const [id,qty] of Object.entries(inputs))debit(n.stock,id,qty);
  return true;
}
const simplePlans=freeze({
  water:[freeze([{},freeze({water:27})])],
  hunter:[freeze([{},freeze({meat:5,hide:2})])],
  forager:[freeze([{},freeze({herbs:4,fibre:4})])],
  woodworker:[freeze([{},freeze({wood:6})])],
  miner:[freeze([{},freeze({ore:5})])],
  tailor:[freeze([freeze({fibre:2,hide:1}),freeze({clothes:2})])],
  smith:[freeze([freeze({ore:2,wood:1}),freeze({swords:1})]),freeze([freeze({ore:3,hide:1}),freeze({armour:1})])],
  bowyer:[freeze([freeze({wood:2,fibre:1}),freeze({bows:1})]),freeze([freeze({wood:2}),freeze({arrows:5})])],
  cook:[freeze([freeze({grain:3,water:2}),freeze({meals:19})]),freeze([freeze({meat:2,water:2}),freeze({meals:16})])],
  healer:[freeze([freeze({herbs:2,water:1}),freeze({medicine:3})])]
});
function prepare(state,n,r){
  const plan=simplePlans[r.role];
  if(!plan)return;
  const target={};
  for(const [inputs] of plan)for(const [id,qty] of Object.entries(inputs))credit(target,id,qty);
  for(const [id,qty] of Object.entries(target)){
    // Two rounds of inputs buy enough buffer while leaving other trades liquidity.
    buy(state,n,id,Math.max(0,qty*2-available(n.stock,id)));
  }
}
const activity=(r,kind,location,label)=>({id:r.id,kind,location,label});
export function townActivity(state,id){
  const r=Object.hasOwn(BY_ID,id)?BY_ID[id]:null;
  if(!r)return null;
  return state.residents[id].activity??activity(r,'rest',r.home,'Em casa');
}
const WORK_LABEL=freeze({
  water:'Busca água no poço',hunter:'Caça nos arredores',forager:'Recolhe ervas e fibras',
  woodworker:'Separa madeira',miner:'Extrai minério',tailor:'Faz roupas',smith:'Trabalha na forja',
  bowyer:'Faz arcos e flechas',cook:'Prepara refeições',merchant:'Atende na banca',
  teacher:'Ensina',healer:'Atende na enfermaria'
});
function work(state,n,r){
  const day=townDay(state);
  if(r.role==='farmer'){
    if(state.field.readyAt!==null&&state.tick>=state.field.readyAt){
      if(produce(state,n,{grain:15})){state.field.readyAt=null;state.field.harvests++;}
      return 'Colhe grãos';
    }
    if(state.field.readyAt===null){
      state.field.seededAt=state.tick;state.field.readyAt=state.tick+72;
      return 'Planta grãos';
    }
    return 'Cuida da plantação';
  }
  if(r.role==='teacher'){
    if(n.workedAt!==day){n.workedAt=day;state.stats.lessons++;}
    return WORK_LABEL.teacher;
  }
  if(r.role==='merchant')return WORK_LABEL.merchant;
  const choices=simplePlans[r.role];
  // Two daily work batches; failed attempts wait for the next batch/restock
  // instead of allocating a new purchase on every frame.
  const afternoon=townHour(state)>r.schedule.meal;
  const batch=2*day+Number(afternoon);
  if(n.lastCraft!==batch){
    n.lastCraft=batch;
    for(let i=0;i<choices.length;i++){
      const [ins,outs]=choices[(day+Number(afternoon)+i)%choices.length];
      if(craft(state,n,ins,outs)){n.workedAt=day;break;}
    }
  }
  return WORK_LABEL[r.role];
}
function needs(state,n){
  n.hunger=cap(n.hunger+.66,0,NEED_MAX);
  n.thirst=cap(n.thirst+.90,0,NEED_MAX);
  // Extreme unmet needs cost health gradually; there is no automatic death.
  if(n.hunger>91||n.thirst>91)n.health=cap(n.health-.75,1,100);
  else if(n.hunger<62&&n.thirst<62)n.health=cap(n.health+.30,1,100);
  if(n.thirst>=62&&available(n.stock,'water')>0){
    debit(n.stock,'water',1);n.thirst=cap(n.thirst-72,0,100);return 'water';
  }
  if(n.hunger>=59&&available(n.stock,'meals')>0){
    debit(n.stock,'meals',1);n.hunger=cap(n.hunger-75,0,100);return 'meal';
  }
  if(n.health<70&&available(n.stock,'medicine')>0){
    debit(n.stock,'medicine',1);n.health=cap(n.health+26,1,100);return 'heal';
  }
  return null;
}
const buyReserves=(state,n,r)=>{
  // Protect water/meal reserves from standing recipe demand.
  const workWater=(simplePlans[r.role]??[]).some(([ins])=>ins.water);
  const targetWater=workWater?4:2;
  buy(state,n,'water',Math.max(0,targetWater-available(n.stock,'water')));
  buy(state,n,'meals',Math.max(0,2-available(n.stock,'meals')));
  if(n.health<80)buy(state,n,'medicine',Math.max(0,1-available(n.stock,'medicine')));
};
function tick(state){
  state.tick++;state.clock=state.tick*TOWN_TICK_SECONDS;
  const h=townHour(state),open=marketOpen(state),day=townDay(state);
  if(h===7){
    // A small town stipend keeps care, public teaching and poorer artisans
    // in the cash economy. It circulates existing market coins, not new ones.
    for(const r of TOWN_RESIDENTS){
      const n=state.residents[r.id],dues=Math.floor(Math.max(0,n.coins-145)*.17);
      n.coins-=dues;state.market.coins+=dues;
    }
    for(const r of TOWN_RESIDENTS){
      const n=state.residents[r.id],wage=Math.max(0,Math.min(18,75-n.coins,state.market.coins-100));
      n.coins+=wage;state.market.coins-=wage;
    }
  }
  for(const r of TOWN_RESIDENTS){
    const n=state.residents[r.id],result=needs(state,n),{start,end,meal}=r.schedule;
    let a;
    if(result==='water')a=activity(r,'water',h>=start&&h<end?'well':r.home,'Bebe água');
    else if(result==='meal')a=activity(r,'meal',h>=start&&h<end?'kitchen':r.home,'Faz uma refeição');
    else if(result==='heal')a=activity(r,'heal','clinic','Recebe cuidados');
    // A half-hour before work and another after work permit actual transfers.
    // Breakfast jobs preceding market hours do the first restock at the break.
    else if(open&&(h>=start-.5&&h<start||h>=meal&&h<meal+.75||h>=end&&h<end+.75)){
      cargoSale(state,n);buyReserves(state,n,r);prepare(state,n,r);
      if(h===end&&day%4===0&&['hunter','smith','tailor','bowyer'].includes(r.role)){
        const demand={hunter:day%8===0?'bows':'arrows',smith:'clothes',tailor:'medicine',bowyer:'swords'};
        const id=demand[r.role];
        // Wearing out a tool or spending ammunition creates recurring demand.
        if(available(n.stock,id))debit(n.stock,id,1);
        buy(state,n,id,1);
      }
      a=activity(r,'market','market','Compra e vende na feira');
    }else if(h>=start&&h<end){
      a=activity(r,'work',r.work,work(state,n,r));
    }else{
      a=activity(r,'rest',r.home,h>=21||h<5?'Dorme em casa':'Descansa em casa');
    }
    n.activity=a;
  }
}
// Timers never cause unbounded catch-up after a suspended tab. Normally at
// most one logical tick per rendered frame and just one per 3.75 seconds.
export function stepTownEconomy(state,seconds){
  if(!Number.isFinite(seconds)||seconds<=0)return 0;
  state.carry+=Math.min(seconds,TOWN_TICK_SECONDS*MAX_TICKS_PER_STEP);
  let steps=0;
  while(state.carry+1e-8>=TOWN_TICK_SECONDS&&steps<MAX_TICKS_PER_STEP){
    state.carry=Math.max(0,state.carry-TOWN_TICK_SECONDS);tick(state);steps++;
  }
  return steps;
}
export function townService(state,player,id){
  if(id!=='mara'&&id!=='nara')return {ok:false,reason:'invalid'};
  if(townActivity(state,id).kind!=='work')return {ok:false,reason:'closed'};
  const resident=state.residents[id],price=id==='nara'?10:14;
  if(!countOk(player?.coins)||player.coins<price)return {ok:false,reason:'gold'};
  if(id==='mara'){
    if(player.lastTownLessonDay===townDay(state))return {ok:false,reason:'already'};
    player.lastTownLessonDay=townDay(state);
    player.townLessons=(player.townLessons||0)+1;state.stats.lessons++;
  }else{
    if(!Number.isFinite(player.hp)||!Number.isFinite(player.maxHp)||player.hp>=player.maxHp)return {ok:false,reason:'healthy'};
    if(available(resident.cargo,'medicine')+available(state.market.stock,'medicine')<1)return {ok:false,reason:'stock'};
    if(available(resident.cargo,'medicine')>0)debit(resident.cargo,'medicine',1);
    else debit(state.market.stock,'medicine',1);
    player.hp=Math.min(player.maxHp,player.hp+35);state.stats.heals++;
  }
  player.coins-=price;resident.coins+=price;log(state,'service','player',id,1);
  return {ok:true,coins:price};
}
