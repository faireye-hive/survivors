import {readRain,RAIN_HINT,RAIN_NOTE,RAIN_SIGILS,RAIN_DEVICES} from '../world/RainArchive.js';
import {SPECIES} from '../world/FieldFauna.js';
import {BELL_TITLE,BELL_PAGES,bellState,bellHint} from '../world/CinderBell.js';
import {contractBoard} from './ContractBoard.js';
import {mainStoryJournal} from './MainStoryJournal.js';
import {ADVENTURE_REWARDS} from '../data/adventureSkills.js';
import {QUESTS,acceptQuest,claimQuest,questStatus} from '../world/Quests.js';
import {saveTownWallet} from '../world/TownLife.js';

const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const labels={available:'Disponível',active:'Em andamento',ready:'Recompensa disponível',claimed:'Concluída'};

export function renderQuestJournal(game,refresh){
  const wallet=game.town?.wallet;
  const list=node('section','');list.className='quest-journal';list.setAttribute('aria-label','Missões do Vale');
  if(!wallet)return list;
  const board=contractBoard(game,refresh),jump=node('button','✉  Correio do Vale · abrir cartas');jump.className='quest-action';jump.type='button';
  jump.addEventListener('click',()=>{board.scrollIntoView({block:'start'});board.querySelector('h3')?.focus({preventScroll:true});});
  list.append(jump,mainStoryJournal(game,refresh),board);
  const bell=bellState(wallet);
  if(bell?.version===1){
    const card=node('details','');card.className='popover-entry';card.append(node('summary',BELL_TITLE+' · '+(bell.ending?'concluído':'investigação opcional')),node('p',bellHint(bell)));
    for(const [id,known] of [['tower',true],['dock',bell.marks&1],['garden',bell.marks&2],['gear',bell.gear],[bell.ending,Boolean(bell.ending)]])
      if(known)card.append(node('p',BELL_PAGES[id]));
    list.append(card);
  }
  list.append(node('p','Aceite uma missão, cumpra os objetivos e volte ao Diário para resgatar as moedas da feira.'));
  for(const q of QUESTS){
    const status=questStatus(wallet,q),state=wallet.quests?.[q.id];
    const card=node('article','');card.className='popover-entry quest-entry';
    const title=node('strong',q.title);
    title.dataset.questFocus=q.id;title.tabIndex=-1;
    const meta=node('small',q.source+' · '+labels[status]+' · '+q.coins+' moedas · '+ADVENTURE_REWARDS.quest+' XP de aventura');
    const objectives=node('ul','');
    q.goals.forEach(([,description],i)=>{
      const done=Boolean(state?.mask&(1<<i));
      objectives.append(node('li',(done?'✓ Feito: ':'')+description));
    });
    card.append(title,meta,objectives);
    if(status==='available'||status==='ready'){
      const button=node('button',status==='available'?'Aceitar missão':'Receber '+q.coins+' moedas');
      button.type='button';button.className='quest-action';
      button.dataset.questFocus=q.id;
      button.setAttribute('aria-label',button.textContent+': '+q.title);
      button.addEventListener('click',()=>{
        if(game.state!=='playing'||game.paused||game.safeZoneOpen)return;
        const changed=status==='available'?acceptQuest(wallet,q.id):claimQuest(wallet,q.id);
        if(!changed)return;
        saveTownWallet(wallet);refresh(q.id);
      });
      card.append(button);
    }
    list.append(card);
  }
  const notes=node('details','');notes.className='popover-entry';
  notes.append(node('summary','Caderno de fauna · '+(game.fieldNotes?.size??0)+' / '+Object.keys(SPECIES).length));
  for(const [id,s] of Object.entries(SPECIES)){
    const known=game.fieldNotes?.has(id);
    notes.append(node('strong',known?s.name+' · '+s.habitat:s.habitat+' · rastro não identificado'),node('p',known?s.notes:s.hint));
  }
  list.append(notes);
  const rain=readRain(wallet.rainArchive);
  if(rain){
    const page=node('details','');page.className='popover-entry';page.append(node('summary','Arqueologia · Arquivo da Chuva'));
    page.append(node('p',rain.claimed?RAIN_NOTE:rain.opened?'O nicho está aberto. Volte à pedra perfurada para recolher o sinete.':RAIN_HINT));
    if(!rain.opened)page.append(node('small',rain.disks.map((v,i)=>RAIN_DEVICES[i].name+': '+RAIN_SIGILS[v]).join(' · ')));
    list.append(page);
  }
  return list;
}
