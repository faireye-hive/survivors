import {CITY_ID} from './world/SantuarioCity.js';
import {mountActionDock} from './ui/ActionDock.js';
import {createKitchenPanel} from './ui/KitchenPanel.js';
import {createFieldKit} from './ui/FieldKit.js';
import {createTownMarket} from './ui/TownMarket.js';
import { Game } from './engine/Game.js';
import { Interface } from './ui/Interface.js';
import { createSafeZone } from './ui/SafeZone.js';
import { insideFortress } from './world/FortressBounds.js';
import { getFarm } from './storage/Farm.js';
import { getCampaign } from './storage/Campaign.js';

const canvas=document.getElementById('game');
let ui,game,ready=false;
try{
  ui=new Interface();
  game=new Game(canvas,ui);
  ui.connect(game);
  ready=true;
  if(import.meta.env?.DEV)window.__ETER_DEV__={game,ui};
}catch(error){
  if(game)game.destroy();else ui?.heroPreview?.destroy();
  console.error(error);
  const screen=document.createElement('section');screen.className='screen overlay-screen';
  screen.setAttribute('aria-labelledby','webgl-fallback-title');
  const card=document.createElement('div');card.className='overlay-card panel';
  const title=document.createElement('h2');title.id='webgl-fallback-title';title.textContent='A expedição precisa de WebGL2';
  const description=document.createElement('p');description.textContent='Você ainda pode cultivar e negociar na Zona Segura. Para jogar a expedição, ative a aceleração de hardware e use um navegador com WebGL2.';
  const farm=document.createElement('button');farm.type='button';farm.id='open-safe-zone';
  farm.className='primary-button';farm.textContent='Abrir Zona Segura';farm.setAttribute('aria-haspopup','dialog');
  card.append(title,description,farm);screen.append(card);document.getElementById('app').replaceChildren(screen);
}

const resumeFromSafeZone=()=>{
  if(ui?.heroPreview)ui.heroPreview.suspended=false;
  if(!ready||!game.safeZoneOpen)return;
  game.campaign=getCampaign(); // avoid saving an old campaign over recent farm actions
  game.farm=getFarm();game.updateInteractionTarget();
  game.input.reset();
  game.lastTick=performance.now();
  game.safeZoneOpen=false;game.syncLook();
};
const safeZone=createSafeZone({allowRemoteClearing:!ready,onClose:resumeFromSafeZone,onExpedition:ready?()=>{
  const inRun=game.safeZoneOpen;
  resumeFromSafeZone();
  if(inRun){game.canvas.focus();return;}
  document.getElementById('start-button').focus();
}:undefined});
document.getElementById('open-safe-zone').addEventListener('click',event=>{
  if(ready&&ui.heroPreview)ui.heroPreview.suspended=true;
  try{safeZone.open(event.currentTarget);}catch(error){resumeFromSafeZone();throw error;}
});
if(ready){
  ui.updateCombatDock=mountActionDock(game,document.getElementById('combat-dock'));
  ui.disposeFieldKit=createFieldKit(game,document.getElementById('field-kit-button'));
  ui.openTownMarket=createTownMarket(game).open;
  ui.openKitchen=createKitchenPanel(game).open;
  const worldButton=document.getElementById('world-safe-zone');
  ui.openVillagePanel=(trigger=worldButton)=>{
    if(game.state!=='playing'||game.paused||game.safeZoneOpen||game.eagleFlight||!(game.interior?.id===CITY_ID&&game.nearbyInteraction?.kind==='farm-panel')&&!insideFortress(game,game.player))return;
    game.safeZoneOpen=true;game.input.reset();game.syncLook();
    try{safeZone.open(trigger);}catch(error){resumeFromSafeZone();throw error;}
  };
  worldButton.addEventListener('click',()=>ui.openVillagePanel());
}
