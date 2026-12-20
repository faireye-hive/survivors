import {SEWER_ID} from '../../world/Sewer.js';
import {createSewerScene} from './assets/SewerScenery.js';
import * as T from 'three';
import { createHouseInterior,HOUSE_OBSTACLES } from './assets/HouseInterior.js';
import { createWorkshopInterior,WORKSHOP_OBSTACLES } from './assets/WorkshopInterior.js';

const layouts={
  house:{builder:createHouseInterior,obstacles:HOUSE_OBSTACLES,glow:'#ffab61',where:[-2.8,2,-2.55]},
  workshop:{builder:createWorkshopInterior,obstacles:WORKSHOP_OBSTACLES,glow:'#ff934b',where:[1.95,1.75,-2.55]},
};
export const roomObstacles=id=>layouts[id]?.obstacles??[];
export function buildInteriorScene(id){
  if(id===SEWER_ID)return createSewerScene();
  const data=layouts[id];
  if(!Object.hasOwn(layouts,id))return null;
  const scene=new T.Scene();scene.name='Interior · '+id;scene.background=new T.Color('#262620');
  const room=data.builder(),cutaway=[];
  room.traverse(node=>{if(node.userData.hideInOverview)cutaway.push(node);});
  scene.add(room,new T.HemisphereLight('#efe4c9','#7a5e4c',1.65));
  const key=new T.DirectionalLight('#fff0d3',1.8);
  key.position.set(-4.5,7,2);key.target.position.set(.4,0,-1);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.4,far:18});
  key.shadow.bias=-.0005;key.shadow.normalBias=.018;
  const bounce=new T.PointLight(data.glow,16,8,2);
  bounce.position.set(...data.where);
  scene.add(key,key.target,bounce);
  return {scene,room,cutaway,shadow:key.shadow};
}
