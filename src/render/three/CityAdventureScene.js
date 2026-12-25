import * as T from 'three';
import {CITY_ADVENTURE_SITES} from '../../world/CityAdventureSites.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {createExplorationLandmark} from './assets/ExplorationLandmarks.js';
import {createCityExpeditionLandmark} from './assets/CityExpeditionLandmarks.js';
import {createCityMeteorLandmark} from './CityMeteorScene.js';
export function buildCityAdventure(room){
 const root=new T.Group();root.name='Novo Santuário · entradas do Vale';room.add(root);
 for(const s of CITY_ADVENTURE_SITES){
  const model=s.kind==='fissure'?createCityMeteorLandmark(s):(createCityExpeditionLandmark(s.kind)??createExplorationLandmark(s.kind));
  model.position.set(s.mx,cityGround(s.mx,s.mz)-.05,s.mz);model.rotation.y=s.yaw;model.name='Entrada · '+s.name;
  model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  root.add(model);
 }
 return {root,update(time,reduced){for(const model of root.children)model.userData.update?.(time,reduced);},dispose(){root.removeFromParent();root.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;if(o.userData.ownGeometry)o.geometry.dispose();if(o.userData.ownMaterial)o.material.dispose();});}};
}
