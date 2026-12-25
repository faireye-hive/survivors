import {cityAdventureLandmarkReserve} from '../../../world/CityAdventureSites.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../../../world/CityRoads.js';
// Authored scenery follows the *same* centre lines as the atlas and collision.
// Small non-solid verge decorations only; no paths or save data are modified.
import * as T from 'three';
import {compileModel,group,part} from '../Models.js';
import {VALLEY_PATHS,distanceToPathEdge} from '../ValleyPaths.js';
import {surfaceElevation,volcanicDistance,VOLCANO} from '../../../world/Volcano.js';
import {reserveExploration} from '../../../world/Exploration.js';
import {inValleyWater} from '../../../world/ValleyRiver.js';
import {trailBlocked} from '../../../world/ValleyTrails.js';
import {nearSewerHatch} from '../../../world/Sewer.js';
import {inFarmland} from '../../../world/Farmland.js';
import {orcVillageReserved} from '../../../world/OrcVillage.js';
import {meteorDistance,METEOR} from '../../../world/Meteor.js';
import {CITY_BOUNDS,CITY_STATIONS,CITY_FIELDS,cityGround,cityRiverX,cityWalkHeight} from '../../../world/SantuarioCity.js';
import {CITY_FAUNA_WATER} from '../../../world/CityFauna.js';
import {CITY_RELICS} from '../../../world/CityRelics.js';
import {CITY_TRAIL_SITES} from '../../../world/CityTrailWorks.js';

const themes=Object.freeze({
 west:['fern','#65873e','#d8ad55','#71735b'],
 east:['reed','#749b56','#e8dbb6','#8c8978'],
 southeast:['dry','#9a8547','#e7bc79','#987968'],
 volcano:['basalt','#63544e','#d0964d','#54494a'],
 'tres-brasas':['copper','#887453','#c68a4d','#5d5050'],
 toca:['mushroom','#65934d','#c97951','#777d55'],
 eco:['crystal','#69858b','#8dd7db','#697d83'],
 elfos:['flower','#6c9d62','#c8b5df','#b8b29a'],
 orcs:['dry','#968143','#d79054','#a16b4c'],
 teia:['web','#676956','#c8c4c6','#6d647b'],
 'atalho-oeste':['mushroom','#788654','#ead7a7','#85745e'],
 'atalho-leste':['reed','#557b69','#c8d8ca','#87938d'],
 vigia:['rune','#83865a','#d2b577','#a49c88'],
 'pico-sem-nome':['rune','#7b895c','#e3c891','#a69984'],
 meteor:['crystal','#6c636d','#d190c9','#7d606b'],
 'city-west':['fern','#618545','#e1b456','#7c8066'],
 'city-north':['flower','#71944c','#bca4e3','#a3a298'],
 'city-east':['reed','#61876b','#e4d6a6','#869b91'],
 'city-south':['flower','#8d9e4e','#eabe64','#927f60'],
 'city-ambar':['crystal','#8b6c41','#d0963d','#765e50'],
 'city-abadia':['flower','#849564','#e3d4ad','#b6ae98'],
 'city-cisternas':['reed','#648b75','#b8cbbb','#69878a'],
 'city-estelas':['rune','#8a7555','#d5ad65','#81736c']
});
export const SCENIC_THEMES=themes;
const hash=(a,b)=>{const v=Math.sin((a+17)*124.51+(b+5)*78.233)*43758.5453;return v-Math.floor(v);};
const finite=(x,z)=>Number.isFinite(x)&&Number.isFinite(z);
function gentle(ground,x,z){const h=ground(x,z);return Number.isFinite(h)&&Math.max(...[[.4,0],[-.4,0],[0,.4],[0,-.4]].map(([a,b])=>Math.abs(ground(x+a,z+b)-h)))<.26;}
export function safeValleyMargin(x,z){
 return finite(x,z)&&distanceToPathEdge(x,z)>.65&&!trailBlocked(x,z,.85)&&!inValleyWater(x,z,1.25)&&
  !nearSewerHatch(x*50,z*50,110)&&!inFarmland(x*50,z*50,50)&&!reserveExploration(x,z,.75)&&
  !orcVillageReserved(x,z,.85)&&meteorDistance(x,z)>METEOR.outer+1.1&&
  volcanicDistance(x,z)>VOLCANO.foot+.7&&!(x>-23&&x<12&&z>-25&&z<7.8)&&
  Math.hypot(x-14,z-24)>3.4&&gentle(surfaceElevation,x,z);
}
// Four exterior approaches are aligned to the actual Blender road formula.
// Keep the bridge, city gate landings and farm crossings open.
const cityThemes={'caminho-cais-rio':'city-east','trilha-carvoeiros':'city-west','acesso-mirante-carvoeiro':'city-west','east-river':'city-east','east-ridge':'city-north','east-canal':'city-cisternas','rota-pomar-sul':'city-south','acesso-pomar-sinos':'city-south','pico-sem-nome':'pico-sem-nome',poente:'city-west',pedreira:'city-west',carvoeiro:'city-west',bosque:'city-west',vigia:'city-north',marco:'city-north',serra:'city-north','serra-brasa':'city-north','leste-portao':'city-east',aguadeiro:'city-east',travessia:'city-east',malote:'city-east',farol:'city-east',horta:'city-south','campos-oeste':'city-south','campos-leste':'city-south','eco-gruta':'city-north','teia-ninho':'city-east','atalho-varzea':'city-east','atalho-barranco':'city-east','fenda-cinza':'meteor','furna-brasas':'city-west','trilha-ambar':'city-ambar','trilha-abadia':'city-abadia','trilha-cisternas':'city-cisternas','trilha-estelas':'city-estelas'};
const cityRoutes=CITY_ROAD_LINES.map(r=>({id:cityThemes[r.id]??'city-north',width:r.width/2,points:r.points.filter((_,i)=>i%3===0),spacing:r.theme?10.5:4.5}));
export function safeCityMargin(x,z){
 if(!finite(x,z)||x<CITY_BOUNDS.left+1||x>CITY_BOUNDS.right-1||z<CITY_BOUNDS.top+1||z>CITY_BOUNDS.bottom-1)return false;
 if(cityAdventureLandmarkReserve(x,z,1)||Math.abs(x)<51&&Math.abs(z)<43||Math.abs(x-cityRiverX(z))<10.5||cityRoadDistance(x,z)<.60)return false;
 if(CITY_FIELDS.some(f=>Math.abs(x-f.x)<f.w/2+1&&Math.abs(z-f.z)<f.d/2+1))return false;
 if([...Object.values(CITY_STATIONS),...Object.values(CITY_FAUNA_WATER),...CITY_RELICS,...CITY_TRAIL_SITES].some(p=>Math.hypot(x-p.x,z-p.z)<2.1))return false;
 const y=cityGround(x,z);
 return gentle(cityGround,x,z)&&cityWalkHeight({x:x*50,y:z*50,h:y+.055},x,z)!==null;
}
function plan(routes,ground,safe,spacing){
 const sites=[];
 for(const [r,{id,width,points,spacing:routeSpacing=spacing}] of routes.entries()){
  let since=0,count=0;
  for(let i=1;i<points.length-1;i++){
   const [x,z]=points[i],[px,pz]=points[i-1],[nx,nz]=points[i+1];
   since+=Math.hypot(x-px,z-pz);if(since<routeSpacing)continue;
   since=0;
   const dx=nx-px,dz=nz-pz,d=Math.hypot(dx,dz);if(d<1e-5)continue;
   const side=hash(r,i)>.5?1:-1;
   // Alternate sides with bounded fallback. Avoid branch intersections and
   // keep at least 0.65m beyond the edge of every authored Valley route.
   for(const s of [side,-side]){
    let placed=false;
    for(const extra of [.90,1.35,1.85]){
     const xx=x+s*(-dz/d)*(width+extra),zz=z+s*(dx/d)*(width+extra);
     if(!safe(xx,zz)||sites.some(p=>Math.hypot(p.x-xx,p.z-zz)<1.3))continue;
     sites.push({id,x:xx,z:zz,y:ground(xx,zz)+.018,seed:hash(r,i+99),index:count++,yaw:Math.atan2(dx,dz)});
     placed=true;break;
    }
    if(placed)break;
   }
  }
 }
 return sites;
}
export const valleyMarginSites=()=>plan(VALLEY_PATHS,surfaceElevation,safeValleyMargin,2.65);
export const cityMarginSites=()=>plan(cityRoutes,cityGround,safeCityMargin,4.5);
function sculpt(root,p){
 const [style,plant,accent,rock]=themes[p.id],r=p.seed,angle=p.yaw+3*r;
 const brush=(kind,color,x,y,z,w,h,d,ry=0,rz=0)=>{
  const c=Math.cos(angle),s=Math.sin(angle),o=part(root,kind,color,[p.x+c*x+s*z,p.y+y,p.z-s*x+c*z],[w,h,d]);
  o.rotation.set(0,angle+ry,rz,'YXZ');o.castShadow=false;
 };
 // Low, individual stones, not a fake continuous wall.
 for(let i=0;i<3;i++){
  const a=i*2.4+r*2,sz=.09+hash(i,p.index)*.10;
  brush('shard',rock,Math.cos(a)*.27,sz*.34,Math.sin(a)*.27,sz*1.4,sz*.7,sz, a,.18);
 }
 if(style==='basalt'||style==='copper'||style==='rune'||style==='crystal'){
  for(let i=0;i<3;i++){
   const h=.12+hash(i,p.index+7)*.27,x=(i-1)*.15;
   brush(style==='crystal'?'crystal':'shard',i===1?accent:rock,x,h*.53,.10,.12+h*.26,h*.64,.13, i*.23,(i-1)*.22);
  }
  if(style==='rune'){brush('box',rock,0,.17,-.13,.27,.29,.12,.08,.13);brush('box',accent,.013,.20,-.20,.025,.13,.022,0,.47);}
 }else if(style==='mushroom'){
  for(let i=0;i<3;i++){
   const x=(i-1)*.13,h=.11+hash(i,p.index)*.12,z=.13*Math.sin(i*3);
   brush('cylinder','#d8c7a2',x,h*.45,z,.028,h,.031);
   brush('sphere',accent,x,h,z,.09,.045,.09,i*.3);
  }
 }else if(style==='web'){
  // Pale fungal threads between short rocks; no trap or new collision.
  for(let i=0;i<3;i++)brush('shard',rock,(i-1)*.15,.12,.04,.13,.2,.13,0,.2);
  for(let i=0;i<3;i++)brush('box',accent,0,.13+i*.035,.11,.33,.011,.012,0,(i-1)*.18);
 }else{
  for(let i=0;i<5;i++){
   const a=i*2.4+2*r,x=.23*Math.cos(a),z=.23*Math.sin(a),h=.14+hash(i,p.index+5)*(style==='reed'?.43:.27);
   brush('cone',plant,x,h*.47,z,.05,h,.055,a,(i-2)*.14);
   if(style==='flower'||style==='reed'||style==='dry')brush('sphere',accent,x,h,z,.045,.033,.045,a);
   else brush('cone',plant,x+.045,h*.6,z,.095,.20,.044,a,.64);
  }
 }
}
export function createScenicMargins(sites){
 const root=group();root.name='Margens · paisagens de cada caminho';
 const chunks=new Map();
 for(const p of sites){
  const key=Math.floor(p.x/20)+':'+Math.floor(p.z/20);
  if(!chunks.has(key))chunks.set(key,group(root));
  sculpt(chunks.get(key),p);
 }
 for(const c of chunks.values()){compileModel(c);c.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.geometry.computeBoundingSphere();}});}
 root.userData.siteCount=sites.length;
 return root;
}
