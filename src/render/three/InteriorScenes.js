import {NORTH_VOLCANO_ID} from '../../world/NorthVolcano.js';
import {buildNorthVolcano} from './NorthVolcanoScene.js';
import {CELLAR_ID} from '../../world/CityHousing.js';
import {createCityCellar} from './assets/CityCellar.js';
import {WHISPER_ID} from '../../world/WhisperDungeon.js';
import {populateWhisper} from './assets/WhisperScenery.js';
import {AERIE_ID} from '../../world/DragonAerie.js';
import {inhabitDragonVault} from './assets/aerie/Vault.js';
import {CINDER_ID,CINDER_NAME} from '../../world/Cinder.js';
import {createCinderWorld} from './assets/CinderWorld.js';
import {populateCaveCombat} from './assets/CaveCombatScenery.js';
import {EXPLORATION_ROOMS,hasExplorationRoom} from '../../world/ExplorationRooms.js';
import {createExplorationRoom} from './assets/ExplorationRooms.js';
import {CAVE_SHORTCUT,HOUSE_SHORTCUT,isValleyRoom} from '../../world/Valley.js';
import {caveGround} from '../../world/Cave.js';
import {createAbbeyCistern} from './assets/ValleyAbbeyCistern.js';
import {createEstelas} from './assets/ValleyEstelas.js';
import {PLANETS,PLANET_RETURN} from '../../world/CelestialRoutes.js';
import {createPlanetScenery} from './assets/CelestialPlanets.js';
import {CELESTIAL_ID,CELESTIAL_MAP,CELESTIAL_GATES,VOLCANO_RETURN,isPlanet} from '../../world/Celestial.js';
import {createCelestialScenery} from './assets/CelestialScenery.js';
import {buildArchipelago} from './assets/ArchipelagoScenery.js';
import {SEA_ID} from '../../world/Archipelago.js';
import {CAVE_ID,ABANDONED_ID} from '../../world/Cave.js';
import {createLakeCave} from './assets/LakeCave.js';
import {createAbandonedHouse,ABANDONED_HOUSE_OBSTACLES} from './assets/AbandonedHouse.js';
import {SEWER_ID} from '../../world/Sewer.js';
import {createSewerScene} from './assets/SewerScenery.js';
import * as T from 'three';
import { createHouseInterior,HOUSE_OBSTACLES } from './assets/HouseInterior.js';
import {POTTER_HOME_ID,POTTER_STUDIO_SOLIDS} from '../../world/PotteryQuarter.js';
import {addPotterStudio} from './assets/olaria/PotteryDistrict.js';
import { createWorkshopInterior,WORKSHOP_OBSTACLES } from './assets/WorkshopInterior.js';

function addSkyPortal(room,{x,y=0,z},color){
  const portal=new T.Group();
  portal.position.set(x,y+.04,z);
  const mark=new T.Mesh(new T.TorusGeometry(1.27,.045,8,64),new T.MeshBasicMaterial({color,toneMapped:false}));
  mark.rotation.x=-Math.PI/2;portal.add(mark);
  const tip=new T.Mesh(new T.OctahedronGeometry(.29),new T.MeshBasicMaterial({color,toneMapped:false}));
  tip.position.y=1.5;portal.add(tip);room.add(portal);
  for(const mesh of [mark,tip])mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;
}
function addSkySign(room,x,y,z,title,level,color,yaw){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=204;
  const ctx=canvas.getContext('2d');
  ctx.beginPath();ctx.roundRect(9,9,750,186,21);ctx.fillStyle='#211936';ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=5;ctx.stroke();
  ctx.textAlign='center';ctx.fillStyle=color;ctx.font='700 77px Georgia';ctx.fillText(title,384,96);
  ctx.font='700 37px system-ui';ctx.fillText(level==='RETORNO'?level:'ROTA  '+level,384,151);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(4.25,1.13),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide}));
  sign.position.set(x,y,z);sign.rotation.y=yaw;
  sign.userData.ownGeometry=sign.userData.ownMaterial=sign.userData.ownTexture=true;
  room.add(sign);
}

function valleyBeacon(room,point,ground=0){
  const {x,y}=point,mark=new T.Group();mark.position.set(x/50,ground,y/50);
  const sill=new T.Mesh(new T.BoxGeometry(1.28,.19,.62),new T.MeshStandardMaterial({color:'#47665c'}));
  const crystal=new T.Mesh(new T.OctahedronGeometry(.19),new T.MeshBasicMaterial({color:'#bdffe2',toneMapped:false}));
  crystal.position.y=.63;mark.add(sill,crystal);room.add(mark);mark.visible=false;
  for(const o of [sill,crystal])o.userData.ownGeometry=o.userData.ownMaterial=true;
  return mark;
}

const layouts={
  [POTTER_HOME_ID]:{builder:()=>addPotterStudio(createHouseInterior()),obstacles:[...HOUSE_OBSTACLES,...POTTER_STUDIO_SOLIDS],glow:'#f9ba78',where:[-2.8,2,-2.55]},
  [ABANDONED_ID]:{builder:createAbandonedHouse,obstacles:ABANDONED_HOUSE_OBSTACLES,glow:'#7297c7',where:[1,2,-2.2],abandoned:true},
  house:{builder:createHouseInterior,obstacles:HOUSE_OBSTACLES,glow:'#ffab61',where:[-2.8,2,-2.55]},
  workshop:{builder:createWorkshopInterior,obstacles:WORKSHOP_OBSTACLES,glow:'#ff934b',where:[1.95,1.75,-2.55]},
};
export const roomObstacles=id=>layouts[id]?.obstacles??[];
export function buildInteriorScene(id){
  if(id===NORTH_VOLCANO_ID)return buildNorthVolcano();
  if(id===CELLAR_ID)return createCityCellar();
  if(id===SEA_ID)return buildArchipelago();
  if(id===CINDER_ID){
    const scene=new T.Scene();scene.name=CINDER_NAME;
    scene.background=new T.Color('#2c1f2b');scene.fog=new T.Fog('#2c1f2b',58,161);
    const room=createCinderWorld();
    const ash=new T.HemisphereLight('#d4cedb','#ef9068',1.65);
    const fire=new T.DirectionalLight('#ffb383',1.40);fire.position.set(-21,12,57);
    const cool=new T.DirectionalLight('#c9c2ee',1.05);cool.position.set(24,36,-30);
    scene.add(room,ash,fire,cool);
    return {scene,room,cutaway:[],cinder:true};
  }
  if(hasExplorationRoom(id)){
    const scene=new T.Scene();scene.name=EXPLORATION_ROOMS[id].name;
    scene.background=new T.Color('#141b1c');scene.fog=new T.Fog('#141b1c',10,32);
    const room=createExplorationRoom(id),cutaway=[];
    const whisper=id===WHISPER_ID?populateWhisper(room):null,combat=populateCaveCombat(room,id);
    if(id===AERIE_ID){
      inhabitDragonVault(room);
      scene.background=new T.Color('#546773');scene.fog.color.set('#53565e');
      const shaft=new T.DirectionalLight('#d7edff',1.55);shaft.position.set(1,13,-6);scene.add(shaft);
      const embers=new T.PointLight('#ffac69',44,21,1.6);embers.position.set(-.1,4.1,-6.8);scene.add(embers);
    }
    room.traverse(n=>{if(n.userData.explorationRoof)cutaway.push(n);});
    const sky=new T.HemisphereLight('#d9ddd1','#67606e',1.16);
    const light=new T.DirectionalLight(id==='eco'||id===WHISPER_ID?'#badfff':'#ffdfb2',1.52);
    light.position.set(-4,11,5);scene.add(room,sky,light);
    return {scene,room,cutaway,exploration:EXPLORATION_ROOMS[id],whisper,combat};
  }
  if(id===CELESTIAL_ID){
    const scene=new T.Scene();scene.name='Templos do Firmamento';
    scene.background=new T.Color('#151329');
    const room=createCelestialScenery(CELESTIAL_MAP),cutaway=[];
    room.traverse(node=>{if(node.userData.hideInOverview)cutaway.push(node);});
    const fill=new T.HemisphereLight('#ecdaff','#575780',2.05);
    const moonlight=new T.DirectionalLight('#ede4ff',2.4);
    moonlight.position.set(-18,31,-40);
    const warm=new T.DirectionalLight('#ffbc81',.75);warm.position.set(21,14,17);
    for(const [id,gate] of Object.entries(CELESTIAL_GATES))addSkyPortal(room,gate,PLANETS[id].tone);
    addSkyPortal(room,VOLCANO_RETURN,'#ffb36e');
    for(const p of Object.values(PLANETS)){
      const {x,z}=p.door;
      addSkySign(room,x,3.25,z,p.name,p.level,p.tone,x===0?0:x<0?Math.PI/2:-Math.PI/2);
    }
    addSkySign(room,0,3.1,10,'Vulcão','RETORNO','#ffb36e',Math.PI);
    scene.add(room,fill,moonlight,warm);
    return {scene,room,cutaway,celestial:true};
  }
  if(isPlanet(id)){
    const setting=createPlanetScenery(id);
    addSkyPortal(setting.room,PLANET_RETURN,PLANETS[id].tone);
    return setting;
  }
  if(id===SEWER_ID)return createSewerScene();
  if(id===CAVE_ID){
    const setting=createLakeCave(),x=CAVE_SHORTCUT.x/50,z=CAVE_SHORTCUT.y/50;
    setting.valleyMarker=valleyBeacon(setting.room,CAVE_SHORTCUT,caveGround(x,z));
    setting.valleyKey='abbey';
    return setting;
  }
  if(isValleyRoom(id))return id==='estelas'?createEstelas():createAbbeyCistern(id);
  const data=layouts[id];
  if(!Object.hasOwn(layouts,id))return null;
  const scene=new T.Scene();scene.name='Interior · '+id;scene.background=new T.Color(data.abandoned?'#14202a':'#262620');
  const room=data.builder(),cutaway=[];
  room.traverse(node=>{if(node.userData.hideInOverview)cutaway.push(node);});
  scene.add(room,new T.HemisphereLight(data.abandoned?'#b3ccf1':'#efe4c9',data.abandoned?'#655b4c':'#7a5e4c',data.abandoned?1.22:1.65));
  const key=new T.DirectionalLight(data.abandoned?'#c8daff':'#fff0d3',data.abandoned?1.22:1.8);
  key.position.set(-4.5,7,2);key.target.position.set(.4,0,-1);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.4,far:18});
  key.shadow.bias=-.0005;key.shadow.normalBias=.018;
  const bounce=new T.PointLight(data.glow,16,8,2);
  bounce.position.set(...data.where);
  scene.add(key,key.target,bounce);
  const setting={scene,room,cutaway,shadow:key.shadow};
  if(id===ABANDONED_ID){setting.valleyMarker=valleyBeacon(room,HOUSE_SHORTCUT);setting.valleyKey='cistern';}
  return setting;
}
