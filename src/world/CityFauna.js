// Fixed, peaceful fauna of the Novo Santuário. Metres, never spawned from
// player position; no XP, loot, combat slots or town stock consumption.
import {CITY_ID,CITY_UNIT,CITY_FIELDS,CITY_LOTS,cityGround,cityWalkHeight} from './SantuarioCity.js';
import {valleyElapsed,VALLEY_HOUR_SECONDS} from './ValleyClock.js';

const freeze=Object.freeze,TAU=Math.PI*2,EPS=1e-7;
const mod=(n,m)=>((n%m)+m)%m,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const name=(name,notes,footprint,slope,walk,run,stride,alert,rest)=>freeze({name,notes,footprint,slope,walk,run,stride,alert,rest:freeze(rest.map(freeze))});
export const CITY_FAUNA_SPECIES=freeze({
 fox:name('Raposa-de-luva','Fareja raízes, procura pequenos animais e prefere a sombra nas horas quentes.',.36,.55,.95,1.9,.64,4.1,[[11,16],[1,4]]),
 ibex:name('Íbex-da-brasa','Caminha pelas lajes e alimenta-se da vegetação e dos minerais da encosta.',.48,.75,.82,1.65,.66,4.2,[[21,5.5]]),
 rabbit:name('Coelho-do-prado','Forrageia ervas baixas e volta ao abrigo ao perceber movimento.',.22,.45,.78,1.7,.38,3.7,[[12,15],[21,4.5]]),
 sheep:name('Ovelha-do-vale','Pasta, bebe e repousa, sem entrar nos talhões privados.',.44,.45,.66,1.35,.55,2.6,[[20,6]]),
 duck:name('Pato-das-margens','Procura insetos e sementes na margem leste e frequenta uma bacia de chuva.',.22,.35,.58,1.20,.36,2.8,[[20.5,5.5]])
});
const jobs=freeze({roaming:'Explora o habitat',watching:'Observa o ambiente',seekFood:'Procura alimento',eating:'Alimenta-se',
 seekWater:'Vai ao bebedouro',drinking:'Bebe água',seekDen:'Volta ao abrigo',sleeping:'Descansa no abrigo',fleeing:'Afasta-se com cautela'});
const region=(id,species,name,x,z,count,radius,range,kind)=>({id,species,name,x,z,count,radius,range,kind});
const regions=[
 region('bosque-oeste','fox','Bosque do Poente',-77,25,2,.48,5.5,'chuva'),
 region('altos-noroeste','ibex','Altos do Noroeste',-81,-67,3,.60,5,'chuva'),
 region('prado-sudoeste','rabbit','Prado das Tocas',-48,63,3,.35,4.4,'chuva'),
 region('pastagem-sudeste','sheep','Pastagem do Santuário',40,58,3,.72,4.6,'bebedouro'),
 region('margem-leste','duck','Margem Leste do Rio',90,-34,3,.48,5,'chuva')
];
const round=n=>Math.round(n*1000)/1000;
function makeHabitat(h){
 const spec=CITY_FAUNA_SPECIES[h.species],y=cityGround(h.x,h.z)+.055;
 // River collision stops before its water surface. Real visible shallow
 // basins allow drinking without pretending the animals enter the river.
 const water=freeze({id:h.id+'-agua',habitat:h.id,x:h.x,z:h.z,y,radius:h.radius,surfaceY:y+.085,height:.14,kind:h.kind});
 const animals=Array.from({length:h.count},(_,i)=>{
  const angle=i*TAU/h.count,c=Math.cos(angle),s=Math.sin(angle);
  const p=(r,t=0)=>freeze([round(h.x+c*r-s*t),round(h.z+s*r+c*t)]);
  const stand=h.radius+spec.footprint+.06;
  // Individual sectors avoid overlapping the herd, including when watering.
  const path=freeze([p(stand),p(h.range*.78,-1.05),p(h.range,.55),p(h.range*.78,1.55)]);
  return freeze({id:'city-'+h.species+'-'+(i+1),species:h.species,habitat:h.id,path,waterNode:0,foodNode:1,roamNode:2,denNode:3,
    water:water.id,scale:[1,.94,1.04][i],index:i});
 });
 return freeze({id:h.id,species:h.species,name:h.name,x:h.x,z:h.z,waters:freeze([water]),animals:freeze(animals)});
}
export const CITY_FAUNA_HABITATS=freeze(regions.map(makeHabitat));
export const CITY_FAUNA_WATER=freeze(CITY_FAUNA_HABITATS.flatMap(h=>h.waters));
export const CITY_FAUNA_ANIMALS=freeze(CITY_FAUNA_HABITATS.flatMap(h=>h.animals));
export const CITY_FAUNA_LIMIT=CITY_FAUNA_ANIMALS.length;
const habitatById=freeze(Object.fromEntries(CITY_FAUNA_HABITATS.map(h=>[h.id,h])));
const waterById=freeze(Object.fromEntries(CITY_FAUNA_WATER.map(w=>[w.id,w])));
const configById=freeze(Object.fromEntries(CITY_FAUNA_ANIMALS.map(a=>[a.id,a])));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),location=p=>({x:p[0],z:p[1]});
function onRoad(x,z,r){
 // Same directions as the authored Blender street layout (Blender y=-z).
 const y=-z;
 if(Math.abs(x)<=48.2+r&&Math.abs(y)<=40.2+r)return true;
 if(-48.2-r<=x&&x<=55+r&&Math.abs(y)<2.6+r)return true;
 if(-100-r<=x&&x< -48.2+r&&Math.abs(y-2*Math.sin((x+48)*.05))<2.1+r)return true;
 if(55-r<x&&x<62+r&&Math.abs(y)<2+r)return true;
 if(78-r<x&&x<116+r&&Math.abs(y-2*Math.sin((x-85)*.045))<2.1+r)return true;
 return Math.abs(x)<2.4+r&&Math.abs(y)>40-r;
}
export function cityFaunaPointValid(species,x,z,scale=1,{basins=true}={}){
 const spec=Object.hasOwn(CITY_FAUNA_SPECIES,species)?CITY_FAUNA_SPECIES[species]:null;
 if(!spec||![x,z,scale].every(Number.isFinite)||scale<=0)return false;
 const r=spec.footprint*scale,h=cityGround(x,z)+.055;
 if(onRoad(x,z,r)||CITY_FIELDS.some(f=>Math.abs(x-f.x)<=f.w/2+r+.55&&Math.abs(z-f.z)<=f.d/2+r+.55)||
 CITY_LOTS.some(l=>x>=l.left-r-.55&&x<=l.right+r+.55&&z>=l.top-r-.55&&z<=l.bottom+r+.55))return false;
 if(basins&&CITY_FAUNA_WATER.some(w=>Math.hypot(x-w.x,z-w.z)<w.radius+r+.02))return false;
 for(let i=0;i<=8;i++){
  const a=i*TAU/8,ox=i===8?x:x+r*Math.cos(a),oz=i===8?z:z+r*Math.sin(a);
  const floor=cityWalkHeight({x:x*CITY_UNIT,y:z*CITY_UNIT,h},ox,oz);
  if(floor===null||Math.abs(floor-h)>r*spec.slope+.06)return false;
 }
 return true;
}
export function cityFaunaEdgeValid(species,a,b,scale=1){
 const spec=Object.hasOwn(CITY_FAUNA_SPECIES,species)?CITY_FAUNA_SPECIES[species]:null;if(!spec||!Array.isArray(a)||!Array.isArray(b)||![a[0],a[1],b[0],b[1]].every(Number.isFinite))return false;
 const L=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.max(1,Math.ceil(L*8));
 let prior=null;
 for(let i=0;i<=count;i++){
  const t=i/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,h=cityGround(x,z);
  if(!cityFaunaPointValid(species,x,z,scale))return false;
  if(prior!==null&&Math.abs(h-prior)>spec.slope*(L/count)+.012)return false;
  prior=h;
 }
 return true;
}
let permitted;
function validPopulation(){
 // Check support every 12.5 cm once on static terrain. If a future map
 // edit breaks a habitat, omit that animal instead of spawning in a wall.
 return permitted??=CITY_FAUNA_ANIMALS.filter(a=>a.path.every((p,i)=>cityFaunaEdgeValid(a.species,p,a.path[(i+1)%a.path.length],a.scale)));
}
const hour=elapsed=>mod(6+elapsed/VALLEY_HOUR_SECONDS,24);
const sleepingAt=(a,t)=>CITY_FAUNA_SPECIES[a.species].rest.some(([start,end])=>{
 const shift=(a.index-.7)*.28;return mod(hour(t)-start-shift,24)<mod(end-start,24);
});
function activity(a,k){
 if(a.activity!==k){a.activity=k;a.job=jobs[k];}
 a.headDown=k==='eating'||k==='drinking';a.moving=false;a.speed=0;
}
export function createCityFauna(clock=null){
 const elapsed=valleyElapsed(clock);
 const animals=validPopulation().map(cfg=>{
  const start=location(cfg.path[cfg.denNode]);
  const a={...cfg,...start,ground:cityGround(start.x,start.z)+.055,yaw:TAU*cfg.index/3,
   phase:TAU*cfg.index/3,speed:0,moving:false,headDown:false,visible:true,node:cfg.denNode,edge:null,goal:cfg.roamNode,
   hunger:.25+.13*cfg.index,thirst:.32+.08*(2-cfg.index),remaining:0,alertUntil:-Infinity,activity:null,job:''};
  activity(a,sleepingAt(a,elapsed)?'sleeping':'roaming');return a;
 });
 return {animals,elapsed};
}
function playerPoint(actor){
 if(!actor)return null;
 if(Number.isFinite(actor.x)&&Number.isFinite(actor.z))return {x:actor.x,z:actor.z};
 if(Number.isFinite(actor.x)&&Number.isFinite(actor.y))return {x:actor.x/CITY_UNIT,z:actor.y/CITY_UNIT};
 return null;
}
const turn=(from,to,dt)=>from+clamp(mod(to-from+Math.PI,TAU)-Math.PI,-dt*7,dt*7);
const atNode=(a,i)=>!a.edge&&a.node===i;
function safeMove(a,next,others,player,flee){
 const spec=CITY_FAUNA_SPECIES[a.species],r=spec.footprint*a.scale,ground=cityGround(next.x,next.z)+.055;
 if(cityWalkHeight({x:a.x*CITY_UNIT,y:a.z*CITY_UNIT,h:a.ground},next.x,next.z)===null)return false;
 if(Math.abs(ground-a.ground)>spec.slope*distance(a,next)+.025)return false;
 for(const b of others){
  if(a===b)continue;
  const sep=r+CITY_FAUNA_SPECIES[b.species].footprint*b.scale+.12;
  if(distance(next,b)<sep&&distance(next,b)<distance(a,b)-EPS)return false;
 }
 if(player){
  const d=distance(a,player),q=distance(next,player);
  if(q<r+.42&&q<d-EPS)return false;
  if(flee&&q<d-EPS)return false;
 }
 return true;
}
function beginEdge(a,target){
 const n=a.path.length,d=mod(target-a.node,n);if(!d)return false;
 const direction=d<n-d?1:d>n-d?-1:a.index%2?-1:1;
 a.edge={from:a.node,to:mod(a.node+direction,n)};return true;
}
function walk(a,goal,pace,dt,others,player,flee=false){
 let remaining=pace*dt,total=0;const spec=CITY_FAUNA_SPECIES[a.species];
 for(let i=0;i<=a.path.length&&remaining>EPS;i++){
  if(!a.edge&&!beginEdge(a,goal))break;
  const end=location(a.path[a.edge.to]),d=distance(a,end);
  if(d<EPS){a.node=a.edge.to;a.edge=null;continue;}
  const m=Math.min(d,remaining),next={x:a.x+(end.x-a.x)*m/d,z:a.z+(end.z-a.z)*m/d};
  if(!safeMove(a,next,others,player,flee))break;
  a.yaw=turn(a.yaw,Math.atan2(end.x-a.x,end.z-a.z),dt);a.x=next.x;a.z=next.z;a.ground=cityGround(a.x,a.z)+.055;
  remaining-=m;total+=m;
  if(d<=m+EPS){a.node=a.edge.to;a.edge=null;}
  if(flee&&!a.edge)break;
 }
 a.moving=total>EPS;a.speed=clamp(total/(Math.max(dt,EPS)*spec.run),0,1);a.phase=mod(a.phase+TAU*total/spec.stride,TAU);
 return total;
}
function retreatTarget(a,player){
 if(a.edge){
  const from=location(a.path[a.edge.from]),to=location(a.path[a.edge.to]),d=distance(a,player),df=distance(from,player),dt=distance(to,player);
  if(Math.max(df,dt)<=d+.01)return null;
  if(df>dt)a.edge={from:a.edge.to,to:a.edge.from};
  return a.edge.to;
 }
 const n=a.path.length,choices=[mod(a.node+1,n),mod(a.node-1,n)];
 const best=choices.map(node=>({node,d:distance(location(a.path[node]),player)})).sort((a,b)=>b.d-a.d)[0];
 return best.d>distance(a,player)+.03?best.node:null;
}
function advanceAnimal(a,dt,elapsed,others,player){
 const spec=CITY_FAUNA_SPECIES[a.species],rest=a.activity==='sleeping';
 a.hunger=clamp(a.hunger+dt*(rest?.0024:.008),0,1);a.thirst=clamp(a.thirst+dt*(rest?.0038:.011),0,1);
 if(player&&distance(a,player)<spec.alert){
  a.alertUntil=elapsed+2.25;a.remaining=0;activity(a,'fleeing');
  const target=retreatTarget(a,player);
  if(target===null||walk(a,target,spec.run,dt,others,player,true)<EPS){
   activity(a,'watching');a.yaw=turn(a.yaw,Math.atan2(player.x-a.x,player.z-a.z),dt);
  }return;
 }
 if(elapsed<a.alertUntil){activity(a,'watching');return;}
 if(sleepingAt(a,elapsed)){
  a.remaining=0;
  if(atNode(a,a.denNode)){activity(a,'sleeping');return;}
  activity(a,'seekDen');walk(a,a.denNode,spec.walk,dt,others,player);
  if(atNode(a,a.denNode))activity(a,'sleeping');
  return;
 }
 if(a.activity==='eating'||a.activity==='drinking'){
  const drinking=a.activity==='drinking',goal=drinking?a.waterNode:a.foodNode;
  if(atNode(a,goal)){
   a.moving=false;a.speed=0;
   if(drinking){const w=waterById[a.water];a.yaw=turn(a.yaw,Math.atan2(w.x-a.x,w.z-a.z),dt);}
   a.remaining-=dt;if(a.remaining>EPS)return;
   if(drinking)a.thirst=.10;else a.hunger=.13;
   activity(a,'watching');a.remaining=1.4+.23*a.index;return;
  }
 }
 const water=a.activity==='seekWater'||a.activity!=='seekFood'&&a.thirst>=.67;
 const food=a.activity==='seekFood'||a.hunger>=.72;
 if(water||food){
  const goal=water?a.waterNode:a.foodNode;activity(a,water?'seekWater':'seekFood');
  if(!atNode(a,goal))walk(a,goal,spec.walk,dt,others,player);
  if(atNode(a,goal)){
   activity(a,water?'drinking':'eating');a.remaining=(water?3.2:4.2)+a.index*.24;
   if(water){const w=waterById[a.water];a.yaw=turn(a.yaw,Math.atan2(w.x-a.x,w.z-a.z),dt);}
  }return;
 }
 if(a.activity==='watching'&&a.remaining>EPS){a.remaining-=dt;return;}
 if(a.activity!=='roaming'||atNode(a,a.goal)){
  a.goal=a.node===a.roamNode?a.foodNode:a.roamNode;activity(a,'roaming');
 }
 walk(a,a.goal,spec.walk*.78,dt,others,player);
 if(atNode(a,a.goal)){activity(a,'watching');a.remaining=2.1+.43*a.index;}
}
// One Game.step even outside city: same clock, no offline catch-up.
export function stepCityFauna(state,dt,clock=null,actor=null){
 if(!state?.animals||!Number.isFinite(dt)||dt<=0)return state;
 const duration=Math.min(dt,1),end=valleyElapsed(clock,state.elapsed+duration),player=playerPoint(actor);
 let passed=0;
 while(passed<duration-EPS){
  const step=Math.min(.125,duration-passed);passed+=step;
  const elapsed=end-duration+passed;
  for(const a of state.animals)advanceAnimal(a,step,elapsed,state.animals,player);
 }
 state.elapsed=end;return state;
}
const NOTE_KEY='cronicas_eter_city_fauna_notes_v1';
function notesRecord(storage){
 let raw=null;try{raw=JSON.parse((storage??globalThis.localStorage)?.getItem(NOTE_KEY)??'null');}catch{}
 const ids=Array.isArray(raw)?raw:raw?.v===1&&Array.isArray(raw.species)?raw.species:[];
 return {future:Number.isInteger(raw?.v)&&raw.v>1,names:new Set(ids.filter(id=>typeof id==='string'&&Object.hasOwn(CITY_FAUNA_SPECIES,id)))};
}
export function loadCityFaunaNotes(storage){return notesRecord(storage).names;}
const OBSERVE=4.5;
function targetFor(room,p,a){
 if(room?.id!==CITY_ID||!p||!a?.visible)return null;
 const actor=playerPoint(p);if(!actor)return null;
 const d=distance(actor,a),h=p.h??cityGround(actor.x,actor.z)+.055;
 if(d>OBSERVE||Math.abs(h-a.ground)>1.45)return null;
 for(const t of [.20,.40,.60,.80]){
  const x=actor.x+(a.x-actor.x)*t,z=actor.z+(a.z-actor.z)*t;
  if(cityWalkHeight({x:actor.x*CITY_UNIT,y:actor.z*CITY_UNIT,h},x,z)===null)return null;
 }
 return {kind:'city-fauna',key:a.id,x:a.x*CITY_UNIT,y:a.z*CITY_UNIT,dist:d*CITY_UNIT,label:'E · Observar · '+CITY_FAUNA_SPECIES[a.species].name};
}
export function cityFaunaTarget(room,p=room?.actor){
 if(room?.id!==CITY_ID||!room.fauna)return null;
 let result=null;for(const a of room.fauna.animals){
  const t=targetFor(room,p,a);if(t&&(!result||t.dist<result.dist))result=t;
 }
 return result;
}
export function observeCityFauna(game,id,storage){
 if(game?.state!=='playing'||game.paused||game.safeZoneOpen)return false;
 const room=game.interior,a=room?.fauna?.animals.find(q=>q.id===id);
 if(!a||!Object.hasOwn(configById,id)||!targetFor(room,room.actor,a))return false;
 const spec=CITY_FAUNA_SPECIES[a.species],seen=game.cityFaunaNotes??=loadCityFaunaNotes(storage);
 if(seen.has(a.species))return spec.name+': '+a.job.toLowerCase()+'. '+spec.notes;
 const prior=notesRecord(storage),next=new Set([...prior.names,...seen,a.species]);let saved=false;
 try{
  const out=storage??globalThis.localStorage;
  if(out&&!prior.future){out.setItem(NOTE_KEY,JSON.stringify({v:1,species:[...next]}));saved=true;}
 }catch{}
 for(const key of next)seen.add(key);
 return 'Ficha de campo: '+spec.name+' · '+habitatById[a.habitat].name+'. '+spec.notes+(saved?'':' (Só nesta sessão.)');
}
