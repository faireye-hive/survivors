import {TRAVEL_SUPPLIES,mayUseTravelSupply,useTravelSupply} from '../world/TravelSupplies.js';
import {activeWeapon,GEAR_ATTACKS} from '../data/activeWeapon.js';
import {adventureFinds} from './AdventureFinds.js';
import {artFor,setAttackMode} from '../data/combatArts.js';
import {bondDescription} from '../world/RangerBond.js';
import {EQUIPMENT,gearChange,gearQuantity,gearStats,gearUpgradeOffer,improveGear,nearGearWorkshop} from '../data/equipment.js';
import {TOWN_GOODS} from '../world/TownEconomy.js';
import {saveTownWallet} from '../world/TownLife.js';
import {hudStats} from './HudData.js';

const NS='http://www.w3.org/2000/svg';
const draw={
 blade:'M10 47l9-10m-6-4 10 9m-4-9 6 5C37 28 44 17 48 9c-13 6-23 15-29 24Zm4 1 16-16M8 49l3 2 3-4',
 sword:'m10 48 10-10m-8-6 13 11m-5-12 5 5L47 14l3-9-9 4Zm5 0 18-18M7 50l4 3 4-4',
 coat:'m22 11 6 5 6-5 11 6 6 15-7 3-5-8 2 22H15l2-22-5 8-7-3 6-15Zm0 0 4 11 2-6 3 6 3-11m-6 7v29m-11-6h21',
 armor:'m21 10 7 4 7-4 9 4 7 9-7 7-6-5 2 17-12 8-12-8 2-17-6 5-7-7 7-9Zm-7 7 7 4 7-2 7 2 7-4M18 26l10 5 10-5m-20 8 10 5 10-5m-10-3v17',
 bow:'M11 49c16-7 24-20 23-29-.5-7 4-11 11-13L11 49Zm1-1 14-11m-5 0 6-1-1 6m-6-3-8 10',
 water:'M29 7c-4 9-15 20-15 28a15 15 0 0 0 30 0C44 27 33 15 29 7Zm-8 27c0 6 3 9 7 10',
 meals:'M10 33h38c-1 10-8 16-19 16s-17-6-19-16Zm5 0c3-6 9-10 18-10m-9-4c-4-5 4-6 1-12m9 13c-3-5 4-6 2-11',
 goods:'m9 19 19-10 20 10v22L28 51 9 41Zm0 0 19 10 20-10m-20 10v22m-9-36 20 10v7',
 compass:'m28 4 3 11 12-5-6 12 13 6-13 4 6 13-12-6-3 13-4-13-13 6 6-13-13-4 13-6-6-12 13 5Zm0 12-3 15 3 8 4-15Z'
};
const element=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
function art(name){
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('aria-hidden','true');
 const p=document.createElementNS(NS,'path');p.setAttribute('d',draw[name]??draw.goods);svg.append(p);return svg;
}
const makeButton=(cls,label,fn)=>{const b=element('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
function title(kicker,headline){const h=element('div','kit-title');h.append(element('span','kit-kicker',kicker),element('h3','',headline));return h;}
function stat(name,value){const d=element('div','kit-stat');d.append(element('dt','',name),element('dd','',String(value)));return d;}

export function createFieldKit(game,trigger){
 const dialog=element('dialog','field-kit');dialog.id='field-kit';dialog.setAttribute('aria-labelledby','kit-heading');
 const head=element('header','kit-head'),mark=element('div','kit-seal');mark.append(art('compass'));
 const identity=element('div');identity.append(element('span','kit-kicker','ATLAS DO EXPLORADOR'));
 const h=element('h2','','Caderno de campo');h.id='kit-heading';identity.append(h);
 const close=makeButton('kit-close','×',()=>dialog.close());close.setAttribute('aria-label','Fechar caderno');
 head.append(mark,identity,close);
 const tabs=element('nav','kit-nav');tabs.setAttribute('aria-label','Seções do caderno');
 const content=element('div','kit-content');content.id='kit-content';
 const feedback=element('p','kit-feedback','Expedição pausada.');feedback.setAttribute('role','status');
 const pages={bag:'Mochila',stats:'Status',skills:'Técnicas'},buttons=new Map();
 let page='bag',returnTo=trigger;
 for(const [id,name] of Object.entries(pages)){
   const b=makeButton('kit-tab',name,()=>{page=id;feedback.textContent='Expedição pausada.';render();content.scrollTop=0;});
   b.setAttribute('aria-controls',content.id);buttons.set(id,b);tabs.append(b);
 }
 dialog.append(head,tabs,content,feedback);document.body.append(dialog);

 function gearButton(id){
   const w=game.town.wallet,def=gearStats(id,w.gearRanks),on=w.equipment?.[def.slot]===id;
   const card=element('section','kit-item');card.dataset.active=String(on);card.dataset.rarity=String(def.rank);
   const illustration=element('div','kit-illustration');illustration.append(art(def.kind));
   const details=element('div','kit-item-data');
   const bonus=def.power?'+'+def.power+'% de poder':'+'+def.guard+' de armadura';
   const amount=gearQuantity(id,w.stock);
   const profile=GEAR_ATTACKS[id];
   details.append(element('span','kit-kicker',(def.slot==='weapon'?'ARMA':'ARMADURA')+' · ×'+amount),
     element('h4','',def.name),element('span','kit-rarity',def.tier+(def.rank?' · Vinculado':'')),element('p','',bonus));
   if(profile)details.append(element('p','','Dano base '+profile.damage+' · alcance '+(profile.reach/50).toFixed(1).replace('.',',')+' m · recarga '+profile.cooldown.toFixed(2).replace('.',',')+' s'));
   const b=makeButton('kit-action',on?'Retirar':'Equipar',()=>{
     const r=gearChange(game.player,w,id,saveTownWallet);
     feedback.textContent=r.message;
     if(r.ok){render();content.querySelector('[data-item="'+id+'"]')?.focus({preventScroll:true});}
   });
   b.dataset.item=id;b.setAttribute('aria-label',(on?'Retirar ':'Equipar ')+def.name);
   const actions=element('div','kit-item-actions');
   actions.append(b);
   const offer=gearUpgradeOffer(w,id,game.getRpgStatus?.()?.level??1,nearGearWorkshop(game));
   if(offer.cost){
     const cost=Object.entries(offer.cost).map(([key,n])=>n+' '+TOWN_GOODS[key].label.toLowerCase()).join(' + ');
     const bonus=def.slot==='weapon'?offer.power+'% de poder':offer.guard+' de armadura';
     details.append(element('p','kit-upgrade-note','Próximo: '+offer.tier+' · Nv. '+offer.level+' · +'+bonus),
       element('p','kit-upgrade-note',offer.coins+' moedas + '+cost));
     if(!offer.ok)details.append(element('p','kit-upgrade-note',offer.message));
     const improve=makeButton('kit-action kit-improve','Aprimorar',()=>{
       const r=improveGear(game.player,w,id,game.getRpgStatus?.()?.level??1,nearGearWorkshop(game),saveTownWallet);
       feedback.textContent=r.message;
       if(r.ok){render();const next=content.querySelector('[data-improve="'+id+'"]');
         (next&&!next.disabled?next:content.querySelector('[data-item="'+id+'"]'))?.focus({preventScroll:true});}
     });
     improve.dataset.improve=id;improve.disabled=!offer.ok;improve.setAttribute('aria-label','Aprimorar '+def.name+' para '+offer.tier);
     actions.append(improve);
   }
   card.append(illustration,details,actions);return card;
 }
 function bag(){
   const w=game.town.wallet;
   const body=element('div','kit-grid'),main=element('div','kit-main'),aside=element('aside','kit-aside');
   const loadout=element('section','kit-loadout');loadout.append(title('01 / PREPARO','Em uso'));
   const slots=element('div','kit-slots');
   for(const [slot,name] of [['weapon','Mão principal'],['armor','Corpo']]){
     const def=gearStats(w.equipment?.[slot],w.gearRanks),s=element('div','kit-slot');
     s.append(art(def?.kind??(slot==='weapon'?'sword':'armor')));
     const d=element('div');d.append(element('small','',name+(def?' · '+def.tier:'')),element('strong','',def?.name??(slot==='weapon'?activeWeapon(game)?.name??'Sem equipamento':'Sem equipamento')));s.append(d);slots.append(s);
   }
   loadout.append(slots);main.append(loadout,title('02 / ARSENAL','Equipamentos'));
   const gear=element('div','kit-gear');for(const id of Object.keys(EQUIPMENT))if(gearQuantity(id,w.stock))gear.append(gearButton(id));
   main.append(element('p','kit-hint kit-forge-hint',nearGearWorkshop(game)?'Hugo está na forja. Escolha as melhorias com suas moedas, materiais e nível de aventura.':'Forja do Hugo: aproxime-se dele em horário de trabalho e abra a mochila (B) para aprimorar suas peças. No Novo Santuário, procure a forja a oeste da praça.'),gear,element('p','kit-hint','O kit inicial é seu. Armas compradas na feira mudam seu golpe básico; a técnica da classe permanece. Armaduras protegem o corpo. Uma peça aprimorada é vinculada à mochila; cópias comuns ainda podem ser vendidas.'));
   aside.append(title('03 / SUPRIMENTOS','Na bolsa'));
   const stock=element('ul','kit-stock');for(const [id,def] of Object.entries(TOWN_GOODS)){
     if(!w.stock[id]||Object.hasOwn(EQUIPMENT,id))continue;
     const li=element('li');li.append(art(id),element('span','',def.label),element('b','','×'+w.stock[id]));
     if(Object.hasOwn(TRAVEL_SUPPLIES,id)){
       const use=makeButton('kit-action','Usar +'+TRAVEL_SUPPLIES[id].hp+' PV',()=>{
         const r=useTravelSupply(game,id,saveTownWallet);feedback.textContent=r.message;
         if(r.ok){render();const next=content.querySelector('[data-supply="'+id+'"]');(next&&!next.disabled?next:buttons.get('bag')).focus({preventScroll:true});}
       });use.disabled=!mayUseTravelSupply(game,id);use.dataset.supply=id;use.setAttribute('aria-label','Usar '+TRAVEL_SUPPLIES[id].label+' · até '+TRAVEL_SUPPLIES[id].hp+' PV');li.append(use);
     }
     stock.append(li);
   }
   if(!stock.childElementCount)stock.append(element('li','','Nenhum suprimento na bolsa.'));
   const coins=element('div','kit-coins');coins.append(element('span','','Moedas da feira'),element('b','',String(w.coins)));
   aside.append(stock,coins);
   const finds=adventureFinds(w),records=element('ul','kit-stock');
   aside.append(title('04 / RELÍQUIAS','Itens de aventura'));
   for(const item of finds){const li=element('li');li.append(art(item.kind==='chart'?'compass':'goods'),element('span','',item.name+' · '+item.detail),element('b','','×1'));records.append(li);}
   if(!finds.length)records.append(element('li','','Nenhum item de aventura na mochila.'));
   aside.append(records);body.append(main,aside);content.append(body);
 }
 function stats(){
   const s=hudStats(game);content.append(title('FICHA / EXPEDIÇÃO',s.name));
   const list=element('dl','kit-stats');list.append(stat('Vida',s.hp+' / '+s.maxHp),stat('Poder',s.mightPct+'%'),stat('Armadura',s.armor),
     stat('Velocidade',s.speed),stat('Nível da expedição',s.level),stat('XP da expedição',s.xp+' / '+s.nextXp));
   content.append(list,title('EM COMBATE','Armas da expedição'));
   const abilities=element('ul','kit-stock');for(const w of s.weapons){const li=element('li');li.append(element('span','',w.name),element('b','','Nv. '+w.level));abilities.append(li);}
   content.append(abilities);
 }
 function skills(){
   const r=game.getRpgStatus?.();if(!r)return;
   content.append(title('TRILHA / AVENTURA','Técnicas do explorador'));
   const info=element('dl','kit-stats');info.append(stat('Nível de aventura',r.level),stat('XP de aventura',r.nextLevelXp?r.xp+' / '+r.nextLevelXp:'Nível máximo'),stat('Pontos livres',r.skillPoints));content.append(info);
   content.append(element('p','kit-hint','Descubra lugares, conclua missões, colha ou vença criaturas para ganhar XP.'));
   const a=artFor(game.player),mode=game.attackMode==='auto'?'auto':'manual';
   const card=element('section','kit-skill'),detail=element('div');
   detail.append(element('span','kit-kicker','TÉCNICA DE CLASSE · R'),element('h4','',a.name),
     element('p','',a.detail+' Recarga: '+a.cooldown+' s. O domínio aumenta seu dano.'),
     element('p','',mode==='auto'?'Ataques básicos automáticos. Use R para a técnica.':'Use F ou clique esquerdo para atacar na mira, G ou clique direito para defender, e R para a técnica. No celular, toque nos botões.'));
   const modeButton=makeButton('kit-action',mode==='auto'?'Usar ataque manual':'Usar ataque automático',()=>{
     setAttackMode(game,mode==='auto'?'manual':'auto');render();content.querySelector('[data-mode]').focus();
   });
   modeButton.dataset.mode=mode;card.append(detail,modeButton);content.append(card);
   const grid=element('div','kit-skill-list');for(const s of r.skills){
     const row=element('section','kit-skill'),details=element('div');
     details.append(element('span','kit-kicker','GRAU '+s.rank+' / '+s.maxRank),element('h4','',s.name),element('p','',s.description));
     const action=makeButton('kit-action',s.rank>=s.maxRank?'Máximo':'Aprender',()=>{
       const ok=game.learnRpgSkill(s.id);feedback.textContent=ok?s.name+' aprimorada.':'Não foi possível aprender esta técnica.';
       render();const next=content.querySelector('[data-skill="'+s.id+'"]');(next&&!next.disabled?next:buttons.get('skills')).focus({preventScroll:true});
     });action.disabled=!s.canUpgrade;action.dataset.skill=s.id;action.setAttribute('aria-label','Aprender '+s.name);row.append(details,action);grid.append(row);
   }
   if(typeof game.releaseFamiliar==='function'){
     const ranger=game.player?.classId==='ranger',b=game.town?.wallet?.rangerBond;
     const row=element('section','kit-skill'),detail=element('div');
     detail.append(element('span','kit-kicker',ranger?'CLASSE · ANDARILHO':'EXCLUSIVA DO ANDARILHO'),
       element('h4','','Vínculo da mata'),element('p','',ranger?bondDescription(b):'Escolha o Andarilho no menu para fazer amizade com um morcego territorial.'));
     if(b?.home)detail.append(element('small','','Habitat: '+b.home.replace('morcego-','').replaceAll('-',' ')));
     row.append(detail);
     if(ranger&&b?.version===1){
       const release=makeButton('kit-action',b.stage===3?'Desfazer vínculo':'Encerrar aproximação',()=>{
         if(release.dataset.confirm!=='1'){release.dataset.confirm='1';release.textContent='Confirmar';feedback.textContent='O animal fica livre. Para recomeçar você terá de conquistá-lo de novo.';return;}
         const ok=game.releaseFamiliar();feedback.textContent=ok?'O morcego está livre na toca.':'Não foi possível salvar.';
         render();buttons.get('skills').focus({preventScroll:true});
       });release.dataset.releaseBond='1';row.append(release);
     }
     grid.append(row);
   }content.append(grid);
 }
 function render(){
   for(const [id,b] of buttons){b.hidden=id==='skills'&&typeof game.getRpgStatus!=='function';if(id===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
   content.replaceChildren();({bag,stats,skills})[page]();
 }
 function open(source=trigger){
   if(dialog.open||game.state!=='playing'||game.paused||game.safeZoneOpen)return false;
   game.ui.closeInfo();if(game.ui.miniExpanded)game.ui.setMapExpanded(false);
   returnTo=source;page='bag';render();content.scrollTop=0;feedback.textContent='Expedição pausada.';
   dialog.showModal();game.safeZoneOpen=true;game.input.reset();game.syncLook();buttons.get('bag').focus();return true;
 }
 function keys(e){
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(dialog.open){
     if(e.code==='Escape'||e.code==='KeyB'){e.preventDefault();if(!e.repeat)dialog.close();}
     // Keep keyboard navigation native inside the dialog. The game's global
     // key handlers must not record a movement or open a second pause screen.
     e.stopImmediatePropagation();
   }else if(e.code==='KeyB'&&!e.repeat&&!e.target?.closest?.('input,textarea,select,[contenteditable="true"]')&&open(game.canvas)){
     e.preventDefault();e.stopImmediatePropagation();
   }
 }
 const activate=()=>open(trigger);
 trigger.addEventListener('click',activate);window.addEventListener('keydown',keys,true);
 dialog.addEventListener('close',()=>{
   game.safeZoneOpen=false;game.input.reset();game.lastTick=performance.now();game.syncLook();
   if(game.state==='playing'){game.ui.update(game,true);returnTo?.focus({preventScroll:true});}
 });
 return ()=>{window.removeEventListener('keydown',keys,true);trigger.removeEventListener('click',activate);dialog.remove();};
}
