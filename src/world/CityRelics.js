// Three lost objects are recoverable in the actual Novo Santuário terrain.
// Items live in a quest ledger (not the market stock); only an upstairs
// archive handoff pays the agreed reward.
import {CITY_ID,CITY_UNIT,cityGround,cityWalkHeight} from './SantuarioCity.js';
import {guildTarget} from './Guild.js';
const site=(id,name,item,x,z,coins,hint,description,archiveNote)=>Object.freeze({
 id,name,item,x,z,coins,hint,description,archiveNote,range:1.85
});
export const CITY_RELICS=Object.freeze([
 site('selo-carvoeiro','O selo da antiga estrada','Selo de Bronze',-80,-26,9,
  'Portão oeste: suba pela encosta a noroeste da estrada do Poente, longe das tocas. Procure as pedras marcadas de cobre.',
  'Entre as pedras da antiga parada, você encontrou um sinete de bronze com o desenho de uma folha e três estrelas.',
  'O arquivo reconheceu o selo dos antigos guardas do bosque; o padrão identifica bolsas de viajantes desaparecidos.'),
 site('astrolabio-norte','As estrelas da serra','Disco do Astrolábio',36,-60,11,
  'Portão norte: depois da muralha, caminhe pela colina a nordeste. Procure um círculo de pedras e um brilho dourado.',
  'Você retirou da base de pedra um disco de astrolábio marcado com constelações. Os encaixes estão intactos.',
  'O disco pertence a um instrumento de orientação do primeiro observatório. Suas marcas permitem interpretar a carta das colinas.'),
 site('prisma-travessia','O brilho depois da ponte','Prisma do Farol',102,-10,12,
  'Portão leste: atravesse a ponte, siga a margem até o caminho oriental e vire ao norte. Procure um fragmento azul num estojo de cobre.',
  'Você recolheu um prisma azul ainda preso à moldura de um farol portátil. A luz da manhã atravessa suas faces.',
  'Este prisma era usado para guiar viajantes entre as margens quando as nuvens escondiam a montanha.')
]);
const byId=new Map(CITY_RELICS.map(s=>[s.id,s]));
const empty=()=>({version:1,collected:[],delivered:[]});
export function normalizeCityRelics(raw){
 if(!raw||raw.version!==1)return null;
 const col=Array.isArray(raw.collected)?raw.collected:[],del=Array.isArray(raw.delivered)?raw.delivered:[];
 const collected=CITY_RELICS.filter(s=>col.includes(s.id)).map(s=>s.id);
 return {version:1,collected,delivered:collected.filter(id=>del.includes(id))};
}
export function relicStatus(wallet,id){
 if(!byId.has(id))return null;
 const r=normalizeCityRelics(wallet?.cityRelics);
 return r?.delivered.includes(id)?'delivered':r?.collected.includes(id)?'carried':'available';
}
export function carriedCityRelics(wallet){return CITY_RELICS.filter(s=>relicStatus(wallet,s.id)==='carried');}
export function cityRelicRecords(wallet){
 return CITY_RELICS.map(s=>({...s,status:relicStatus(wallet,s.id)}));
}
function accessible(p,s){
 if(!p||![p.x,p.y,p.h].every(Number.isFinite))return false;
 const x=p.x/CITY_UNIT,z=p.y/CITY_UNIT,d=Math.hypot(s.x-x,s.z-z);
 if(d>s.range||Math.abs(p.h-(cityGround(x,z)+.055))>.16)return false;
 const n=Math.max(1,Math.ceil(d*5));
 for(let i=0;i<=n;i++){
  const t=i/n;
  if(cityWalkHeight(p,x+(s.x-x)*t,z+(s.z-z)*t)===null)return false;
 }
 return true;
}
export function cityRelicTarget(room,wallet,key){
 if(room?.id!==CITY_ID||wallet?.cityRelics?.version>1)return null;
 let best=null;
 for(const s of CITY_RELICS){
  if(key&&key!==s.id||relicStatus(wallet,s.id)!=='available'||!accessible(room.actor,s))continue;
  const x=s.x*CITY_UNIT,y=s.z*CITY_UNIT,dist=Math.hypot(room.actor.x-x,room.actor.y-y);
  if(!best||dist<best.dist)best={kind:'city-relic',key:s.id,x,y,dist,label:'E · Recuperar '+s.item};
 }
 return best;
}
function live(game){
 return game?.state==='playing'&&!game.paused&&!game.safeZoneOpen&&game.ui?.currentPanel!=='records'&&game.interior?.id===CITY_ID;
}
function commit(w,ledger,coins,persist){
 if(typeof persist!=='function')return false;
 const candidate={...w,cityRelics:ledger,coins};
 try{if(persist(candidate)!==true)return false;}catch{return false;}
 w.cityRelics=candidate.cityRelics;w.coins=candidate.coins;return true;
}
export function visitCityRelic(game,id,persist){
 const w=game?.town?.wallet,s=byId.get(id);
 if(!w||!s||!live(game)||!cityRelicTarget(game.interior,w,id))return {ok:false};
 if(!Number.isSafeInteger(w.coins)||w.coins<0)return {ok:false,message:'Não foi possível registrar sua bolsa.'};
 const ledger=normalizeCityRelics(w.cityRelics)??empty();ledger.collected.push(id);
 if(!commit(w,normalizeCityRelics(ledger),w.coins,persist))return {ok:false,changed:false,message:'Não foi possível salvar a relíquia. Ela continua no local; tente novamente.'};
 return {ok:true,changed:true,message:s.description+' '+s.item+' guardado na bolsa de relíquias. Leve ao arquivo no andar superior da guilda.'};
}
// Null allows the archive's original lore interaction to continue unchanged.
export function visitCityRelicArchive(game,persist){
 const w=game?.town?.wallet;
 if(!w||w.cityRelics?.version>1||!carriedCityRelics(w).length)return null;
 if(!live(game)||!guildTarget(game.interior,game.town,'archive'))return {ok:false,changed:false,message:'Entregue as relíquias no arquivo do andar superior da guilda.'};
 const items=carriedCityRelics(w),reward=items.reduce((n,s)=>n+s.coins,0);
 if(!Number.isSafeInteger(w.coins)||w.coins<0||!Number.isSafeInteger(w.coins+reward))return {ok:false,message:'Não foi possível registrar a recompensa.'};
 const ledger=normalizeCityRelics(w.cityRelics);ledger.delivered.push(...items.map(s=>s.id));
 if(!commit(w,normalizeCityRelics(ledger),w.coins+reward,persist))return {ok:false,changed:false,message:'Não foi possível salvar a entrega. Seus itens continuam na bolsa; tente novamente.'};
 return {ok:true,changed:true,message:'Arquivo: '+items.map(s=>s.item).join(', ')+'. '+(items.length===1?items[0].archiveNote:'As peças foram catalogadas; consulte as histórias no Diário.')+' +'+reward+' moedas pela entrega.',delivered:items.map(s=>s.id),reward};
}
