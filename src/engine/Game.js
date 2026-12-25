import {cityFerryTarget} from '../world/CityFerry.js';
import {roadDiscoveryTarget,visitRoadDiscovery} from '../world/CityRoadDiscoveries.js';
import {NORTH_VOLCANO_ID,northVolcanoCityTarget,northVolcanoRoom,northVolcanoExitNear,northVolcanoBeaconNear,northVolcanoGaze,moveInNorthVolcano} from '../world/NorthVolcano.js';
import {NORTH_VOLCANO_PASS} from '../world/NorthVolcanoRoad.js';
import {CELLAR_ID,cellarSession,nearCellarExit,moveInCellar,cityCellarTarget} from '../world/CityHousing.js';
import {AMBER_MINE_LORE} from '../world/AmberMine.js';
import {cityDaoTargets} from '../world/CityDaoAccess.js';
import {cityMeteorTrigger} from '../world/CityMeteor.js';
import {cityAdventureTarget,cityAdventureReturnSite,positionAtCityAdventureExit} from '../world/CityAdventureAccess.js';
import {avoidSpiderCore} from '../world/SpiderBoss.js';
import {stepGuard,dodgeVector,cancelDodge} from '../systems/AdventureDefense.js';
import {CITY_RELICS,relicStatus,cityRelicTarget,visitCityRelic,visitCityRelicArchive} from '../world/CityRelics.js';
import {WHISPER_ID,WHISPER_START,nearWhisperLink,nearWhisperExit,whisperTarget,whisperAction,whisperState,moveInWhisper,stepWhisper} from '../world/WhisperDungeon.js';
import {citySupplyTarget,visitCitySupply} from '../world/CitySupply.js';
import {cityTrailTarget,visitCityTrail} from '../world/CityTrailWorks.js';
import {CITY_ID,CITY_ENTRY,CITY_SEWER,cityLotAt,cityGround,cityRoom,nearCityReturn,nearCitySewer,nearCityStoryWell,moveInCity,stepCityPeople,cityPresence,cityInteraction,cityNearResident} from '../world/SantuarioCity.js';
import {visitGuild} from '../world/Guild.js';
import {loadCityArt,loadedCityArt} from '../render/three/SantuarioCityScene.js';
import {RAIN_DEVICES,rainTarget,commitRain} from '../world/RainArchive.js';
import {loadDragonArt,loadedDragonArt} from '../render/three/assets/aerie/Delivery.js';
import {AERIE_ID,observationNear,updateNestGuard} from '../world/DragonAerie.js';
import {flightMemory,roostTarget,eagleAction,tickFlight,flightHint,walkPastRoost} from '../world/SunsetFlight.js';
import {frontierPortal} from '../world/FrontierPortal.js';
import {bondAction,befriendBat,giveBatSpace,stepFamiliar,releaseBond} from '../world/RangerBond.js';
import {KITCHEN,nearKitchen} from '../world/CommunityKitchen.js';
import {ADVENTURE_REWARDS,applyAdventureSkills} from '../data/adventureSkills.js';
import {getAdventureStatus,learnAdventureSkill} from '../storage/AdventureRpg.js';
import {createOrcLife,stepOrcLife} from '../world/OrcLife.js';
import {createTownLife,updateTownLife,findTownResident,saveTownWallet} from '../world/TownLife.js';
import {storyState,storyEvent,storyWellPrompt,STORY_WELL,nearStoryWell,endings,storyHint} from '../world/MainStory.js';
import {completeStop,contractStop,registerContractEvent} from '../world/ContractActions.js';
import {noteQuestEvent} from '../world/Quests.js';
import {moveAtOrcVillage,ORC_ANCHORS,ORC_UNIT} from '../world/OrcVillage.js';
import {SPECIES,fieldPose,fieldTarget,loadFieldNotes,observeFieldFauna} from '../world/FieldFauna.js';
import {createCityFauna,stepCityFauna,cityFaunaTarget,loadCityFaunaNotes,observeCityFauna} from '../world/CityFauna.js';
import {wildlifeActivityLabel} from '../world/WildlifeLife.js';
import {DAO_PANELS,DAO_RUINS,daoReadTarget} from '../world/DaoRuins.js';
import {METEOR,crossesMeteor,knowsMeteor,rememberMeteor} from '../world/Meteor.js';
import {bellTarget,useBell} from '../world/CinderBell.js';
import {CINDER_ID,CINDER_START,CINDER_CHECKPOINT,CINDER_FALL_SECONDS,cinderPointNear,moveInCinder} from '../world/Cinder.js';
import {EXPLORATION_SITES,EXPLORATION_BY_ID,TRAP,explorationNear,loadDiscoveries,recordDiscovery,moveAtExplorationWall,tunnelExitSite} from '../world/Exploration.js';
import {beginCaveCombat,caveTarget,collectCaveRelic,stepCaveCombat} from '../world/CaveCombat.js';
import {EXPLORATION_ROOMS,hasExplorationRoom,explorationRoomSpawn,explorationExitNear,moveInExplorationRoom} from '../world/ExplorationRooms.js';
import {ADVENTURE} from '../data/territories.js';
import {POTTER_HOME_ID} from '../world/PotteryQuarter.js';
import {potteryTargets,usePottery} from '../world/PotteryService.js';
import {VALLEY_SITES,RUIN_EXIT,RUIN_START,isValleyRoom,nearValleyPoint,valleyTarget,applyValleyAction,loadValley,saveValley,moveInRuin,moveAtValleySurface,occupiesValleyScenery} from '../world/Valley.js';
import { CLASSES } from '../data/classes.js';
import { Input } from '../core/Input.js';
import {cameraPreference,rememberCamera,rotateGaze,cameraRelativeMove,facingScore,FIRST,OVERHEAD,DEFAULT_GAZE} from '../core/CameraView.js';
import { World } from '../world/World.js';
import { Renderer3D } from '../render/three/Renderer3D.js';
import { AudioEngine } from '../audio/Audio.js';
import { updateEnemies } from '../systems/Enemies.js';
import { readAttackMode } from '../data/combatArts.js';
import { updateCombat,useCombatAction,canUseCombatActions } from '../systems/Combat.js';
import { updateProgression, applyChoice, xpForLevel } from '../systems/Progression.js';
import { getProfile,recordRun } from '../storage/Profile.js';
import {permanentBonuses} from '../data/metaUpgrades.js';
import {REGIONS,getCampaign,gatherMaterials,startConstruction,depositConstruction,advanceConstructions,hireWorker,advanceRegion,collectIdleProduction,raidFortress,repairFortress,SITE_DEFS,SITE_POSITIONS,WORKERS,WORKER_Y} from '../storage/Campaign.js';

import {nearbyOrchardTargets} from '../world/Orchard.js';
import {getFarm,farmAction} from '../storage/Farm.js';
import {FERRY,SEA_ID,newSeaRoom,seaTarget,seaAction,tickSea} from '../world/Archipelago.js';
import {CAVE_ID,ABANDONED_ID,CAVE_LINKS,nearCaveLink} from '../world/Cave.js';
import {SEWER_ID,SEWER_DOOR,SEWER_CAVE_LINK,sewerExitNear,nearSewerCave} from '../world/Sewer.js';
import {DOORS,roomSession,nearRoomExit,moveInRoom,moveAtFacades} from '../world/Interiors.js';
import {applyEquipment} from '../data/equipment.js';
import {roomObstacles} from '../render/three/InteriorScenes.js';
import {insideFortress} from '../world/FortressBounds.js';
import {EXPEDITIONS,readExpeditions,saveExpedition,inspectPlanet,planetSiteNear,advanceRift} from '../world/PlanetExpeditions.js';
import {PLANETS} from '../world/CelestialRoutes.js';
import {CELESTIAL_ID,celestialStart,celestialGateNear,nearVolcanoReturn,isPlanet,planetStart,nearPlanetReturn,moveOnPlanet,stepCelestial} from '../world/Celestial.js';
import {VOLCANO,VOLCANO_UNIT,moveOnVolcano,onVolcanicTrail} from '../world/Volcano.js';
import {VILLAGE_PLOTS,VILLAGE_SITES,VILLAGE_MARKET,moveAtVillageWall,nearVillageFrontier} from '../world/Village.js';

import {readCalendar,writeCalendar,valleyElapsed} from '../world/ValleyClock.js';

export class Game {
  static DURATION=Infinity;
  constructor(canvas,ui){
    this.canvas=canvas;
    this.ui=ui;this.renderer=new Renderer3D(canvas);this.audio=new AudioEngine();
    this.width=1;this.height=1;this.dpr=1;
    this.state='menu';this.paused=false;this.pauseReason=null;this.lastClass='guardian';
    this.input=new Input(canvas,()=>this.togglePause());
    this.viewMode=cameraPreference();
    this.input.setLookCallback?.((dx,dy)=>this.turnView(dx,dy));
    this.frame=this.frame.bind(this);
    this.resize=()=>this.resizeCanvas();
    this.visibility=()=>{if(document.hidden&&this.state==='playing'&&!this.paused)this.togglePause();};
    this.flushCalendar=()=>{if(this.state==='playing')writeCalendar(this.town?.economy);};
    window.addEventListener('pagehide',this.flushCalendar);
    window.addEventListener('resize',this.resize);
    document.addEventListener('visibilitychange',this.visibility);
    this.resizeCanvas();this.raf=0;this.lastTick=0;
    this.reset('guardian');this.render();
  }
  reset(classId){
    this.eagleFlight=null;this.eagleJournal=flightMemory();
    const hero=CLASSES[classId]||CLASSES.guardian;
    this.lastClass=hero.id;this.world=new World(173);
    this.mode=ADVENTURE;this.defeatedTerritories=new Set();this.territoryRespawns=new Map();
    collectIdleProduction();
    const bonuses=permanentBonuses(getProfile());
    const hp=hero.hp+bonuses.maxHp;
    this.campaign=getCampaign();
    this.villageActive=true;this.farm=getFarm();this.farmTimer=0;this.farmSeed='wheat';
    this.fieldNotes=loadFieldNotes();this.cityFaunaNotes=loadCityFaunaNotes();
    this.valley=loadValley();this.expeditions=readExpeditions();
    this.bondSpace=null;this.familiarPosition=null;this.town=createTownLife(readCalendar());this.cityFauna=createCityFauna(this.town.economy);this.orcLife=createOrcLife();this.calendarSavedTick=this.town.economy.tick;
    this.patrolTimer=undefined;this.worldTime=0;this.gaze={...DEFAULT_GAZE};this.cameraHintUntil=10;
    this.player={x:15,y:100,vx:0,vy:0,radius:16,hp,maxHp:hp,
      speed:hero.speed*bonuses.speed,armor:hero.armor+bonuses.armor,
      might:hero.might*bonuses.might,magnet:74+bonuses.magnet,
      experienceGain:bonuses.experience,
      xp:0,nextXp:xpForLevel(1),level:1,classId:hero.id,facing:0,inv:0,attackPose:0};
    applyAdventureSkills(this.player,getAdventureStatus());
    this.frameDt=0;this.elapsed=0;this.kills=0;this.spawnTimer=.7;this.lastPickupSound=-10;
    this.attackMode=readAttackMode();this.artCooldown=0;
    this.levelMilestones=new Set();this.enemyShots=[];this.bonusGold=0;
    this.enemies=[];this.drops=[];this.projectiles=[];this.effects=[];this.particles=[];this.floatTexts=[];
    this.resourceNodes=[];this.resourceSpawnTimer=3;
    this.hazards=[];this.encountersSeen=new Set();this.discoveries=loadDiscoveries();this.explorationTrap=false;this.eventBanner=null;this.relics=0;
    this.goldEarned=0;this.towerTimer=0;this.raidTimer=55;this.campaignSync=0;this.productionTimer=15;
    this.interactionHint=null;this.nearbyInteraction=null;this.interactionMessage='';this.interactionMessageTime=0;this.constructionDepositTimer=0;
    this.upgrades={};this.weapons=[{id:hero.weapon,level:1,cooldown:.2}];
    applyEquipment(this.player,null,this.town.wallet.equipment,{},this.town.wallet.gearRanks);
    this.currentChoices=null;this.safeZoneOpen=false;this.interior=null;this.beaconLatched=false;this.meteorKnown=knowsMeteor();this.paused=false;this.pauseReason=null;this.input.reset();
  }
  getRpgStatus(){return getAdventureStatus();}
  learnRpgSkill(id){
    if(!learnAdventureSkill(id))return false;
    if(this.player)applyAdventureSkills(this.player,this.getRpgStatus());
    return true;
  }
  resizeCanvas(){
    const rect=this.canvas.getBoundingClientRect();
    this.width=Math.max(1,rect.width);this.height=Math.max(1,rect.height);
    this.dpr=Math.min(window.devicePixelRatio||1,2);
    this.renderer.resize(this.width,this.height,this.dpr);
  }
  async start(classId=this.lastClass,{legacy=false}={}){
    if(this.startRequest)return false;
    // Unlock while still inside the user gesture; wait for the city before
    // resetting the expedition or enabling movement. No invisible fallback.
    this.audio.unlock();
    if(!legacy&&!loadedCityArt()){
      const request={classId};this.startRequest=request;this.ui.showStartLoading?.('loading',classId);
      try{await loadCityArt();}
      catch(error){
        if(this.startRequest===request){this.startRequest=null;this.ui.showStartLoading?.('error',classId);}
        return false;
      }
      if(this.startRequest!==request)return false;
      this.startRequest=null;this.ui.showStartLoading?.(null);
    }
    this.flushCalendar?.();cancelAnimationFrame(this.raf);this.reset(classId);
    if(!legacy){
      this.interior=cityRoom(this.gaze,{home:true});this.interior.fauna=this.cityFauna;
      stepCityPeople(this.interior,this.town,0);this.gaze={yaw:0,pitch:-.04};
      this.interactionMessage='Você chegou ao Novo Santuário. O portão sul leva ao Vale antigo.';this.interactionMessageTime=9;
    }
    this.state='playing';this.syncLook();this.updateInteractionTarget();this.ui.showPlaying();
    this.lastTick=performance.now();this.raf=requestAnimationFrame(this.frame);
    return true;
  }
  cancelStart(){this.startRequest=null;this.ui.showStartLoading?.(null);}

  backToMenu(){
    this.cancelStart();this.flushCalendar?.();cancelAnimationFrame(this.raf);this.raf=0;this.eagleFlight=null;this.state='menu';this.paused=false;this.interior=null;
    this.input.reset();this.syncLook();this.ui.showMenu();this.render();
  }
  togglePause(){
    if(this.startRequest||this.state!=='playing'||this.pauseReason==='level'||this.safeZoneOpen)return;
    this.paused=!this.paused;if(this.paused)this.flushCalendar?.();this.pauseReason=this.paused?'manual':null;
    this.input.reset();this.syncLook();this.ui.showPause(this.paused);
    this.lastTick=performance.now();
  }
  selectUpgrade(id){
    if(this.state!=='playing'||this.pauseReason!=='level')return;
    if(!this.currentChoices?.some(c=>c.id===id))return;
    if(!applyChoice(this,id))return;
    this.paused=false;this.pauseReason=null;this.currentChoices=null;
    this.syncLook();this.ui.showPlaying();this.lastTick=performance.now();
  }
  finish(won){
    if(this.state!=='playing')return;
    this.flushCalendar?.();this.state=won?'won':'lost';this.paused=true;this.input?.setLookEnabled?.(false);
    const profile=recordRun(this.elapsed,this.kills,{
      level:this.player.level,won,bonusGold:this.bonusGold||0
    });
    this.goldEarned=profile.lastGold;
    this.goldWallet=profile.gold;
    this.audio.play(won?'level':'death');
    this.ui.showEnd(this,won);
    cancelAnimationFrame(this.raf);this.raf=0;
  }
  addText(text,x,y,color){
    this.floatTexts.push({text,x,y,color,life:.78,duration:.78});
    if(this.floatTexts.length>75)this.floatTexts.shift();
  }
  burst(x,y,color,count){
    for(let i=0;i<count&&this.particles.length<240;i++){
      const a=Math.random()*Math.PI*2,s=45+Math.random()*140;
      this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,radius:1.5+Math.random()*3,
        color,life:.3+Math.random()*.3,duration:.6});
    }
  }
  syncLook(){
    this.input?.setLookEnabled?.(this.viewMode===FIRST&&this.state==='playing'&&!this.paused&&!this.safeZoneOpen&&!(this.interior?.id===CITY_ID&&this.ui?.currentPanel==='records'));
  }
  turnView(dx,dy){
    if(this.viewMode!==FIRST||this.state!=='playing'||this.paused||this.safeZoneOpen||this.interior?.id===CITY_ID&&this.ui?.currentPanel==='records')return;
    this.gaze=rotateGaze(this.gaze,dx,dy);
    if(this.eagleFlight?.phase==='cruise'){
      const yaw=Math.PI-this.gaze.yaw;
      this.eagleFlight.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    }
  }
  toggleView(){
    if(this.state!=='playing'||this.paused||this.safeZoneOpen)return false;
    this.viewMode=this.viewMode===FIRST?OVERHEAD:FIRST;
    rememberCamera(this.viewMode);
    this.input.reset();this.syncLook();
    this.cameraHintUntil=this.worldTime+8;
    if(this.interior)this.interior.hintUntil=this.interior.time+8;
    this.updateInteractionTarget();this.ui.update(this,true);
    return true;
  }
  enterCityFerry(){
    const city=this.interior;
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||!cityFerryTarget(city,cityGround))return false;
    city.actor.vx=city.actor.vy=0;
    const r=newSeaRoom();r.outsideGaze={...this.gaze};r.cityFerryReturn=city;
    this.interior=r;this.afterValleyTransition();
    this.explorationNotice('Porto da Vigia. A barca trouxe você rio abaixo. O barco do arquipélago aguarda no cais; a placa do porto leva de volta ao Novo Santuário.',10);
    this.ui.update(this,true);return true;
  }
  enterNorthVolcano(){
    const city=this.interior;
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||!northVolcanoCityTarget(city))return false;
    this.interior=northVolcanoRoom(city,this.gaze);
    this.afterValleyTransition();this.gaze=northVolcanoGaze();this.syncLook();this.updateRoomTarget();
    this.explorationNotice('Serra de Brasa · siga a estrada até o feixe no cume.',9);this.ui.update(this,true);
    return true;
  }
  enterCelestial(){
    const mountain=this.interior?.id===NORTH_VOLCANO_ID?this.interior:null;
    this.interior={id:CELESTIAL_ID,actor:celestialStart(),time:0,hintUntil:8,
      outsideGaze:{...this.gaze},jumpQueued:false,...(mountain?{mountain}: {})};
    if(mountain)mountain.beaconLatched=true;else this.beaconLatched=true;
    const memory=this.recordStory('temple');if(memory){this.interactionMessage=memory;this.interactionMessageTime=15;}
    this.gaze={yaw:0,pitch:-.025};
    this.input.reset();this.syncLook();this.audio.play('level');
    this.updateRoomTarget();this.ui.closeInfo?.();this.ui.update(this,true);
  }
  enterPlanet(id){
    const room=this.interior;
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||room?.id!==CELESTIAL_ID||!isPlanet(id)||
      celestialGateNear(room.actor)!==id)return false;
    this.interior={id,actor:planetStart(),time:0,hintUntil:8,homeGaze:room.outsideGaze,...(room.mountain?{mountain:room.mountain}:{})};
    this.interactionMessage=EXPEDITIONS[id].title+' · '+EXPEDITIONS[id].guide;
    this.interactionMessageTime=12;
    this.gaze={yaw:0,pitch:-.025};
    this.input.reset();this.syncLook();this.audio.play('level');this.updateRoomTarget();this.ui.update(this,true);
    return true;
  }
  queueCelestialJump(){
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||this.interior?.id!==CELESTIAL_ID)return false;
    this.interior.jumpQueued=true;
    return true;
  }
  openValleyRoom(id,point=RUIN_START,cityReturn=null){
    this.interior={id,actor:{x:point.x,y:point.y,vx:0,vy:0,facing:-Math.PI/2},time:0,hintUntil:8,...(cityReturn?{cityAdventureReturn:cityReturn}:{})};
    this.afterValleyTransition();
    if(this.valley?.[id])return this.missionEvent('valley:'+id);
    return '';
  }
  afterValleyTransition(){
    cancelDodge(this.player);
    if(this.player?.attackPose>0)this.player.attackPose=0;
    this.interactionMessage='';this.interactionMessageTime=0;
    this.gaze={yaw:0,pitch:-.035};this.input.reset();this.syncLook();
    this.ui.closeInfo?.();this.updateInteractionTarget();this.ui.update(this,true);
  }
  enterValley(id){
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||this.interior||!this.villageActive||
      !isValleyRoom(id)||!nearValleyPoint(this.player,VALLEY_SITES[id]))return false;
    this.openValleyRoom(id);return true;
  }
  valleyInteraction(target){
    const active=this.interior;
    const here=active&&valleyTarget(active.id,active.actor,this.valley);
    if(!here||here.kind!==target.kind||here.id!==target.id||this.state!=='playing'||this.paused||this.safeZoneOpen)return false;
    if(here.kind==='valley-exit'){
      const door=VALLEY_SITES[active.id];
      if(!nearValleyPoint(active.actor,RUIN_EXIT))return false;
      // A connected dungeon exits at its own surface entrance, not wherever
      // the traveller entered the underground network.
      if(active.cityAdventureReturn)return this.restoreCityAdventure(active,cityAdventureReturnSite(active.id,'entry',active.id));
      this.player.x=door.x;this.player.y=door.y+42;
      this.player.vx=this.player.vy=0;this.interior=null;
      this.farm=getFarm();this.farmTimer=.8;this.campaign=getCampaign();
      this.afterValleyTransition();return true;
    }
    if(here.kind==='valley-action'){
      const notice=applyValleyAction(this.valley,here.id);
      if(!notice)return false;
      saveValley(this.valley);
      const event=this.valley[active.id]&&isValleyRoom(active.id)?this.missionEvent('valley:'+active.id):'';
      this.interactionMessage=notice+event;this.interactionMessageTime=6.5;
      if(this.valley[here.id])this.audio.play('level');
      this.updateRoomTarget();this.ui.update(this,true);return true;
    }
    // Preserve the starting surface across links chained through the cave,
    // abandoned house or city sewer. A room reached from the old Vale
    // continues to use the original exits.
    let cityReturn=active.cityAdventureReturn??null,ancestor=active;
    for(let depth=0;!cityReturn&&ancestor&&depth<5;depth++,ancestor=ancestor.parentRoom){
      if(ancestor.cityReturn?.id===CITY_ID)cityReturn={city:ancestor.cityReturn,originId:here.id};
    }
    if(isValleyRoom(here.to)){this.openValleyRoom(here.to,here.point,cityReturn);return true;}
    // A shortcut opens into the existing room graph. Build a fresh path to the
    // sewer so old exits still lead where their signs say, regardless of entry.
    const sewer=roomSession(SEWER_ID,this.gaze);
    Object.assign(sewer.actor,{x:SEWER_CAVE_LINK.x,y:SEWER_CAVE_LINK.y});
    sewer.valleyEntry=true;
    if(cityReturn){sewer.cityReturn=cityReturn.city;sewer.cityAdventureReturn=cityReturn;}
    const cave=roomSession(CAVE_ID,this.gaze);
    cave.parentRoom=sewer;if(cityReturn)cave.cityAdventureReturn=cityReturn;
    const room=here.to===CAVE_ID?cave:roomSession(ABANDONED_ID,this.gaze,roomObstacles(ABANDONED_ID));
    if(here.to===ABANDONED_ID){
      Object.assign(cave.actor,{x:CAVE_LINKS.house.x,y:CAVE_LINKS.house.y});
      room.parentRoom=cave;
    }
    if(cityReturn)room.cityAdventureReturn=cityReturn;
    Object.assign(room.actor,{x:here.point.x,y:here.point.y});room.hintUntil=8;
    this.interior=room;this.afterValleyTransition();return true;
  }
  enterSantuarioCity(){
    const near=()=>this.state==='playing'&&!this.paused&&!this.safeZoneOpen&&!this.interior&&this.villageActive&&Math.hypot(this.player.x-CITY_ENTRY.x,this.player.y-CITY_ENTRY.y)<=CITY_ENTRY.range;
    if(!near())return false;
    if(!loadedCityArt()){
      if(this.cityLoadingFor===this.player)return true;
      const traveler=this.player;this.cityLoadingFor=traveler;
      this.explorationNotice('Carregando o novo Santuário…',12);
      loadCityArt().then(()=>{if(this.cityLoadingFor===traveler)this.cityLoadingFor=null;if(this.player===traveler&&near())this.enterSantuarioCity();},()=>{
        if(this.cityLoadingFor===traveler)this.cityLoadingFor=null;if(this.player===traveler&&near())this.explorationNotice('Não foi possível carregar a cidade. Aperte E para tentar novamente.');
      });return true;
    }
    this.interior=cityRoom(this.gaze);this.interior.fauna=this.cityFauna;stepCityPeople(this.interior,this.town,0);
    this.interactionMessage="Bem-vindo ao Novo Santuário";this.interactionMessageTime=3;
    this.gaze={yaw:0,pitch:-.04};this.input.reset();this.syncLook();this.updateRoomTarget();this.ui.update(this,true);return true;
  }
  enterCityCellar(id){
    const city=this.interior, lot=city?.id===CITY_ID?cityLotAt(city.actor.x/50,city.actor.y/50):null;
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||!cityCellarTarget(city,lot,id))return false;
    city.actor.vx=city.actor.vy=0;
    this.interior=cellarSession(city,lot,this.gaze);
    this.gaze={yaw:0,pitch:-.16};this.input.reset();this.syncLook();this.updateRoomTarget();this.ui.update(this,true);return true;
  }
  enterCitySewer(){
    const city=this.interior;
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||city?.id!==CITY_ID||!nearCitySewer(city.actor))return false;
    city.actor.vx=city.actor.vy=0;
    const sewer=roomSession(SEWER_ID,this.gaze,roomObstacles(SEWER_ID));
    sewer.cityReturn=city;sewer.hintUntil=8;
    this.interior=sewer;this.gaze={yaw:0,pitch:-.06};
    this.input.reset();this.syncLook();this.updateRoomTarget();this.ui.update(this,true);return true;
  }
  nearbyTownResident(id){
    if(this.interior?.id===CITY_ID)return cityNearResident(this.interior,id);
    return this.interior?null:findTownResident(this.town,id,this.player);
  }
  enterRoom(id){
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||this.interior||!Object.hasOwn(DOORS,id))return false;
    const door=DOORS[id];
    if((id===POTTER_HOME_ID||id===SEWER_ID)&&!this.villageActive)return false;
    if(Math.hypot(this.player.x-door.x,this.player.y-door.y)>door.range)return false;
    this.interior=roomSession(id,this.gaze,roomObstacles(id));
    this.interior.hintUntil=8;
    this.gaze={yaw:0,pitch:-.06};
    this.input.reset();this.syncLook();
    this.updateRoomTarget();
    this.ui.closeInfo?.();this.ui.update(this,true);
    return true;
  }
  enterWhisper(){
    const parent=this.interior;
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||parent?.id!==SEWER_ID||!nearWhisperLink(parent.actor))return false;
    parent.actor.vx=parent.actor.vy=0;
    this.interior={id:WHISPER_ID,actor:{...WHISPER_START,vx:0,vy:0,facing:-Math.PI/2},time:0,hintUntil:8,parentRoom:parent,outsideGaze:{...this.gaze},whisperAlert:0,whisperCreature:null};
    this.gaze={yaw:0,pitch:-.06};this.input.reset();this.syncLook();
    this.explorationNotice('Galerias dos Sussurros. Afugente as criaturas com E (luz), retire os escombros e procure a Câmara da Lua. O retorno está sempre livre.',10);
    return true;
  }
  goDeeper(id){
    const parent=this.interior;
    if(!parent||this.state!=='playing'||this.paused||this.safeZoneOpen)return false;
    const atEntry=id===CAVE_ID
      ? parent.id===SEWER_ID&&nearSewerCave(parent.actor)
      : id===ABANDONED_ID&&parent.id===CAVE_ID&&nearCaveLink(parent.actor)==='house';
    if(!atEntry)return false;
    parent.actor.vx=parent.actor.vy=0;
    this.interior=roomSession(id,this.gaze,roomObstacles(id));
    this.interior.parentRoom=parent;this.interior.hintUntil=8;
    this.gaze={yaw:0,pitch:id===CAVE_ID?-.013:-.06};
    this.input.reset();this.syncLook();this.updateRoomTarget();this.ui.update(this,true);
    return true;
  }
  leaveRoom(){
    if(!this.interior||this.state!=='playing'||this.paused||this.safeZoneOpen)return false;
    const room=this.interior;
    if(room.id===CITY_ID){
      if(!nearCityReturn(room.actor))return false;
      this.gaze=room.outsideGaze;this.interior=null;this.input.reset();this.syncLook();this.farm=getFarm();this.updateInteractionTarget();this.ui.update(this,true);return true;
    }
    if(room.id===NORTH_VOLCANO_ID){
      if(!northVolcanoExitNear(room.actor)||room.city?.id!==CITY_ID)return false;
      const {returnX:x,returnZ:z}=NORTH_VOLCANO_PASS;
      const h=cityGround(x,z)+.055;
      Object.assign(room.city.actor,{x:x*50,y:z*50,h,vx:0,vy:0,facing:Math.PI});
      this.interior=room.city;this.afterValleyTransition();
      this.gaze={...room.outsideGaze,yaw:-Math.PI/2};this.syncLook();this.updateRoomTarget();this.ui.update(this,true);return true;
    }
    if(room.id===SEA_ID)return false; // Only the return sign takes the ferry home.
    if(isPlanet(room.id)){
      if(!nearPlanetReturn(room.actor))return false;
      this.interactionMessageTime=0;
      this.interior={id:CELESTIAL_ID,actor:celestialStart(),time:0,hintUntil:8,
        outsideGaze:room.homeGaze,jumpQueued:false,...(room.mountain?{mountain:room.mountain}:{})};
      const memory=this.recordStory(room.id);if(memory){this.interactionMessage=memory;this.interactionMessageTime=15;}
      this.gaze={yaw:0,pitch:-.025};
      this.input.reset();this.syncLook();this.updateRoomTarget();this.ui.update(this,true);
      return true;
    }
    if(room.parentRoom){
      const atExit=room.id===CELLAR_ID?nearCellarExit(room.actor):room.id===WHISPER_ID?nearWhisperExit(room.actor):room.id===CAVE_ID?nearCaveLink(room.actor)==='sewer':nearRoomExit(room.actor);
      if(!atExit)return false;
      this.interior=room.parentRoom;this.gaze=room.outsideGaze;
      this.input.reset();this.syncLook();this.updateRoomTarget();this.ui.update(this,true);
      return true;
    }
    if(room.id===CELESTIAL_ID){
      if(!nearVolcanoReturn(room.actor))return false;
      if(room.mountain?.id===NORTH_VOLCANO_ID){
        this.interior=room.mountain;this.interior.beaconLatched=true;
        this.interior.actor.vx=this.interior.actor.vy=0;
        this.afterValleyTransition();this.gaze=room.outsideGaze;this.syncLook();this.updateRoomTarget();this.ui.update(this,true);return true;
      }
    }
    if(room.id===SEWER_ID){
      const exit=sewerExitNear(room.actor);
      if(!exit)return false;
      if(exit.id==='village'&&room.cityReturn){
        this.interior=room.cityReturn;
        // The city's hatch is the physical surface corresponding to the
        // underground village exit, even when the route began in a crypt.
        if(room.valleyEntry){
          const {x,z}=CITY_SEWER;
          Object.assign(this.interior.actor,{x:x*50,y:z*50,h:cityGround(x,z)+.055,vx:0,vy:0});
        }
        this.gaze=room.outsideGaze;
        this.input.reset();this.syncLook();this.farm=getFarm();this.farmTimer=.8;
        this.updateRoomTarget();this.ui.update(this,true);return true;
      }
      if(exit.surface){
        this.player.x=exit.surface.x;this.player.y=exit.surface.y;
        this.player.vx=0;this.player.vy=0;
        this.player.facing=exit.surface.yaw-Math.PI/2;
        this.gaze={yaw:exit.surface.yaw,pitch:-.04};
      }else{
        if(room.valleyEntry){this.player.x=SEWER_DOOR.x;this.player.y=SEWER_DOOR.y+28;this.player.vx=this.player.vy=0;}
        this.gaze=room.outsideGaze;
      }
    }else this.gaze=room.outsideGaze;
    this.interior=null;
    this.input.reset();this.syncLook();
    this.farm=getFarm();this.farmTimer=.8;this.campaign=getCampaign();
    this.updateInteractionTarget();this.ui.update(this,true);
    return true;
  }
  fallToCinder(city=null){
    if(this.state!=='playing'||this.paused||this.safeZoneOpen||(city?(this.interior!==city||!cityAdventureTarget(city,'meteor')):this.interior))return false;
    if(city)city.actor.vx=city.actor.vy=0;
    this.meteorKnown=true;rememberMeteor();
    this.interior={id:CINDER_ID,actor:{x:CINDER_START.x*50,y:CINDER_START.z*50,vx:0,vy:0,facing:-Math.PI/2},
      time:0,fall:CINDER_FALL_SECONDS,hintUntil:8,checkpoint:CINDER_START,...(city?{cityAdventureReturn:{city,originId:'meteor'}}:{})};
    this.afterValleyTransition();
    this.gaze={yaw:0,pitch:-.12};this.syncLook();
    this.explorationNotice('O chão cedeu sob a luz. Abaixo da cratera, a Cidade de Cinza ainda arde.');
    return true;
  }
  cinderInteraction(){
    const room=this.interior;
    if(room?.id!==CINDER_ID||room.fall>0)return false;
    const at=cinderPointNear(room.actor);
    if(!at)return false;
    if(at.id==='lift'||at.id==='archive'){
      if(room.cityAdventureReturn)return this.restoreCityAdventure(room,cityAdventureReturnSite(room.id,'entry','meteor'));
      Object.assign(this.player,{x:METEOR.x*50,y:(METEOR.z+METEOR.outer+.6)*50,vx:0,vy:0,facing:Math.PI/2});
      this.interior=null;this.afterValleyTransition();
      this.gaze={yaw:Math.PI,pitch:-.04};this.syncLook();this.ui.update(this,true);
      return true;
    }
    const lore={plaza:'Aqui o povo da cidade gravou os nomes de quem chegou antes da última grande erupção.',
      dock:'Os antigos ancoravam barcaças de ferro neste cais. Sobrou apenas a pedra vitrificada.',
      garden:'As flores minerais se abrem com o calor. É o único jardim que restou na cidade.'};
    this.explorationNotice((at.id==='plaza'&&this.recordStory('memorial'))||lore[at.id],12);return true;
  }
  recordStory(event){
    const w=this.town?.wallet,text=storyEvent(w,event);
    if(text)saveTownWallet(w);
    return text;
  }
  missionEvent(event){
    const wallet=this.town?.wallet;
    const dispatch=registerContractEvent(this,event)?' Correio: pista registrada no Diário.':'';
    const result=wallet&&noteQuestEvent(wallet,event);
    if(!result)return dispatch;
    saveTownWallet(wallet);
    return (result.ready?' Missão pronta para resgate no Diário.':' Objetivo de missão registrado.')+dispatch;
  }
  inspectDiscovery(id){
    const site=EXPLORATION_BY_ID[id];
    if(!site||this.state!=='playing'||this.interior||!this.villageActive||!explorationNear(this.player,site))return false;
    if(id===AERIE_ID&&!loadedDragonArt()){
      const traveler=this.player;
      if(this.loadingAerieFor===traveler)return true;
      this.loadingAerieFor=traveler;
      this.explorationNotice('Você ouve asas na rocha. Carregando a furna…');
      const atGate=()=>this.player===traveler&&this.state==='playing'&&!this.paused&&!this.safeZoneOpen&&
        !this.interior&&explorationNear(this.player,site);
      loadDragonArt().then(()=>{
        if(this.loadingAerieFor===traveler)this.loadingAerieFor=null;
        if(atGate())this.inspectDiscovery(id);
      },()=>{
        if(this.loadingAerieFor===traveler)this.loadingAerieFor=null;
        if(atGate())this.explorationNotice('Não foi possível carregar a furna. Use Entrar para tentar de novo.');
      });
      return true;
    }
    return this.openDiscoverySite(id);
  }
  enterCityAdventure(id){
    const city=this.interior,player=this.player;
    const atGate=()=>this.state==='playing'&&!this.paused&&!this.safeZoneOpen&&this.player===player&&
      this.interior===city&&cityAdventureTarget(city,id)?.key===id;
    if(!atGate())return false;
    if(id==='meteor')return this.fallToCinder(city);
    if(isValleyRoom(id)){
      city.actor.vx=city.actor.vy=0;
      const progress=this.openValleyRoom(id,RUIN_START,{city,originId:id});
      this.explorationNotice('Investigue '+VALLEY_SITES[id].name+'. Os caminhos subterrâneos podem ligar outras ruínas.'+progress,10);
      return true;
    }
    if(!EXPLORATION_BY_ID[id]?.room)return false;
    if(id===AERIE_ID&&!loadedDragonArt()){
      if(this.loadingCityAdventure===city)return true;
      this.loadingCityAdventure=city;
      this.explorationNotice('Ouvindo asas entre as rochas. Carregando a furna…',12);
      loadDragonArt().then(()=>{
        if(this.loadingCityAdventure===city)this.loadingCityAdventure=null;
        if(atGate())this.enterCityAdventure(id);
      },()=>{
        if(this.loadingCityAdventure===city)this.loadingCityAdventure=null;
        if(atGate())this.explorationNotice('Não foi possível carregar a furna. Tente novamente.',8);
      });
      return true;
    }
    return this.openDiscoverySite(id,city);
  }
  openDiscoverySite(id,city=null){
    const site=EXPLORATION_BY_ID[id];
    if(!site||site.cityOnly&&!city)return false;
    const found=recordDiscovery(this.discoveries,id);
    if(site.room){
      const spawn=explorationRoomSpawn(site.room,site.face);
      this.interior={id:site.room,actor:{x:spawn.x,y:spawn.y,vx:0,vy:0,facing:spawn.yaw-Math.PI/2},
        time:0,hintUntil:8,...(city?{cityAdventureReturn:{city,originId:id}}:{})};
      if(city)city.actor.vx=city.actor.vy=0;
      const combat=beginCaveCombat(this.interior,this.town.wallet);
      if(combat)combat.attackCooldown=Math.max(0,this.weapons?.[0]?.cooldown||0);
      this.afterValleyTransition();
      this.gaze={yaw:spawn.yaw,pitch:-.03};this.syncLook();
    }
    this.explorationNotice((found?`Descoberta: ${site.name}. +${ADVENTURE_REWARDS.discovery} XP de aventura. `:'')+site.note+(this.interior?.caveCombat?' Guardiões territoriais: F ataca, R usa técnica. Recupere a relíquia ao fundo.':'')+this.missionEvent('site:'+id));
    if(found)this.audio.play('level');
    return true;
  }
  explorationNotice(text,seconds=6){
    this.interactionMessage=text;this.interactionMessageTime=seconds;
    this.updateInteractionTarget();this.ui.update(this,true);
  }
  restoreCityAdventure(room,site){
    const city=room.cityAdventureReturn?.city;
    if(!positionAtCityAdventureExit(city,site))return false;
    this.interior=city;this.farm=getFarm();this.farmTimer=.8;this.campaign=getCampaign();
    city.fauna=this.cityFauna;stepCityPeople(city,this.town,0);
    this.afterValleyTransition();this.gaze={yaw:Math.PI-site.yaw,pitch:-.04};
    this.syncLook();this.updateRoomTarget();this.ui.update(this,true);
    return true;
  }
  leaveDiscoveryRoom(){
    const room=this.interior,exit=room&&explorationExitNear(room.id,room.actor);
    const site=exit&&tunnelExitSite(room.id,exit.id);
    if(!site)return false;
    if(room.cityAdventureReturn){
      const destination=cityAdventureReturnSite(room.id,exit.id,room.cityAdventureReturn.originId);
      if(!destination||!this.restoreCityAdventure(room,destination))return false;
      recordDiscovery(this.discoveries,site.id);return true;
    }
    recordDiscovery(this.discoveries,site.id);
    Object.assign(this.player,{x:site.x+Math.sin(site.yaw)*38,y:site.y+Math.cos(site.yaw)*38,
      vx:0,vy:0,facing:Math.PI/2-site.yaw});
    this.interior=null;this.afterValleyTransition();
    this.gaze={yaw:Math.PI-site.yaw,pitch:-.04};this.syncLook();this.ui.update(this,true);
    return true;
  }
  updateRoomTarget(){
    const room=this.interior,p=room.actor;
    if(room.id===CITY_ID){
      const local=cityInteraction(room,this),post=contractStop(this),p=room.actor;
      const animal=cityFaunaTarget(room,p),fauna=animal&&this.renderer?.isCityAnimalVisible(animal.key)?animal:null;
      this.nearbyInteraction=[local,post,fauna,cityTrailTarget(room,this.town.wallet),roadDiscoveryTarget(room,this.town.wallet),cityRelicTarget(room,this.town.wallet),citySupplyTarget(room,this.town),cityAdventureTarget(room),cityFerryTarget(room,cityGround),northVolcanoCityTarget(room),...cityDaoTargets(room,this.town.wallet)].filter(Boolean).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]??null;
      if(this.nearbyInteraction?.kind==='guild-point'&&this.nearbyInteraction.key==='archive'&&CITY_RELICS.some(q=>relicStatus(this.town.wallet,q.id)==='carried'))this.nearbyInteraction={...this.nearbyInteraction,label:'E · Entregar relíquias ao arquivo'};
      this.interactionHint=this.nearbyInteraction?.label??null;return;
    }
    if(room.id===NORTH_VOLCANO_ID){
      this.nearbyInteraction=northVolcanoExitNear(p)?{kind:'room-exit',label:'E · Voltar ao Novo Santuário'}:null;
      this.interactionHint=this.nearbyInteraction?.label??null;return;
    }
    if(room.id===CELLAR_ID){this.nearbyInteraction=nearCellarExit(p)?{kind:'room-exit',label:'E · Subir pelo alçapão'}:null;this.interactionHint=this.nearbyInteraction?.label??null;return;}
    if(room.id===SEA_ID){this.nearbyInteraction=seaTarget(room);this.interactionHint=this.nearbyInteraction?.label??null;return;}
    if(room.id===WHISPER_ID){this.nearbyInteraction=whisperTarget(room,this.town.wallet);this.interactionHint=this.nearbyInteraction?.label??null;return;}
    const valley=valleyTarget(room.id,p,this.valley);
    if(room.id===CINDER_ID){
      const at=room.fall<=0?cinderPointNear(p):null;
      const bell=bellTarget(room,this.town?.wallet);
      if(room.bellChoice&&bell?.key!==room.bellChoice)room.bellChoice=null;
      this.nearbyInteraction=at?{kind:'cinder-point',label:'E · '+(at.id==='lift'||at.id==='archive'?'Voltar à superfície':'Examinar: '+at.name)}:bell;
    }else if(valley||isValleyRoom(room.id)){
      const s=valley?.kind==='valley-exit'&&room.cityAdventureReturn?cityAdventureReturnSite(room.id,'entry',room.id):null;
      this.nearbyInteraction=s?{...valley,label:'E · Subir: '+s.name+' · Novo Santuário'}:valley;
    }
    else if(hasExplorationRoom(room.id)){
      const exit=explorationExitNear(room.id,p);
      const lore=EXPLORATION_ROOMS[room.id].tiles.find(t=>['k','s','b'].includes(t.tile));
      const observation=room.id===AERIE_ID&&observationNear(p);
      const cache=caveTarget(room,this.town.wallet);
      this.nearbyInteraction=exit?{kind:'exploration-exit',label:'E · Subir: '+(room.cityAdventureReturn?cityAdventureReturnSite(room.id,exit.id,room.cityAdventureReturn.originId)?.name+' · Novo Santuário':tunnelExitSite(room.id,exit.id).name)}:
        observation?{kind:'aerie-study',key:observation.id,label:'E · '+observation.label}:
        cache??(lore&&Math.hypot(p.x-lore.x*50,p.y-lore.z*50)<=69?{kind:'exploration-lore',label:'E · Examinar este lugar'}:null);
    }else if(room.id===CELESTIAL_ID){
      const gate=celestialGateNear(p);
      this.nearbyInteraction=gate?{kind:'planet-gate',key:gate,label:'E · '+PLANETS[gate].name+' · Perigo '+PLANETS[gate].level}:
        nearVolcanoReturn(p)?{kind:'room-exit',label:'E · Voltar ao vulcão'}:null;
    }else if(isPlanet(room.id)){
      const site=planetSiteNear(room.id,p.x/50,p.y/50);
      this.nearbyInteraction=nearPlanetReturn(p)?{kind:'room-exit',label:'E · Voltar ao templo'}:
        site?{kind:'planet-site',key:site.id,label:'E · '+site.name}:null;
    }else if(room.id===SEWER_ID){
      const exit=sewerExitNear(p);
      this.nearbyInteraction=exit?{kind:'room-exit',label:`E · Subir: ${room.cityReturn?(exit.id==='village'?'Novo Santuário':exit.name+' (Vale antigo)'):exit.name}`}
        : nearSewerCave(p)?{kind:'room-cave',label:'E · Seguir pelo ramal de terra'}:nearWhisperLink(p)?{kind:'whisper-enter',label:'E · Investigar Galerias dos Sussurros'}:null;
    } else if(room.id===CAVE_ID){
      const link=nearCaveLink(p);
      this.nearbyInteraction=link==='house'?{kind:'room-abandoned',label:'E · Abrir a passagem da ilha'}
        : link==='sewer'?{kind:'room-exit',label:'E · Voltar às galerias'}:null;
    } else if(nearRoomExit(p)){
      this.nearbyInteraction={kind:'room-exit',label:room.id===ABANDONED_ID?'E · Voltar à ilha':'E · Voltar à vila'};
    } else if(room.id==='workshop'&&(Math.hypot(p.x-117,p.y+104)<70||Math.hypot(p.x+165,p.y+88)<70)){
      this.nearbyInteraction={kind:'room-workshop',label:'E · Abrir oficina da vila'};
    }else this.nearbyInteraction=null;
    this.interactionHint=this.nearbyInteraction?.label??null;
  }
  stepRoom(dt,{strike=false,technique=false}={}){
    const room=this.interior,p=room.actor;
    room.time+=dt;
    if(room.caveCombat&&this.ui?.currentPanel){p.vx=p.vy=0;this.input.reset();return;}
    this.interactionMessageTime=Math.max(0,this.interactionMessageTime-dt);
    const movement=this.input.vector();
    const v=this.viewMode===FIRST?cameraRelativeMove(movement,this.gaze.yaw):movement;
    if(room.id===CITY_ID){
      if(this.ui?.currentPanel==='records'){p.vx=p.vy=0;this.input.reset();stepCityPeople(room,this.town,dt);this.town.economy.onsite=cityPresence(room);return;}
      const speed=this.player.speed*.93,n=moveInCity(p,v.x*speed*dt,v.y*speed*dt);
      p.vx=(n.x-p.x)/Math.max(dt,.001);p.vy=(n.y-p.y)/Math.max(dt,.001);Object.assign(p,n);
      if(this.viewMode===FIRST)p.facing=this.gaze.yaw-Math.PI/2;else if(Math.abs(p.vx)+Math.abs(p.vy)>1)p.facing=Math.atan2(p.vy,p.vx);
      if(cityMeteorTrigger(p.x,p.y)&&this.fallToCinder(room)){this.ui.update(this,true);return;}
      this.farmTimer-=dt;if(this.farmTimer<=0){this.farm=getFarm();this.farmTimer=.8;}
      stepCityPeople(room,this.town,dt);this.town.economy.onsite=cityPresence(room);this.updateRoomTarget();
      if(this.input.consumeKey('KeyQ')&&this.nearbyInteraction?.farmAction==='plant')this.cycleFarmSeed();
      if(this.input.consumeKey('KeyE'))this.interact();if(this.interior)this.ui.update(this);return;
    }
    if(room.id===CELLAR_ID){
      const n=moveInCellar(p,v.x*this.player.speed*.82*dt,v.y*this.player.speed*.82*dt,this.player.radius);
      p.vx=(n.x-p.x)/Math.max(dt,.001);p.vy=(n.y-p.y)/Math.max(dt,.001);Object.assign(p,n);
      if(this.viewMode===FIRST)p.facing=this.gaze.yaw-Math.PI/2;else if(Math.abs(p.vx)+Math.abs(p.vy)>1)p.facing=Math.atan2(p.vy,p.vx);
      this.updateRoomTarget();if(this.input.consumeKey('KeyE'))this.interact();if(this.interior)this.ui.update(this);return;
    }
    if(room.id===SEA_ID){
      const {turn,miss}=tickSea(room,dt,movement,v);
      if(this.viewMode===FIRST){this.gaze.yaw+=turn;p.facing=this.gaze.yaw-Math.PI/2;}
      else if(!room.ashore)p.facing=room.boat.yaw-Math.PI/2;
      else if(Math.abs(p.vx)+Math.abs(p.vy)>1)p.facing=Math.atan2(p.vy,p.vx);
      if(miss){this.interactionMessage='O peixe soltou a linha. Lance outra vez quando quiser.';this.interactionMessageTime=4;}
      this.updateRoomTarget();if(this.input.consumeKey('KeyE'))this.interact();if(this.interior)this.ui.update(this);
      return;
    }
    if(room.id===NORTH_VOLCANO_ID){
      const speed=this.player.speed*.94,n=moveInNorthVolcano(p,v.x*speed*dt,v.y*speed*dt,this.player.radius);
      p.vx=(n.x-p.x)/Math.max(dt,.001);p.vy=(n.y-p.y)/Math.max(dt,.001);Object.assign(p,n);
      if(Math.hypot(p.x/VOLCANO_UNIT-VOLCANO.x,p.y/VOLCANO_UNIT-VOLCANO.z)>2)room.beaconLatched=false;
      if(northVolcanoBeaconNear(p)&&!room.beaconLatched){this.enterCelestial();return;}
    }else if(room.id===CINDER_ID){
      if(room.fall>0)room.fall=Math.max(0,room.fall-dt);
      else{
        const speed=this.player.speed*.92;
        const n=moveInCinder(p,v.x*speed*dt,v.y*speed*dt,this.player.radius);
        if(n.lava){
          Object.assign(p,{x:room.checkpoint.x*50,y:room.checkpoint.z*50,vx:0,vy:0});
          const lost=Math.min(18,Math.max(0,this.player.hp-1));
          this.player.hp-=lost;
          this.interactionMessage='Você tocou a lava. Retorno ao último ponto seguro'+(lost?' · −'+lost+' de vida.':'.');
          this.interactionMessageTime=4;
        }else{
          p.vx=(n.x-p.x)/Math.max(.001,dt);p.vy=(n.y-p.y)/Math.max(.001,dt);
          p.x=n.x;p.y=n.y;
          if(Math.abs(p.x)<700&&Math.abs(p.y)<1125)room.checkpoint=CINDER_CHECKPOINT;
        }
      }
    }else if(room.id===CELESTIAL_ID){
      const jump=this.input.consumeKey('Space')||room.jumpQueued;
      room.jumpQueued=false;
      if(stepCelestial(p,dt,v,jump)){
        this.player.hp=0;this.finish(false);return;
      }
    }else if(isPlanet(room.id)){
      moveOnPlanet(p,dt,v,room.id);
      const d=EXPEDITIONS[room.id],s=this.expeditions[room.id];
      const effect=advanceRift(room.id,s,room,p.x/50,p.y/50,dt);
      if(effect==='impact'){
        Object.assign(p,planetStart());const damage=Math.min(d.damage,Math.max(0,this.player.hp-1));
        this.player.hp-=damage;this.interactionMessage=d.risk+'! Retorno ao portal · −'+damage+' PV. Seus registros estão a salvo.';
        this.interactionMessageTime=5;
      }else if(effect==='warning'){
        this.interactionMessage=d.risk+': saia do círculo marcado!';this.interactionMessageTime=2.6;
      }
    }else{
      const speed=this.player.speed*.82*(room.caveCombat&&this.player.guardPose>0?.72:1);
      const motion=room.caveCombat?(dodgeVector(this.player)??v):v;
      const dx=motion.x*speed*dt,dy=motion.y*speed*dt;
      const rawNext=room.id===WHISPER_ID?moveInWhisper(whisperState(this.town.wallet),p,dx,dy,this.player.radius):isValleyRoom(room.id)?moveInRuin(room.id,this.valley,p,dx,dy,this.player.radius):
        hasExplorationRoom(room.id)?moveInExplorationRoom(room.id,p,dx,dy,this.player.radius):
          moveInRoom(room,dx,dy,this.player.radius);
      const next=avoidSpiderCore(room,p,rawNext,this.player.radius);
      p.vx=(next.x-p.x)/Math.max(dt,.001);p.vy=(next.y-p.y)/Math.max(dt,.001);
      p.x=next.x;p.y=next.y;
    }
    if(room.id===WHISPER_ID){const warning=stepWhisper(room,this.player,this.town.wallet,dt);if(warning){this.interactionMessage=warning;this.interactionMessageTime=3.2;}}
    if(room.id===AERIE_ID){
      const response=updateNestGuard(room,dt);
      if(response){
        this.interactionMessage=response==='warning'?'A matriarca ergue as asas. Afaste-se das pedras do ninho!':'O vento das asas afasta você até a casca azul. Ninguém se feriu.';
        this.interactionMessageTime=response==='warning'?3:5;
      }
    }
    if(this.viewMode===FIRST)p.facing=this.gaze.yaw-Math.PI/2;
    else if(Math.abs(p.vx)+Math.abs(p.vy)>1)p.facing=Math.atan2(p.vy,p.vx);
    if(room.caveCombat){stepCaveCombat(this,dt,saveTownWallet);if(strike)useCombatAction(this,'attack');if(technique)useCombatAction(this,'art');}
    this.updateRoomTarget();
    if(this.input.consumeKey('KeyE'))this.interact();
    if(this.interior)this.ui.update(this);
  }
  step(dt){
    if(this.input.consumeKey('KeyV'))this.toggleView();
    if(this.viewMode===FIRST&&this.input.held){
      const dx=Number(this.input.held.has('KeyL'))-Number(this.input.held.has('KeyJ'));
      const dy=Number(this.input.held.has('KeyK'))-Number(this.input.held.has('KeyI'));
      this.turnView(dx*440*dt,dy*385*dt);
    }
    if(this.town){
      const inCity=this.interior?.id===CITY_ID;
      updateTownLife(this.town,dt,{presence:inCity?cityPresence(this.interior):null});
      if(!inCity&&this.town.cityPeople)stepCityPeople({people:this.town.cityPeople},this.town,dt);
      const e=this.town.economy;
      if(this.cityFauna)stepCityFauna(this.cityFauna,dt,e,inCity?this.interior.actor:null);
      if(e.tick-this.calendarSavedTick>=8){writeCalendar(e);this.calendarSavedTick=e.tick;}
    }
    // Consume even indoors or in safe areas; never queue a key through a doorway.
    const strike=this.input.consumeKey('KeyF'),technique=this.input.consumeKey('KeyR'),guard=this.input.consumeKey('KeyG'),dodge=this.input.consumeKey('KeyC');
    stepGuard(this.player,dt);
    if(this.player?.dodgePose>0&&!canUseCombatActions(this))cancelDodge(this.player);
    if(dodge)useCombatAction(this,'dodge');
    if(this.player?.guardPose>0&&(this.eagleFlight||this.interior&&!this.interior.caveCombat))this.player.guardPose=0;
    this.artCooldown=Math.max(0,(this.artCooldown||0)-dt);
    if(this.eagleFlight){tickFlight(this,dt);return;}
    if(this.interior){if(guard)useCombatAction(this,'guard');this.stepRoom(dt,{strike,technique});return;}
    this.worldTime+=dt;
    if(this.orcLife)stepOrcLife(this.orcLife,dt,valleyElapsed(this.town?.economy,this.worldTime),this.player);
    const movement=this.input.vector(),p=this.player;
    const v=this.viewMode===FIRST?cameraRelativeMove(movement,this.gaze.yaw):movement;
    const pace=p.guardPose>0?.72:1;
    const motion=dodgeVector(p)??v;
    p.vx=motion.x*p.speed*pace;p.vy=motion.y*p.speed*pace;
    const x=p.x,y=p.y;
    // Keep the existing collision order and subdivide the fast dodge so
    // narrow walls and riverbanks do not become shortcuts.
    const segments=p.dodgePose>0?Math.max(1,Math.ceil(Math.max(Math.abs(p.vx),Math.abs(p.vy))*dt/8)):1;
    for(let i=0;i<segments;i++){
      const next=moveAtVillageWall(this,p,p.x+p.vx*dt/segments,p.y+p.vy*dt/segments);
      const physical=this.villageActive?moveAtValleySurface(p,moveOnVolcano(p,moveAtFacades(p,next,p.radius,Boolean(this.town?.wallet.kitchen?.served)),p.radius),p.radius):next;
      const pos=this.villageActive?moveAtOrcVillage(p,moveAtExplorationWall(p,physical,p.radius),p.radius):physical;
      const foot=this.villageActive?walkPastRoost(p,pos,p.radius):pos;
      p.x=foot.x;p.y=foot.y;
    }
    if(this.villageActive){
      if(crossesMeteor({x,y},p)&&this.fallToCinder())return;
      const distance=Math.hypot(p.x/VOLCANO_UNIT-VOLCANO.x,p.y/VOLCANO_UNIT-VOLCANO.z);
      if(distance>2)this.beaconLatched=false;
      if(distance<=1.05&&!this.beaconLatched){this.enterCelestial();return;}
    }
    const commons=ORC_ANCHORS.commons;
    if(this.villageActive&&this.town?.wallet.quests?.orcs&&
      Math.abs(p.x-commons.x*ORC_UNIT)<90&&Math.abs(p.y-commons.z*ORC_UNIT)<80){
      const update=this.missionEvent('orc:commons');
      if(update){this.interactionMessage=update.trim();this.interactionMessageTime=5;this.ui.update(this,true);}
    }
    if(p.x===x)p.vx=0;if(p.y===y)p.vy=0;
    const protectedPlayer=insideFortress(this,p)||onVolcanicTrail(this,p),quiet=nearVillageFrontier(this,p);
    if(!protectedPlayer&&!quiet)this.elapsed+=dt;
    this.farmTimer-=dt;
    if(this.farmTimer<=0){this.farm=getFarm();this.farmTimer=.8;}
    if(this.viewMode===FIRST)p.facing=this.gaze.yaw-Math.PI/2;
    else if(p.vx||p.vy)p.facing=Math.atan2(p.vy,p.vx);
    p.inv=Math.max(0,p.inv-dt);
    p.attackPose=Math.max(0,(p.attackPose||0)-dt);
    if(this.villageActive&&!this.explorationTrap&&Math.hypot(p.x-TRAP.x,p.y-TRAP.y)<=TRAP.r){
      this.explorationTrap=true;
      const lost=Math.min(9,Math.max(0,p.hp-1));
      p.hp-=lost;p.inv=Math.max(p.inv,.45);
      this.interactionMessage=lost?'O selo da teia disparou: −'+lost+' de vida.':'O selo da teia disparou.';
      this.interactionMessageTime=4;
    }
    giveBatSpace(this);stepFamiliar(this,dt);
    this.updateInteractionTarget();
    if(this.input.consumeKey('KeyQ')&&this.nearbyInteraction?.farmAction==='plant')this.cycleFarmSeed();
    if(this.input.consumeKey('KeyE'))this.interact();
    if(this.safeZoneOpen||this.interior)return;
    if(guard)useCombatAction(this,'guard');
    updateEnemies(this,dt);
    if(this.state!=='playing')return;
    this.updateCampaign(dt,protectedPlayer||quiet);
    if(!protectedPlayer){
      updateCombat(this,dt);
      if(strike)useCombatAction(this,'attack');
      if(technique)useCombatAction(this,'art');
      updateProgression(this,dt);
    }
    for(const fx of this.effects)fx.life-=dt;
    this.effects=this.effects.filter(e=>e.life>0);
    for(const t of this.floatTexts){t.y-=28*dt;t.life-=dt;}
    this.floatTexts=this.floatTexts.filter(t=>t.life>0);
    for(const pt of this.particles){
      pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vx*=.95;pt.vy*=.95;pt.life-=dt;
    }
    this.particles=this.particles.filter(p=>p.life>0);
    this.ui.update(this);
  }
  updateCampaign(dt,protectedPlayer=false){
    this.campaignSync-=dt;
    if(this.campaignSync<=0){this.campaign=getCampaign();this.campaignSync=3;}
    const p=this.player;
    this.productionTimer-=dt;
    if(this.productionTimer<=0){this.campaign=collectIdleProduction();this.productionTimer=15;}
    const constructions=advanceConstructions(this.campaign,dt);
    this.campaign=constructions.state;
    for(const i of constructions.completed){
      this.addText('✦ OBRA CONCLUÍDA ✦',i*1800,-58,'#f2d493');
      this.interactionMessage='Construção concluída!';this.interactionMessageTime=3;
    }
    const project=this.campaign.fortresses[this.campaign.region]?.project;
    if(project&&Number.isFinite(project.woodRequired)){
      const activeFort=this.campaign.fortresses[this.campaign.region],workers=activeFort.workers||[];
      const pos=(this.campaign.region===0&&this.villageActive?VILLAGE_SITES:SITE_POSITIONS)[project.type],siteX=this.campaign.region*1800+pos.x,nearSite=Math.hypot(p.x-siteX,p.y-pos.y)<48;
      if(nearSite||workers.length){
        this.constructionDepositTimer-=dt;
        if(this.constructionDepositTimer<=0){
          this.constructionDepositTimer=nearSite?.55:Math.max(.8,2.2/workers.length);
          const previousProgress=project.progress/project.required;
          const result=depositConstruction(this.campaign.region,project.type,nearSite?2:Math.min(6,workers.length*2));
          if(result.delivered){
            this.campaign=result.state;
            if(result.completed){
              this.addText('✦ ESTRUTURA CONCLUÍDA ✦',siteX,pos.y-42,'#f2d493');
              this.interactionMessage='Construção concluída!';this.interactionMessageTime=3;
            }else if(Math.floor(result.progress*5)>Math.floor(previousProgress*5)){
              this.addText(`+${result.wood} MADEIRA · +${result.stone} PEDRA`,siteX,pos.y-30,'#e7d2a2');
            }
          }
        }
      }
    }
    this.interactionMessageTime=Math.max(0,this.interactionMessageTime-dt);
    this.resourceSpawnTimer-=dt;
    if(this.resourceSpawnTimer<=0){
      this.resourceSpawnTimer=5;
      if(this.resourceNodes.length<5){
        for(let attempt=0;attempt<28;attempt++){
          const angle=Math.random()*Math.PI*2,dist=110+Math.random()*290;
          const x=p.x+Math.cos(angle)*dist,y=p.y+Math.sin(angle)*dist;
          const biome=this.world.biomeAt(Math.floor(x/96),Math.floor(y/96));
          const kind=biome==='grove'?'wood':biome==='ruins'?'stone':null;
          if(!kind||occupiesValleyScenery(x/50,y/50)||insideFortress(this,{x,y})||onVolcanicTrail(this,{x,y})||this.resourceNodes.some(node=>Math.hypot(node.x-x,node.y-y)<100))continue;
          this.resourceNodes.push({id:Date.now()+Math.random(),x,y,kind,value:kind==='wood'?4:3});break;
        }
      }
    }
    if(protectedPlayer)return;
    this.raidTimer-=dt;
    if(this.raidTimer<=0&&this.campaign.fortresses.length){
      this.raidTimer=55;
      const region=this.campaign.region;
      const result=raidFortress(region,this.elapsed);
      if(result.ok){
        this.campaign=result.state;
        const raid=result.raid;
        const messages={repelled:'A fortaleza repeliu uma incursão.',damaged:'A fortaleza sofreu danos. Volte para repará-la.',breached:'A fortaleza foi violada! Repare-a para retomar a produção.'};
        this.interactionMessage=messages[raid.result];this.interactionMessageTime=5;
        this.eventBanner={title:raid.result==='repelled'?'INVASÃO REPELIDA':'ATAQUE À FORTALEZA',subtitle:messages[raid.result],remaining:4};
        this.addText(raid.result==='repelled'?'✦ INVASÃO REPELIDA ✦':'⚠ FORTALEZA SOB ATAQUE',region*1800, -90,raid.result==='repelled'?'#f2d493':'#ff9a8b');
      }
    }
  }
  updateInteractionTarget(){
    if(this.eagleFlight){this.interactionHint=flightHint(this.eagleFlight);this.nearbyInteraction={kind:"eagle-land",label:this.interactionHint,dist:0};return;}
    if(this.interior){this.updateRoomTarget();return;}
    const region=this.campaign.region,baseX=region*1800,p=this.player,options=[];
    const cityDistance=Math.hypot(p.x-CITY_ENTRY.x,p.y-CITY_ENTRY.y);
    if(this.villageActive&&cityDistance<=CITY_ENTRY.range)options.push({kind:'city-door',...CITY_ENTRY,dist:cityDistance,label:'E · Entrar no Novo Santuário'});
    const eagle=roostTarget(this);if(eagle)options.push(eagle);
    const letterStop=contractStop(this);if(letterStop)options.push(letterStop);
    if(this.villageActive)options.push(...nearbyOrchardTargets(this.farm,p));
    for(const id of Object.keys(SPECIES)){
      if(!this.renderer?.fieldResidents?.visible(id))continue;
      const target=fieldTarget(this,id);if(target)options.push(target);
    }
    for(const plot of this.farm.plots){
      const anchor=VILLAGE_PLOTS[plot.id],dist=Math.hypot(p.x-anchor.x,p.y-anchor.y);
      if(dist>(anchor.farmland?120:91)||(!plot.ready&&plot.cropId))continue;
      const seed=this.farm.crops.find(c=>c.id===this.farmSeed)?.label??'Trigo';
      const action=plot.blocked?'clear':plot.locked?'unlock':plot.ready?'harvest':'plant';
      options.push({kind:'farm',farmAction:action,key:plot.id,...anchor,dist,label:action==='clear'?
        `E · Remover: ${plot.obstacleLabel.toLowerCase()} · ${plot.label}`:action==='unlock'
        ?`E · Expandir: ${plot.label} · ${plot.unlockCost} moedas`:action==='harvest'
          ?`E · Colher · ${plot.label}`:`E · Plantar ${seed.toLowerCase()} · ${plot.label}`});
    }
    if(this.villageActive)for(const door of Object.values(VALLEY_SITES)){
      const dist=Math.hypot(p.x-door.x,p.y-door.y);
      if(dist<=door.range)options.push({kind:'valley-door',key:door.id,x:door.x,y:door.y,dist,label:'E · Entrar: '+door.name});
    }
    if(this.villageActive){
      for(const s of EXPLORATION_SITES){
        const dist=Math.hypot(p.x-s.x,p.y-s.y);
        if(dist<=s.range)options.push({kind:'exploration-site',key:s.id,x:s.x,y:s.y,dist,
          label:'E · '+(s.room?'Entrar: ':'Examinar: ')+s.name});
      }
      if(this.town?.wallet)for(const station of RAIN_DEVICES){
        const t=rainTarget(p,station,this.town.wallet);if(t)options.push(t);
      }
      for(const panel of DAO_PANELS){
        const point=daoReadTarget(p,panel);
        if(point)options.push({kind:'dao-reading',key:panel.id,...point,label:'E · Ler: '+panel.title});
      }
      options.push(...potteryTargets(p,this.town));
      const dist=Math.hypot(p.x-TRAP.x,p.y-TRAP.y);
      if(!this.explorationTrap&&dist<=TRAP.range)
        options.push({kind:'exploration-disarm',x:TRAP.x,y:TRAP.y,dist,label:'E · Apagar o selo da teia'});
    }
    if(this.villageActive){const dist=Math.hypot(p.x-FERRY.x,p.y-FERRY.y);if(dist<=FERRY.range)options.push({kind:'sea-gateway',...FERRY,dist,label:'E · Pegar a barca para o mar'});}
    if(this.villageActive&&nearKitchen(p))options.push({kind:'community-kitchen',...KITCHEN,dist:Math.hypot(p.x-KITCHEN.x,p.y-KITCHEN.y),label:'E · Cozinha do João'});
    for(const door of Object.values(DOORS)){
      if((door.id===POTTER_HOME_ID||door.id===SEWER_ID)&&!this.villageActive)continue;
      const dist=Math.hypot(p.x-door.x,p.y-door.y);
      if(dist<door.range)options.push({kind:'room-door',key:door.id,x:door.x,y:door.y,dist,label:door.id===SEWER_ID?'E · Descer ao esgoto':`E · Entrar: ${door.name}`});
    }
    for(const [key,anchor] of [['Mercado',VILLAGE_MARKET]]){
      const dist=Math.hypot(p.x-anchor.x,p.y-anchor.y);
      if(dist<85)options.push({kind:'farm-panel',key,...anchor,dist,label:`E · Abrir ${key.toLowerCase()}`});
    }
    for(let i=0;i<this.campaign.fortresses.length;i++){
      const fort=this.campaign.fortresses[i],x0=i*1800;
      for(const [key,pos] of Object.entries(i===0?VILLAGE_SITES:SITE_POSITIONS)){
        const x=x0+pos.x,y=pos.y,dist=Math.hypot(p.x-x,p.y-y),def=SITE_DEFS[key];
        if(dist<62){
          const level=fort.buildings[key]||0,wood=Math.ceil(def.wood*(1+level*.55)),stone=Math.ceil(def.stone*(1+level*.55));
          const project=fort.project?.type===key;
          options.push({kind:project?'project':'site',key,region:i,x,y,dist,label:project?
            `Obra ${Math.floor(fort.project.progress/fort.project.required*100)}% · permaneça na área para entregar recursos`:
            `E · Preparar canteiro · ${level?'melhorar':'construir'} ${def.name} · ${wood} madeira + ${stone} pedra`});
        }
      }
      for(const [role,worker] of Object.entries(WORKERS)){
        const x=x0+worker.x,y=WORKER_Y,dist=Math.hypot(p.x-x,p.y-y);
        if(dist<92&&!fort.workers?.some(hired=>hired.role===role))options.push({kind:'worker',key:role,region:i,x,y,dist,label:`E · Contratar ${worker.name} · ${worker.gold} ouro`});
      }
      if(i===region&&fort.integrity<fort.maxIntegrity){
        const x=x0,y=0,dist=Math.hypot(p.x-x,p.y-y);
        if(dist<92)options.push({kind:'repair',key:'fortress',region:i,x,y,dist,label:'E · Reparar fortaleza · 5 madeira + 5 pedra'});
      }
    }
    if(this.town)for(const r of this.town.people){
      if(!r.visible)continue;
      const x=r.x*50,y=r.z*50,dist=Math.hypot(p.x-x,p.y-y);
      if(dist<89)options.push({kind:'town-resident',key:r.id,x,y,dist,
        label:'E · '+(r.id==='lia'?'Feira · ':r.id==='nara'?'Cura · ':r.id==='mara'?'Aula · ':'Falar · ')+r.name+' · '+r.label});
    }
    for(const monster of this.enemies){
      if(monster.hp<=0||monster.territory?.aggressive||monster.territory?.state==='chase')continue;
      const dist=Math.hypot(p.x-monster.x,p.y-monster.y),label=wildlifeActivityLabel(monster);
      const bond=dist<=90?bondAction(this,monster):null;
      if(bond)options.push({kind:'wildlife-bond',entity:monster,action:bond.id,x:monster.x,y:monster.y,dist,label:'E · '+bond.label});
      else if(dist<106&&label)options.push({kind:'wildlife-observe',entity:monster,x:monster.x,y:monster.y,dist,label:'E · Observar · '+label});
    }
    const storyPrompt=storyWellPrompt(storyState(this.town?.wallet));
    if(this.villageActive&&storyPrompt&&nearStoryWell(p))options.push({
      kind:'story-well',...STORY_WELL,dist:Math.hypot(p.x-STORY_WELL.x,p.y-STORY_WELL.y),label:'E · '+storyPrompt});
    for(const node of this.resourceNodes){
      const dist=Math.hypot(p.x-node.x,p.y-node.y);
      if(dist<92)options.push({kind:'resource',key:node.id,x:node.x,y:node.y,dist,
        label:`E · ${node.kind==='wood'?'Cortar árvore · +'+node.value+' madeira':'Minerar veio · +'+node.value+' pedra'}`});
    }
    const portal=frontierPortal(this),gateDist=Math.hypot(p.x-portal.x,p.y-portal.y);
    if(REGIONS[region+1]&&gateDist<portal.range)options.push({kind:'gate',key:'frontier',x:portal.x,y:portal.y,dist:gateDist,label:'E · Abrir passagem para a próxima região'});
    if(this.viewMode===FIRST){
      const score=o=>facingScore(p,o,this.gaze.yaw);
      options.sort((a,b)=>score(a)-score(b));
      this.nearbyInteraction=options[0]&&Number.isFinite(score(options[0]))?options[0]:null;
    }else{
      options.sort((a,b)=>a.dist-b.dist);this.nearbyInteraction=options[0]||null;
    }
    this.interactionHint=this.nearbyInteraction?.label??null;
  }
  releaseFamiliar(){return releaseBond(this,saveTownWallet);}
  cycleFarmSeed(){
    const crops=this.farm.crops;
    this.farmSeed=crops[(crops.findIndex(c=>c.id===this.farmSeed)+1)%crops.length].id;
    this.updateInteractionTarget();this.ui.update(this,true);
  }
  interact(){
    const target=this.nearbyInteraction;if(!target)return false;
    if(this.safeZoneOpen||this.paused||target.kind==='project'||this.interior?.id===CITY_ID&&this.ui?.currentPanel==='records')return false;
    if(target.kind==='city-door')return this.enterSantuarioCity();
    if(target.kind==='city-sewer')return this.enterCitySewer();
    if(target.kind==='city-cellar')return this.enterCityCellar(target.key);
    if(target.kind==='city-relic'){
      const result=visitCityRelic(this,target.key,saveTownWallet);
      if(result?.message)this.explorationNotice(result.message,10);
      this.updateInteractionTarget();this.ui.update(this,true);return result?.ok??false;
    }
    if(target.kind==='guild-point'){
      if(target.key==='archive'){
        const delivered=visitCityRelicArchive(this,saveTownWallet);
        if(delivered){if(delivered.message)this.explorationNotice(delivered.message,10);this.updateInteractionTarget();this.ui.update(this,true);return delivered.ok;}
      }
      const result=visitGuild(this,target.key,saveTownWallet);
      if(!result.ok){if(result.message)this.explorationNotice(result.message);return false;}
      this.explorationNotice(result.message,7);
      if(target.key==='atlas'){this.ui.setMapExpanded?.(true);this.input.reset();return true;}
      this.ui.openGuildBoard?.(result.section??(target.key==='archive'?'story':'requests'));return true;
    }
    if(target.kind==='city-story-well'){
      const s=storyState(this.town.wallet);
      if(this.interior?.id!==CITY_ID||!nearCityStoryWell(this.interior.actor)||!storyWellPrompt(s))return false;
      this.explorationNotice(this.recordStory('well')||(s.ending?endings[s.ending].well:storyHint(s.step)),14);return true;
    }
    if(target.kind==='city-resident'){
      const r=this.nearbyTownResident(target.key);if(!r||this.interior?.id!==CITY_ID)return false;
      if(['lia','mara','nara'].includes(r.id))return this.ui.openTownMarket?.(r)??false;
      if(r.id==='gia'&&storyState(this.town.wallet)){
        const s=storyState(this.town.wallet);
        this.explorationNotice(this.recordStory('gia')||(s.ending?endings[s.ending].gia:storyHint(s.step)),14);return true;
      }
      this.explorationNotice(r.name+' · '+r.title+' — '+r.label+'.',4);return true;
    }
    if(target.kind==='dispatch-stop'){
      if(!completeStop(this,target))return false;
      this.explorationNotice('Correio: etapa registrada. Consulte a próxima instrução no Diário.',6);this.updateInteractionTarget();return true;
    }
    if(target.kind==='city-adventure')return this.enterCityAdventure(target.key);
    if(target.kind==='north-volcano')return this.enterNorthVolcano();
    if(target.kind==='city-ferry')return this.enterCityFerry();
    if(target.kind==='city-supply'){
      const result=visitCitySupply(this,target.key,saveTownWallet);
      if(result.message)this.explorationNotice(result.message,8);
      this.updateInteractionTarget();this.ui.update(this,true);return result.ok;
    }
    if(target.kind==='road-discovery'){
      const result=visitRoadDiscovery(this,target.key,saveTownWallet);
      if(result.message)this.explorationNotice(result.message,11);
      this.updateInteractionTarget();this.ui.update(this,true);return result.ok;
    }
    if(target.kind==='city-trail'){
      const result=visitCityTrail(this,target.key,saveTownWallet);
      if(result.message)this.explorationNotice(result.message,9);
      this.updateInteractionTarget();this.ui.update(this,true);return result.ok;
    }
    if(target.kind==='city-fauna'){
      if(!this.renderer?.isCityAnimalVisible(target.key))return false;
      const note=observeCityFauna(this,target.key);if(!note)return false;
      this.explorationNotice(note,11);this.ui.update(this,true);return true;
    }
    if(target.kind==='field-fauna'){
      if(!this.renderer?.fieldResidents?.visible(target.key))return false;
      const note=observeFieldFauna(this,target.key);if(!note)return false;const recorded=registerContractEvent(this,'fauna:'+target.key),stamp=registerContractEvent(this,'pose:'+target.key+':'+fieldPose(target.key,this.worldTime).job);
      this.explorationNotice(note+(stamp?' Selo de comportamento registrado.':recorded?' Esboço guardado na carta.':''),11);return true;
    }
    if(target.kind==='eagle-roost'||target.kind==='eagle-land'){
      if(!this.eagleFlight&&this.renderer?.eagleLoadFailed){this.explorationNotice('A ave não carregou. Reabra o jogo para tentar novamente.');return false;}
      if(!this.eagleFlight&&this.renderer&&!this.renderer.flightRoost){this.explorationNotice('A águia está se aproximando. Tente novamente em instantes.');return false;}
      return eagleAction(this);
    }
    if(target.kind==='community-kitchen')return this.ui.openKitchen?.()??false;
    if(target.kind==='pottery-water'||target.kind==='pottery-lore'){
      const line=usePottery(this,target.kind,saveTownWallet);if(!line)return false;
      this.explorationNotice(line,7);this.updateInteractionTarget();this.ui.update(this,true);return true;
    }
    if(target.kind==='town-resident'){
      const r=findTownResident(this.town,target.key,this.player);
      if(!r||this.interior)return false;
      if(r.id==='joao'){
        if(nearKitchen(this.player))return this.ui.openKitchen?.()??false;
        this.explorationNotice('João: “Deixei a panela do lado de fora da cozinha, no Bairro Norte. Pode servir mesmo à noite!”');return true;
      }
      if(['lia','mara','nara'].includes(r.id))return this.ui.openTownMarket?.(r)??false;
      if(r.id==='gia'&&storyState(this.town.wallet)){
        const s=storyState(this.town.wallet);
        this.explorationNotice(this.recordStory('gia')||(s.ending?endings[s.ending].gia:storyHint(s.step)),14);return true;
      }
      this.explorationNotice(r.name+' · '+r.title+' — '+r.label+'.',4);return true;
    }
    if(target.kind==='story-well'){
      const w=this.town?.wallet,s=storyState(w);
      if(this.state!=='playing'||this.interior||!this.villageActive||!storyWellPrompt(s)||!nearStoryWell(this.player))return false;
      this.explorationNotice(this.recordStory('well')||(s.ending?endings[s.ending].well:storyHint(s.step)),14);return true;
    }
    if(target.kind==='wildlife-observe'){
      const label=wildlifeActivityLabel(target.entity);
      if(!label||target.entity.hp<=0)return false;
      this.explorationNotice(label+'.',4);return true;
    }
    if(target.kind==='wildlife-bond'){
      const r=befriendBat(this,target.entity,target.action,saveTownWallet);this.explorationNotice(r.message,5);this.updateInteractionTarget();this.ui.update(this,true);return r.ok;
    }
    if(target.kind==='cinder-bell'){
      const note=useBell(this,target.key,saveTownWallet);if(!note)return false;
      this.explorationNotice(note,17);this.updateRoomTarget();this.ui.update(this,true);return true;
    }
    if(target.kind==='cinder-point')return this.cinderInteraction();
    if(target.kind==='rain-archive'){
      const w=this.town?.wallet,station=RAIN_DEVICES.find(s=>s.id===target.key);
      const reachable=this.interior?.id===CITY_ID?cityDaoTargets(this.interior,w).some(t=>t.kind===target.kind&&t.key===target.key):!this.interior&&rainTarget(this.player,station,w);
      if(this.state!=='playing'||!this.villageActive||!w||!reachable)return false;
      const result=commitRain(w,target.key,saveTownWallet);if(!result)return false;
      this.explorationNotice(result.text,18);this.updateInteractionTarget();this.ui.update(this,true);return true;
    }
    if(target.kind==='dao-reading'){
      const panel=DAO_PANELS.find(q=>q.id===target.key);
      const reachable=this.interior?.id===CITY_ID?cityDaoTargets(this.interior,this.town?.wallet).some(t=>t.kind===target.kind&&t.key===target.key):!this.interior&&panel&&daoReadTarget(this.player,panel);
      if(!panel||this.state!=='playing'||!this.villageActive||!reachable)return false;
      const found=recordDiscovery(this.discoveries,DAO_RUINS.id);
      const story=panel.id==='immortality'?this.recordStory('dao'):'';
      this.explorationNotice((story||'“'+panel.lines.join(' ')+'”')+this.missionEvent('dao:'+panel.id),13);
      if(found)this.audio.play('level');
      return true;
    }
    if(target.kind==='exploration-site')return this.inspectDiscovery(target.key);
    if(target.kind==='exploration-exit')return this.leaveDiscoveryRoom();
    if(target.kind==='aerie-study'){
      const s=this.interior?.id===AERIE_ID&&observationNear(this.interior.actor);
      if(!s||target.key!==s.id)return false;
      this.explorationNotice(s.text+this.missionEvent('aerie:'+s.id),12);return true;
    }
    if(target.kind==='cave-relic'){const r=collectCaveRelic(this,target.key,saveTownWallet);if(r.message)this.explorationNotice(r.message,8);return r.ok;}
    if(target.kind==='exploration-lore'){
      const notes={eco:'Cristais azuis iluminam um lago raso entre as pedras.',
        teia:'Os casulos antigos ainda guardam restos de uma expedição.',
        atalho:'As caixas vazias têm a mesma marca das Ruínas do Vigia.',
        'mina-ambar':AMBER_MINE_LORE};
      const r=this.interior,site=r&&EXPLORATION_ROOMS[r.id]?.tiles.find(t=>['k','s','b'].includes(t.tile));
      if(!site||Math.hypot(r.actor.x-site.x*50,r.actor.y-site.z*50)>69)return false;
      this.explorationNotice((r.id==='eco'&&this.recordStory('eco'))||notes[r.id],12);return true;
    }
    if(target.kind==='exploration-disarm'){
      if(this.interior||!explorationNear(this.player,TRAP))return false;
      this.explorationTrap=true;this.explorationNotice('O selo da teia se apagou. A trilha está livre.');return true;
    }
    if(target.kind==='valley-door')return this.enterValley(target.key);
    if(target.kind.startsWith('valley-'))return this.valleyInteraction(target);
    if(target.kind==='sea-gateway'){
      if(this.state!=='playing'||this.interior||!this.villageActive||Math.hypot(this.player.x-FERRY.x,this.player.y-FERRY.y)>FERRY.range)return false;
      const r=newSeaRoom();r.outsideGaze={...this.gaze};this.interior=r;this.afterValleyTransition();
      this.interactionMessage='Porto da Vigia. Há um barco no fim do cais. Abra a carta náutica para ver as rotas.';this.interactionMessageTime=8;
      return true;
    }
    if(target.kind==='sea'){
      const r=this.interior;if(this.state!=='playing'||r?.id!==SEA_ID)return false;
      const outcome=seaAction(r,target.key);if(!outcome)return false;
      if(outcome.leave){this.interior=r.cityFerryReturn?.id===CITY_ID?r.cityFerryReturn:null;this.afterValleyTransition();this.gaze=r.outsideGaze;this.syncLook();this.updateInteractionTarget();}
      else if(Number.isFinite(outcome.yaw)){this.gaze={yaw:outcome.yaw,pitch:-.09};this.input.reset();}
      this.interactionMessage=outcome.text??(r.cityFerryReturn?'De volta ao Cais do Rio.':'De volta à margem do rio.');this.interactionMessageTime=6;
      this.updateInteractionTarget();this.ui.update(this,true);return true;
    }
    if(target.kind==='room-door')return this.enterRoom(target.key);
    if(target.kind==='planet-gate')return this.enterPlanet(target.key);
    if(target.kind==='planet-site'){
      const room=this.interior;
      if(this.state!=='playing'||!room||!isPlanet(room.id)||planetSiteNear(room.id,room.actor.x/50,room.actor.y/50)?.id!==target.key)return false;
      const s=this.expeditions[room.id],result=inspectPlanet(room.id,target.key,s);
      if(!result)return false;
      if(result.changed){saveExpedition(room.id,s);this.audio.play(target.key==='altar'?'level':'pickup');}
      this.explorationNotice(result.text,9);return true;
    }
    if(target.kind==='whisper-enter')return this.enterWhisper();
    if(target.kind==='whisper-exit')return this.leaveRoom();
    if(target.kind==='whisper-action'){const result=whisperAction(this,target.key,saveTownWallet);if(!result)return false;this.explorationNotice(result,8);return true;}
    if(target.kind==='room-exit')return this.leaveRoom();
    if(target.kind==='room-cave')return this.goDeeper(CAVE_ID);
    if(target.kind==='room-abandoned')return this.goDeeper(ABANDONED_ID);
    if(target.kind==='room-workshop'){this.ui.openVillagePanel?.(this.ui.el?.['world-interact']);return true;}
    if(target.kind==='farm-panel'){this.ui.openVillagePanel?.();return true;}
    if(target.kind==='farm'){
      if(target.farmAction?.startsWith('orchard:')&&(!this.villageActive||this.interior||
        !nearbyOrchardTargets(this.farm,this.player).some(o=>o.key===target.key&&o.farmAction===target.farmAction)))return false;
      const id=target.farmAction==='plant'?{plotId:target.key,cropId:this.farmSeed}:target.key;
      const result=farmAction(target.farmAction,id);
      this.farm=result.farm;
      if(result.ok)this.campaign=getCampaign();
      this.interactionMessage=result.message;this.interactionMessageTime=2.5;
      this.addText(result.message,target.x,target.y-18,result.ok?'#fff0a3':'#ffd2b3');
      this.updateInteractionTarget();this.ui.update(this,true);
      return result.ok;
    }
    let result;
    if(target.kind==='site')result=startConstruction(target.region,target.key);
    else if(target.kind==='worker')result=hireWorker(target.region,target.key);
    else if(target.kind==='repair')result=repairFortress(target.region);
    else if(target.kind==='resource'){
      const index=this.resourceNodes.findIndex(node=>node.id===target.key),node=this.resourceNodes[index];
      if(!node)return false;
      this.campaign=gatherMaterials(node.kind==='wood'?node.value:0,node.kind==='stone'?node.value:0);
      this.resourceNodes.splice(index,1);
      this.interactionMessage=node.kind==='wood'?`+${node.value} madeira coletada.`:`+${node.value} pedra minerada.`;
      this.interactionMessageTime=2.2;this.addText(node.kind==='wood'?`+${node.value} MADEIRA`:`+${node.value} PEDRA`,node.x,node.y-25,node.kind==='wood'?'#a8e7a2':'#c8d6dd');
      return true;
    }
    else result=advanceRegion();
    this.interactionMessage=result.reason;this.interactionMessageTime=3;
    if(result.ok){
      this.campaign=result.state;
      if(target.kind==='site')this.addText('✦ CANTEIRO DEMARCADO ✦',target.x,target.y-42,'#f2d493');
      if(target.kind==='worker')this.addText('✦ TRABALHADOR CONTRATADO ✦',target.x,target.y-42,'#a8e7a2');
      if(target.kind==='repair')this.addText('✦ FORTALEZA REPARADA ✦',target.x,target.y-42,'#a8e7a2');
      if(target.kind==='gate'){
        this.player.x=result.state.region*1800+200;this.player.y=0;
        this.player.hp=this.player.maxHp;this.enemies=[];this.enemyShots=[];
        this.addText('✦ NOVA FRONTEIRA ✦',this.player.x,this.player.y-86,'#f5d28d');
      }
    }
    return result.ok;
  }
  render(){this.renderer.render(this);}
  frame(now){
    if(this.state!=='playing')return;
    const dt=Math.min(.05,Math.max(0,(now-this.lastTick)/1000));
    this.lastTick=now;this.frameDt=dt;
    if(this.safeZoneOpen){
      this.raf=requestAnimationFrame(this.frame);
      return;
    }
    if(!this.paused)this.step(dt);
    if(this.state==='playing'){
      this.render();this.ui.renderMinimap?.(this);this.raf=requestAnimationFrame(this.frame);
    }
  }
  destroy(){
    this.startRequest=null;this.flushCalendar?.();window.removeEventListener('pagehide',this.flushCalendar);
    cancelAnimationFrame(this.raf);this.input.destroy();this.ui.disposeFieldKit?.();this.ui.heroPreview?.destroy();this.renderer.destroy();
    window.removeEventListener('resize',this.resize);
    document.removeEventListener('visibilitychange',this.visibility);
  }
}
