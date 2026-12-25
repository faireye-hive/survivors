import * as T from 'three';
import {CITY_ADVENTURE_SITES} from '../../world/CityAdventureSites.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {createExplorationLandmark} from './assets/ExplorationLandmarks.js';
import {compileModel,group,part} from './Models.js';
import {createCityExpeditionLandmark} from './assets/CityExpeditionLandmarks.js';
// A fenda is a physical entrance in the earth above the unchanged Cidade de
// Cinza interior. It is not a simulated crater, nor a fake hole in the terrain.
function makeFissure(){
 const g=group(),pigments=['#433b3b','#595054','#6b5d51','#7d6762'];
 for(let i=0;i<11;i++){
  const a=i*Math.PI*2/11;
  part(g,'shard',pigments[i%4],[Math.cos(a)*1.9,.25+(i%3)*.18,Math.sin(a)*1.48-.45],[.72,.75+i%3*.26,.78]);
 }
 for(const k of [-1,1]){
  for(let i=0;i<5;i++)part(g,'shard',pigments[(i+2)%4],[k*(.6+i*.32),1.8-i*.22,-.22-i*.24],[.72,.67,.72]);
  for(let i=0;i<3;i++)part(g,'crystal',i%2?'#c56d38':'#e4a53a',[k*(1.55+i*.18),.64-i*.12,.12-i*.45],[.19,.43,.21],true);
 }
 part(g,'box','#1c1921',[0,.9,-1.78],[2.6,1.82,.22]);
 part(g,'shard','#91543d',[0,2.04,-.9],[1.35,.45,.91]);
 return compileModel(g);
}
export function buildCityAdventure(room){
 const root=new T.Group();root.name='Novo Santuário · entradas do Vale';room.add(root);
 for(const s of CITY_ADVENTURE_SITES){
  const model=s.kind==='fissure'?makeFissure():(createCityExpeditionLandmark(s.kind)??createExplorationLandmark(s.kind));
  model.position.set(s.mx,cityGround(s.mx,s.mz)-.05,s.mz);model.rotation.y=s.yaw;model.name='Entrada · '+s.name;
  model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  root.add(model);
 }
 return {root,dispose(){root.removeFromParent();root.traverse(o=>{if(!o.isMesh)return;if(o.userData.ownGeometry)o.geometry.dispose();if(o.userData.ownMaterial)o.material.dispose();});}};
}
