// Small optional trail works around Novo Santuário. Metres (X/Z) on the
// existing authored terrain, not a second generated overworld. The wallet
// stores the completion receipt and coins in one write.
import {CITY_ID,CITY_UNIT,cityGround,cityWalkHeight} from './SantuarioCity.js';
const site=(id,name,x,z,approach,coins,action,hint,note)=>Object.freeze({
 id,name,x,z,approach:Object.freeze(approach),coins,action,hint,note,range:1.85
});
export const CITY_TRAIL_SITES=Object.freeze([
 site('carvoeiros','Paragem dos Carvoeiros',-92,6,[-92,3.5],4,'Afastar galhos e limpar a paragem','Portão oeste: siga a estrada do Poente até perto do limite, no acostamento sul.',
  'Você reuniu os galhos longe da trilha. Sob o lixo havia um recibo dos carvoeiros: “A madeira seca fica nas paragens; o bosque continua dos animais.” Paragem recuperada.'),
 site('marco-vigia','Marco da Antiga Vigia',-6,-58,[-3,-58],6,'Limpar o musgo e revelar a inscrição','Portão norte: suba a via até a colina, no acostamento oeste.',
  'O marco revela uma rosa dos ventos e a inscrição: “O norte guarda as histórias que não cabem nos mapas.” Marco de orientação recuperado.'),
 site('malote-travessia','Malote da Travessia',98,5,[98,1.9],5,'Recolher o malote abandonado','Portão leste: atravesse a ponte e siga o caminho da margem leste; acostamento sul.',
  'Você recolheu as cartas molhadas e deixou a bolsa presa ao marco para o próximo mensageiro. A lista de reparos foi recuperada.')
]);
const indexed=new Map(CITY_TRAIL_SITES.map(s=>[s.id,s]));
export function normalizeCityTrail(raw){
 if(!raw||raw.version!==1)return null;
 const done=Array.isArray(raw.done)?raw.done:[];
 return {version:1,done:CITY_TRAIL_SITES.filter(s=>done.includes(s.id)).map(s=>s.id)};
}
export function trailCompleted(wallet,id){
 return indexed.has(id)&&wallet?.cityTrail?.version===1&&Array.isArray(wallet.cityTrail.done)&&wallet.cityTrail.done.includes(id);
}
export function cityTrailRecords(wallet){
 return CITY_TRAIL_SITES.map(s=>({id:s.id,name:s.name,completed:trailCompleted(wallet,s.id),note:trailCompleted(wallet,s.id)?s.note:'Ainda não descoberto.'}));
}
// Check the actual ground height, range and intermediate points. A stale
// interaction hint, roof, wall or other room is never sufficient to pay.
function accessible(p,s){
 if(!p||![p.x,p.y,p.h].every(Number.isFinite))return false;
 const x=p.x/CITY_UNIT,z=p.y/CITY_UNIT,d=Math.hypot(s.x-x,s.z-z);
 if(d>s.range||Math.abs(p.h-(cityGround(x,z)+.055))>.16)return false;
 for(let i=0;i<=Math.max(1,Math.ceil(d*5));i++){
  const t=i/Math.max(1,Math.ceil(d*5));
  if(cityWalkHeight(p,x+(s.x-x)*t,z+(s.z-z)*t)===null)return false;
 }
 return true;
}
export function cityTrailTarget(room,wallet,key){
 if(room?.id!==CITY_ID||wallet?.cityTrail?.version>1)return null;
 let best=null;
 for(const s of CITY_TRAIL_SITES){
  if(key&&key!==s.id||!accessible(room.actor,s))continue;
  const x=s.x*CITY_UNIT,y=s.z*CITY_UNIT,dist=Math.hypot(room.actor.x-x,room.actor.y-y);
  if(best&&dist>=best.dist)continue;
  best={kind:'city-trail',key:s.id,x,y,dist,label:'E · '+(trailCompleted(wallet,s.id)?'Reler o registro':s.action)+' · '+s.name};
 }
 return best;
}
export function visitCityTrail(game,id,persist){
 const w=game?.town?.wallet,s=indexed.get(id);
 if(!s||!w||game.state!=='playing'||game.paused||game.safeZoneOpen||game.ui?.currentPanel==='records'||!cityTrailTarget(game.interior,w,id))return {ok:false};
 if(trailCompleted(w,id))return {ok:true,changed:false,message:s.note+' (Registro já concluído.)'};
 if(!Number.isSafeInteger(w.coins)||w.coins<0||!Number.isSafeInteger(w.coins+s.coins))return {ok:false,message:'Não foi possível registrar o trabalho na carteira.'};
 const ledger=normalizeCityTrail(w.cityTrail)??{version:1,done:[]};ledger.done.push(id);
 const candidate={...w,coins:w.coins+s.coins,cityTrail:normalizeCityTrail(ledger)};
 // Preserve any future wallet fields. A failed write cannot award a coin or
 // change scenery; a repeat after reload reads the existing receipt.
 let saved=false;
 try{saved=typeof persist==='function'&&persist(candidate)===true;}catch{}
 if(!saved)return {ok:false,changed:false,message:'Não foi possível salvar o registro. Tente novamente sem perder sua recompensa.'};
 w.coins=candidate.coins;w.cityTrail=candidate.cityTrail;
 return {ok:true,changed:true,message:s.note+' +'+s.coins+' moedas pelo trabalho.'};
}
