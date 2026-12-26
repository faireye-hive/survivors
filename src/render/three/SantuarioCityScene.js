import {buildCityFerryScene} from './CityFerryScene.js';
import {clearNewRoadCover} from './CityRoadCover.js';
import {buildCityWestRoadScene} from './CityWestRoadScene.js';
import {buildCitySouthRoad} from './CitySouthRoadScene.js';
import {southRoadReserve} from '../../world/CitySouthRoads.js';
import {buildCityEastRoads} from './CityEastRoadScene.js';
import {buildNorthPass} from './NorthVolcanoScene.js';
import {buildCitySquares} from './CitySquareScene.js';
import {buildCityYards} from './CityYardScene.js';
import {buildCityCompassMosaic} from './CityCompassMosaic.js';
import {cityYardReserve} from '../../world/CityYards.js';
import {buildCityDao} from './CityDaoScene.js';
import {CITY_DAO} from '../../world/CityDaoSite.js';
import {CITY_ADVENTURE_SITES,cityAdventureReserve} from '../../world/CityAdventureSites.js';
import {cityMeteorGeometry} from './CityMeteorScene.js';
import {buildCityAdventure} from './CityAdventureScene.js';
import {buildCityRoads} from './CityRoadsScene.js';
import {cityRoadDistance} from '../../world/CityRoads.js';
import {buildCitySupply} from './CitySupplyScene.js';
import {createScenicMargins,cityMarginSites} from './assets/ScenicMargins.js';
import {buildCityRelics} from './CityRelicsScene.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {CITY_ART,CITY_FIELDS,CITY_NAME,CITY_RETURN,CITY_ENTRY,CITY_SEWER,CITY_STORY_WELL,CITY_CONTRACT_STOPS,cityGround,cityRiverX,CITY_STATIONS} from '../../world/SantuarioCity.js';
import {GUILD_LOT,GUILD_ART,GUILD_CENTRE,guildClerk} from '../../world/Guild.js';
import {BY_CONTRACT,optionalStamp} from '../../world/ContractCatalog.js';
import {createTownActors} from './TownActors.js';
import {CityAnimals} from './assets/fauna/CityAnimals.js';
import {CITY_FAUNA_WATER} from '../../world/CityFauna.js';
import {buildValleySky} from './ValleySky.js';
import {createSantuarioStone} from './SantuarioStone.js';
import {buildSantuarioGardens} from './SantuarioGardens.js';
import {buildSantuarioPlazaDetails} from './SantuarioPlazaDetails.js';
import {buildSantuarioFacadeDetails} from './SantuarioFacadeDetails.js';
import {buildCityTrailWorks} from './CityTrailWorksScene.js';
let cityArt=null,pending=null;
export function loadCityArt(){
 if(cityArt)return Promise.resolve(cityArt);
 if(!pending){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),base=import.meta.env.BASE_URL+'models/santuario/';
  pending=Promise.all([loader.loadAsync(base+'city.glb'),loader.loadAsync(base+'guilda.glb'),loader.loadAsync(base+'houses.glb')]).then(models=>{
   const map=new Map();
   for(const g of models){g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(o.isMesh)map.set(o.name,o);});}
   for(const name of [...Object.keys(CITY_ART.assets),GUILD_ART.asset])for(const level of ['near','far'])if(!map.has(name+'__'+level))throw new Error('Modelo ausente: '+name+'__'+level);
   for(const entry of CITY_ART.static)if(!map.has(entry.name))throw new Error('Geometria ausente: '+entry.name);
   cityArt=map;return map;
  }).catch(e=>{pending=null;throw e;});
 }
 return pending;
}
export const loadedCityArt=()=>cityArt;
const material=(color)=>new T.MeshStandardMaterial({color,roughness:.9});
function marker(text,x,z,h){
 const group=new T.Group();group.position.set(x,h,z);
 const board=new T.Mesh(new T.BoxGeometry(1.65,.68,.08),material('#52402d'));board.position.y=1.45;group.add(board);
 const post=new T.Mesh(new T.BoxGeometry(.10,1.5,.10),material('#806144'));post.position.y=.75;group.add(post);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#284c40';ctx.fillRect(0,0,768,256);ctx.strokeStyle='#dec08c';ctx.lineWidth=12;ctx.strokeRect(10,10,748,236);
 ctx.font='bold 52px Georgia';ctx.fillStyle='#f4e7c4';ctx.textAlign='center';ctx.textBaseline='middle';
 const words=text.split('|');words.forEach((s,i)=>ctx.fillText(s,384,words.length>1?86+i*80:128,700));
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(1.58,.58),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));sign.position.set(0,1.45,.048);group.add(sign);
 const circle=new T.Mesh(new T.RingGeometry(.66,.73,30),new T.MeshBasicMaterial({color:'#e5c782',side:T.DoubleSide}));circle.rotation.x=-Math.PI/2;circle.position.y=.04;group.add(circle);
 group.traverse(o=>{if(o.isMesh){o.userData.ownGeometry=o.userData.ownMaterial=true;if(o===sign)o.userData.ownTexture=true;}});
 return group;
}
export function cityEntranceMarker(ground){return marker('Novo Santuário|E · Entrada',CITY_ENTRY.x/50,CITY_ENTRY.y/50,ground(CITY_ENTRY.x/50,CITY_ENTRY.y/50));}
function fieldScenery(room){
 const entries=CITY_FIELDS.map(f=>{
  const group=new T.Group();group.name=f.id;room.add(group);
  const crops=new T.InstancedMesh(new T.ConeGeometry(.13,1,4),material('#a4be50'),84);
  const obstacles=new T.InstancedMesh(new T.IcosahedronGeometry(.5,0),material('#746957'),24);
  crops.count=0;obstacles.count=0;group.add(crops,obstacles);
  return {f,crops,obstacles};
 });
 let previous='';const dummy=new T.Object3D();
 return farm=>{
  if(!farm)return;
  const signature=farm.plots.map(p=>[p.id,p.blocked,p.cropId,p.ready,Math.floor(4*(p.cropId?1-Math.max(0,p.readyAt-farm.now)/p.durationMs:0))]).join('|');
  if(signature===previous)return;previous=signature;
  for(const {f,crops,obstacles} of entries){
   const p=farm.plots.find(q=>q.id===f.id);crops.count=0;obstacles.count=0;if(!p)continue;
   if(p.blocked){for(let i=0;i<12;i++){const x=f.x+Math.sin(i*2.8)*3,z=f.z+Math.cos(i*1.8)*5;
    dummy.position.set(x,cityGround(x,z)+.28,z);dummy.scale.setScalar(.48+(i%5)*.18);dummy.rotation.set(0,i,0);dummy.updateMatrix();obstacles.setMatrixAt(obstacles.count++,dummy.matrix);}
    obstacles.material.color.set(p.obstacle==='brush'?'#668249':p.obstacle==='stump'?'#806246':'#8c8571');obstacles.instanceMatrix.needsUpdate=true;
   }else if(p.cropId){
    const growth=p.ready?1:Math.max(.15,Math.min(.98,1-(p.readyAt-farm.now)/p.durationMs)),h=.16+growth*.63;
    for(let a=0;a<7;a++)for(let b=0;b<12;b++){const x=f.x-3.5+a*1.15,z=f.z-5.2+b*.91;dummy.position.set(x,cityGround(x,z)+h/2+.11,z);
     dummy.scale.set(p.cropId==='carrot'?.8:1,h,1);dummy.rotation.set(0,(a+b)*.7,0);dummy.updateMatrix();crops.setMatrixAt(crops.count++,dummy.matrix);}
    crops.material.color.set(p.ready?(p.cropId==='carrot'?'#578538':'#d0ac4d'):'#75933a');crops.instanceMatrix.needsUpdate=true;
   }
   crops.computeBoundingSphere();obstacles.computeBoundingSphere();
  }
 };
}
// Real water surfaces at the dry-land targets used by simulation.
function faunaWaters(room){
 const group=new T.Group();group.name='Fauna · bebedouros';room.add(group);
 const stone=material('#817e6d'),water=new T.MeshStandardMaterial({color:'#548e91',metalness:.04,roughness:.28});
 const rimGeo=new T.TorusGeometry(1,.10,5,20),baseGeo=new T.CylinderGeometry(1.02,1.15,1,20),waterGeo=new T.CircleGeometry(.93,20);
 for(const w of Object.values(CITY_FAUNA_WATER)){
  const r=w.radius,level=Number.isFinite(w.surfaceY)?w.surfaceY:cityGround(w.x,w.z)+.14,basin=new T.Group();basin.position.set(w.x,level,w.z);
  const base=new T.Mesh(baseGeo,stone);base.scale.set(r,.32,r);base.position.y=-.15;base.receiveShadow=true;basin.add(base);
  const rim=new T.Mesh(rimGeo,stone);rim.rotation.x=-Math.PI/2;rim.scale.setScalar(r);rim.receiveShadow=true;basin.add(rim);
  const surface=new T.Mesh(waterGeo,water);surface.rotation.x=-Math.PI/2;surface.scale.setScalar(r);surface.position.y=.015;basin.add(surface);group.add(basin);
 }
 return ()=>{group.removeFromParent();for(const g of [rimGeo,baseGeo,waterGeo])g.dispose();stone.dispose();water.dispose();};
}
export function buildSantuarioCity(){
 if(!cityArt)return null;
 const scene=new T.Scene(),room=new T.Group();scene.add(room);scene.name=CITY_NAME;scene.background=new T.Color('#9ab5bb');scene.fog=new T.Fog('#9ab5bb',52,110);
 const hemi=new T.HemisphereLight('#ffeacb','#606445',2.35),sun=new T.DirectionalLight('#ffe4b5',2.7),rim=new T.DirectionalLight('#c3d9e1',.4);rim.position.set(12,8,-15);sun.position.set(-25,45,18);scene.add(hemi,sun,sun.target,rim);
 const sky=buildValleySky(scene,hemi,sun,rim);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:55});sun.shadow.normalBias=.035;sun.shadow.bias=-.0003;
 // glTF contains one mesh for each reusable LOD or spatial chunk. No
 // thousands of independent Blender brick/tile objects at runtime.
 const statics=new T.Group(),stone=createSantuarioStone(),meteorGeometry=[];room.add(statics);
 for(const entry of CITY_ART.static){
  const source=cityArt.get(entry.name);
  // The continuously sampled exterior ribbons replace the old separate dirt tiles.
  if(stone.appliesGravel(source))continue;
  const crater=cityMeteorGeometry(source),cleared=clearNewRoadCover(source,crater??source.geometry),changed=cleared??crater;
  if(crater&&cleared)crater.dispose();if(changed)meteorGeometry.push(changed);
  const o=new T.Mesh(changed??source.geometry,stone.applies(source)?stone.material:source.material);o.name=entry.name;o.receiveShadow=true;o.matrixAutoUpdate=false;o.matrix.copy(source.matrixWorld);o.geometry.computeBoundingSphere();statics.add(o);
 }
 const batches=new Map(),dummy=new T.Object3D(),matrix=new T.Matrix4();
 const naturalAssets=['abeto','betula','carvalho','macieira','rochas-musgosas','sub-bosque'];
 const cityInstances=CITY_ART.instances.filter(a=>!naturalAssets.includes(a.asset)||(!cityAdventureReserve(a.x,-a.y,a.asset==='rochas-musgosas'?1.25:.48)&&!cityYardReserve(a.x,-a.y,a.asset==='rochas-musgosas'?1.25:.48)&&!southRoadReserve(a.x,-a.y,a.asset==='rochas-musgosas'?1.25:.48))).filter(a=>a.asset!=='sub-bosque'||cityRoadDistance(a.x,-a.y)>.65).map(a=>a.name===GUILD_LOT?{...a,asset:GUILD_ART.asset}:a);
 for(const key of [...Object.keys(CITY_ART.assets),GUILD_ART.asset]){
  const instances=cityInstances.filter(a=>a.asset===key);if(!instances.length)continue;
  const meshes={};
  for(const level of ['near','far']){
   const src=cityArt.get(key+'__'+level);
   meshes[level]=new T.InstancedMesh(src.geometry,src.material,instances.length);
   meshes[level].userData.decode=src.matrixWorld.clone();meshes[level].name=key+' • '+level;meshes[level].count=0;meshes[level].castShadow=level==='near';meshes[level].receiveShadow=true;meshes[level].frustumCulled=false;meshes[level].instanceMatrix.setUsage(T.DynamicDrawUsage);room.add(meshes[level]);
  }
  batches.set(key,{instances,meshes});
 }
 // Local, unshadowed lamps illuminate the rooms only around the guild.
 // This avoids casting extra shadow maps across the entire outdoor city.
 const guildLights=[[-24,-11,2.80],[-16,-11,2.80],[-16,-16,2.80],[-24,-12,5.90]].map(([x,z,y])=>{
  const light=new T.PointLight('#ffd9ac',22,5.7,2);light.position.set(x,y,z);light.visible=false;room.add(light);return light;
 });
 const ferry=buildCityFerryScene(room);
 const westRoad=buildCityWestRoadScene(room);
 const eastRoads=buildCityEastRoads(room),roads=buildCityRoads(room),adventure=buildCityAdventure(room),dao=buildCityDao(room);
 const yards=buildCityYards(room),squares=buildCitySquares(room),mosaic=buildCityCompassMosaic(room);
 buildNorthPass(room);
 const southRoad=buildCitySouthRoad(room);
 room.add(marker('Pico Sem Nome|Inscrições e arquivo',CITY_DAO.x+2.1,CITY_DAO.z+5.5,cityGround(CITY_DAO.x+2.1,CITY_DAO.z+5.5)));
 for(const s of CITY_ADVENTURE_SITES){
  const x=s.x+Math.cos(s.yaw)*1.6+Math.sin(s.yaw)*1.5,z=s.z-Math.sin(s.yaw)*1.6+Math.cos(s.yaw)*1.5;
  const sign=marker(s.name+(s.id==='meteor'?'|E · Descer':'|E · Entrar'),x,z,cityGround(x,z));sign.rotation.y=s.yaw;sign.scale.setScalar(.8);room.add(sign);
 }
 const supply=buildCitySupply(room);
 const margins=createScenicMargins(cityMarginSites());room.add(margins);
 const updateFarm=fieldScenery(room),gardens=buildSantuarioGardens(room),plaza=buildSantuarioPlazaDetails(room),facades=buildSantuarioFacadeDetails(room),trailWorks=buildCityTrailWorks(room),relics=buildCityRelics(room);
 const letters=Object.fromEntries(Object.entries(CITY_CONTRACT_STOPS).map(([id,s])=>{
  const sign=marker('Correio · '+s.name+'|E · Carta',s.x,s.z,cityGround(s.x,s.z));sign.scale.setScalar(.66);sign.visible=false;room.add(sign);return [id,sign];
 }));
 const storyMarker=marker('Fonte da praça|Bilhetes de Gia',CITY_STORY_WELL.x,CITY_STORY_WELL.z,cityGround(CITY_STORY_WELL.x,CITY_STORY_WELL.z));storyMarker.scale.setScalar(.78);room.add(storyMarker);
 const fauna=new CityAnimals(room),disposeWaters=faunaWaters(room);
 const residents=createTownActors(scene,{ground:cityGround,forge:[CITY_STATIONS.forge.x,CITY_STATIONS.forge.z],grove:[CITY_STATIONS.copse.x,CITY_STATIONS.copse.z],quarry:[CITY_STATIONS.quarry.x,CITY_STATIONS.quarry.z],farmPlot:[CITY_STATIONS.farm.x,CITY_STATIONS.farm.z],gatherPlot:[CITY_STATIONS.forest.x,CITY_STATIONS.forest.z],waterLevel:()=>-1.28,waterReach:p=>cityRiverX(p.z)-6-p.x});
 room.add(marker('Vale antigo|E · Caminho',1.4,44,cityGround(1.4,44)));
 // A visible, flush storm-drain entrance at the street. The actual galleries
 // use the shared sewer scene; the hatch is not a fake solid floor opening.
 const drain=new T.Group();drain.position.set(CITY_SEWER.x,cityGround(CITY_SEWER.x,CITY_SEWER.z)+.04,CITY_SEWER.z);room.add(drain);
 const rimDrain=new T.Mesh(new T.CylinderGeometry(.91,.91,.09,20),material('#898071'));rimDrain.position.y=-.008;drain.add(rimDrain);
 const grate=new T.Mesh(new T.CylinderGeometry(.70,.70,.075,20),material('#38413d'));grate.position.y=.045;drain.add(grate);
 for(let i=-4;i<=4;i++){const x=i*.14,l=Math.sqrt(.67**2-x*x)*2;const bar=new T.Mesh(new T.BoxGeometry(.042,.034,l),material('#b7a58a'));bar.position.set(x,.095,0);drain.add(bar);}
 drain.traverse(o=>{if(o.isMesh){o.userData.ownGeometry=o.userData.ownMaterial=true;o.receiveShadow=true;}});
 room.add(marker('Galerias|E · Descer',CITY_SEWER.x+1.15,CITY_SEWER.z,cityGround(CITY_SEWER.x+1.15,CITY_SEWER.z))); // return orientation visible from gate
 let lastX=Infinity,lastZ=Infinity,lastFar=0,lastYaw=Infinity;
 function update(game,x,z,first,reduced){
  adventure.update(game.interior.time,reduced);yards.update(x,z);squares.update(x,z);dao.update(game.town?.wallet);updateFarm(game.farm);gardens.update(x,z);plaza.update(x,z);facades.update(x,z,game.town?.economy);trailWorks.update(x,z,game.town?.wallet);relics.update(x,z,game.town?.wallet);supply.update(x,z,game.town);
  const guildNear=Math.hypot(x-GUILD_CENTRE.x,z-GUILD_CENTRE.z)<13;
  for(const light of guildLights)light.visible=guildNear;
  const clerk=guildClerk(game.town),people=clerk?[...game.interior.people,clerk]:game.interior.people;
  residents.update(people,game.interior.time,{x,z},reduced);
  fauna.update(game.interior.fauna??game.cityFauna,{x,z},reduced);
  const mail=game.town?.wallet?.contracts?.active,events=mail?[BY_CONTRACT.get(mail.id)?.steps[mail.step]?.event,!mail.extraDone&&optionalStamp(mail)?.event]:[];
  for(const [id,sign] of Object.entries(letters))sign.visible=events.includes('stop:'+id);
  storyMarker.visible=Boolean(game.town?.wallet?.quests?.mainStory);
  const far=first?84:72,yaw=game.gaze?.yaw??0;
  if(Math.hypot(x-lastX,z-lastZ)<1.7&&far===lastFar&&Math.abs(yaw-lastYaw)<.13)return;
  lastX=x;lastZ=z;lastFar=far;lastYaw=yaw;
  for(const [key,{instances,meshes}] of batches){
   meshes.near.count=meshes.far.count=0;
   for(const a of instances){
    const dx=a.x-x,dz=-a.y-z,d=Math.hypot(dx,dz);if(d>far+10)continue;
    if(first&&d>22&&dx*Math.sin(yaw)-dz*Math.cos(yaw)<d*(d>48?.22:-.35))continue;
    // Keep expensive interior geometry only within human walking distance.
    const near=d<(key==='sobrado'||key==='guilda'?16:key==='muro'||key==='torre'?14:22),mesh=near?meshes.near:meshes.far;
    dummy.position.set(a.x,a.h,-a.y);dummy.rotation.set(0,a.r,0);dummy.scale.set(...[a.scale[0],a.scale[2],a.scale[1]]);dummy.updateMatrix();mesh.setMatrixAt(mesh.count++,matrix.multiplyMatrices(dummy.matrix,mesh.userData.decode));
   }
   for(const mesh of Object.values(meshes))mesh.instanceMatrix.needsUpdate=true;
  }
 }
 return {scene,room,cutaway:[],city:true,update,sky,fauna,dispose:()=>{margins.removeFromParent();margins.traverse(o=>{if(o.isMesh&&o.userData.ownGeometry)o.geometry.dispose();});stone.dispose();meteorGeometry.forEach(g=>g.dispose());adventure.dispose();dao.dispose();yards.dispose();squares.dispose();mosaic.dispose();ferry.dispose();westRoad.dispose();eastRoads.dispose();roads.dispose();southRoad.dispose();gardens.dispose();plaza.dispose();facades.dispose();trailWorks.dispose();relics.dispose();supply.dispose();disposeWaters();fauna.dispose();residents.dispose();sky.dispose();sun.shadow.dispose();}};
}
