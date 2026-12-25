// A short opening expedition at human scale, reusing authored trail work and
// relic collection. The existing story remains compatible with prior saves.
import {startStory,storyState} from './MainStory.js';
import {trailCompleted} from './CityTrailWorks.js';
import {relicStatus} from './CityRelics.js';

import {PROLOGUE_TITLE,PROLOGUE_REWARD,PROLOGUE_ROUTES,knownPrologueRoute as known} from './StoryPrologueData.js';
export {PROLOGUE_TITLE,PROLOGUE_REWARD,PROLOGUE_ROUTES,cleanPrologue} from './StoryPrologueData.js';
export const prologueState=w=>w?.quests?.storyPrologue??null;
export function choosePrologueRoute(w,route){
 const s=prologueState(w);if(s?.version!==1||s.done||s.route!==null||!known(route)||storyState(w))return false;
 s.route=route;return true;
}
export function prologueStatus(w){
 const s=prologueState(w);if(!s)return storyState(w)?'legacy':'available';
 if(s.version!==1)return 'unsupported';
 if(s.done)return 'complete';
 if(!s.route)return 'choose';
 const ready=s.route==='vigia'?trailCompleted(w,'marco-vigia'):s.route==='selo'&&relicStatus(w,'selo-carvoeiro')==='delivered';
 return ready?'return':'travel';
}
export function prologueObjective(w){
 const s=prologueState(w),route=known(s?.route)?PROLOGUE_ROUTES[s.route]:null;
 switch(prologueStatus(w)){
  case 'choose':return 'Na recepção, Elara ofereceu dois caminhos de investigação. Escolha qual seguir; os dois lugares continuam disponíveis como aventuras livres.';
  case 'travel':return route?.objective??'';
  case 'return':return 'Pista registrada. Regresse à recepção da guilda e fale com Elara ou leia seu bilhete para interpretar a carta.';
  case 'complete':return 'Carta entregue. Gia aguarda na fonte da praça: começou O mapa dos ausentes.';
  default:return 'Visite a Casa da Rosa dos Ventos, o sobrado a noroeste da praça. Entre pela porta sul e procure a recepção de Elara.';
 }
}
// Call only inside the guild's physical desk guard, using its candidate
// wallet transaction. We never grant a second reward on retry or reload.
export function prologueDesk(w){
 const status=prologueStatus(w),s=prologueState(w);
 if(status==='legacy'||status==='complete'||status==='unsupported')return null;
 if(status==='available'){
  (w.quests??={}).storyPrologue={version:1,route:null,done:false};
  return {changed:true,message:'Elara: “Uma carta caiu do forro de um mapa trazido à guilda. Não tem nome, mas tem uma rosa dos ventos. Escolha no Diário como descobrir de quem é.”'};
 }
 if(status==='return'){
  if(!Number.isSafeInteger(w.coins+PROLOGUE_REWARD)||w.coins<0||storyState(w)||!startStory(w))return {changed:false,message:'Não foi possível registrar a carta. Consulte o Diário.'};
  s.done=true;w.coins+=PROLOGUE_REWARD;
  return {changed:true,message:PROLOGUE_ROUTES[s.route].done+' Elara: “Gia costurou esse mapa. Leve a carta a ela na fonte da praça.” +'+PROLOGUE_REWARD+' moedas. Capítulo 1 desbloqueado.'};
 }
 return {changed:false,message:status==='choose'?'Elara: “Qual vestígio quer investigar? Veja os caminhos no Diário.”':PROLOGUE_ROUTES[s.route].dialogue};
}
