import {RIVER,riverX,riverHalfWidth} from '../world/ValleyRiver.js';
import {TRAIL_WATERS,TRAIL_PITS} from '../world/ValleyTrails.js';
import {VALLEY_SITES,VALLEY_NAMES,isValleyRoom,valleyArea} from '../world/Valley.js';
import {PLANETS} from '../world/CelestialRoutes.js';
import {CELESTIAL_ID,CELESTIAL_NAME,isPlanet} from '../world/Celestial.js';
import {VOLCANO,VOLCANO_UNIT,VOLCANO_ENTRANCE,onVolcanicTrail,volcanicDistance,volcanoTrail} from '../world/Volcano.js';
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
import { hudStats, minimapMarkers, MINIMAP_RADIUS } from './HudData.js';
import {campaignSummary,getCampaign} from '../storage/Campaign.js';
import {nearVillageFrontier} from '../world/Village.js';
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
      'sound-toggle','camera-toggle','camera-controls','minimap','minimap-panel','hud-map-button','hud-info',
      'hud-info-title','hud-info-content','hud-info-close',
      'shop-screen','shop-grid','shop-gold','shop-message','menu-gold',
      'end-gold-earned','end-gold-wallet','run-gold-preview',
      'world-interact','celestial-jump','world-safe-zone','world-farm-seed','world-action-feedback','village-hud-coins','village-hud-fields','village-area-name','interior-exit',
      'world-gold','world-wood','world-stone',
      'base-name','base-status','base-goal','base-production',
      'boss-health','boss-health-name','boss-health-level',
      'boss-health-fill','boss-health-numbers'];
    for(const id of ids)this.el[id]=document.getElementById(id);
    this.classId='guardian';this.game=null;this.lastHud=0;this.lastWeapons='';
    const preview=document.getElementById('hero-preview');
    if(preview)this.heroPreview=new HeroPreview(preview);
    this.currentPanel=null;this.miniExpanded=false;this.shopTrigger=null;
    for(const id of ['level-screen','pause-screen','end-screen','shop-screen']){
      this.el[id].addEventListener('keydown',event=>this.handleDialogKeys(event,this.el[id]));
    }
    this.miniCtx=this.el.minimap.getContext('2d');
    document.querySelectorAll('[data-class]').forEach(btn=>btn.addEventListener('click',()=>{
      this.classId=btn.dataset.class;
      document.querySelectorAll('[data-class]').forEach(el=>{
        const selected=el.dataset.class===this.classId;
        el.classList.toggle('active',selected);
        el.setAttribute('aria-pressed',String(selected));
      });
      this.renderClassReadout();
    }));
    this.renderClassReadout();
  }
  connect(game){
    this.game=game;
    const action=(id,fn)=>document.getElementById(id).addEventListener('click',fn);
    action('start-button',()=>game.start(this.classId));
    action('pause-button',()=>game.togglePause());
    action('camera-toggle',()=>{if(game.toggleView())this.focus(this.el.game);});
    action('resume-button',()=>game.togglePause());
    action('pause-restart',()=>game.start(game.lastClass));
    action('pause-menu',()=>game.backToMenu());
    action('again-button',()=>game.start(game.lastClass));
    action('end-menu',()=>game.backToMenu());
    action('open-shop',()=>this.showShop());
    action('world-interact',()=>game.interact());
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
    action('hud-map-button',()=>{
      this.miniExpanded=!this.miniExpanded;
      this.el['minimap-panel'].classList.toggle('expanded',this.miniExpanded);
      this.el['hud-map-button'].setAttribute('aria-pressed',String(this.miniExpanded));
      this.el['hud-map-button'].title=this.miniExpanded?'Reduzir o minimapa':'Ampliar o minimapa';
      this.renderMinimap(game);
    });
    this.showMenu();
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
  hideScreens(){
    for(const id of ['menu','level-screen','pause-screen','end-screen','shop-screen'])
      this.el[id].hidden=true;
  }
  showMenu(){
    const returning=this.el.menu.hidden;
    this.hideScreens();this.el.hud.hidden=true;this.el.hud.inert=false;this.el.menu.hidden=false;
    this.el['world-interact'].hidden=true;this.el['world-farm-seed'].hidden=true;this.el['world-action-feedback'].hidden=true;
    this.closeInfo();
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
  renderClassReadout(){
    const hero=CLASSES[this.classId]||CLASSES.guardian;
    this.heroPreview?.setForm(this.classId);
    const weapon=WEAPONS[hero.weapon];
    this.el['class-readout'].style.setProperty('--class-accent',hero.color);
    this.el['class-readout-weapon'].textContent=weapon?.name||'Habilidade automática';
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
    this.el['world-interact'].hidden=true;this.el['world-farm-seed'].hidden=true;this.el['world-action-feedback'].hidden=true;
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
    this.el['world-interact'].hidden=true;this.el['world-farm-seed'].hidden=true;this.el['world-action-feedback'].hidden=true;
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
    if(this.currentPanel===type){this.closeInfo(true);return;}
    this.currentPanel=type;this.el['hud-info'].hidden=false;
    document.querySelectorAll('[data-hud-panel]').forEach(btn=>
      btn.setAttribute('aria-expanded',String(btn.dataset.hudPanel===type)));
    this.renderInfo();
    this.focus(this.el['hud-info-close']);
  }
  closeInfo(returnFocus=false){
    const launcher=[...document.querySelectorAll('[data-hud-panel]')]
      .find(button=>button.dataset.hudPanel===this.currentPanel);
    this.currentPanel=null;this.el['hud-info'].hidden=true;
    document.querySelectorAll('[data-hud-panel]').forEach(btn=>
      btn.setAttribute('aria-expanded','false'));
    if(returnFocus)this.focus(launcher);
  }
  renderInfo(){
    if(!this.currentPanel||!this.game)return;
    const type=this.currentPanel,game=this.game;
    const box=this.el['hud-info-content'];box.replaceChildren();
    const add=(tag,text,cls='')=>{
      const el=document.createElement(tag);el.textContent=text;
      if(cls)el.className=cls;
      box.appendChild(el);return el;
    };
    if(type==='skills'){
      this.el['hud-info-title'].textContent='Habilidades automáticas';
      for(const w of game.weapons){
        const def=WEAPONS[w.id],card=document.createElement('div');
        card.className='popover-entry';
        const name=document.createElement('strong');
        name.textContent=def.glyph+' '+def.name+' · Nv. '+w.level;
        const desc=document.createElement('small');
        desc.textContent=def.description+' Ativa automaticamente.';
        card.append(name,desc);box.append(card);
      }
    }else if(type==='records'){
      this.el['hud-info-title'].textContent='Jornada & recordes';
      const best=getProfile();
      add('p','Nesta partida: '+formatTime(game.elapsed)+' · '+game.kills+
        ' inimigos derrotados · nível '+game.player.level);
      add('p','Melhor tempo: '+(best.runs?formatTime(best.bestTime):'—'));
      add('p','Maior número de derrotas: '+(best.bestKills||0));
      add('p','Partidas concluídas: '+(best.runs||0));
      add('p','Recorde de nível: '+(best.bestLevel||1));
      add('p','Ouro guardado: '+best.gold+' · Ouro conquistado: '+best.lifetimeGold);
      add('p','Relíquias desta partida: '+(game.relics||0));
    }else if(type==='help'){
      this.el['hud-info-title'].textContent='Como jogar';
      add('p','WASD ou teclas de seta: movimentar.');
      add('p','Roda do mouse: aproximar ou afastar a câmera 3D.');
      add('p','As armas só atacam automaticamente quando uma criatura agressiva entra em combate. As neutras não atacam nem são alvejadas.');
      add('p','Pegue os cristais de experiência. Ao subir de nível, escolha uma melhoria.');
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
      add('p','Esc ou P: pausar. No minimapa, verde indica criaturas neutras, vermelho indica criaturas agressivas e o losango marca você.');
    }
  }
  renderMinimap(game){
    const ctx=this.miniCtx;if(!ctx)return;
    const canvas=this.el.minimap,w=canvas.width,h=canvas.height;
    const r=MINIMAP_RADIUS,p=game.player;
    ctx.clearRect(0,0,w,h);
    const step=14;
    const tones={sanctuary:'#225548',meadow:'#1e4b3b',grove:'#173b33',
      blight:'#34384c',ruins:'#44473d'};
    // A tiny overview sampled from the same deterministic world as gameplay.
    for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
      const worldX=p.x+(x/w-.5)*2*r;
      const worldY=p.y+(y/h-.5)*2*r;
      const tileX=Math.floor(worldX/96),tileY=Math.floor(worldY/96);
      const kind=game.world.biomeAt(tileX,tileY);
      const ash=game.villageActive&&volcanicDistance(worldX/VOLCANO_UNIT,worldY/VOLCANO_UNIT)<VOLCANO.mantle;
      ctx.fillStyle=ash?'#573f37':tones[kind]||'#1a453b';
      ctx.fillRect(x,y,step+1,step+1);
    }
    ctx.strokeStyle='#b6c98d38';ctx.lineWidth=.75;
    for(let x=0;x<=w;x+=w/4){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=0;y<=h;y+=h/4){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    const markers=minimapMarkers(game,r);
    const toScreen=(m)=>({x:w*(.5+m.x*.5),y:h*(.5+m.y*.5)});
    if(game.villageActive&&!game.interior&&Math.abs(p.x/50-RIVER.axis)<r/50+7){
      const from=Math.max(RIVER.start,(p.y-r)/50),to=Math.min(RIVER.end,(p.y+r)/50),n=Math.ceil((to-from)*1.5);
      if(n>0){
        ctx.beginPath();
        for(const side of [-1,1])for(let i=0;i<=n;i++){
          const z=from+(to-from)*(side<0?i:n-i)/n,x=riverX(z)+side*riverHalfWidth(z,side);
          const q=toScreen({x:(x*50-p.x)/r,y:(z*50-p.y)/r});
          if(i===0&&side<0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);
        }
        ctx.fillStyle='#234b50';ctx.strokeStyle='#5a9090';ctx.lineWidth=.85;
        ctx.closePath();ctx.fill();ctx.stroke();
        for(const [z,width] of [[RIVER.bridgeZ,3],[RIVER.fordZ,1.6]]){
          if(z<from||z>to)continue;
          const x=riverX(z),a=toScreen({x:((x-3.1)*50-p.x)/r,y:(z*50-p.y)/r});
          const b=toScreen({x:((x+3.1)*50-p.x)/r,y:(z*50-p.y)/r});
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
          ctx.strokeStyle='#d1b799';ctx.lineWidth=width;ctx.stroke();
        }
      }
    }
    if(markers.sanctuary){
      const q=toScreen(markers.sanctuary);
      ctx.strokeStyle='#d3b780';ctx.lineWidth=1.2;
      ctx.beginPath();ctx.arc(q.x,q.y,6,0,Math.PI*2);ctx.stroke();
    }
    if(game.villageActive&&!game.interior){
      const climbing=onVolcanicTrail(game,p),goal=climbing?VOLCANO:VOLCANO_ENTRANCE;
      if(volcanicDistance(p.x/VOLCANO_UNIT,p.y/VOLCANO_UNIT)<VOLCANO.mantle+1.5*r/VOLCANO_UNIT){
        ctx.beginPath();
        for(let i=0;i<=48;i++){
          const {x,z}=volcanoTrail(i/48);
          const q=toScreen({x:(x*VOLCANO_UNIT-p.x)/r,y:(z*VOLCANO_UNIT-p.y)/r});
          if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);
        }
        ctx.strokeStyle='#30211d';ctx.lineWidth=3.7;ctx.stroke();
        ctx.strokeStyle='#d1a575';ctx.lineWidth=1.65;ctx.stroke();
      }
      const dx=(goal.x*VOLCANO_UNIT-p.x)/r,dy=(goal.z*VOLCANO_UNIT-p.y)/r,k=Math.max(1,Math.abs(dx)/.82,Math.abs(dy)/.82);
      const q=toScreen({x:dx/k,y:dy/k});
      if(Math.hypot(dx,dy)>.15){
        ctx.fillStyle='#ffb679';ctx.beginPath();ctx.moveTo(q.x,q.y-5.5);ctx.lineTo(q.x+4.4,q.y);
        ctx.lineTo(q.x,q.y+5.5);ctx.lineTo(q.x-4.4,q.y);ctx.closePath();ctx.fill();
      }
    }
    if(game.villageActive&&!game.interior){
      for(const hazard of [...TRAIL_WATERS,...TRAIL_PITS]){
        const x=(hazard.x*50-p.x)/r,y=(hazard.z*50-p.y)/r;
        if(Math.hypot(x,y)>.98)continue;
        const q=toScreen({x,y}),pool=hazard.kind==='pool';
        ctx.beginPath();ctx.ellipse(q.x,q.y,Math.max(1,hazard.rx*25*w/r),Math.max(1,hazard.rz*25*h/r),hazard.angle,0,Math.PI*2);
        ctx.fillStyle=pool?'#61b4a6aa':'#1c2023';ctx.strokeStyle=pool?'#92d4c2':'#bb8a68';ctx.lineWidth=1;
        ctx.fill();ctx.stroke();
      }
    }
    if(game.villageActive&&!game.interior)for(const site of Object.values(VALLEY_SITES)){
      const x=(site.x-p.x)/r,y=(site.y-p.y)/r;
      if(Math.hypot(x,y)>1)continue;
      const q=toScreen({x,y});ctx.fillStyle='#ffe0ae';ctx.strokeStyle='#594328';ctx.lineWidth=1;
      ctx.fillRect(q.x-2.7,q.y-2.7,5.4,5.4);ctx.strokeRect(q.x-2.7,q.y-2.7,5.4,5.4);
    }
    for(const m of markers.drops){
      const q=toScreen(m);
      ctx.fillStyle=m.relic?'#ffe09a':m.heal?'#9bf0b0':'#d2d697';
      const size=m.relic?4.1:2.4;
      ctx.fillRect(q.x-size/2,q.y-size/2,size,size);
    }
    for(const m of markers.enemies){
      const q=toScreen(m);
      ctx.fillStyle=m.neutral?'#a5d9a0':m.boss?'#ffe0a2':m.miniBoss?'#85e2d9':'#ef777a';
      ctx.beginPath();ctx.arc(q.x,q.y,m.boss?4.1:m.miniBoss?3.2:2,0,Math.PI*2);ctx.fill();
      if(m.boss){ctx.strokeStyle='#ffcc87';ctx.stroke();}
    }
    ctx.save();ctx.translate(w/2,h/2);
    ctx.fillStyle='#ffe1a0';ctx.strokeStyle='#2a2922';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(6,6);ctx.lineTo(0,3);
    ctx.lineTo(-6,6);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
  }
  update(game,force=false){
    const now=performance.now();
    if(!force&&now-this.lastHud<110)return;
    this.lastHud=now;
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
    this.el['world-interact'].hidden=!game.interactionHint||game.state!=='playing'||game.paused||game.nearbyInteraction?.kind==='project';
    if(game.interactionHint)this.el['world-interact'].textContent=game.interactionHint;
    const feedback=this.el['world-action-feedback'];
    const notice=game.state==='playing'&&!game.paused&&game.interactionMessageTime>0?game.interactionMessage:'';
    feedback.hidden=!notice;
    if(feedback.textContent!==notice)feedback.textContent=notice;
    this.el['world-farm-seed'].hidden=this.el['world-interact'].hidden||game.nearbyInteraction?.farmAction!=='plant';
    if(!this.el['world-farm-seed'].hidden){
      const crop=game.farm.crops.find(c=>c.id===game.farmSeed);
      this.el['world-farm-seed'].textContent='Q · Trocar semente · '+(crop?.label??'');
    }
    this.el['world-safe-zone'].hidden=Boolean(game.interior)||game.state!=='playing'||game.paused||!insideFortress(game,game.player);
    const first=game.viewMode===FIRST;
    const camera=this.el['camera-toggle'];
    this.el.hud.dataset.camera=first?'first':'overhead';
    camera.setAttribute('aria-pressed',String(first));
    camera.setAttribute('aria-label',first?'Trocar para vista de cima (V)':'Usar primeira pessoa (V)');
    camera.title=camera.getAttribute('aria-label');
    this.el['camera-controls'].hidden=!first||game.paused||game.safeZoneOpen||(game.interior?game.interior.time>game.interior.hintUntil:game.worldTime>game.cameraHintUntil);
    const room=game.interior;
    const celestial=room?.id===CELESTIAL_ID,planet=isPlanet(room?.id);
    const jump=this.el['celestial-jump'];
    jump.hidden=!celestial||game.state!=='playing'||game.paused||game.safeZoneOpen;
    this.el.hud.dataset.celestial=String(celestial||planet);
    this.el.hud.dataset.interior=room?'true':'false';
    this.el['interior-exit'].hidden=!room||room.id===SEWER_ID||celestial||planet||isValleyRoom(room.id)||Boolean(room.parentRoom)||game.paused||game.safeZoneOpen;
    this.el['village-area-name'].textContent=room?(celestial?CELESTIAL_NAME:planet?PLANETS[room.id].name:DOORS[room.id]?.name??CAVE_NAMES[room.id]??VALLEY_NAMES[room.id]):game.villageActive&&game.player.y>350&&inFarmland(game.player.x,game.player.y)?'Fazenda':valleyArea(game.player)??'Santuário';
    const village=Boolean(room)||nearVillageFrontier(game,game.player);
    this.el.hud.dataset.village=String(village);
    if(village&&game.farm){
      this.el['village-hud-coins'].textContent=game.farm.coins.toLocaleString('pt-BR');
      this.el['village-hud-fields'].textContent=String(game.farm.plots.filter(p=>p.ready).length);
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
    const mainBoss=!room&&game.enemies.find(e=>e.boss&&e.hp>0&&(!e.territory||e.territory.state==='chase'));
    this.el['boss-health'].hidden=!mainBoss;
    if(mainBoss){
      const hp=Math.max(0,Math.ceil(mainBoss.hp));
      const max=Math.max(1,mainBoss.maxHp);
      this.el['boss-health-name'].textContent=mainBoss.name||'Guardião da Névoa';
      this.el['boss-health-level'].textContent='Nv. '+(mainBoss.milestoneLevel||10);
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
      chip.title=w.name+' · nível '+w.level+' · ativação automática';
      chip.setAttribute('aria-label',chip.title);
    });
    this.renderMinimap(game);
    if(this.currentPanel==='records'&&force)this.renderInfo();
  }
}
