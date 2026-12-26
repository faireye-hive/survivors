import {ROAD_DISCOVERIES,ROAD_DISCOVERY_REWARD,roadDiscovered} from '../world/CityRoadDiscoveries.js';
import {CITY_RELICS,relicStatus} from '../world/CityRelics.js';
import {AERIAL_SURVEY_SITES,aerialSurveyProgress} from '../world/AerialSurvey.js';
import {caveProgress} from '../world/CaveCombat.js';
import {readRain,RAIN_HINT,RAIN_NOTE,RAIN_SIGILS,RAIN_DEVICES} from '../world/RainArchive.js';
import {SPECIES} from '../world/FieldFauna.js';
import {CITY_FAUNA_SPECIES,CITY_FAUNA_HABITATS} from '../world/CityFauna.js';
import {CITY_TRAIL_SITES,trailCompleted} from '../world/CityTrailWorks.js';
import {WHISPER_JOBS,WHISPER_CREATURES,WHISPER_REWARD,whisperState} from '../world/WhisperDungeon.js';
import {BELL_TITLE,BELL_PAGES,bellState,bellHint} from '../world/CinderBell.js';
import {contractBoard} from './ContractBoard.js';
import {mainStoryJournal} from './MainStoryJournal.js';
import {ADVENTURE_REWARDS} from '../data/adventureSkills.js';
import {QUESTS,acceptQuest,claimQuest,questStatus} from '../world/Quests.js';
import {CITY_ID} from '../world/SantuarioCity.js';
import {saveTownWallet} from '../world/TownLife.js';

const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const labels={available:'Disponível',active:'Em andamento',ready:'Recompensa disponível',claimed:'Concluída'};

const QUEST_SECTIONS=Object.freeze([
  ['all','Tudo'],['story','História'],['requests','Moradores'],['exploration','Exploração'],['contracts','Correio']
]);
const townQuest=q=>['fair','sopa','guild-intro'].includes(q.id);
export function renderQuestJournal(game,refresh,{section='all',onSelect=()=>{}}={}){
  const wallet=game.town?.wallet;
  const list=node('section','');list.className='quest-journal';list.setAttribute('aria-label','Missões do Vale');
  if(!wallet)return list;
  const intro=node('header','');intro.className='guild-journal-intro';
  intro.append(node('small','ROSA DOS VENTOS  /  DIÁRIO DA GUILDA'),
    node('h3','Escolha seu caminho'),node('p','A história, os pedidos e as expedições são independentes. Você pode explorar no seu ritmo.'));
  const counts=Object.fromEntries(['available','active','ready','claimed'].map(k=>[k,QUESTS.filter(q=>questStatus(wallet,q)===k).length]));
  const status=node('p',counts.active+' em andamento · '+counts.ready+' prontas · '+counts.claimed+' concluídas');status.className='guild-journal-status';
  intro.append(status);list.append(intro);
  const filters=node('nav','');filters.className='guild-journal-filters';filters.setAttribute('aria-label','Categorias do Diário');
  for(const [key,label] of QUEST_SECTIONS){
    const b=node('button',label);b.type='button';b.className='guild-filter';b.dataset.questFocus='filter-'+key;
    b.setAttribute('aria-pressed',String(section===key));b.addEventListener('click',()=>onSelect(key));filters.append(b);
  }
  list.append(filters);
  if(['all','exploration'].includes(section)){
    const banner=node('section','');banner.className='popover-entry quest-entry';
    const recovered=CITY_RELICS.filter(r=>relicStatus(wallet,r.id)!=='available').length;
    const delivered=CITY_RELICS.filter(r=>relicStatus(wallet,r.id)==='delivered').length;
    banner.append(node('h3','Expedições e relíquias'),node('small','Aventuras opcionais · explore no seu ritmo'));
    const relics=node('details','');relics.append(node('summary','Tesouros da Rosa dos Ventos · '+recovered+'/'+CITY_RELICS.length+' recuperados · '+delivered+' entregues'),
      node('p','Recolha os objetos físicos nas trilhas externas e leve-os ao arquivo no andar superior da guilda. Os itens aparecem na mochila até a entrega.'));
    for(const r of CITY_RELICS){const state=relicStatus(wallet,r.id);relics.append(node('strong',(state==='delivered'?'✓ ':state==='carried'?'◆ ':'◇ ')+r.item+' · '+r.coins+' moedas'),node('p',state==='delivered'?(r.archiveNote??'Registrado no arquivo.'):state==='carried'?'Na mochila: entregue ao arquivo da guilda.':r.hint));}
    const caves=node('details','');const cp=caveProgress(wallet);
    caves.append(node('summary','Guardiões das cavernas · '+cp.filter(r=>r.recovered).length+'/'+cp.length+' relíquias'),
      node('p','Siga as entradas marcadas no Atlas do Novo Santuário. Use o ataque F (ou botão na tela) e a técnica R; evite os golpes anunciados. Recupere os objetos nos relicários depois de vencer os guardiões.'));
    for(const r of cp)caves.append(node('strong',(r.recovered?'✓ ':'◇ ')+r.name+' · '+r.coins+' moedas'),
      node('p',(r.id==='eco'?'Siga o ramal da Gruta do Eco no Atlas do Novo Santuário (ou a trilha do Vale antigo).':r.id==='teia'?'Siga o ramal do Ninho da Teia no Atlas do Novo Santuário (ou a trilha sudeste do Vale antigo).':'Siga o caminho da Mina do Âmbar a noroeste do Novo Santuário.')+' '+r.defeated+'/'+r.total+' guardiões. '+(r.recovered?'Recuperado: ':'Relíquia: ')+r.relic+'.'));
    const flight=node('details',''),ap=aerialSurveyProgress(wallet,game.eagleFlight);
    flight.append(node('summary','Carta Celeste do Poente · '+ap.count+'/'+AERIAL_SURVEY_SITES.length+' pontos'+(ap.completed?' · concluída':'')),
      node('p','No Vale antigo, siga a trilha sudeste ao poleiro da águia. Monte, explore os marcos azuis nas altitudes indicadas e volte ao poleiro com E.'),node('small','Recompensa: carta de voo e '+ap.reward+' moedas.'));
    for(const [i,p] of AERIAL_SURVEY_SITES.entries())flight.append(node('strong',(ap.mask&(1<<i)?'✓ ':'◇ ')+p.name+' · '+p.height+' m'),node('p',p.hint));
    banner.append(relics,caves,flight);list.append(banner);
  }
  if(section==='all'||section==='story')list.append(mainStoryJournal(game,refresh));
  if(section==='all'||section==='contracts'){
    const board=contractBoard(game,refresh);
    const jump=node('button','✉  Correio do Vale · abrir cartas');jump.className='quest-action';jump.type='button';
    jump.addEventListener('click',()=>{board.scrollIntoView({block:'start'});board.querySelector('h3')?.focus({preventScroll:true});});
    list.append(jump,board);
  }
  const bell=bellState(wallet);
  if(bell?.version===1&&['all','exploration'].includes(section)){
    const card=node('details','');card.className='popover-entry';card.append(node('summary',BELL_TITLE+' · '+(bell.ending?'concluído':'investigação opcional')),node('p',bellHint(bell)));
    for(const [id,known] of [['tower',true],['dock',bell.marks&1],['garden',bell.marks&2],['gear',bell.gear],[bell.ending,Boolean(bell.ending)]])
      if(known)card.append(node('p',BELL_PAGES[id]));
    list.append(card);
  }
  if(['all','requests','exploration'].includes(section))
    list.append(node('p','Aceite uma missão, cumpra os objetivos reais e volte ao Diário para resgatar as moedas da feira.'));
  for(const q of QUESTS.filter(q=>section==='all'||section==='requests'&&townQuest(q)||section==='exploration'&&!townQuest(q)).sort((a,b)=>Number(b.id==='guild-intro')-Number(a.id==='guild-intro'))){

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
    if(!townQuest(q)&&game.interior?.id===CITY_ID)card.append(node('small',q.id==='orcs'?'O Posto dos Orcs continua no Vale antigo · saída pelo portão sul.':'Os destinos estão no Atlas do Novo Santuário.'));

    if(status==='available'||status==='ready'){
      const button=node('button',status==='available'?'Aceitar missão':'Receber '+q.coins+' moedas');
      button.type='button';button.className='quest-action';
      button.dataset.questFocus=q.id;
      button.setAttribute('aria-label',button.textContent+': '+q.title);
      button.addEventListener('click',()=>{
        if(game.state!=='playing'||game.paused||game.safeZoneOpen)return;
        const next={...wallet,quests:structuredClone(wallet.quests??{})};
        const changed=status==='available'?acceptQuest(next,q.id):claimQuest(next,q.id);
        if(!changed)return;
        if(!saveTownWallet(next)){button.textContent='Não foi possível salvar. Tente novamente.';return;}
        wallet.quests=next.quests;wallet.coins=next.coins;refresh(q.id);
      });
      card.append(button);
    }
    list.append(card);
  }
  if(!['all','exploration'].includes(section))return list;
  const notes=node('details','');notes.className='popover-entry';
  notes.append(node('summary','Caderno de fauna · '+(game.fieldNotes?.size??0)+' / '+Object.keys(SPECIES).length));
  for(const [id,s] of Object.entries(SPECIES)){
    const known=game.fieldNotes?.has(id);
    notes.append(node('strong',known?s.name+' · '+s.habitat:s.habitat+' · rastro não identificado'),node('p',known?s.notes:s.hint));
  }
  list.append(notes);
  const cityNotes=node('details','');cityNotes.className='popover-entry';
  cityNotes.append(node('summary','Fauna do Novo Santuário · '+(game.cityFaunaNotes?.size??0)+' / '+Object.keys(CITY_FAUNA_SPECIES).length));
  for(const [id,s] of Object.entries(CITY_FAUNA_SPECIES)){
    const known=game.cityFaunaNotes?.has(id),habitat=CITY_FAUNA_HABITATS.filter(h=>h.species===id).map(h=>h.name).join(' · ')||'Novo Santuário';
    cityNotes.append(node('strong',known?s.name+' · '+habitat:habitat+' · rastro não identificado'),node('p',known?s.notes:'Siga a trilha até os arredores e aproxime-se com calma.'));
  }
  list.append(cityNotes);
  const trails=node('details','');trails.className='popover-entry';
  const trailCount=CITY_TRAIL_SITES.filter(s=>trailCompleted(wallet,s.id)).length;
  trails.append(node('summary','Trabalhos da Trilha · '+trailCount+' / '+CITY_TRAIL_SITES.length));
  for(const site of CITY_TRAIL_SITES){
    const done=trailCompleted(wallet,site.id);
    trails.append(node('strong',(done?'✓ ':'◇ ')+site.name+' · '+site.coins+' moedas'),
      node('p',done?site.note:site.hint+' '+site.action+'.'));
  }
  list.append(trails);
  const routes=node('details','');routes.className='popover-entry';
  const explored=ROAD_DISCOVERIES.filter(site=>roadDiscovered(wallet,site.id)).length;
  routes.append(node('summary','Carta dos Caminhos · '+explored+' / '+ROAD_DISCOVERIES.length+(wallet.roadDiscoveries?.rewarded?' · concluída':'')),
    node('p','Explore os três novos ramais sinalizados no Atlas e registre os marcos de viagem. Ao completar a carta, receba '+ROAD_DISCOVERY_REWARD+' moedas uma única vez.'));
  for(const s of ROAD_DISCOVERIES){const seen=roadDiscovered(wallet,s.id);routes.append(node('strong',(seen?'✓ ':'◇ ')+s.name),node('p',seen?s.description:s.hint??'Siga a estrada indicada no Atlas.'));}
  list.append(routes);
  const dungeon=node('details','');dungeon.className='popover-entry';
  const ws=whisperState(wallet);
  dungeon.append(node('summary','Galerias dos Sussurros · '+(ws.completed?'Concluída':'Expedição opcional')),
    node('p','Da praça, siga para a escotilha das galerias. No esgoto, procure o ramal sem saída a oeste do corredor central. A Câmara da Lua guarda um mapa antigo.'),
    node('small',WHISPER_REWARD+' moedas ao registrar a descoberta.'));
  for(const [i,job] of WHISPER_JOBS.entries())dungeon.append(node('p',((ws.cleared&(1<<i))?'✓ ':'◇ ')+job.name));
  for(const [i,beast] of WHISPER_CREATURES.entries())dungeon.append(node('p',((ws.repelled&(1<<i))?'✓ ':'◇ ')+'Afugentar: '+beast.name));
  list.append(dungeon);
  const rain=readRain(wallet.rainArchive);
  if(rain){
    const page=node('details','');page.className='popover-entry';page.append(node('summary','Arqueologia · Arquivo da Chuva'));
    page.append(node('p',rain.claimed?RAIN_NOTE:rain.opened?'O nicho está aberto. Volte à pedra perfurada para recolher o sinete.':RAIN_HINT));
    if(!rain.opened)page.append(node('small',rain.disks.map((v,i)=>RAIN_DEVICES[i].name+': '+RAIN_SIGILS[v]).join(' · ')));
    list.append(page);
  }
  return list;
}
