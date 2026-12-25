import {cleanCaveCombat} from './CaveCombat.js';
import {cleanWhisper} from './WhisperDungeon.js';
import {cleanBell} from './CinderBell.js';
import {cleanStory} from './MainStory.js';
import {cleanPrologue} from './StoryPrologueData.js';

// Progress, payout and wallet balance live in the same local save record.
export const QUESTS=Object.freeze([
  {id:'fair',title:'Primeiras trocas',source:'Lia · Santuário',coins:8,
    goals:[['fair:buy','Compre um item de Lia na feira do Novo Santuário ou do Vale antigo.'],
      ['fair:sell','Venda um item da bolsa a Lia (07:00–20:00).']]},
  {id:'stone',title:'O que a pedra guarda',source:'Mara · Bairro Norte',coins:18,
    goals:[['site:eco','Entre na Gruta do Eco pelo ramal indicado no Atlas do Novo Santuário, ou pelo caminho antigo.'],
      ['dao:immortality','Leia “Os que voltaram” nas Ruínas do Pico Sem Nome, pela Trilha das Inscrições no Novo Santuário.'],
      ['dao:dao','Leia “O Dao da pedra” nas mesmas ruínas.']]},
  {id:'orcs',title:'Além da paliçada',source:'Conselho · Santuário',coins:24,
    goals:[['site:orcs','Examine o Posto dos Orcs no caminho a leste.'],
      ['orc:commons','Alcance a praça da Vila dos Orcs, além do portão. Não é preciso derrotar ninguém.']]},
  {id:'dragoes',title:'A terceira asa',source:'Cartógrafos · Diário',coins:30,
    goals:[['site:tres-brasas','Encontre a Furna das Três Brasas no Atlas do Novo Santuário, ou siga o desvio da estrada do vulcão no Vale antigo.'],
      ['aerie:shell','Registre a casca azul junto à entrada da câmara; a família não deve ser perturbada.'],
      ['aerie:wall','Na parede oeste, compare a asa de pedra com as marcas na casca.']]},
  {id:'sopa',title:'A primeira mesa do Santuário',source:'João · Cozinha do Santuário',coins:8,
    goals:[['sopa:panela','Prepare a sopa de boas-vindas na cozinha do Santuário, aberta à noite.'],
      ['sopa:mesa','Sirva a primeira panela para inaugurar a mesa.']]},
  {id:'three-gates',title:'Três portas subterrâneas',source:'Elara · Cartógrafos do Novo Santuário',coins:26,
    goals:[['valley:abbey','Investigue a parede rachada da Abadia do Sino, acessível pela trilha norte.'],
      ['valley:cistern','Esvazie a comporta nas Cisternas da Cidade Afundada, acessíveis pelo caminho oriental.'],
      ['valley:estelas','Decifre os selos do Desfiladeiro das Estelas, na nova trilha. Se já resolveu um enigma, revisite sua câmara.']]},
  {id:'guild-intro',title:'Rosa dos Ventos',source:'Elara · Guilda do Novo Santuário',coins:4,
    goals:[['guild:desk','Visite a recepção da guilda (sobrado a noroeste da praça).'],
      ['guild:board','Leia o mural de missões dentro da guilda.'],
      ['guild:atlas','Consulte o Atlas na mesa de mapas da guilda.']]}
].map(q=>Object.freeze({...q,goals:Object.freeze(q.goals.map(Object.freeze))})));
const byId=new Map(QUESTS.map(q=>[q.id,q]));
const all=q=>(1<<q.goals.length)-1;
const goals=new Map(QUESTS.flatMap(q=>q.goals.map(([event],i)=>[event,[q,1<<i]])));

export function normalizeQuestLog(raw){
  const log={};
  for(const q of QUESTS){
    const s=raw?.[q.id];
    if(!s||!Number.isInteger(s.mask)||s.mask<0||s.mask>all(q))continue;
    log[q.id]={mask:s.mask,claimed:s.claimed===true&&s.mask===all(q)};
  }
  const bell=raw?.cinderBell;
  if(bell?.version>1)log.cinderBell=bell;
  else {const s=cleanBell(bell);if(s)log.cinderBell=s;}
  const story=cleanStory(raw?.mainStory);if(story)log.mainStory=story;
  const prologue=raw?.storyPrologue;if(prologue?.version>1)log.storyPrologue=prologue;else {const s=cleanPrologue(prologue);if(s)log.storyPrologue=s;}
  const gallery=raw?.whisperGallery;if(gallery?.version>1)log.whisperGallery=gallery;else {const g=cleanWhisper(gallery);if(g)log.whisperGallery=g;}
  const cave=raw?.caveCombat;if(cave?.version>1)log.caveCombat=cave;else{const s=cleanCaveCombat(cave);if(s)log.caveCombat=s;}
  return log;
}
export function questStatus(wallet,q){
  const state=wallet.quests?.[q.id];
  return !state?'available':state.claimed?'claimed':state.mask===all(q)?'ready':'active';
}
export function acceptQuest(wallet,id){
  if(!byId.has(id)||wallet.quests?.[id])return false;
  (wallet.quests??={})[id]={mask:0,claimed:false};
  return true;
}
export function noteQuestEvent(wallet,event){
  const goal=goals.get(event);
  if(!goal)return null;
  const [q,bit]=goal,state=wallet.quests?.[q.id];
  if(!state||state.claimed||(state.mask&bit))return null;
  state.mask|=bit;
  return {quest:q,ready:state.mask===all(q)};
}
export function claimQuest(wallet,id){
  const q=byId.get(id);
  if(!q||questStatus(wallet,q)!=='ready'||!Number.isSafeInteger(wallet.coins+q.coins))return false;
  wallet.coins+=q.coins;
  wallet.quests[id].claimed=true;
  return true;
}
