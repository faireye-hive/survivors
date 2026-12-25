// Renewable, deliberately small community gathering sites for the new city.
// Counters use the persistent valley calendar, never wall-clock time. Harvest
// receipts and goods share a single wallet write; neither survives a failed save.
import {CITY_ID,CITY_UNIT,cityGround,cityWalkHeight} from './SantuarioCity.js';
import {TOWN_GOODS} from './TownEconomy.js';
const define=(id,name,x,z,good,amount,wait,verb)=>Object.freeze({id,name,x,z,good,amount,wait,verb,range:1.7});
export const CITY_SUPPLY_SITES=Object.freeze([
 define('lenha','Lenha do Poente',-57,3,'wood',3,56,'Recolher galhos secos'),
 define('minerio','Pedreira comunitária',-57,-18,'ore',3,72,'Extrair fragmentos de minério'),
 define('ervas','Ervas da colina',-4,-50,'herbs',3,48,'Colher ervas'),
 define('fibras','Capinzal de fibras',-55,14,'fibre',3,48,'Cortar fibras'),
 define('agua','Margem do aguadeiro',60,-6,'water',3,24,'Encher cantis'),
 define('graos','Horta comunitária',3,60,'grain',3,64,'Recolher espigas maduras')
]);
export const CITY_PROVISIONS=Object.freeze({id:'botica',name:'Mesa de provisões',x:33,z:-5.5,range:1.7,
 recipe:Object.freeze({herbs:2,water:1}),good:'medicine',amount:1});
const sites=[...CITY_SUPPLY_SITES,CITY_PROVISIONS],byId=new Map(sites.map(s=>[s.id,s]));
const safeTick=t=>Number.isSafeInteger(t)&&t>=24&&t<1e9;
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=100;
export function normalizeCitySupply(raw){
 if(raw?.version!==1)return null;
 return {version:1,next:Object.fromEntries(CITY_SUPPLY_SITES.flatMap(s=>{
  const n=raw.next?.[s.id];return safeTick(n)?[[s.id,n]]:[];
 }))};
}
export function supplyWait(wallet,economy,id){
 if(wallet?.citySupply?.version>1||!safeTick(economy?.tick))return Infinity;
 const n=wallet?.citySupply?.version===1?wallet.citySupply.next?.[id]:undefined;
 return Math.max(0,(safeTick(n)?n:0)-economy.tick);
}
export function supplyReady(wallet,economy,id){return byId.has(id)&&supplyWait(wallet,economy,id)===0;}
function accessible(p,s){
 if(!p||![p.x,p.y,p.h].every(Number.isFinite))return false;
 const x=p.x/CITY_UNIT,z=p.y/CITY_UNIT,d=Math.hypot(x-s.x,z-s.z);
 if(d>s.range||Math.abs(p.h-cityGround(x,z)-.055)>.17)return false;
 const steps=Math.max(1,Math.ceil(d*5));
 for(let i=0;i<=steps;i++){
  const t=i/steps;
  if(cityWalkHeight(p,x+(s.x-x)*t,z+(s.z-z)*t)===null)return false;
 }
 return true;
}
export function citySupplyTarget(room,town,key){
 if(room?.id!==CITY_ID||!town?.wallet||town.wallet.citySupply?.version>1||!safeTick(town?.economy?.tick))return null;
 const p=room.actor,stock=town.wallet.stock??{};
 let best=null;
 for(const s of sites){
  if(key&&s.id!==key||!accessible(p,s))continue;
  const x=s.x*CITY_UNIT,y=s.z*CITY_UNIT,dist=Math.hypot(p.x-x,p.y-y);
  if(best&&dist>=best.dist)continue;
  const wait=supplyWait(town.wallet,town.economy,s.id);
  const action=s.recipe?'Preparar 1 remédio · '+(stock.herbs??0)+'/2 ervas, '+(stock.water??0)+'/1 água':
    wait>0?s.name+' · repõe em '+(wait/4).toLocaleString('pt-BR',{maximumFractionDigits:2})+'h do vale':s.verb+' · +'+s.amount;
  best={kind:'city-supply',key:s.id,x,y,dist,label:'E · '+action};
 }
 return best;
}
const fail=message=>({ok:false,message});
export function visitCitySupply(game,id,persist){
 const s=byId.get(id),town=game?.town,w=town?.wallet,tick=town?.economy?.tick;
 if(!s||!w||game.state!=='playing'||game.paused||game.safeZoneOpen||game.ui?.currentPanel==='records'||
   !citySupplyTarget(game.interior,town,id))return fail('Aproxime-se do ponto de coleta.');
 const stock={...w.stock};
 if(!count(stock[s.good]??0)||(stock[s.good]??0)+s.amount>100)return fail('Não há espaço suficiente na bolsa.');
 const ledger=normalizeCitySupply(w.citySupply)??{version:1,next:{}};
 if(s.recipe){
  for(const [id,n] of Object.entries(s.recipe))if(!count(stock[id]??0)||(stock[id]??0)<n)return fail('Faltam 2 ervas e 1 água para preparar um remédio.');
  for(const [id,n] of Object.entries(s.recipe))stock[id]-=n;
 }else{
  if(!supplyReady(w,town.economy,id))return fail('O ponto está em repouso. Volte após a reposição.');
  if(!safeTick(tick+s.wait))return fail('Não foi possível registrar a próxima reposição.');
  ledger.next[id]=tick+s.wait;
 }
 stock[s.good]=(stock[s.good]??0)+s.amount;
 const candidate={...w,stock,citySupply:ledger};
 let saved=false;try{saved=persist(candidate)===true;}catch{}
 if(!saved)return fail('Não foi possível salvar. Sua bolsa e a reserva não mudaram.');
 w.stock=stock;w.citySupply=ledger;
 const use=s.good==='herbs'||s.good==='water'?'Use na Mesa de provisões ou venda a Lia.':s.good==='grain'?'Leve à cozinha do João ou venda a Lia.':'Leve à oficina ou venda a Lia.';
 return {ok:true,changed:true,message:s.recipe?'Remédio preparado com 2 ervas e 1 água. Venda na feira ou guarde na bolsa.':
  '+'+s.amount+' '+TOWN_GOODS[s.good].label+' na bolsa. Recolha consciente: a reserva repõe em '+(s.wait/4)+'h do vale. '+use};
}
