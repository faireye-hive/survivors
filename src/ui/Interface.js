import {NORTH_VOLCANO_ID,NORTH_VOLCANO_NAME} from '../world/NorthVolcano.js';
import {CELLAR_ID,CELLAR_NAME} from '../world/CityHousing.js';
import {activeWeapon} from '../data/activeWeapon.js';
import {GUILD_LOT} from '../world/Guild.js';
import {CITY_ID,CITY_NAME,cityLotAt} from '../world/SantuarioCity.js';
import {AIRSPACE,adjustFlightHeight} from '../world/SunsetFlight.js';
import {paintNauticalGuide} from './MaritimeGuide.js';
import {SEA_NAME,SEA_ID} from '../world/Archipelago.js';
import {savedHeroClass,saveHeroClass} from '../storage/HeroClass.js';
import {renderQuestJournal} from './QuestJournal.js';
import {ORC_VILLAGE} from '../world/OrcVillage.js';
import {createAtlasCompass} from './AtlasCompass.js';
import {CINDER_ID,CINDER_NAME} from '../world/Cinder.js';
import {meteorDistance,METEOR} from '../world/Meteor.js';
import {explorationExteriorName} from '../world/Exploration.js';
import {EXPLORATION_ROOMS,hasExplorationRoom} from '../world/ExplorationRooms.js';
import {VALLEY_NAMES,isValleyRoom,valleyArea} from '../world/Valley.js';
import {describeSignal} from '../world/PlanetExpeditions.js';
import {PLANETS} from '../world/CelestialRoutes.js';
import {CELESTIAL_ID,CELESTIAL_NAME,isPlanet} from '../world/Celestial.js';
import {inFarmland} from "../world/Farmland.js";
import {CAVE_NAMES} from '../world/Cave.js';
import {SEWER_ID} from '../world/Sewer.js';
import {DOORS} from '../world/Interiors.js';
import {FIRST} from '../core/CameraView.js';
import { CLASSES } from '../data/classes.js';
import { WEAPONS } from '../data/weapons.js';
import { formatTime } from '../core/math.js';
import { getProfile,calculateRunGold,buyPermanentUpgrade } from '../storage/Profile.js';
import {renderShopGrid} from './MetaShop.js';
import {createUpgradeIcon} from './UpgradeIcons.js';
import {hudStats} from './HudData.js';
import {paintMinimap} from './WorldMinimap.js';
import {mapActor,mapYaw} from './MapProjection.js';
import {waypointAtPixel,waypointHere,waypointScope,waypointStatus} from './AtlasWaypoint.js';
import {campaignSummary,getCampaign} from '../storage/Campaign.js';
import {potteryReserved} from '../world/PotteryQuarter.js';
import {WEST_DISTRICT_EDGE} from '../world/VillageDistrict.js';
import {inVillage,nearVillageFrontier} from '../world/Village.js';
import {insideFortress} from '../world/FortressBounds.js';
import {HeroPreview} from '../render/three/HeroPreview.js';

export class Interface {
  constructor(){
    this.el={};
    const ids=['menu','hud','game','level-screen','pause-screen','end-screen','best-label','best-kills',
      'menu-runs','menu-kills','menu-level','class-readout','class-readout-weapon',
      'class-readout-hp','class-readout-armor','class-readout-speed',
      'hero-name','hero-portrait','level-label','hp-fill','hp-label','armor-label','might-label','top-speed',
      'bottom-hp','bottom-armor','bottom-might','bottom-speed',
      'xp-fill','xp-label','time-label','kills-label','weapon-list','upgrade-options','level-up-number',
      'end-kicker','end-title','end-description','end-time','end-kills','end-level',
      'sound-toggle','camera-toggle','camera-controls','minimap','minimap-name','minimap-position','minimap-panel','hud-map-button','hud-info',
      'hud-info-title','hud-info-content','hud-info-close',
      'map-waypoint-controls','map-waypoint-clear','map-waypoint-arrow','map-waypoint-text',
      'shop-screen','shop-grid','shop-gold','shop-message','menu-gold',
      'end-gold-earned','end-gold-wallet','run-gold-preview',
      'world-interact','atlas-action-label','atlas-farm','flight-controls','flight-up','flight-down','flight-help','celestial-jump','world-safe-zone','world-farm-seed','world-action-feedback','sea-guide','village-hud-coins','village-hud-fields','village-area-name','interior-exit',
      'world-gold','world-wood','world-stone',
      'base-name','base-status','base-goal','base-production',
      'boss-health','boss-health-name','boss-health-level',
      'boss-health-fill','boss-health-numbers'];
    for(const id of ids)this.el[id]=document.getElementById(id);
    this.classId=savedHeroClass()??'guardian';this.game=null;this.lastHud=0;this.lastWeapons='';
    const preview=document.getElementById('hero-preview');
    if(preview)this.heroPreview=new HeroPreview(preview);
    this.currentPanel=null;this.questSection='all';this.guildDesk=false;this.miniExpanded=false;this.shopTrigger=null;
    this.mapLayout=null;this.atlasWaypoint=null;this.waypointPlayer=null;
    for(const id of ['level-screen','pause-screen','end-screen','shop-screen']){
      this.el[id].addEventListener('keydown',event=>this.handleDialogKeys(event,this.el[id]));
    }
    this.miniCtx=this.el.minimap.getContext('2d');
    this.updateCompass=createAtlasCompass(document.getElementById('atlas-compass'));
    this.updateCompass(0);
    document.querySelectorAll('[data-class]').forEach(btn=>btn.addEventListener('click',()=>{
      this.classId=btn.dataset.class;
      const status=document.querySelector('#class-save-status');if(status)status.textContent='Escolha em prévia. Salve ou entre para confirmar.';
      this.renderClassReadout();
    }));
    document.querySelector('#save-class')?.addEventListener('click',()=>this.persistClass());
    const status=document.querySelector('#class-save-status');
    if(status&&savedHeroClass())status.textContent='Classe salva neste navegador.';
    this.renderClassReadout();
  }
  connect(game){
    this.game=game;
    const action=(id,fn)=>document.getElementById(id).addEventListener('click',fn);
    action('start-loading-cancel',()=>game.cancelStart());
    action('start-loading-retry',()=>game.start(this.loadingClass??game.lastClass));
    action('start-loading-legacy',()=>{this.showStartLoading(null);game.start(this.loadingClass??game.lastClass,{legacy:true});});
    document.getElementById('start-loading-screen').addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();game.cancelStart();}
      else this.handleDialogKeys(event,event.currentTarget);
    });
    action('start-button',()=>{this.persistClass();game.start(this.classId);});
    action('pause-button',()=>game.togglePause());
    action('camera-toggle',()=>{if(game.toggleView())this.focus(this.el.game);});
    action('resume-button',()=>game.togglePause());
    action('pause-restart',()=>game.start(game.lastClass));
    action('pause-menu',()=>game.backToMenu());
    action('again-button',()=>game.start(game.lastClass));
    action('end-menu',()=>game.backToMenu());
    action('open-shop',()=>this.showShop());
    action('world-interact',()=>game.interact());
    action('flight-up',()=>{if(adjustFlightHeight(game,2))this.focus(this.el.game);});
    action('flight-down',()=>{if(adjustFlightHeight(game,-2))this.focus(this.el.game);});
    const jump=this.el['celestial-jump'];
    jump.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();game.queueCelestialJump();}});
    jump.addEventListener('click',e=>{if(e.detail===0)game.queueCelestialJump();});
    action('interior-exit',()=>{if(game.leaveRoom())this.focus(this.el.game);});
    action('world-farm-seed',()=>game.cycleFarmSeed());
    action('end-shop',()=>this.showShop());
    action('shop-close',()=>this.closeShop());
    this.el['shop-grid'].addEventListener('click',event=>{
      const button=event.target.closest('button[data-meta-upgrade]');
      if(!button||button.disabled)return;
      const result=buyPermanentUpgrade(button.dataset.metaUpgrade);
      this.renderShop();
      this.el['shop-message'].textContent=result.reason;
      this.el['shop-message'].dataset.success=String(result.ok);
      const replacement=[...this.el['shop-grid'].querySelectorAll('button[data-meta-upgrade]')]
        .find(card=>card.dataset.metaUpgrade===button.dataset.metaUpgrade);
      this.focus(replacement&&!replacement.disabled?replacement:document.getElementById('shop-close'));
    });
    action('sound-toggle',()=>{
      const enabled=game.audio.toggle();
      this.el['sound-toggle'].textContent=enabled?'♫':'♪';
      this.el['sound-toggle'].setAttribute('aria-pressed',String(enabled));
    });
    this.el['sound-toggle'].textContent=game.audio.enabled?'♫':'♪';
    this.el['sound-toggle'].setAttribute('aria-pressed',String(game.audio.enabled));
    this.el['upgrade-options'].addEventListener('click',e=>{
      const button=e.target.closest('button[data-upgrade]');
      if(button)game.selectUpgrade(button.dataset.upgrade);
    });
    document.querySelectorAll('[data-hud-panel]').forEach(btn=>
      btn.addEventListener('click',()=>this.toggleInfo(btn.dataset.hudPanel)));
    action('hud-info-close',()=>this.closeInfo(true));
    this.el['hud-info'].addEventListener('keydown',event=>{
      // The panel itself is non-modal. Escape returns to its launcher.
      if(event.key==='Escape'){
        event.stopPropagation();
        this.closeInfo(true);
      }
    });
    action('hud-map-button',()=>this.setMapExpanded(!this.miniExpanded));
    action('map-waypoint-clear',()=>{this.setWaypoint(null);this.focus(this.el.minimap);});
    const map=this.el.minimap;
    map.addEventListener('click',event=>{
      if(!this.miniExpanded||!this.mapLayout||this.mapLayout.scope!==waypointScope(game))return;
      const rect=map.getBoundingClientRect();
      const pin=waypointAtPixel(game,this.mapLayout,event.clientX-rect.left-map.clientLeft,event.clientY-rect.top-map.clientTop);
      if(pin)this.setWaypoint(pin);
    });
    map.addEventListener('keydown',event=>{
      if(!this.miniExpanded)return;
      const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if(event.key!=='Enter'&&!directions[event.key])return;
      event.preventDefault();event.stopPropagation();
      if(event.key==='Enter'){if(!event.repeat)this.setWaypoint(waypointHere(game));return;}
      const layout=this.mapLayout;
      if(!layout||layout.scope!==waypointScope(game))return;
      const current=this.atlasWaypoint?.scope===layout.scope?this.atlasWaypoint:waypointHere(game);
      const {map,view}=layout,[dx,dy]=directions[event.key];
      const p=map.point(current.x,current.y),a=map.point(view.bounds.left,view.bounds.top),b=map.point(view.bounds.right,view.bounds.bottom);
      const pin=waypointAtPixel(game,layout,Math.max(a.x+.01,Math.min(b.x-.01,p.x+dx*9)),
        Math.max(a.y+.01,Math.min(b.y-.01,p.y+dy*9)));
      if(pin)this.setWaypoint(pin);
    });
    this.el['minimap-panel'].addEventListener('keydown',event=>{
      if(event.key==='Escape'&&this.miniExpanded){
        event.preventDefault();event.stopPropagation();this.setMapExpanded(false);
        this.focus(this.el['hud-map-button']);
      }
    });
    this.showMenu();
  }
  setMapExpanded(expanded){
    if(expanded&&this.currentPanel)this.closeInfo();
    if(expanded)this.game?.input.reset();
    this.miniExpanded=expanded;
    this.el.minimap.tabIndex=expanded?0:-1;
    this.el['minimap-panel'].classList.toggle('expanded',expanded);
    const button=this.el['hud-map-button'];
    const label=expanded?'Reduzir o mapa':'Ampliar o mapa';
    button.setAttribute('aria-pressed',String(expanded));
    button.title=label;
    button.querySelector('.sr-only').textContent=label;
    button.firstElementChild.textContent=expanded?'×':'⌖';
    if(this.game)this.renderMinimap(this.game,true);
    if(expanded)this.focus(this.el.minimap);
    else this.focus(button);
  }
  setWaypoint(pin){
    this.atlasWaypoint=pin;this.waypointPlayer=pin?this.game.player:null;
    this.renderMinimap(this.game,true);
  }
  updateWaypoint(game){
    if(this.atlasWaypoint&&(this.waypointPlayer!==game.player||this.atlasWaypoint.scope!==waypointScope(game))){
      this.atlasWaypoint=null;this.waypointPlayer=null;
    }
    const marker=waypointStatus(game,this.atlasWaypoint),controls=this.el['map-waypoint-controls'];
    const active=Boolean(marker);
    if(controls.dataset.active!==String(active))controls.dataset.active=String(active);
    const clear=this.el['map-waypoint-clear'];
    if(clear.disabled===active)clear.disabled=!active;
    const label=marker?(marker.arrived?'Você chegou':Math.round(marker.metres)+' m · '+marker.direction):'Sem marcador';
    if(this.el['map-waypoint-text'].textContent!==label)this.el['map-waypoint-text'].textContent=label;
    const arrow=this.el['map-waypoint-arrow'];
    const rotation=marker&&!marker.arrived?'rotate('+Math.round(marker.relativeYaw*180/Math.PI)+'deg)':'rotate(0deg)';
    if(arrow.style.transform!==rotation)arrow.style.transform=rotation;
    arrow.classList.toggle('arrived',Boolean(marker?.arrived));
  }
  focus(element){
    element?.focus({preventScroll:true});
  }
  focusDialog(id){
    const screen=this.el[id];
    const content=screen.querySelector('.overlay-card');
    if(content)content.scrollTop=0;
    this.focus(screen.querySelector('h2'));
  }
  handleDialogKeys(event,screen){
    if(screen.hidden)return;
    if(event.key==='Escape'&&screen===this.el['shop-screen']){
      event.preventDefault();
      event.stopPropagation();
      this.closeShop();
      return;
    }
    if(event.key!=='Tab')return;
    const buttons=[...screen.querySelectorAll('button:not([disabled])')]
      .filter(button=>button.getClientRects().length>0);
    if(!buttons.length){event.preventDefault();return;}
    const first=buttons[0],last=buttons.at(-1),active=document.activeElement;
    if(event.shiftKey&&(active===first||!buttons.includes(active))){
      event.preventDefault();last.focus();
    }else if(!event.shiftKey&&active===last){
      event.preventDefault();first.focus();
    }
  }
  showStartLoading(state,classId){
    const screen=document.getElementById('start-loading-screen');
    const show=Boolean(state),error=state==='error';
    if(show&&screen.hidden)this.loadingFocus=document.activeElement;
    if(classId)this.loadingClass=classId;
    screen.hidden=!show;
    for(const id of ['menu','pause-screen','end-screen'])this.el[id].inert=show;
    document.getElementById('start-loading-title').textContent=error?'Não foi possível abrir os portões':'Abrindo os portões';
    document.getElementById('start-loading-message').textContent=error?'A cidade não carregou. Tente novamente ou entre temporariamente pelo Vale antigo.':'Carregando a cidade e seus terrenos…';
    document.getElementById('start-loading-retry').hidden=!error;
    document.getElementById('start-loading-legacy').hidden=!error;
    if(show)this.focus(document.getElementById('start-loading-title'));
    else{this.focus(this.loadingFocus);this.loadingFocus=null;}
  }
  hideScreens(){
    for(const id of ['menu','level-screen','pause-screen','end-screen','shop-screen'])
      this.el[id].hidden=true;
  }
  showMenu(){
    paintNauticalGuide(this.el['sea-guide'],null);
    const returning=this.el.menu.hidden;
    this.hideScreens();this.el.hud.hidden=true;this.el.hud.inert=false;this.el.menu.hidden=false;
    this.el['world-interact'].hidden=true;this.el['world-farm-seed'].hidden=true;this.el['world-action-feedback'].hidden=true;this.el['flight-controls'].hidden=true;
    this.closeInfo();
    this.atlasWaypoint=null;this.waypointPlayer=null;this.mapLayout=null;
    if(this.miniExpanded)this.setMapExpanded(false);
    const best=getProfile();
    this.el['menu-gold'].textContent=best.gold.toLocaleString('pt-BR');
    this.el['best-label'].textContent=best.runs?formatTime(best.bestTime):'—';
    this.el['best-kills'].textContent=best.runs?
      best.bestKills+' inimigos derrotados • '+best.runs+' partidas':
      'Seu primeiro legado começa agora.';
    this.el['menu-runs'].textContent=best.runs.toLocaleString('pt-BR');
    this.el['menu-kills'].textContent=best.bestKills.toLocaleString('pt-BR');
    this.el['menu-level'].textContent=String(best.bestLevel||1);
    this.renderClassReadout();
    if(returning){
      this.el.menu.scrollTop=0;
      this.focus(this.el.menu.querySelector('h1'));
    }
  }
  persistClass(){
    const ok=saveHeroClass(this.classId),status=document.querySelector('#class-save-status');
    if(status)status.textContent=ok?'Classe salva neste navegador.':'Não foi possível salvar. Você ainda pode jogar nesta sessão.';
    return ok;
  }
  renderClassReadout(){
    document.querySelectorAll('[data-class]').forEach(el=>{
      const active=el.dataset.class===this.classId;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));
    });
    const hero=CLASSES[this.classId]||CLASSES.guardian;
    this.heroPreview?.setForm(this.classId);
    const weapon=WEAPONS[hero.weapon];
    this.el['class-readout'].style.setProperty('--class-accent',hero.color);
    this.el['class-readout-weapon'].textContent=weapon?.name||'Arma da classe';
    this.el['class-readout-hp'].textContent=hero.hp;
    this.el['class-readout-armor'].textContent=hero.armor;
    this.el['class-readout-speed'].textContent=hero.speed;
  }
  showPlaying(){
    if(this.heroPreview&&this.game){
      this.heroPreview.setForm(this.game.player.classId);
      this.el['hero-portrait'].src=this.heroPreview.capture();
    }
    this.hideScreens();this.el.hud.hidden=false;this.el.hud.inert=false;
    if(this.game)this.update(this.game,true);
    this.focus(this.el.game);
  }
  showPause(paused){
    this.el['world-interact'].hidden=true;this.el['world-farm-seed'].hidden=true;this.el['world-action-feedback'].hidden=true;this.el['flight-controls'].hidden=true;
    this.el['pause-screen'].hidden=!paused;
    if(!paused){this.showPlaying();return;}
    this.el.hud.inert=true;
    this.closeInfo();
    this.focusDialog('pause-screen');
  }
  showLevel(level,choices){
    this.game.currentChoices=choices;this.game.syncLook?.();
    this.el['level-up-number'].textContent=level;
    const box=this.el['upgrade-options'];box.replaceChildren();
    for(const choice of choices){
      const button=document.createElement('button');
      button.className='upgrade-option';button.dataset.upgrade=choice.id;
      button.dataset.family=choice.family;
      button.dataset.theme=choice.theme;
      button.style.setProperty('--upgrade-accent',choice.accent);
      button.setAttribute('aria-label',
        choice.name+'. '+choice.effect+'. '+choice.description+'. '+choice.tier);
      const category=document.createElement('span');
      category.className='upgrade-kind';
      category.textContent={
        attack:'⚔ ATAQUE',defense:'⬡ DEFESA',utility:'✧ UTILIDADE'
      }[choice.theme]||'MELHORIA';
      const icon=document.createElement('span');
      icon.className='upgrade-icon';
      icon.appendChild(createUpgradeIcon(choice.id));
      const title=document.createElement('strong');title.textContent=choice.name;
      const effect=document.createElement('span');
      effect.className='upgrade-effect';effect.textContent=choice.effect;
      const desc=document.createElement('small');desc.textContent=choice.description;
      const tier=document.createElement('span');tier.className='upgrade-tier';
      tier.textContent=choice.tier;
      button.append(category,icon,title,effect,desc,tier);box.appendChild(button);
    }
    this.el['level-screen'].hidden=false;this.el['pause-screen'].hidden=true;
    this.el.hud.inert=true;
    this.closeInfo();
    this.update(this.game,true);
    this.focusDialog('level-screen');
  }
  showEnd(game,won){
    const fell=game.interior?.id===CELESTIAL_ID&&!won;
    this.el['celestial-jump'].hidden=true;
    this.hideScreens();this.el.hud.hidden=true;this.closeInfo();
    this.el['world-interact'].hidden=true;this.el['world-farm-seed'].hidden=true;this.el['world-action-feedback'].hidden=true;this.el['flight-controls'].hidden=true;
    this.el['end-screen'].hidden=false;
    this.el['end-kicker'].textContent=won?
      '✦ O ÉTER RECONHECE SUA VITÓRIA ✦':fell?'✧ O FIRMAMENTO REIVINDICOU UM HERÓI ✧':'✧ A NÉVOA REIVINDICOU UM HERÓI ✧';
    this.el['end-title'].textContent=won?'Lenda imortal':fell?'Você caiu no vazio':'A jornada terminou';
    this.el['end-description'].textContent=won?
      'A fronteira foi explorada por completo. O ouro conquistado financia a próxima expedição.':
      'Esta expedição terminou, mas sua fortaleza, seus recursos e o ouro conquistado continuam guardados.';
    this.el['end-time'].textContent=formatTime(game.elapsed);
    this.el['end-kills'].textContent=game.kills;
    this.el['end-level'].textContent=game.player.level;
    this.el['end-gold-earned'].textContent=(game.goldEarned||0).toLocaleString('pt-BR');
    this.el['end-gold-wallet'].textContent=getProfile().gold.toLocaleString('pt-BR');
    this.focusDialog('end-screen');
  }
  /** Shop can be opened from menu or defeat/victory, never during combat. */
  showShop(){
    if(!['menu','lost','won'].includes(this.game?.state))return;
    this.shopTrigger=document.getElementById(this.game.state==='menu'?'open-shop':'end-shop');
    this.hideScreens();
    this.el.hud.hidden=true;
    this.closeInfo();
    this.el['shop-screen'].hidden=false;
    this.el['shop-message'].textContent='';
    this.renderShop();
    this.focusDialog('shop-screen');
  }
  renderShop(){
    const profile=getProfile();
    this.el['shop-gold'].textContent=profile.gold.toLocaleString('pt-BR');
    renderShopGrid(this.el['shop-grid'],profile);
  }
  closeShop(){
    if(this.el['shop-screen'].hidden)return;
    this.el['shop-screen'].hidden=true;
    if(this.game.state==='menu')this.showMenu();
    else this.showEnd(this.game,this.game.state==='won');
    this.shopTrigger?.focus();
    this.shopTrigger=null;
  }
  toggleInfo(type){
    if(this.miniExpanded)this.setMapExpanded(false);
    if(this.currentPanel===type){this.closeInfo(true);return;}
    this.currentPanel=type;this.guildDesk=false;if(type==='records')this.questSection='all';this.game.input.reset();this.game.syncLook();
    this.el['hud-info'].hidden=false;
    this.el['hud-info'].scrollTop=0;
    document.querySelectorAll('[data-hud-panel]').forEach(btn=>
      btn.setAttribute('aria-expanded',String(btn.dataset.hudPanel===type)));
    this.renderInfo();
    this.focus(this.el['hud-info-close']);
  }
  openGuildBoard(section='requests'){
    if(this.miniExpanded)this.setMapExpanded(false);
    this.currentPanel='records';this.guildDesk=true;this.questSection=section;
    this.el['hud-info'].hidden=false;this.el['hud-info'].scrollTop=0;
    this.game.input.reset();this.game.syncLook();
    document.querySelectorAll('[data-hud-panel]').forEach(btn=>btn.setAttribute('aria-expanded',String(btn.dataset.hudPanel==='records')));
    this.renderInfo();this.focus(this.el['hud-info-close']);return true;
  }
  closeInfo(returnFocus=false){
    const launcher=[...document.querySelectorAll('[data-hud-panel]')]
      .find(button=>button.dataset.hudPanel===this.currentPanel);
    const wasRecords=this.currentPanel==='records';
    this.currentPanel=null;this.guildDesk=false;this.el['hud-info'].hidden=true;
    if(wasRecords){this.game?.input.reset();this.game?.syncLook();}

    document.querySelectorAll('[data-hud-panel]').forEach(btn=>
      btn.setAttribute('aria-expanded','false'));
    if(returnFocus)this.focus(launcher);
  }
  renderInfo(focusQuest=document.activeElement?.dataset.questFocus){
    if(!this.currentPanel||!this.game)return;
    const type=this.currentPanel,game=this.game;
    const box=this.el['hud-info-content'],panel=this.el['hud-info'],scroll=panel.scrollTop;
    box.replaceChildren();
    const add=(tag,text,cls='')=>{
      const el=document.createElement(tag);el.textContent=text;
      if(cls)el.className=cls;
      box.appendChild(el);return el;
    };
    if(type==='skills'){
      this.el['hud-info-title'].textContent='Armas da expedição';
      for(const w of (game.mode==='adventure'?game.weapons.slice(0,1):game.weapons)){
        const def=game.mode==='adventure'?activeWeapon(game)??WEAPONS[w.id]:WEAPONS[w.id],card=document.createElement('div');
        card.className='popover-entry';
        const name=document.createElement('strong');
        name.textContent=def.glyph+' '+def.name+' · Nv. '+w.level;
        const desc=document.createElement('small');
        desc.textContent=(def.description??('Dano base '+def.damage+' · alcance '+(def.reach/50).toFixed(1)+' m.'))+(game.attackMode==='manual'?' Use F ou clique esquerdo.':' Ataque automático.');
        card.append(name,desc);box.append(card);
      }
    }else if(type==='records'){
      this.el['hud-info-title'].textContent=this.guildDesk?'Mural da Rosa dos Ventos':'Diário de missões';
      box.append(renderQuestJournal(game,id=>this.renderInfo(id),{section:this.questSection,onSelect:key=>{
        this.questSection=key;panel.scrollTop=0;this.renderInfo('filter-'+key);
      }}));
      if(this.questSection==='all'){
      add('h3','Recordes da jornada');
      const best=getProfile();
      add('p','Nesta partida: '+formatTime(game.elapsed)+' · '+game.kills+
        ' inimigos derrotados · nível '+game.player.level);
      add('p','Melhor tempo: '+(best.runs?formatTime(best.bestTime):'—'));
      add('p','Maior número de derrotas: '+(best.bestKills||0));
      add('p','Partidas concluídas: '+(best.runs||0));
      add('p','Recorde de nível: '+(best.bestLevel||1));
      add('p','Ouro guardado: '+best.gold+' · Ouro conquistado: '+best.lifetimeGold);
      add('p','Relíquias desta partida: '+(game.relics||0));
      const supplies=campaignSummary(game.campaign||getCampaign());
      add('p','Recursos: '+supplies.wood+' madeira · '+supplies.stone+' pedra.');
      add('p','Fortaleza: '+Math.round(supplies.integrity/supplies.maxIntegrity*100)+'% · Produção: +'+
        supplies.woodPerMinute+' madeira e +'+supplies.stonePerMinute+' pedra por minuto.');
      if(supplies.nextRegion)add('p','Próxima fronteira: '+supplies.nextRegion.wood+' madeira · '+supplies.nextRegion.stone+' pedra · '+supplies.nextRegion.cost+' ouro.');
      add('p','Ouro previsto ao fim da expedição: '+this.el['run-gold-preview'].textContent+'.');
      }
    }else if(type==='help'){
      this.el['hud-info-title'].textContent='Como jogar';
      add('p','WASD ou teclas de seta: movimentar.');
      add('p','Roda do mouse: aproximar ou afastar a câmera 3D.');
      add('p','F/clique esquerdo: ataque na direção da mira. G/clique direito: guarda frontal (16 de fôlego). C: esquiva (34 de fôlego) na direção do movimento, ou para trás se parado. R: técnica da classe. Também há botões na tela. Criaturas neutras não são alvejadas.');
      add('p','Cristais elevam o nível da expedição sem pausar. Abra B → Técnicas para investir pontos de aventura e alternar o ataque automático.');
      add('p','Limos, morcegos e esporões ficam perto de seus abrigos. Esqueletos, aranhas e espectros podem atacar de perto, mas voltam ao território quando você se afasta.');
      add('p','Cada monstro derrotado rende ouro na hora. Alguns deixam madeira ou pedra; explore bosques para cortar madeira e ruínas para minerar pedra.');
      add('p','Caminhe até um canteiro dentro da fortaleza e aperte E para entregar materiais. As obras avançam enquanto a expedição está ativa, mesmo quando você está explorando longe da base.');
      add('p','Lenhadores e mineradores produzem recursos offline, até 24 horas por retorno. Torres, muralhas e sentinelas defendem a fortaleza contra incursões enquanto o jogo está aberto.');
      add('p','A fortaleza pode sofrer danos se as defesas forem insuficientes. Volte ao núcleo da base e aperte E para reparar por 5 madeira e 5 pedra; uma base violada deixa de produzir.');
      add('p','A passagem para a próxima região fica no portão ao lado da fortaleza. Reforce as defesas, reúna os recursos pedidos e aperte E no portão para pagar e avançar.');
      add('p','Aranhas avançam em zigue-zague. Chefes e minibosses deixam relíquias que aumentam seu dano.');
      add('p','Não há ondas por tempo. Os chefes esperam em seus covis: o Caçador na Pedreira do Norte a partir do nível 5 e o Soberano além da Cidade Afundada a partir do nível 10.');
      add('p','Os chefes anunciam suas investidas e ataques de área; sobreviva, derrote-os e ganhe XP e ouro bônus.');
      add('p','Na evolução, escolha pelo ícone e pelo ganho curto em destaque. Cada arma e atributo possui símbolo próprio.');
      add('p','O ouro dos monstros é guardado imediatamente, mesmo se você for derrotado. Ao fim de cada expedição também há uma recompensa adicional.');
      add('p','Esc ou P: pausar. No minimapa, a seta marca sua posição e a direção para onde você olha. Abra Mapa e clique ou toque em um ponto para criar um marcador pessoal. A seta azul e a distância mostram a direção direta (não uma rota), sem revelar segredos e sem calcular desvios de obstáculos. O marcador é limpo ao mudar de área.');
    }
    if(type==='records'){
      panel.scrollTop=scroll;
      if(focusQuest){
        const matches=[...box.querySelectorAll('[data-quest-focus]')].filter(el=>el.dataset.questFocus===focusQuest);
        matches.at(-1)?.focus({preventScroll:true});
      }
    }
  }
  renderMinimap(game,force=false){
    const ctx=this.miniCtx,canvas=this.el.minimap;
    this.updateWaypoint(game);
    if(!ctx)return;
    const now=performance.now(),w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const actor=mapActor(game),yaw=mapYaw(game,actor);
    this.updateCompass(yaw);
    const state=[game.interior?.id,actor.x,actor.y,yaw,w,h,this.miniExpanded,
      game.farm?.plots?.filter(p=>!p.locked).length,Boolean(game.valley?.[game.interior?.id])].join(':');
    if(!force&&(now-(this.lastMapAt??0)<31||
      state===this.lastMapState&&now-(this.lastMapAt??0)<150))return;
    this.lastMapAt=now;this.lastMapState=state;
    const dpi=Math.min(2,window.devicePixelRatio||1),pw=Math.round(w*dpi),ph=Math.round(h*dpi);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(pw/w,0,0,ph/h,0,0);
    const view=paintMinimap(ctx,w,h,game,Boolean(this.miniExpanded),{showNorth:this.miniExpanded,round:!this.miniExpanded,
      waypoint:this.atlasWaypoint,onLayout:layout=>{this.mapLayout=layout;}});
    canvas.dataset.mapMode=view.mode;
    const name=this.el['minimap-name'],pos=this.el['minimap-position'];
    if(name.textContent!==view.name)name.textContent=view.name;
    const x=(actor.x/50).toFixed(1),z=(actor.y/50).toFixed(1);
    const coordinates=`${x} · ${z} m`.replaceAll('.',',');
    if(pos.textContent!==coordinates)pos.textContent=coordinates;
    const label=`Posição no mapa ${view.name}: X ${x} metros, Z ${z} metros`;
    if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
  }
  update(game,force=false){
    const now=performance.now();
    if(!force&&now-this.lastHud<110)return;
    this.lastHud=now;this.updateCombatDock?.();
    const s=hudStats(game);
    this.el['hero-name'].textContent=s.name;
    this.el['level-label'].textContent='Nv. '+s.level;
    this.el['hp-fill'].style.width=s.hpPct+'%';
    this.el['hp-label'].textContent=s.hp+' / '+s.maxHp;
    this.el['armor-label'].textContent=s.armor;
    this.el['might-label'].textContent=s.mightPct+'%';
    this.el['top-speed'].textContent=s.speed;
    this.el['bottom-hp'].textContent=s.hp;
    this.el['bottom-armor'].textContent=s.armor;
    this.el['bottom-might'].textContent=s.mightPct+'%';
    this.el['bottom-speed'].textContent=s.speed;
    this.el['hp-fill'].parentElement.setAttribute('aria-valuenow',String(s.hp));
    this.el['hp-fill'].parentElement.setAttribute('aria-valuemax',String(s.maxHp));
    this.el['xp-fill'].style.width=s.xpPct+'%';
    this.el['xp-label'].textContent=s.xp+' / '+s.nextXp;
    this.el['xp-fill'].parentElement.setAttribute('aria-valuenow',String(s.xp));
    this.el['xp-fill'].parentElement.setAttribute('aria-valuemax',String(s.nextXp));
    this.el['time-label'].textContent=formatTime(s.elapsed);
    this.el['world-interact'].hidden=!game.interactionHint||game.state!=='playing'||game.paused||game.safeZoneOpen||game.nearbyInteraction?.kind==='project';
    if(game.interactionHint){
      const label=game.interactionHint.replace(/^E\s*·\s*/,'');
      if(this.el['atlas-action-label'].textContent!==label)this.el['atlas-action-label'].textContent=label;
    }
    const feedback=this.el['world-action-feedback'];
    const notice=game.state==='playing'&&!game.paused&&game.interactionMessageTime>0?game.interactionMessage:'';
    feedback.hidden=!notice;
    if(feedback.textContent!==notice)feedback.textContent=notice;
    this.el['world-farm-seed'].hidden=this.el['world-interact'].hidden||game.nearbyInteraction?.farmAction!=='plant';
    if(!this.el['world-farm-seed'].hidden){
      const crop=game.farm.crops.find(c=>c.id===game.farmSeed);
      this.el['world-farm-seed'].textContent='Q · Trocar semente · '+(crop?.label??'');
    }
    const flying=game.eagleFlight?.phase==='cruise'&&game.state==='playing'&&!game.paused&&!game.safeZoneOpen&&!this.miniExpanded;
    this.el['flight-controls'].hidden=!flying;
    this.el['flight-up'].disabled=!flying||game.eagleFlight.targetHeight>=AIRSPACE.maxHeight;
    this.el['flight-down'].disabled=!flying||game.eagleFlight.targetHeight<=AIRSPACE.minHeight;
    if(flying){
      const touch=globalThis.matchMedia?.('(pointer:coarse)').matches;
      const help=(touch?'Joystick: avance, recue e vire':'W/S: avance/recue · A/D: vire · Espaço/Shift: altura')+' · '+Math.round(game.eagleFlight.targetHeight)+' m alvo';
      if(this.el['flight-help'].textContent!==help)this.el['flight-help'].textContent=help;
    }
    this.el['world-safe-zone'].hidden=Boolean(game.interior)||Boolean(game.eagleFlight)||game.state!=='playing'||game.paused||!insideFortress(game,game.player);
    const first=game.viewMode===FIRST;
    const camera=this.el['camera-toggle'];
    this.el.hud.dataset.camera=first?'first':'overhead';
    camera.setAttribute('aria-pressed',String(first));
    camera.setAttribute('aria-label',first?'Trocar para vista de cima (V)':'Usar primeira pessoa (V)');
    camera.title=camera.getAttribute('aria-label');
    this.el['camera-controls'].hidden=!first||game.paused||game.safeZoneOpen||(game.interior?game.interior.time>game.interior.hintUntil:game.worldTime>game.cameraHintUntil);
    const room=game.interior;
    paintNauticalGuide(this.el['sea-guide'],game.paused||game.safeZoneOpen?null:room);
    const celestial=room?.id===CELESTIAL_ID,planet=isPlanet(room?.id);
    const jump=this.el['celestial-jump'];
    jump.hidden=!celestial||game.state!=='playing'||game.paused||game.safeZoneOpen;
    this.el.hud.dataset.celestial=String(celestial||planet);
    this.el.hud.dataset.interior=room?'true':'false';
    this.el['interior-exit'].hidden=!room||room.id===CITY_ID||room.id===NORTH_VOLCANO_ID||room.id===SEA_ID||room.id===SEWER_ID||celestial||planet||isValleyRoom(room.id)||hasExplorationRoom(room.id)||room.id===CINDER_ID||Boolean(room.parentRoom)||game.paused||game.safeZoneOpen;
    const p=game.player;
    const surfaceName=inVillage(game,p)?(potteryReserved(p.x/50,p.y/50)?'Bairro da Olaria':p.x<WEST_DISTRICT_EDGE?'Bairro Oeste':'Santuário'):
      game.villageActive&&p.y>350&&inFarmland(p.x,p.y)?'Fazenda':meteorDistance(p.x/50,p.y/50)<METEOR.outer?'Cratera da Estrela Caída':(p.x>ORC_VILLAGE.bounds.left*50&&p.x<ORC_VILLAGE.bounds.right*50&&p.y>0&&p.y<ORC_VILLAGE.bounds.bottom*50?ORC_VILLAGE.name:null)??explorationExteriorName(p,game.discoveries)??valleyArea(p)??'Santuário';
    this.el['village-area-name'].textContent=game.eagleFlight?'Voo do Poente':room?(celestial?CELESTIAL_NAME:planet?(PLANETS[room.id].name+' · '+describeSignal(room.id,game.expeditions[room.id])):
      (room.id===CITY_ID?(cityLotAt(room.actor.x/50,room.actor.y/50)?.id===GUILD_LOT?'Rosa dos Ventos':CITY_NAME):room.id===CELLAR_ID?CELLAR_NAME+' · '+room.lotName:room.id===SEA_ID?SEA_NAME:room.id===CINDER_ID?CINDER_NAME:room.id===NORTH_VOLCANO_ID?NORTH_VOLCANO_NAME:null)??DOORS[room.id]?.name??CAVE_NAMES[room.id]??EXPLORATION_ROOMS[room.id]?.name??VALLEY_NAMES[room.id]):surfaceName;
    const village=Boolean(room)||nearVillageFrontier(game,game.player);
    this.el.hud.dataset.village=String(village);
    const atFarm=room?.id===CITY_ID?room.actor.y/50>45:!room&&!game.eagleFlight&&surfaceName==='Fazenda';
    this.el['atlas-farm'].hidden=!atFarm||!game.farm;
    if(atFarm&&game.farm){
      this.el['village-hud-coins'].textContent=game.farm.coins.toLocaleString('pt-BR');
      this.el['village-hud-fields'].textContent=String(game.farm.plots.filter(p=>p.ready).length+(game.farm.orchard?.trees.filter(t=>t.stage==='ripe').length??0));
    }
    const supplies=campaignSummary(game.campaign||getCampaign()),wallet=getProfile();
    this.el['world-gold'].textContent=wallet.gold.toLocaleString('pt-BR');
    this.el['world-wood'].textContent=supplies.wood.toLocaleString('pt-BR');
    this.el['world-stone'].textContent=supplies.stone.toLocaleString('pt-BR');
    this.el['base-name'].textContent=supplies.regionName;
    const integrity=Math.round(supplies.integrity/supplies.maxIntegrity*100);
    const raidLabel=integrity===0?' · violada, produção suspensa':
      supplies.raid?.result==='repelled'?' · última incursão repelida':
      supplies.raid?.result==='breached'?' · violada anteriormente':
      supplies.raid?.result==='damaged'?' · sofreu danos':' · pronta para defender';
    this.el['base-status'].textContent=`Fortaleza ${integrity}% íntegra${raidLabel}`;
    this.el['base-production'].textContent=`Produção: +${supplies.woodPerMinute} madeira · +${supplies.stonePerMinute} pedra/min`;
    this.el['base-goal'].textContent=supplies.nextRegion?
      `Próxima fronteira: ${supplies.nextRegion.wood} madeira · ${supplies.nextRegion.stone} pedra · ${supplies.nextRegion.cost} ouro`:
      'Todas as regiões foram alcançadas';
    this.el['run-gold-preview'].textContent=calculateRunGold({
      level:s.level,kills:s.kills,time:s.elapsed,
      bonusGold:game.bonusGold||0
    }).toLocaleString('pt-BR');
    this.el['kills-label'].textContent=game.kills;
    const caveBoss=room?.caveCombat?.enemies.find(e=>e.boss&&e.hp>0&&(e.phase!=='idle'||e.hp<e.maxHp));
    const mainBoss=caveBoss||(!room&&game.enemies.find(e=>e.boss&&e.hp>0&&(!e.territory||e.territory.state==='chase')));
    this.el.hud.dataset.caveBoss=String(Boolean(caveBoss));
    this.el.hud.dataset.caveCombat=String(Boolean(room?.caveCombat?.enemies.some(e=>e.hp>0)));
    this.el['boss-health'].hidden=!mainBoss;
    if(mainBoss){
      const hp=Math.max(0,Math.ceil(mainBoss.hp));
      const max=Math.max(1,mainBoss.maxHp);
      this.el['boss-health-name'].textContent=mainBoss.name||'Guardião da Névoa';
      this.el['boss-health-level'].textContent=caveBoss?'Fase '+caveBoss.bossStage+'/2':'Nv. '+(mainBoss.milestoneLevel||10);
      this.el['boss-health-fill'].style.width=(hp/max*100).toFixed(2)+'%';
      this.el['boss-health-numbers'].textContent=hp+' / '+max+' PV';
      const bar=this.el['boss-health-fill'].parentElement;
      bar.setAttribute('aria-valuenow',String(hp));
      bar.setAttribute('aria-valuemax',String(max));
    }
    const signature=s.weapons.map(w=>w.id+':'+w.level).join('|');
    if(this.lastWeapons!==signature){
      this.lastWeapons=signature;
      const box=this.el['weapon-list'];box.replaceChildren();
      for(const w of s.weapons){
        const chip=document.createElement('div');chip.className='weapon-chip';
        chip.dataset.weapon=w.id;
        const icon=document.createElement('strong');
        icon.className='weapon-icon';icon.textContent=w.glyph;
        const number=document.createElement('small');number.textContent=w.level;
        chip.append(icon,number);box.appendChild(chip);
      }
      if(this.currentPanel==='skills')this.renderInfo();
    }
    this.el['weapon-list'].querySelectorAll('.weapon-chip').forEach((chip,index)=>{
      const w=s.weapons[index];
      chip.style.setProperty('--cooldown',w.rechargePct.toFixed(2)+'%');
      chip.title=w.name+' · nível '+w.level+(game.attackMode==='manual'?' · F para atacar':' · ataque automático');
      chip.setAttribute('aria-label',chip.title);
    });
    this.renderMinimap(game,force);
    if(this.currentPanel==='records'&&force)this.renderInfo();
  }
}
