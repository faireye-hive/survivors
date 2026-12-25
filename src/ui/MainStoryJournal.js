import {STORY_TITLE,chapterTitles,endings,finishStory,startStory,storyState,storyChapter,storyHint,storyNotes} from '../world/MainStory.js';
import {PROLOGUE_TITLE,PROLOGUE_ROUTES,PROLOGUE_REWARD,prologueState,prologueStatus,prologueObjective,choosePrologueRoute} from '../world/StoryPrologue.js';
import {CITY_ID} from '../world/SantuarioCity.js';
import {saveTownWallet} from '../world/TownLife.js';
const el=(tag,t)=>Object.assign(document.createElement(tag),{textContent:t});
export function mainStoryJournal(game,refresh){
  const w=game.town.wallet,s=storyState(w),step=s?.step??0;
  const card=el('article','');card.className='popover-entry quest-entry story-entry';
  card.setAttribute('aria-label','História principal: '+STORY_TITLE);
  card.append(el('small',step===8?'História principal · concluída':'História principal · campanha de aventura'));
  const title=el('strong',STORY_TITLE);title.tabIndex=-1;title.dataset.questFocus='main-story';
  const heading=el('div','');heading.append(title);card.append(heading);
  const chapter=label=>{const line=el('div','');line.append(el('b',label));return line;};
  const city=game.interior?.id===CITY_ID;
  const button=(label,act)=>{
    const b=el('button',label);b.type='button';b.className='quest-action';b.dataset.questFocus='main-story';
    b.addEventListener('click',()=>{
      if(game.state!=='playing'||game.paused||game.safeZoneOpen)return;
      const next={...w,quests:structuredClone(w.quests??{})};
      if(!act(next))return;
      if(!saveTownWallet(next)){b.textContent='Não foi possível salvar. Tente novamente.';return;}
      w.quests=next.quests;w.coins=next.coins;refresh('main-story');
    });card.append(b);
  };
  const prologue=prologueState(w),ps=prologueStatus(w);
  if(!step&&ps!=='unsupported'&&(city||prologue)&&ps!=='complete'){
    card.append(chapter(PROLOGUE_TITLE),el('p',prologueObjective(w)));
    const objectives=el('ul','');
    const list=[['Fale com Elara na recepção',ps!=='available'],['Escolha um caminho de investigação',Boolean(prologue?.route)],['Recupere a pista escolhida',ps==='return'],['Volte à guilda com a pista',false]];
    for(const [label,done] of list)objectives.append(el('li',(done?'✓ Feito: ':'')+label));
    card.append(objectives,el('small','Ao entregar a pista: '+PROLOGUE_REWARD+' moedas e Capítulo 1.'));
    if(ps==='choose')for(const [route,option] of Object.entries(PROLOGUE_ROUTES)){
      card.append(el('p',option.dialogue));button(option.action,next=>choosePrologueRoute(next,route));
    }
    if(prologue?.route&&PROLOGUE_ROUTES[prologue.route])card.append(el('small','Rota escolhida: '+PROLOGUE_ROUTES[prologue.route].name));
    if(!city)card.append(el('small','A recepção fica no Novo Santuário. Retorne pela passagem do Vale antigo.'));
    return card;
  }
  if(ps==='complete'&&PROLOGUE_ROUTES[prologue.route]){
    const recap=el('details','');
    recap.append(el('summary',PROLOGUE_TITLE+' · concluído'),el('p',PROLOGUE_ROUTES[prologue.route].done));card.append(recap);
  }
  if(step)card.append(chapter('Capítulo '+(storyChapter(step)+1)+' · '+chapterTitles[storyChapter(step)]));
  const hint=city&&[1,3,5,6].includes(step)?
    ({1:'Fale com Gia ou leia o bilhete junto à fonte norte da praça central.',3:'Compare o mapa junto à fonte norte da praça do Novo Santuário.',5:'Pelo portão norte, percorra a Estrada da Serra de Brasa. Suba o vulcão e atravesse o feixe no centro da ponte até o Templo do Firmamento.',6:'Regresse à fonte norte da praça e entregue o mapa a Gia.'}[step]):storyHint(step);
  card.append(el('p',step===8?endings[s.ending].text:hint));
  if(step===0&&ps!=='unsupported')button('Abrir a carta',next=>startStory(next));
  if(step===7){
    card.append(el('small','Escolha definitiva · 32 moedas da feira em qualquer final.'));
    for(const [key,v] of Object.entries(endings))button(v.label,next=>finishStory(next,key));
  }
  const notes=storyNotes(s);
  if(notes.length){
    const box=el('details','');box.append(el('summary','Páginas recuperadas ('+notes.length+')'));
    for(const t of notes)box.append(el('p',t));card.append(box);
  }
  return card;
}
