// An optional Cinder City testimony, independent of the main campaign.
// The two endpoints exist before the story. Only one receives the surviving ratchet.
import {CINDER_ID,CINDER_UNIT,BELL_SITES} from './Cinder.js';
export {BELL_SITES};
export const BELL_TITLE='O sino que não tocou';
export const BELL_PAGES=Object.freeze({
  tower:'Na torre: “Zefa largou o cabo. O sino nem tocou.” Alguém bateu um prego sobre a palavra largou. O sino ainda tem badalo, mas uma faixa azul, dobrada quatro vezes, abafa o bronze. Quem deu o nó queria silêncio.',
  dock:'Os bancos da última barca foram serrados. Ficaram quatro encaixes compridos com a largura de macas. No cabo vitrificado, dois nós grandes para puxar; três pequenos para parar. Não era preciso tocar o sino para atravessar.',
  garden:'O vidro conservou uma tala e um bilhete: “Quando o sino toca, meu pai agarra a maca. Pensa que o teto vai cair de novo.” No verso, outra letra: “Hoje vamos pelos nós. Se ele dormir até o cais, não acordem. Zefa.”',
  gear:'Os dois nós da faixa azul são iguais aos do cais. No verso da acusação você grava: “Na barca havia lugar para quatro macas.” Mais do que isso a pedra não permite afirmar. Sob o sino há uma catraca inteira; os outros dois eixos estão gastos. Só um serviço pode voltar.',
  ferry:'A velha barca de macas volta a deslizar pelo cabo. Você deixa o sino mudo. Quem quiser atravessar só precisa dar dois puxões, como Zefa ensinava.',
  care:'A catraca desce o condensador sobre os canteiros quentes. A primeira gota cai na caneca de esmalte da última maca. Quem chega ferido pode sentar, beber e refazer o curativo.'
});
const blank=()=>({version:1,marks:0,gear:false,ending:null});
export function cleanBell(raw){
 if(raw?.version!==1||!Number.isInteger(raw.marks)||raw.marks<0||raw.marks>3)return null;
 const gear=raw.marks===3&&raw.gear===true;
 const ending=gear&&['ferry','care'].includes(raw.ending)?raw.ending:null;
 return {version:1,marks:raw.marks,gear,ending};
}
export const bellState=w=>w?.quests?.cinderBell;
export function bellHint(s){
 if(!s)return '';
 if(s.ending==='ferry')return 'A barca suspensa liga o mirante ao estaleiro do cais. Chame-a em uma das extremidades.';
 if(s.ending==='care')return 'O posto do jardim oferece um curativo e água: até 20 de vida por descida à Cidade de Cinza.';
 if(s.gear)return 'Escolha onde instalar a única catraca: reabrir o transporte entre mirante e cais OU devolver água e atendimento ao jardim. Examine o posto antes de confirmar.';
 if(s.marks===3)return 'As duas pistas concordam. Volte ao sino no mirante e examine a faixa azul pelo avesso.';
 return 'Procure '+(s.marks===0?'a armação de maca no cais oeste e a tala envidraçada no jardim leste, em qualquer ordem':s.marks===1?'a tala envidraçada no jardim, na outra margem da cidade':'a armação de maca no cais oeste')+'.';
}
export function bellSiteNear(room){
 if(room?.id!==CINDER_ID||!(room.fall<=0)||!room.actor)return null;
 for(const [id,q] of Object.entries(BELL_SITES))if(Math.hypot(room.actor.x/CINDER_UNIT-q.x,room.actor.y/CINDER_UNIT-q.z)<=1.66)return id;
 return null;
}
export function bellTarget(room,w){
 const id=bellSiteNear(room),s=bellState(w);if(!id||!w||s?.version>1)return null;
 let label;
 if(!s)label=id==='tower'?'Ler a acusação no sino':id==='dock'?'Ver a maca do estaleiro':'Ver a tala no vidro';
 else if(s.ending==='ferry'&&id!=='garden')label='Chamar barca suspensa → '+(id==='tower'?'cais':'mirante');
 else if(s.ending==='care'&&id==='garden')label='Descansar no posto do jardim';
 else if(s.gear&&!s.ending&&id!=='tower'){
   const plan=id==='dock'?'barca suspensa':'posto de cura';
   label=(room.bellChoice===id?'Confirmar definitivamente: ':'Examinar conserto: ')+plan;
 }else if(id==='tower'&&s.marks===3&&!s.gear)label='Virar a faixa e recuperar a catraca';
 else label='Investigar: '+BELL_SITES[id].name;
 return {kind:'cinder-bell',key:id,label:'E · '+label};
}
function save(w,s,write,reward=0){
 if(!Number.isSafeInteger(w.coins)||w.coins<0||!Number.isSafeInteger(w.coins+reward))return false;
 const candidate={...w,coins:w.coins+reward,quests:{...w.quests,cinderBell:s}};
 if(!write(candidate))return false;w.coins=candidate.coins;w.quests=candidate.quests;return true;
}
const failed='Não foi possível salvar. Nada foi instalado nem cobrado; tente novamente.';
export function useBell(game,id,write){
 const room=game.interior,w=game.town?.wallet;
 if(game.state!=='playing'||game.paused||game.safeZoneOpen||!w||bellSiteNear(room)!==id||!Object.hasOwn(BELL_SITES,id))return null;
 const raw=bellState(w);if(raw?.version>1)return null;
 const s=cleanBell(raw);
 if(!s){if(id!=='tower')return 'Uma faixa azul prende a madeira. O mesmo pano está amarrado ao sino, no mirante onde termina a queda.';
   return save(w,blank(),write)?BELL_PAGES.tower+' O Diário guarda as pistas.':failed;}
 if(s.ending){
   if(s.ending==='ferry'&&id!=='garden'){
     const landing=id==='tower'?'dock':'tower',dest=BELL_SITES[landing];room.bellBoatAt=landing;
     // Disembark on permanent dry land, out of interaction range; the regular
     // lifts and lava checkpoints remain independent of this optional route.
     Object.assign(room.actor,{x:dest.x*CINDER_UNIT,y:(dest.z+2.1)*CINDER_UNIT,vx:0,vy:0});
     return id==='tower'?'Dois puxões. A barca desce pelo cabo até o estaleiro.':'Dois puxões. A barca sobe até o mirante.';
   }
   if(s.ending==='care'&&id==='garden'){
     if(room.bellRest)return 'O curativo desta visita já foi usado. O banco continua à sombra.';
     const amount=Math.max(0,Math.min(20,game.player.maxHp-game.player.hp));
     if(!Number.isFinite(amount)||!amount)return 'O posto tem água limpa. Sua vida já está cheia; o curativo fica guardado.';
     game.player.hp+=amount;room.bellRest=true;return 'Água fresca, curativo novo. +'+amount+' de vida nesta visita.';
   }
   return BELL_PAGES[s.ending];
 }
 if(s.gear&&id!=='tower'){
   const ending=id==='dock'?'ferry':'care';
   if(room.bellChoice!==id){room.bellChoice=id;return id==='dock'?'Aqui a catraca reabre a barca de cabo entre o cais e o mirante. O posto do jardim seguirá sem água. Interaja novamente para confirmar, ou afaste-se.':'Aqui a catraca ergue o condensador: o jardim atenderá feridos. A barca do cais ficará parada. Interaja novamente para confirmar, ou afaste-se.';}
   if(!save(w,{...s,ending},write,10))return failed;
   room.bellChoice=null;return BELL_PAGES[ending]+' +10 moedas da feira.';
 }
 if(id==='tower'){
   if(s.marks===3&&!s.gear){if(!save(w,{...s,gear:true},write))return failed;return BELL_PAGES.gear;}
   return s.gear?bellHint(s):BELL_PAGES.tower;
 }
 const flag=id==='dock'?1:2;
 if(!(s.marks&flag)&&!save(w,{...s,marks:s.marks|flag},write))return failed;
 return BELL_PAGES[id];
}
