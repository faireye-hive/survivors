import {cityFerryWalkHeight} from './CityFerry.js';
import {northMilestoneBlocked} from './CityNorthRoadFinish.js';
import {southRoadReserve,southRoadBlocked} from './CitySouthRoads.js';
import {eastRoadBlocked} from './CityEastRoads.js';
import {cityMeteorDelta} from './CityMeteor.js';
import housingNav from './CityHousing.nav.json' with {type:'json'};
import {cityCellarTarget} from './CityHousing.js';
import {citySquareBlocked,citySquareHeight} from './CitySquares.js';
import {cityYardBlocked,cityYardReserve} from './CityYards.js';
// Scale and layout from the editable Blender city. Blender Y points north;
// simulation uses X/Z (positive Z south), 50 logical units per metre.
import {cityDaoGround,cityDaoBlocked} from './CityDaoSite.js';
import {cityAdventureBlocked,cityAdventureReserve} from './CityAdventureSites.js';
import plan from '../../art/santuario-kit/implantacao/planta.json' with {type:'json'};
import art from './SantuarioCity.data.json' with {type:'json'};
import {FARM_FIELDS} from './Farmland.js';
import {TOWN_RESIDENTS} from './TownEconomy.js';
import {TOWN_DUTY_YAW} from './TownLife.js';
import {guildTarget,GUILD_LOT,GUILD_ART} from './Guild.js';
import {storyState,storyWellPrompt} from './MainStory.js';
export const CITY_ID='santuario-ampliado', CITY_NAME='Novo Santuário', CITY_UNIT=50;
export const CITY_ENTRY=Object.freeze({x:83,y:56,range:114});
export const CITY_SPAWN=Object.freeze({x:0,z:8});
export const CITY_SEWER=Object.freeze({x:10,z:-8,range:1.8});
export const CITY_RETURN=Object.freeze({x:0,y:43*50,range:95});
export const CITY_BOUNDS=Object.freeze({left:-106,right:115,top:-99,bottom:86});
export const CITY_ART=art,CITY_PLAN=plan;
const U=CITY_UNIT, clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const type={casa:'residencia',sobrado:'sobrado',forja:'forja',olaria:'olaria'};
export const CITY_LOTS=Object.freeze(plan.lotes.map(o=>Object.freeze({...o,asset:type[o.tipo],x:o.centro[0],z:-o.centro[1],h:o.centro[2],left:o.limites[0],right:o.limites[2],top:-o.limites[3],bottom:-o.limites[1],doorX:o.acesso[0],doorZ:-o.acesso[1]})));
export const CITY_FIELDS=Object.freeze(plan.campos.map((o,i)=>Object.freeze({...o,z:-o.y,id:FARM_FIELDS[i].id})));
export const CITY_STORY_WELL=Object.freeze({x:-5,z:-3.1,range:1.3});
export const CITY_CONTRACT_STOPS=Object.freeze({
 well:{x:-4.3,z:-4.2,name:'Fonte da praça',hint:'lado leste da fonte norte'},
 kitchen:{x:18,z:4,name:'Cozinha do João',hint:'rua a leste da praça'},
 loom:{x:-18,z:4,name:'Tear da Gia',hint:'passeio sudoeste da praça'},
 school:{x:20,z:-23,name:'Escola da Mara',hint:'bairro norte, acesso pela rua transversal'},
 forge:{x:-36,z:-6,name:'Forja do Hugo',hint:'porta sul da forja'},
 workshop:{x:36,z:23,name:'Oficina de madeira',hint:'rua sudeste, diante do lote'},
 clinic:{x:36,z:-6,name:'Botica da Nara',hint:'bairro nordeste, calçada diante do lote'},
 market:{x:-5.8,z:3.1,name:'Feira da praça',hint:'junto à banca oeste'}
});
export const CITY_STATIONS=Object.freeze({market:{x:-6,z:3.4},kitchen:{x:20,z:6},forge:{x:-36,z:-6},clinic:{x:36,z:-6},school:{x:20,z:-23},water:{x:61,z:-7},farm:{x:0,z:53},forest:{x:-56,z:20},copse:{x:-57,z:18},quarry:{x:-55,z:-16}});
export function cityRiverX(z){const y=-z;return 70+3.5*Math.sin(y*.035)*smooth(Math.abs(y)/22);}
function plateau(y){const a=Math.abs(y);return y<0?.32-.12*smooth((a-2.8)/2.5)-.20*smooth((a-18.6)/4.9):.32+.23*smooth((y-2.8)/2.5)+.45*smooth((y-18.6)/4.9);}
function rawGround(x,z){
 const y=-z,edge=Math.max(Math.abs(x)-49,Math.abs(y)-41,0);
 let h=1.3*Math.sin(x*.05+y*.028)+1.65*Math.cos(y*.054-x*.014)+.7*Math.sin(x*.105)*Math.cos(y*.10);
 const hills=9*Math.exp(-(((x+86)/28)**2)-((y-60)/26)**2)+7*Math.exp(-((x-2)**2)/55**2-((y-91)/25)**2)+10*Math.exp(-(((x-110)/32)**2)-((y-79)/27)**2);
 const farm=1-smooth(Math.max(Math.abs(x)-33,Math.abs(y+65)-16,0)/5);
 let g=plateau(y)+(h+hills)*smooth(edge/19)*(1-farm);
 const near=1-smooth(Math.abs(y)/17),d=Math.abs(x-cityRiverX(z));
 if(d<14){const base=.32*near+g*(1-near);if(d<5.9)return -2.15-.16*Math.cos(x*.4);
  if(d<6.7)return -2.15+smooth((d-5.9)/.8);
  if(d<10)return -1.15+(base+1.15)*smooth((d-6.7)/3.3);
  return base+(g-base)*smooth((d-10)/4);}
 return g+cityMeteorDelta(x,z);
}
export function cityGround(x,z){
 // Same heightfield diagonal as Blender. The bridge deck is a separate mesh.
 if(Math.abs(z)<1.9&&Math.abs(x-70)<8.8)return .22+.11+.84*(.5+.5*Math.cos(Math.PI*(x-70)/8.8))+.035;
 const i=Math.floor(x),j=Math.floor(-z),u=x-i,v=-z-j;
 const a=rawGround(i,-j),b=rawGround(i+1,-j),c=rawGround(i,-j-1),d=rawGround(i+1,-j-1);
 return citySquareHeight(x,z,cityDaoGround(x,z,u>=v?a*(1-u)+b*(u-v)+d*v:a*(1-v)+c*(v-u)+d*u));
}
const nav=Object.fromEntries(Object.entries({...art.nav,...housingNav,guilda:GUILD_ART.nav}).map(([name,levels])=>[name,Object.fromEntries(Object.entries(levels).map(([k,g])=>[k,{...g,bytes:Uint8Array.from(atob(g.bits),c=>c.charCodeAt(0))}]))]));
function blockedGrid(g,x,y){
 const i=Math.round((x-g.origin[0])/g.step),j=Math.round((y-g.origin[1])/g.step);
 if(i<0||i>=g.width||j<0||j>=g.height)return true;
 const n=j*g.width+i;return Boolean(g.bytes[n>>3]&(1<<(n&7)));
}
const radius=.28;
const within=(l,x,z,pad=0)=>x>l.left-pad&&x<l.right+pad&&z>l.top-pad&&z<l.bottom+pad;
export const cityLotAt=(x,z)=>CITY_LOTS.find(l=>within(l,x,z,.30));
const natural=new Map();
for(const a of art.instances){
 if(!['abeto','betula','carvalho','macieira','rochas-musgosas'].includes(a.asset)||cityAdventureReserve(a.x,-a.y,a.asset==='rochas-musgosas'?1.25:.48)||cityYardReserve(a.x,-a.y,a.asset==='rochas-musgosas'?1.25:.48)||southRoadReserve(a.x,-a.y,a.asset==='rochas-musgosas'?1.25:.48))continue;
 const tx=Math.floor(a.x/5),tz=Math.floor(-a.y/5),key=tx+':'+tz;
 if(!natural.has(key))natural.set(key,[]);
 natural.get(key).push({x:a.x,z:-a.y,r:a.asset==='rochas-musgosas'?1.25:.48});
}
function landscapeBlocked(x,z,r=radius){
 if(eastRoadBlocked(x,z,r)||northMilestoneBlocked(x,z,r)||southRoadBlocked(x,z,r)||citySquareBlocked(x,z,r)||cityYardBlocked(x,z,r)||cityDaoBlocked(x,z,r)||cityAdventureBlocked(x,z,r))return true;
 const b=CITY_BOUNDS;if(x<b.left+r||x>b.right-r||z<b.top+r||z>b.bottom-r)return true;
 if(Math.abs(Math.abs(x)-48)<1.35+r&&Math.abs(z)<40.3&&Math.abs(z)>2-r)return true;
 if(Math.abs(Math.abs(z)-40)<1.35+r&&Math.abs(x)<48.3&&Math.abs(x)>2-r)return true;
 for(const a of [-48,48])for(const b of [-40,40])if(Math.abs(x-a)<2.4+r&&Math.abs(z-b)<2.4+r)return true;
 // Bank collision begins before the steep cut; only the central bridge is traversable.
 if(Math.abs(x-cityRiverX(z))<8.6+r&&Math.abs(z)>1.83-r)return true;
 if(Math.abs(x-70)<9.1+r&&Math.abs(z)>1.83-r&&Math.abs(z)<2.9)return true;
 if([[-6,-5],[6,5]].some(([a,b])=>Math.hypot(x-a,z-b)<1.25+r))return true;
 if([[-6,5],[6,-5],[-6,7],[6,-7]].some(([a,b])=>Math.abs(x-a)<1.1+r&&Math.abs(z-b)<.86+r))return true;
 for(let a=Math.floor(x/5)-1;a<=Math.floor(x/5)+1;a++)for(let b=Math.floor(z/5)-1;b<=Math.floor(z/5)+1;b++)
  if(natural.get(a+':'+b)?.some(t=>Math.hypot(x-t.x,z-t.z)<t.r+r))return true;
 return false;
}
function local(l,x,z){
 const dx=x-l.x,dy=-z-l.centro[1],rot=l.rotacao_graus*Math.PI/180;
 return [dx*Math.cos(rot)+dy*Math.sin(rot),-dx*Math.sin(rot)+dy*Math.cos(rot)];
}
export function cityWalkHeight(actor,x,z){
 const deck=cityFerryWalkHeight(actor,x,z,cityGround);if(deck!==undefined)return deck;
 if(landscapeBlocked(x,z))return null;
 const l=cityLotAt(x,z),prev=cityLotAt(actor.x/U,actor.y/U);
 if(!l){if(prev&&actor.h>prev.h+1.3)return null;return cityGround(x,z)+.055;}
 const [lx,ly]=local(l,x,z),level=actor.h-l.h,levels=nav[l.id===GUILD_LOT?'guilda':l.asset];
 if(l.asset==='sobrado'){
  // Actual stair run: 18 treads, y=-1.84..2.84, one continuous walking envelope.
  const stair=lx>-.19&&lx<1.19&&ly>=-1.94&&ly<=2.84;
  if(stair){const h=clamp((ly+1.84)*3.12/4.68,0,3.12);if(Math.abs(level-h)>.30)return null;return l.h+h;}
  if(level>2.75){
   if(Math.abs(lx)>5.65||ly< -4.72||ly>4.72||(-.75<lx&&lx<1.75&&ly>-2.22&&ly<2.84))return null;
   return blockedGrid(levels.upper,lx,ly)?null:l.h+3.12;
  }
  if(level>.32)return null;
 }
 if(blockedGrid(levels.ground,lx,ly))return null;
 return l.h+.035;
}
export function moveInCity(actor,dx,dy){
 let x=actor.x,y=actor.y,h=actor.h??cityGround(x/U,y/U),parts=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));
 for(let i=0;i<parts;i++){
  let a=cityWalkHeight({x,y,h},(x+dx/parts)/U,y/U);if(a!==null){x+=dx/parts;h=a;}
  a=cityWalkHeight({x,y,h},x/U,(y+dy/parts)/U);if(a!==null){y+=dy/parts;h=a;}
 }
 return {x,y,h};
}
export function cityRoom(gaze,{home=false}={}){
 const {x,z}=home?CITY_SPAWN:{x:0,z:43};
 return {id:CITY_ID,actor:{x:x*U,y:z*U,h:cityGround(x,z)+.055,vx:0,vy:0,facing:-Math.PI/2},time:0,hintUntil:15,outsideGaze:{...gaze},people:[]};
}
const at=(p,x,z,range)=>Math.hypot(p.x-x*U,p.y-z*U)<=range*U;
export const nearCityReturn=p=>Math.hypot(p.x-CITY_RETURN.x,p.y-CITY_RETURN.y)<=CITY_RETURN.range;
export const nearCityStoryWell=p=>at(p,CITY_STORY_WELL.x,CITY_STORY_WELL.z,CITY_STORY_WELL.range)&&p.h<1.4;
export const nearCitySewer=p=>at(p,CITY_SEWER.x,CITY_SEWER.z,CITY_SEWER.range);
export const nearCityKitchen=p=>at(p,CITY_STATIONS.kitchen.x,CITY_STATIONS.kitchen.z,2.3);
const anchor={
 'home-west':[-36,22.7],'home-east':[36,6.1],'home-north':[-20,-23.1],
 well:[-4.3,-4.2],market:[-6,3.4],fields:[0,53],forest:[-56,20],quarry:[-55,-16],woodshop:[36,23],loom:[-20,5.5],
 forge:[-36,-6],kitchen:[20,6],clinic:[36,-6],school:[20,-23],hunt:[-61,21],copse:[-57,18],river:[61,-7],spine:[-32,23]
};
// Residents have distinct home thresholds and market spaces, while the
// symbolic home IDs in the shared economy and old valley are unchanged.
const homes=Object.freeze({
 ana:[19,22],bento:[36,4],cira:[-36,22],davi:[-35,22],elsa:[-20,22],
 felix:[-36,-22],gia:[-19,22],hugo:[-35,-22],ines:[21,22],joao:[36,22],
 lia:[-21,22],mara:[36,-21],nara:[20,-22]
});
const marketSlots=Object.freeze({
 lia:[-6,3],ana:[-10,3],bento:[-9,3],cira:[-8,3],davi:[-7,3],elsa:[-10,2],
 felix:[-9,2],gia:[-8,2],hugo:[-7,2],ines:[-6,2],joao:[-5,2],
 mara:[-4,2],nara:[-4,3]
});
const pointFor=(p,node)=>node?.startsWith('home-')?homes[p.id]??anchor[node]:
 node==='market'?marketSlots[p.id]??anchor.market:
 node==='kitchen'?({ana:[19,6],bento:[21,6],davi:[21,7]}[p.id]??anchor.kitchen):anchor[node];
function npcValid(x,z){return !landscapeBlocked(x,z,.35)&&!CITY_LOTS.some(l=>within(l,x,z,.45));}
function nearest(p){
 let best=null,d=Infinity;
 for(let x=Math.round(p[0])-4;x<=Math.round(p[0])+4;x++)for(let z=Math.round(p[1])-4;z<=Math.round(p[1])+4;z++){
  const v=Math.hypot(x-p[0],z-p[1]);if(v<d&&npcValid(x,z)){d=v;best=[x,z];}
 }
 return best;
}
// Static integer-grid adjacency. Check the intermediate points too so an
// edge cannot cut rocks or river collision. Typed arrays cap search memory.
const left=Math.ceil(CITY_BOUNDS.left),top=Math.ceil(CITY_BOUNDS.top),
 width=Math.floor(CITY_BOUNDS.right)-left+1,height=Math.floor(CITY_BOUNDS.bottom)-top+1,
 cells=width*height,grid=new Uint8Array(cells),edges=new Uint8Array(cells*2),
 cell=(x,z)=>(z-top)*width+x-left,point=id=>[id%width+left,Math.floor(id/width)+top];
function validCell(id){
 if(!grid[id])grid[id]=npcValid(...point(id))?2:1;
 return grid[id]===2;
}
function validEdge(a,b,horizontal){
 const k=Math.min(a,b)*2+Number(!horizontal);
 if(!edges[k]){
  const from=point(a),to=point(b);
  edges[k]=[.25,.5,.75].every(t=>npcValid(from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t))?2:1;
 }
 return edges[k]===2;
}
const routeCache=new Map();
function route(a,b){
 const from=nearest(a),to=nearest(b);
 if(!from||!to)return [];
 const start=cell(...from),end=cell(...to),key=start+':'+end,reverse=end+':'+start;
 if(routeCache.has(key))return routeCache.get(key).map(x=>[...x]);
 if(routeCache.has(reverse))return routeCache.get(reverse).slice().reverse().map(x=>[...x]);
 const queue=new Int32Array(cells),back=new Int32Array(cells);back.fill(-2);
 queue[0]=start;back[start]=-1;let count=1;
 for(let i=0;i<count&&back[end]===-2;i++){
  const id=queue[i],col=id%width,row=Math.floor(id/width);
  for(const [next,horizontal,inBounds] of [
   [id+1,true,col<width-1],[id-1,true,col>0],[id+width,false,row<height-1],[id-width,false,row>0]
  ]){
   if(!inBounds||back[next]!==-2||!validCell(next)||!validEdge(id,next,horizontal))continue;
   queue[count++]=next;back[next]=id;
  }
 }
 const result=[];if(back[end]!==-2){for(let v=end;v!==-1;v=back[v])result.push(point(v));result.reverse();}
 if(routeCache.size>256)routeCache.clear();routeCache.set(key,result);return result.map(x=>[...x]);
}
// This is the economic authority in the active city. In transit or on an
// unreachable path there is no occupied node.
export function cityPresence(room){
 return Object.fromEntries(room.people.map(p=>[p.id,p.cityNode??null]));
}
const cargoGood=Object.freeze({water:'water',woodworker:'wood',hunter:'meat',farmer:'grain',miner:'ore',forager:'herbs',tailor:'clothes',smith:'swords',bowyer:'bows',cook:'meals',healer:'medicine'});
export function stepCityPeople(room,town,dt){
 if(!town)return;
 if(!room.people.length){
  // Preserve the same walkers on re-entry from the old valley or galleries.
  room.people=town.cityPeople??town.people.map(p=>{
   const home=TOWN_RESIDENTS.find(r=>r.id===p.id)?.home,node=pointFor(p,p.node)?p.node:home,pt=nearest(pointFor(p,node)??[0,0])??[0,0];
   return {...p,x:pt[0],z:pt[1],cityTarget:null,cityNode:node,path:[]};
  });
  town.cityPeople=room.people;
 }
 for(const p of room.people){
  const source=town.people.find(r=>r.id===p.id);if(!source)continue;
  const target=source.target??source.node,goal=pointFor(p,target);
  if(!goal)continue;
  if(p.cityTarget!==target){
   p.cityTarget=target;
   // Complete the current grid edge before taking the new route.
   p.path=route(p.path[0]??[p.x,p.z],goal);p.cityEndpoint=nearest(goal);p.cityNode=null;
  }
  let remain=Math.max(0,dt)*2.2;
  while(p.path.length){
   const [x,z]=p.path[0],d=Math.hypot(x-p.x,z-p.z);
   if(d<=1e-8){p.path.shift();continue;}
   if(remain<=0)break;
   p.yaw=Math.atan2(x-p.x,z-p.z);
   if(d<=remain){p.x=x;p.z=z;p.path.shift();remain-=d;}
   else{p.x+=(x-p.x)*remain/d;p.z+=(z-p.z)*remain/d;remain=0;}
  }
  const endpoint=p.cityEndpoint;
  if(endpoint&&!p.path.length&&Math.hypot(p.x-endpoint[0],p.z-endpoint[1])<.03)p.cityNode=target;
  p.node=p.cityNode;p.moving=p.cityNode!==target&&p.path.length>0;
  const n=town.economy.residents[p.id],key=cargoGood[p.role];
  p.carrying=p.moving&&target==='market'?(key&&n.cargo[key]>0?key:
   Object.keys(n.cargo).find(g=>n.cargo[g]>0)??null):null;
  const manual=!source.plannedDuty;
  if(manual&&p.moving&&source.carrying)p.carrying=source.carrying;
  const effectiveDuty=source.plannedDuty??source.duty,approved=p.cityNode===target&&(n.activity?.kind!=='work'||manual||n.activity?.onsite===true);
  p.duty=p.moving?(p.carrying==='wood'?'haulWood':p.carrying==='water'?'haulWater':'walk'):
   approved?effectiveDuty:'inspect';
  p.jobPhase=p.moving?(p.carrying?'carry':'travel'):p.duty==='rest'?'rest':'work';
  p.visible=p.cityNode!==target||!(source.sleep??!source.visible);
  p.dutyYaw=p.moving?p.yaw:manual?source.dutyYaw:
   p.duty==='housekeep'?Math.PI:(TOWN_DUTY_YAW[target]??p.yaw);
  p.preyCaught=!p.moving&&p.duty==='hunt'&&n.huntPhase==='caught';
  p.preyVisible=!p.moving&&p.duty==='hunt'&&n.huntPhase==='aim'&&town.economy.woodland.game>0;
  p.preyPoint=p.preyVisible?{x:anchor.hunt[0]-1.85,z:anchor.hunt[1]+2.10}:null;
  p.label=p.moving?(p.carrying?'Leva mercadorias à feira':'A caminho do destino'):
   approved?(source.plannedLabel??source.label):'Prepara o posto de trabalho';p.role=source.role;
 }
}
export function cityNearResident(room,id,p=room.actor,range=108){return room.people.find(r=>r.id===id&&r.visible&&Math.hypot(p.x-r.x*U,p.y-r.z*U)<=range);}
export function cityInteraction(room,game){
 const p=room.actor,targets=[];
 const cellar=cityCellarTarget(room,cityLotAt(p.x/U,p.y/U));if(cellar)targets.push(cellar);
 const guild=guildTarget(room,game.town);if(guild)targets.push(guild);
 const story=storyWellPrompt(storyState(game.town?.wallet));if(story&&nearCityStoryWell(p))targets.push({kind:'city-story-well',x:CITY_STORY_WELL.x*U,y:CITY_STORY_WELL.z*U,label:'E · '+story});
 if(nearCityReturn(p))targets.push({kind:'room-exit',x:CITY_RETURN.x,y:CITY_RETURN.y,label:'E · Caminho para o Vale antigo'});
 if(nearCitySewer(p))targets.push({kind:'city-sewer',x:CITY_SEWER.x*U,y:CITY_SEWER.z*U,label:'E · Descer às galerias'});
 for(const f of CITY_FIELDS){const plot=game.farm.plots.find(q=>q.id===f.id);if(!plot||(!plot.ready&&plot.cropId)||!at(p,f.x,f.z,4.0))continue;
  const action=plot.blocked?'clear':plot.ready?'harvest':'plant';
  targets.push({kind:'farm',farmAction:action,key:plot.id,x:f.x*U,y:f.z*U,label:'E · '+(action==='clear'?'Limpar terreno':action==='harvest'?'Colher':'Plantar '+game.farmSeed)+' · '+plot.label});
 }
 if(at(p,-4,3,2.6))targets.push({kind:'farm-panel',x:-4*U,y:3*U,label:'E · Mercado e administração da fazenda'});
 if(nearCityKitchen(p))targets.push({kind:'community-kitchen',x:CITY_STATIONS.kitchen.x*U,y:CITY_STATIONS.kitchen.z*U,label:'E · Cozinha do João'});
 for(const r of room.people)if(cityNearResident(room,r.id))targets.push({kind:'city-resident',key:r.id,x:r.x*U,y:r.z*U,label:'E · '+r.name+' · '+r.label});
 return targets.sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]??null;
}
