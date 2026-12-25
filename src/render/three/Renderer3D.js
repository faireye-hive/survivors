import {activeWeapon} from '../../data/activeWeapon.js';
import {canUseCombatActions} from '../../systems/Combat.js';
import {CITY_ID} from '../../world/SantuarioCity.js';
import {buildSantuarioCity,cityEntranceMarker} from './SantuarioCityScene.js';
import {FieldResidents} from './assets/fauna/FieldResidents.js';
import {ROOST} from '../../world/SunsetFlight.js';
import {frontierPortal,SANCTUARY_PORTAL} from '../../world/FrontierPortal.js';
import {createStoryCloth} from './assets/StoryCloth.js';
import {createTownActors} from './TownActors.js';
import {createOrcVillageScenery} from './OrcVillageScenery.js';
import {ORC_VILLAGE} from '../../world/OrcVillage.js';
import {createVillageGardens} from './assets/VillageGardens.js';
import {isAdventure} from '../../data/territories.js';
import {cinderHeight,cinderFallHeight} from '../../world/Cinder.js';
import {createValleySurface} from './assets/ValleySurface.js';
import {valleyArea} from '../../world/Valley.js';
import {createOrchardScenery} from './OrchardScenery.js';
import {createFarmlandScenery} from './FarmlandScenery.js';
import {inFarmland} from '../../world/Farmland.js';
import * as T from 'three';
import {worldHero,eyeHeight} from './assets/HumanScale.js';
import {creature,animateActor,part,group,geometry,material,compileModel,disposeModelResources} from './Models.js';
import {Terrain,UNIT,createFortress,createVillagePerimeter,createGate,disposeEnvironment} from './Environment.js';
import {REGIONS,SITE_POSITIONS} from '../../storage/Campaign.js';
import {threatAt} from '../../data/difficulty.js';
import {createAetherOre} from './assets/AetherOre.js';
import {CombatEffects,drawCombatText} from './CombatEffects.js';
import {createPotteryDistrict} from './assets/olaria/PotteryDistrict.js';
import {createVillageScenery,createNorthDistrict} from './VillageScenery.js';
import {createVillageFarms} from './VillageFarms.js';
import {createVillageTerrain} from './VillageTerrain.js';
import {createVillageRocks} from './VillageRocks.js';
import {VOLCANO_NAME,surfaceElevation,volcanicDistance,onVolcanicTrail} from '../../world/Volcano.js';
import {createVolcanoScenery} from './VolcanoScenery.js';
import {villageElevation} from '../../world/VillageElevation.js';
import {VILLAGE_SITES,VILLAGE_PLOTS,villageFootprint,nearVillageFrontier} from '../../world/Village.js';
import {insideFortress} from '../../world/FortressBounds.js';
import {ExpeditionCompass} from './assets/ExpeditionCompass.js';
import {FIRST,DEFAULT_GAZE,lookDirection} from '../../core/CameraView.js';
import {createFerryMarker} from './assets/ArchipelagoScenery.js';
import {FERRY,groundAt,ISLES} from '../../world/Archipelago.js';
import {CAVE_ID,caveGround} from '../../world/Cave.js';
import {SEWER_ID} from '../../world/Sewer.js';
import {createSurfaceHatches} from './assets/SewerScenery.js';
import {buildInteriorScene} from './InteriorScenes.js';
import {createKitchenScenery} from './KitchenScenery.js';
import {kitchenTier} from '../../world/CommunityKitchen.js';
import {buildPickup} from './Opponents.js';
import {loadDragonArt} from './assets/aerie/Delivery.js';
import {AERIE_ROUTE} from '../../world/DragonAerie.js';

const [aerieX,aerieZ]=AERIE_ROUTE.at(-1);
const flat=()=>0;
const elevatedPlots=Object.fromEntries(Object.entries(VILLAGE_PLOTS).map(([id,a])=>[
  id,{...a,elevation:villageElevation(a.x/UNIT,a.y/UNIT)+.008}
]));

import {buildValleySky} from './ValleySky.js';

export class Renderer3D{
  constructor(canvas){
    this.canvas=canvas;
    this.gpu=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.gpu.setClearColor('#849883');this.gpu.outputColorSpace=T.SRGBColorSpace;
    this.gpu.toneMapping=T.ACESFilmicToneMapping;this.gpu.toneMappingExposure=1.17;
    this.gpu.shadowMap.enabled=true;this.gpu.shadowMap.type=T.PCFShadowMap;
    this.scene=new T.Scene();this.scene.background=new T.Color('#849883');this.scene.fog=new T.Fog('#849883',34,65);
    this.camera=new T.PerspectiveCamera(43,1,.1,110);
    const hemi=new T.HemisphereLight('#eef1d9','#5d584a',2.05);this.scene.add(hemi);
    this.sun=new T.DirectionalLight('#ffe0af',3.45);this.sun.position.set(-9,18,9);this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(2048,2048);Object.assign(this.sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.5,far:65});
    this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.0003;this.scene.add(this.sun,this.sun.target);
    const rim=new T.DirectionalLight('#b7d5d5',.65);rim.position.set(8,7,-9);this.scene.add(rim);
    this.valleySky=buildValleySky(this.scene,hemi,this.sun,rim);
    this.terrain=new Terrain(this.scene);this.interiors=new Map();this.collections=new Map();this.forts=new Map();this.textures=new Map();
    this.hero=null;this.heroClass=null;this.zoom=.84;
    this.motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.onWheel=e=>{if(this.firstPerson||this.canvas.style.pointerEvents==='none')return;e.preventDefault();this.zoom=T.MathUtils.clamp(this.zoom+e.deltaY*.0005,.72,1.4);};
    canvas.addEventListener('wheel',this.onWheel,{passive:false});
    this.overlay=document.createElement('canvas');this.overlay.className='world-overlay';this.overlay.setAttribute('aria-hidden','true');canvas.after(this.overlay);
    this.overlayCtx=this.overlay.getContext('2d');
    this.banner=document.createElement('div');this.banner.className='world-event-banner';this.banner.hidden=true;
    this.bannerTitle=document.createElement('strong');this.bannerText=document.createElement('span');this.banner.append(this.bannerTitle,this.bannerText);canvas.parentElement.append(this.banner);

  }
  resize(width,height,dpr){
    this.width=width;this.height=height;this.dpr=dpr;this.gpu.setPixelRatio(dpr);this.gpu.setSize(width,height,false);
    this.camera.aspect=width/height;this.camera.updateProjectionMatrix();
    this.overlay.width=Math.round(width*dpr);this.overlay.height=Math.round(height*dpr);
  }
  label(text,width=2.5,height=.3,color='#f5ead0'){
    const key=text+color;
    if(!this.textures.has(key)){
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=112;
      const c=canvas.getContext('2d');c.fillStyle='#10252be0';c.beginPath();c.roundRect(3,3,1018,106,18);c.fill();
      c.textAlign='center';c.textBaseline='middle';c.font='600 68px system-ui';c.fillStyle=color;c.fillText(text,512,56,970);
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;this.textures.set(key,texture);
    }
    const sprite=new T.Sprite(new T.SpriteMaterial({map:this.textures.get(key),transparent:true,depthWrite:false}));
    sprite.scale.set(width,height*1.7,1);sprite.userData.ownMaterial=true;return sprite;
  }
  release(root){
    this.scene.remove(root);disposeEnvironment(root);
    root.traverse(o=>{if(o.userData.ownTexture)o.material.map?.dispose();if(o.userData.ownMaterial)o.material.dispose();});
  }
  sync(name,items,make,update){
    if(!this.collections.has(name))this.collections.set(name,new Map());
    const collection=this.collections.get(name),live=new Set();
    for(const item of items){
      if(item.life<=0||item.hp<=0)continue;
      live.add(item);let root=collection.get(item);
      if(!root){root=make(item);collection.set(item,root);this.scene.add(root);}
      update(root,item);
    }
    for(const [item,root] of collection)if(!live.has(item)){this.release(root);collection.delete(item);}
  }
  healthBar(root,color='#e98483'){
    const hp=group(root,[0,2.4,0]);
    const plate=part(hp,'plane','#172c32',[0,0,0],[1,.09,1]);
    const fill=part(hp,'plane',color,[0,0,.005],[.96,.055,1],true);
    for(const layer of [plate,fill]){layer.castShadow=false;layer.receiveShadow=false;}
    hp.userData.fill=fill;root.userData.health=hp;
  }
  renderCompass(game,actor,time){
    const type=game.player.classId;
    if(this.trailCompass?.type!==type){
      this.trailCompass?.dispose();this.trailCompass=new ExpeditionCompass(type);
    }
    this.trailCompass.render(this.gpu,this.camera.aspect,game.gaze??DEFAULT_GAZE,time,
      Math.hypot(actor.vx||0,actor.vy||0)>4,Boolean(this.motionPreference?.matches),
      canUseCombatActions(game)?{weapon:activeWeapon(game),actor,player:game.player}:null);
  }
  isCityAnimalVisible(id){return this.interiors.get(CITY_ID)?.fauna?.visible(id)===true;}
  renderInterior(game){
    const {id,actor,time}=game.interior;
    let setting=this.interiors.get(id);
    if(!setting){
      setting=id===CITY_ID?buildSantuarioCity():buildInteriorScene(id);
      if(!setting)return;
      this.interiors.set(id,setting);
    }
    const first=game.viewMode===FIRST;
    const fov=first?(this.camera.aspect<.8?77:67):43;
    this.firstPerson=first;
    const far=setting.city||setting.northVolcano?150:setting.celestial?420:setting.cinder?205:110;
    if(this.camera.fov!==fov||this.camera.far!==far){
      this.camera.fov=fov;this.camera.far=far;this.camera.updateProjectionMatrix();
    }
    for(const node of setting.cutaway)node.visible=first;
    if(setting.exploration){setting.scene.fog.near=first?10:48;setting.scene.fog.far=first?32:68;}
    if(setting.sewer){
      setting.scene.fog.near=first?15:95;setting.scene.fog.far=first?31:125;
    }
    if(setting.cave){
      setting.scene.fog.near=first?31:140;setting.scene.fog.far=first?64:210;
      setting.update(time,first,Boolean(this.motionPreference?.matches));
    }
    const x=actor.x/UNIT,z=actor.y/UNIT,reduced=Boolean(this.motionPreference?.matches);
    const ground=setting.city||setting.northVolcano||setting.cellar?actor.h:setting.celestial?actor.h:setting.cave?caveGround(x,z):setting.cinder?(cinderHeight(x,z)??0):0;
    setting.room.userData.updateFamily?.(time,reduced,game.interior.guardTime||0);
    if(setting.cinder)setting.room.userData.update?.(time,reduced,game.town?.wallet?.quests?.cinderBell,game.interior.bellBoatAt);
    if(setting.valleyMarker)setting.valleyMarker.visible=Boolean(game.valley?.[setting.valleyKey]);
    if(setting.valley){
      if(setting.scene.fog){setting.scene.fog.near=first?10:35;setting.scene.fog.far=first?38:70;}
      setting.room.userData.update?.(time,Boolean(this.motionPreference?.matches),game.valley);
    }
    if(setting.celestial)setting.room.userData.update?.(time,reduced,{x,z,expedition:game.expeditions?.[id]});
    if(setting.sea)setting.update(game.interior,reduced);
    if(setting.city)setting.update(game,x,z,first,reduced);
    if(setting.northVolcano)setting.update(time,reduced);
    setting.whisper?.(game,time,reduced);
    setting.combat?.(game,time,reduced);
    const walkingLevel=setting.sea?groundAt(ISLES.find(i=>i.id===game.interior.ashore),x,z):ground;
    let camera=this.camera;
    if(first){
      const drop=setting.cinder&&!reduced?cinderFallHeight(game.interior.fall):0;
      const look=game.gaze??DEFAULT_GAZE;
      const dir=lookDirection(drop?{...look,pitch:look.pitch-drop*.012}:look),eye=ground+eyeHeight(game.player.classId)+drop;
      this.camera.position.set(x,eye,z);
      this.camera.lookAt(x+dir.x,eye+dir.y,z+dir.z);
      if(setting.sea)this.camera.position.y+=walkingLevel-ground;
    }else{
      const height=Math.max(12.8,11.05/(.84*Math.max(.32,this.camera.aspect)));
      if(setting.sea){
        const h=Math.max(13,12/Math.max(.6,this.camera.aspect));this.camera.position.set(x+3.2,h,z+h*.81);
        this.camera.lookAt(x,0,z-2.5);
      }else if(setting.city||setting.northVolcano){
        this.camera.position.set(x+7,ground+29,z+20);this.camera.lookAt(x,ground,z-4);
      }else if(setting.celestial){
        // Follow the player and show the next steps, rather than shrinking
        // the entire 100-metre route into a tiny map.
        this.camera.position.set(x+2,ground+20,z+6.5);
        this.camera.lookAt(x,ground,z-4.5);
      }else if(setting.cinder){
        this.camera.position.set(x+10,ground+39,z+22);
        this.camera.lookAt(x,ground,z-9);
      }else if(setting.exploration){
        const b=setting.exploration.bounds;
        const aspect=Math.max(.2,this.camera.aspect);
        const span=setting.room.userData.updateFamily||setting.whisper?Math.max(28,b.bottom-b.top+1.5,(b.right-b.left+1.5)/aspect):Math.max(28,23/aspect);
        const width=span*this.camera.aspect;
        camera=this.discoveryOverview??=new T.OrthographicCamera(-1,1,1,-1,.1,75);
        Object.assign(camera,{left:-width/2,right:width/2,top:span/2,bottom:-span/2});
        camera.up.set(0,0,-1);camera.position.set(0,42,0);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
      }else if(setting.valley){
        const aspect=Math.max(.20,this.camera.aspect),span=Math.max(27,19/aspect),width=span*aspect;
        camera=this.valleyOverview??=new T.OrthographicCamera(-1,1,1,-1,.1,90);
        Object.assign(camera,{left:-width/2,right:width/2,top:span/2,bottom:-span/2});
        camera.up.set(0,0,-1);camera.position.set(0,38,-2.5);camera.lookAt(0,0,-2.5);
        camera.updateProjectionMatrix();
      }else if(id===SEWER_ID||id===CAVE_ID){
        const center=setting.cave?1:0;
        const span=setting.cave?69:43,horizontal=setting.cave?61:49;
        const aspect=Math.max(.20,this.camera.aspect),height=Math.max(span,horizontal/aspect),width=height*aspect;
        camera=this.sewerOverview??=new T.OrthographicCamera(-1,1,1,-1,.1,150);
        Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
        camera.up.set(0,0,-1);camera.position.set(0,setting.cave?76:55,center);camera.lookAt(0,0,center);
        camera.updateProjectionMatrix();
      }else{
        this.camera.position.set(.75,height,6.9);this.camera.lookAt(0,.25,0);
      }
      if(!this.roomHero||this.roomHeroForm!==game.player.classId){
        if(this.roomHero){this.roomHero.removeFromParent();this.release(this.roomHero);}
        this.roomHero=worldHero(game.player.classId);
        this.roomHeroForm=game.player.classId;
      }
      if(this.roomHero.parent!==setting.scene)setting.scene.add(this.roomHero);
      this.roomHero.position.set(x,walkingLevel,z);
      animateActor(this.roomHero,actor,time,{reducedMotion:Boolean(this.motionPreference?.matches)});
    }
    if(this.roomHero)this.roomHero.visible=!first;
    camera.updateMatrixWorld();
    this.banner.hidden=true;
    const c=this.overlayCtx;
    if(c){
      c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);
    }
    if(setting.city)setting.sky.update(game.town.economy,camera,x,walkingLevel,z,this.dpr,reduced);
    this.gpu.render(setting.scene,camera);
    if(setting.city)this.cityRenderInfo={...this.gpu.info.render,fauna:{...setting.fauna.stats}};
    if(first)this.renderCompass(game,actor,time);
  }
  render(game){
    if(game.interior){this.renderInterior(game);return;}
    const p=game.player,t=game.worldTime??game.elapsed,px=p.x/UNIT,pz=p.y/UNIT;
    const ground=game.villageActive?surfaceElevation:flat,py=ground(px,pz);
    const closeVillage=game.villageActive&&Math.hypot(px,pz)<16;
    const overview=closeVillage?1.16:1;
    const angle=closeVillage?Math.min(3.8,4.7*(this.camera.aspect||1)):0;
    const first=game.state==='playing'&&game.viewMode===FIRST;
    const fov=first?(this.camera.aspect<.8?77:67):43;
    this.firstPerson=first;
    const localOrcs=game.villageActive&&Math.hypot(px-ORC_VILLAGE.center.x,pz-ORC_VILLAGE.center.z)<46;
    if(localOrcs&&!this.orcVillage){this.orcVillage=createOrcVillageScenery();this.scene.add(this.orcVillage);}
    if(this.orcVillage)this.orcVillage.visible=localOrcs;
    const nearFerry=game.villageActive&&Math.hypot(px-FERRY.x/50,pz-FERRY.y/50)<45;
    if(nearFerry&&!this.ferrySign){this.ferrySign=createFerryMarker();this.ferrySign.position.y=ground(FERRY.x/50,FERRY.y/50);this.scene.add(this.ferrySign);}
    if(this.ferrySign)this.ferrySign.visible=nearFerry;
    const localTown=game.villageActive&&px> -50&&px<38&&pz> -49&&pz<39;
    if((localTown||localOrcs)&&!this.townActors)this.townActors=createTownActors(this.scene);
    if(this.townActors)this.townActors.root.visible=localTown||localOrcs;
    const landmarkDistance=game.villageActive?volcanicDistance(px,pz):Infinity;
    // Keep the western skyline visible without extending the terrain tile pool.
    // Blend fog at the edge of the vista so the whole scene cannot pop.
    const vista=Math.max(0,Math.min(1,(136-landmarkDistance)/26));
    const far=vista>0?158:110;
    if(this.camera.fov!==fov||this.camera.far!==far){this.camera.fov=fov;this.camera.far=far;this.camera.updateProjectionMatrix();}
    const crater=onVolcanicTrail(game,p);
    this.scene.fog.near=(first?17:34)+(first?25:13)*vista;
    this.scene.fog.far=(first?52:65)+(first?81:75)*vista;
    if(first){
      const d=lookDirection(game.gaze??DEFAULT_GAZE);
      const eye=py+eyeHeight(p.classId);
      this.camera.position.set(px,eye,pz);
      this.camera.lookAt(px+d.x,eye+d.y,pz+d.z);
    }else{
      const wide=crater?1.46:1;
      this.camera.position.set(px+angle,py+21*this.zoom*overview*wide,pz+17*this.zoom*overview*wide);
      this.camera.lookAt(px,py+.2,pz);
    }
    this.valleySky.update(game.town?.economy,this.camera,px,py,pz,this.dpr,Boolean(this.motionPreference?.matches));
    if(game.villageActive){
      if(!this.citySign){this.citySign=cityEntranceMarker(surfaceElevation);this.scene.add(this.citySign);}
      this.citySign.visible=true;
      if(!this.aeriePrefetched&&Math.abs(px-aerieX)<20&&Math.abs(pz-aerieZ)<20){
        this.aeriePrefetched=true;
        loadDragonArt().catch(()=>{}); // Entering offers an explicit retry.
      }
      if(!this.valleySurface&&(Math.abs(px)>11||Math.abs(pz)>18)){
        this.valleySurface=createValleySurface();this.scene.add(this.valleySurface);
      }
      if(this.valleySurface){
        this.valleySurface.visible=px> -139&&px<115&&Math.abs(pz)<108;
        if(this.valleySurface.visible)this.valleySurface.userData.update?.(t,Boolean(this.motionPreference?.matches),game.explorationTrap,game.town?.wallet?.rainArchive,this.valleySky.daylight);
      }
      if(!this.volcano&&vista>0){
        this.volcano=createVolcanoScenery();this.scene.add(this.volcano.group);
      }
      if(this.volcano){
        this.volcano.group.visible=vista>0;
        if(this.volcano.group.visible)this.volcano.update(t,Boolean(this.motionPreference?.matches));
      }
      if(!this.villageScenery){
        this.villageScenery=createVillageScenery();
        this.sewerHatches=createSurfaceHatches();this.scene.add(this.sewerHatches);
        this.villageFarms=createVillageFarms();
        this.villageTerrain=createVillageTerrain();
        this.villageGardens=createVillageGardens();
        this.villageRocks=createVillageRocks();
        this.farmlandScenery=createFarmlandScenery();
        this.orchard=createOrchardScenery();this.farmlandScenery.add(this.orchard.root);
        this.scene.add(this.villageTerrain,this.villageGardens,this.villageRocks,this.villageScenery,this.villageFarms.group,this.farmlandScenery);
      }
      const area=villageFootprint(game),signature=area.right+':'+area.top+':'+Boolean(game.farm?.upgrades?.some(u=>u.id==='tower'&&u.owned));
      if(this.villageFootprintKey!==signature){
        if(this.villagePerimeter)this.release(this.villagePerimeter);
        this.villagePerimeter=createVillagePerimeter(game);this.scene.add(this.villagePerimeter);this.villageFootprintKey=signature;
      }
      // Defer the newer blocks until they can enter the view, then retain their
      // small static buffers. Frustum culling handles individual block groups.
      if(!this.northDistrict&&Math.abs(px)<34&&pz<2&&pz> -42){
        this.northDistrict=createNorthDistrict();
        this.northDistrict.add(createPotteryDistrict());
        this.storyCloth=createStoryCloth();this.northDistrict.add(this.storyCloth);
        this.scene.add(this.northDistrict);
        this.communityKitchen=createKitchenScenery();this.northDistrict.add(this.communityKitchen.group);
      }
      if(this.communityKitchen)this.communityKitchen.update(kitchenTier(game.town?.wallet?.kitchen));
      if(this.northDistrict)this.northDistrict.visible=Math.abs(px)<44&&pz> -48&&pz<18;
      const visible=Math.abs(px)<40&&Math.abs(pz)<38;
      this.farmlandScenery.visible=this.villageTerrain.visible=this.villageGardens.visible=this.villageRocks.visible=this.villageScenery.visible=this.villageFarms.group.visible=this.villagePerimeter.visible=visible;
      if(visible&&game.farm&&this.lastFarm!==game.farm){this.villageFarms.update(game.farm,elevatedPlots);this.orchard.update(game.farm.orchard);this.lastFarm=game.farm;}
    }
    this.camera.updateMatrixWorld();
    this.terrain.update(game);
    if(this.heroClass!==p.classId){
      if(this.hero)this.release(this.hero);
      this.hero=worldHero(p.classId);this.scene.add(this.hero);this.heroClass=p.classId;
      const marker=part(this.hero,'ring','#e6d6a1',[0,.035,0],[.49,.49,.49],true);
      marker.material=new T.MeshBasicMaterial({color:'#e6d6a1',transparent:true,opacity:.37,depthWrite:false});
      marker.userData.ownMaterial=true;marker.castShadow=false;marker.receiveShadow=false;marker.rotation.x=-Math.PI/2;
      this.hero.userData.playerMarker=marker;
      this.canvas.dataset.heroModel=this.hero.userData.asset||'procedural';
    }
    const reducedMotion=this.motionPreference?.matches||false;
    (this.fieldResidents??=new FieldResidents(this.scene)).update(game,ground,reducedMotion);
    this.terrain.grass.setWind(t,reducedMotion);
    this.hero.position.set(px,py,pz);
    const motion=animateActor(this.hero,p,t,{reducedMotion});
    this.hero.userData.playerMarker.visible=!(p.inv>0);
    if(this.canvas.dataset.heroMotion!==motion.label)this.canvas.dataset.heroMotion=motion.label;
    const nearby=a=>Math.abs(a.x-p.x)<1400&&Math.abs(a.y-p.y)<1400;
    this.storyCloth?.userData.read(game.town?.wallet?.quests?.mainStory);
    if(this.townActors?.root.visible){
      let people=localTown?game.town?.people??[]:[];
      if(localOrcs){
        const guards=game.enemies.filter(e=>nearby(e)&&e.hp>0&&e.territory?.faction==='orc').map(e=>({
          id:e.territory.id,role:'orc-guard',x:e.x/UNIT,z:e.y/UNIT,
          yaw:Math.hypot(e.vx,e.vy)>3?Math.atan2(e.vx,e.vy):Math.PI/2-(e.facing||0),moving:Math.hypot(e.vx,e.vy)>3
        }));
        people=[...people,...(game.orcLife?.people??[]),...guards];
      }
      this.townActors.update(people,t,{x:px,z:pz},reducedMotion);
    }
    // A companion is a presentation actor, never an enemy/drop/hitbox.
    const friend=game.familiarPosition;
    this.familiarActor??={type:'bat',id:9,vx:0,vy:0};
    if(friend&&nearby(friend)){
      if(!this.familiar){this.familiar=creature('bat');this.familiar.scale.setScalar(.50);this.scene.add(this.familiar);}
      this.familiar.visible=true;this.familiarActor.facing=friend.facing;
      this.familiar.position.set(friend.x/UNIT,ground(friend.x/UNIT,friend.y/UNIT)+.68,friend.y/UNIT);
      animateActor(this.familiar,this.familiarActor,t,{reducedMotion});
    }else if(this.familiar)this.familiar.visible=false;
    this.sync('enemies',game.enemies.filter(nearby),e=>{
      const root=e.territory?.faction==='orc'?group():creature(e.type);root.userData.baseScale=root.scale.x;
      root.scale.multiplyScalar(e.miniBoss?1.85:e.boss?1.23:e.elite?1.2:1);
      this.healthBar(root,e.boss||e.elite?'#f4ce83':e.miniBoss?'#7adad5':'#e98483');
      if(root.userData.healthHeight)root.userData.health.position.y=root.userData.healthHeight;
      if(e.elite){const ring=part(root,'ring','#efd28a',[0,.04,0],[.72,.72,.72],true);ring.rotation.x=-Math.PI/2;ring.castShadow=false;ring.receiveShadow=false;}
      return root;
    },(root,e)=>{
      root.position.set(e.x/UNIT,ground(e.x/UNIT,e.y/UNIT),e.y/UNIT);
      if(e.territory?.faction!=='orc')animateActor(root,e,t,{reducedMotion});
      const hp=root.userData.health;hp.visible=e.hp<e.maxHp||e.boss||e.miniBoss;
      hp.quaternion.copy(this.camera.quaternion);const fraction=Math.max(0,e.hp/e.maxHp);
      hp.userData.fill.scale.x=.96*fraction;hp.userData.fill.position.x=-(1-fraction)*.48;
      if(e.rushWarmup>0||e.novaWarmup>0||e.meleeWindup>0){
        if(!root.userData.telegraph){const ring=part(root,'ring','#f6b66e',[0,.05,0],[.9,.9,.9],true);ring.rotation.x=-Math.PI/2;ring.castShadow=false;ring.receiveShadow=false;root.userData.telegraph=ring;}
        root.userData.telegraph.visible=true;root.userData.telegraph.rotation.z=t*3;
        const radius=e.meleeWindup>0?(e.radius+game.player.radius+18)/UNIT/Math.max(.01,root.scale.x):.9;root.userData.telegraph.scale.setScalar(radius);
        root.userData.telegraph.material=material(e.novaWarmup>0?'#e5a1ed':'#f6b66e',true);
      }else if(root.userData.telegraph)root.userData.telegraph.visible=false;
    });
    for(let i=0;i<game.campaign.fortresses.length;i++){
      const fort=game.campaign.fortresses[i],signature=JSON.stringify([fort.buildings,fort.workers,Math.round(fort.integrity),fort.project?.type||null]);
      let entry=this.forts.get(i);
      if(!entry||entry.signature!==signature){
        if(entry)this.release(entry.root);
        const root=createFortress(i,fort,this.label.bind(this),i===0&&game.villageActive);this.scene.add(root);entry={root,signature};this.forts.set(i,entry);
      }
      entry.root.visible=Math.abs(px-i*36)<25;
      const construction=fort.project;
      if(construction){
        const progress=Math.min(1,construction.progress/construction.required);
        if(construction.type==='wall')entry.root.userData.palisade.visible=progress<.2&&!fort.buildings.wall;
        for(const asset of entry.root.userData.constructionAssets||[])asset.userData.setProgress?.(progress);
        for(const pile of entry.root.userData.materialPiles||[]){
          const stored=pile.kind==='wood'?construction.woodDelivered/construction.woodRequired:construction.stoneDelivered/construction.stoneRequired;
          pile.mesh.visible=Number.isFinite(stored)?stored>=pile.threshold:progress>=pile.threshold;
        }
      }
      for(let wi=0;wi<entry.root.userData.workers.length;wi++){
        const actor=entry.root.userData.workers[wi],home=actor.userData.home,role=actor.userData.workerRole;
        const sites=i===0&&game.villageActive?VILLAGE_SITES:SITE_POSITIONS;
        const worksite=fort.project&&sites[fort.project.type];
        const dest=worksite?[worksite.x/UNIT,worksite.y/UNIT]:role==='guard'?[6,0]:role==='lumberjack'?[sites.lumber.x/UNIT,sites.lumber.y/UNIT]:[sites.quarry.x/UNIT,sites.quarry.y/UNIT];
        const blend=(Math.sin(t*.48+wi*2.1)+1)*.5;
        const wx=T.MathUtils.lerp(home[0],dest[0],blend),wz=T.MathUtils.lerp(home[1],dest[1],blend);
        actor.position.set(wx,.1+ground(wx+i*36,wz),wz);
        animateActor(actor,{vx:dest[0]-home[0],vy:dest[1]-home[1],facing:Math.atan2(dest[1]-home[1],dest[0]-home[0])},t);
      }
      const progressBar=entry.root.userData.project;
      progressBar.root.visible=!!fort.project;
      if(fort.project){const pos=(i===0&&game.villageActive?VILLAGE_SITES:SITE_POSITIONS)[fort.project.type],fraction=Math.min(1,fort.project.progress/fort.project.required);progressBar.root.position.set(pos.x/UNIT,2.5+ground(i*36+pos.x/UNIT,pos.y/UNIT),pos.y/UNIT);progressBar.root.quaternion.copy(this.camera.quaternion);progressBar.fill.scale.x=1.7*fraction;progressBar.fill.position.x=-(1-fraction)*.85;}
    }
    for(const [i,entry] of this.forts)if(i>=game.campaign.fortresses.length){this.release(entry.root);this.forts.delete(i);}
    const region=game.campaign.region;
    if(this.gateRegion!==region){
      if(this.gate)this.release(this.gate);this.gate=null;this.gateRegion=region;
      if(REGIONS[region+1]){
        const p=frontierPortal(game),sanctuary=p===SANCTUARY_PORTAL;
        this.gate=createGate(this.label.bind(this),REGIONS[region+1],sanctuary);
        this.gate.position.set(p.x/UNIT,sanctuary?ground(p.x/UNIT,p.y/UNIT):0,p.y/UNIT);
        this.gate.rotation.y=p.yaw;this.scene.add(this.gate);
      }
    }
    if(this.gate){this.gate.userData.ring.rotation.z=Math.sin(t)*.04;this.gate.userData.portal.scale.x=.61+Math.sin(t*3)*.025;}
    this.sync('resources',game.resourceNodes.filter(nearby),node=>{
      if(node.kind!=='wood')return createAetherOre({seed:`stone:${node.x}:${node.y}`,id:String(node.id??`${node.x}:${node.y}`),scale:.62});
      const root=group();
      const forest=this.terrain.forest;
      const tree=forest.detailed[2+(Math.abs(Math.round(node.x+node.y))%2)];
      const sapling=new T.Mesh(tree.geometry,forest.material);
      sapling.scale.set(.56,.51,.56);
      sapling.rotation.y=(Math.abs(node.x)%315)*.02;
      sapling.castShadow=true;sapling.receiveShadow=true;
      root.add(sapling);
      return root;
    },(root,node)=>root.position.set(node.x/UNIT,ground(node.x/UNIT,node.y/UNIT),node.y/UNIT));
    this.sync('drops',game.drops.filter(nearby),drop=>buildPickup(drop,{group,part,compileModel}),
      (root,drop)=>{
        root.position.set(drop.x/UNIT,ground(drop.x/UNIT,drop.y/UNIT)+.08+Math.sin(t*4+drop.x)*.05,drop.y/UNIT);
        root.userData.item.rotation.y=t*(drop.kind==='relic'?1.1:.7);
      });
    this.combatEffects??=new CombatEffects(this.scene,UNIT);
    this.combatEffects.update(game,this.height,this.dpr,this.hero,ground);
    this.hero.visible=!first;
    if(!this.eagleRequested&&game.villageActive&&Math.hypot(px-ROOST.x,pz-ROOST.z)<28){
      this.eagleRequested=true;import('./assets/flight/EagleArt.js').then(({createEagleRoost})=>{
        if(this.eagleClosed)return;this.flightRoost=createEagleRoost();this.scene.add(this.flightRoost.root);
      }).catch(()=>{this.eagleLoadFailed=true;});
    }
    this.flightRoost?.update(game,this,first);
    this.gpu.render(this.scene,this.camera);
    if(first&&!game.eagleFlight)this.renderCompass(game,p,t);
    this.renderOverlay(game);
  }
  renderOverlay(game){
    const c=this.overlayCtx;if(!c)return;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);
    drawCombatText(c,game.floatTexts,this.camera,this.width,this.height,UNIT,this.combatEffects?.reducedMotion,game.villageActive?surfaceElevation:flat);
    const banner=game.eventBanner;this.banner.hidden=game.state!=='playing'||!(banner?.remaining>0);
    if(!this.banner.hidden){this.bannerTitle.textContent=banner.title;this.bannerText.textContent=banner.subtitle;}
    const label=document.getElementById('threat-label');
    if(label){
      const safe=insideFortress(game,game.player),volcano=onVolcanicTrail(game,game.player);
      const fighting=isAdventure(game)&&game.enemies.some(e=>e.hp>0&&e.territory?.state==='chase');
      const area=valleyArea(game.player)?.toUpperCase()??(nearVillageFrontier(game,game.player)?'TRILHAS DO SANTUÁRIO':'EXPLORAÇÃO');
      let stage,text;
      if(volcano){stage='safe';text=VOLCANO_NAME.toUpperCase()+' · TRILHA DO CUME';}
      else if(safe){
        stage='safe';text=game.villageActive&&game.player.y>350&&inFarmland(game.player.x,game.player.y)?'ZONA SEGURA · FAZENDA':'ZONA SEGURA · SANTUÁRIO';
      }else if(isAdventure(game)){stage=fighting?'4':'safe';text=area+' · '+(fighting?'EM COMBATE':'LIVRE');}
      else{
        const threat=threatAt(game.elapsed);
        stage=String(threat.stage);text=valleyArea(game.player)?.toUpperCase()??(nearVillageFrontier(game,game.player)?
          'TRILHAS DO SANTUÁRIO · RONDAS':`AMEAÇA ${['I','II','III','IV'][threat.stage-1]} · ${threat.label.toUpperCase()}`);
      }
      if(label.dataset.stage!==stage)label.dataset.stage=stage;
      if(label.textContent!==text)label.textContent=text;
    }
  }
  destroy(){
    this.eagleClosed=true;this.flightRoost?.dispose();
    this.canvas.removeEventListener('wheel',this.onWheel);this.overlay.remove();this.banner.remove();
    for(const collection of this.collections.values())for(const root of collection.values())this.release(root);
    for(const fort of this.forts.values())this.release(fort.root);
    for(const setting of this.interiors.values()){
      setting.dispose?.();setting.room.userData.disposeFamily?.();
      setting.room.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
      setting.room.removeFromParent();this.release(setting.room);setting.shadow?.dispose();
    }
    this.interiors.clear();
    if(this.roomHero){this.roomHero.removeFromParent();this.release(this.roomHero);}
    if(this.hero)this.release(this.hero);if(this.gate)this.release(this.gate);this.combatEffects?.destroy();
    if(this.volcano){
      this.volcano.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
      this.release(this.volcano.group);
    }
    if(this.valleySurface){
      this.valleySurface.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
      this.release(this.valleySurface);
    }
    if(this.citySign)this.release(this.citySign);
    if(this.ferrySign){this.ferrySign.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.release(this.ferrySign);}
    if(this.northDistrict)this.release(this.northDistrict);
    if(this.orcVillage)this.release(this.orcVillage);
    this.communityKitchen?.dispose();this.trailCompass?.dispose();this.townActors?.dispose();
    if(this.villageTerrain)this.release(this.villageTerrain);
    if(this.villageGardens)this.release(this.villageGardens);
    this.fieldResidents?.dispose();
    if(this.villageRocks)this.release(this.villageRocks);
    if(this.sewerHatches)this.release(this.sewerHatches);
    this.orchard?.dispose();
    if(this.farmlandScenery)this.release(this.farmlandScenery);
    if(this.villageScenery)this.release(this.villageScenery);if(this.villagePerimeter)this.release(this.villagePerimeter);this.villageFarms?.dispose();
    this.valleySky.dispose();this.terrain.destroy();this.sun.shadow.dispose();
    for(const texture of this.textures.values())texture.dispose();disposeModelResources();this.gpu.dispose();
  }
}
