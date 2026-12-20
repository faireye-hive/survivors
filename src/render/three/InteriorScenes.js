import {CELESTIAL_ID,CELESTIAL_LAYOUT,CELESTIAL_EXIT} from '../../world/Celestial.js';
import {createCelestialScenery} from './assets/CelestialScenery.js';
import {CAVE_ID,ABANDONED_ID} from '../../world/Cave.js';
import {createLakeCave} from './assets/LakeCave.js';
import {createAbandonedHouse,ABANDONED_HOUSE_OBSTACLES} from './assets/AbandonedHouse.js';
import {SEWER_ID} from '../../world/Sewer.js';
import {createSewerScene} from './assets/SewerScenery.js';
import * as T from 'three';
import { createHouseInterior,HOUSE_OBSTACLES } from './assets/HouseInterior.js';
import { createWorkshopInterior,WORKSHOP_OBSTACLES } from './assets/WorkshopInterior.js';

const layouts={
  [ABANDONED_ID]:{builder:createAbandonedHouse,obstacles:ABANDONED_HOUSE_OBSTACLES,glow:'#7297c7',where:[1,2,-2.2],abandoned:true},
  house:{builder:createHouseInterior,obstacles:HOUSE_OBSTACLES,glow:'#ffab61',where:[-2.8,2,-2.55]},
  workshop:{builder:createWorkshopInterior,obstacles:WORKSHOP_OBSTACLES,glow:'#ff934b',where:[1.95,1.75,-2.55]},
};
export const roomObstacles=id=>layouts[id]?.obstacles??[];
export function buildInteriorScene(id){
  if(id===CELESTIAL_ID){
    const scene=new T.Scene();scene.name='Templos do Firmamento';
    scene.background=new T.Color('#151329');
    const room=createCelestialScenery(CELESTIAL_LAYOUT),cutaway=[];
    room.traverse(node=>{if(node.userData.hideInOverview)cutaway.push(node);});
    const fill=new T.HemisphereLight('#ecdaff','#575780',2.05);
    const moonlight=new T.DirectionalLight('#ede4ff',2.4);
    moonlight.position.set(-18,31,-40);
    const warm=new T.DirectionalLight('#ffbc81',.75);warm.position.set(21,14,17);
    const portal=new T.Group();
    portal.position.set(CELESTIAL_EXIT.x,CELESTIAL_EXIT.y+.04,CELESTIAL_EXIT.z);
    const mark=new T.Mesh(new T.TorusGeometry(1.27,.045,8,64),new T.MeshBasicMaterial({color:'#d9b7ff',toneMapped:false}));
    mark.rotation.x=-Math.PI/2;portal.add(mark);
    const tip=new T.Mesh(new T.OctahedronGeometry(.29),new T.MeshBasicMaterial({color:'#ffedbc',toneMapped:false}));
    tip.position.y=1.5;portal.add(tip);room.add(portal);
    for(const mesh of [mark,tip])mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;
    scene.add(room,fill,moonlight,warm);
    return {scene,room,cutaway,celestial:true};
  }
  if(id===SEWER_ID)return createSewerScene();
  if(id===CAVE_ID)return createLakeCave();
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
  return {scene,room,cutaway,shadow:key.shadow};
}
