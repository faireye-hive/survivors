import {STORY_TITLE,chapterTitles,endings,finishStory,startStory,storyState,storyChapter,storyHint,storyNotes} from '../world/MainStory.js';
import {CITY_ID} from '../world/SantuarioCity.js';
import {saveTownWallet} from '../world/TownLife.js';
const el=(tag,t)=>Object.assign(document.createElement(tag),{textContent:t});
export function mainStoryJournal(game,refresh){
  const w=game.town.wallet,s=storyState(w),step=s?.step??0;
  const card=el('article','');card.className='popover-entry quest-entry story-entry';
  card.setAttribute('aria-label','História principal: '+STORY_TITLE);
  card.append(el('small',step===8?'História principal · concluída':'História principal · opcional'));
  const title=el('strong',STORY_TITLE);title.tabIndex=-1;title.dataset.questFocus='main-story';card.append(title);
  if(step)card.append(el('b','Capítulo '+(storyChapter(step)+1)+' · '+chapterTitles[storyChapter(step)]));
  const city=game.interior?.id===CITY_ID;
  const hint=city&&[1,3,6].includes(step)?
    ({1:'Fale com Gia ou leia o bilhete junto à fonte norte da praça central.',3:'Compare o mapa junto à fonte norte da praça do Novo Santuário.',6:'Regresse à fonte norte da praça e entregue o mapa a Gia.'}[step]):storyHint(step);
  card.append(el('p',step===8?endings[s.ending].text:hint));
  if(city&&[2,4,5].includes(step))card.append(el('small','As aventuras externas ainda ficam no Vale antigo: use a saída do portão sul.'));
  const button=(label,act)=>{
    const b=el('button',label);b.type='button';b.className='quest-action';b.dataset.questFocus='main-story';
    b.addEventListener('click',()=>{
      if(game.state!=='playing'||game.paused||game.safeZoneOpen||!act())return;
      saveTownWallet(w);refresh('main-story');
    });card.append(b);
  };
  if(step===0)button('Abrir a carta',()=>startStory(w));
  if(step===7){
    card.append(el('small','Escolha definitiva · 32 moedas da feira em qualquer final.'));
    for(const [key,v] of Object.entries(endings))button(v.label,()=>finishStory(w,key));
  }
  const notes=storyNotes(s);
  if(notes.length){
    const box=el('details','');box.append(el('summary','Páginas recuperadas ('+notes.length+')'));
    for(const t of notes)box.append(el('p',t));card.append(box);
  }
  return card;
}
