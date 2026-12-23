import {inValleyWater,riverAllowsFoot,riverNear} from './ValleyRiver.js';
export {riverX,inValleyWater} from './ValleyRiver.js';
import {VOLCANO,VOLCANO_NAME,volcanicDistance} from './Volcano.js';
import {trailBlocked,trailNear,trailName} from './ValleyTrails.js';
import {ABANDONED_ID,CAVE_ID} from './Cave.js';

export const VALLEY_UNIT=50;
const pt=(x,z,range=1.4)=>Object.freeze({x:x*VALLEY_UNIT,y:z*VALLEY_UNIT,range:range*VALLEY_UNIT});
const site=(id,name,x,z)=>Object.freeze({id,name,...pt(x,z,1.8)});
export const VALLEY_SITES=Object.freeze({
  abbey:site('abbey','Abadia do Sino',-41,14),
  cistern:site('cistern','Cidade Afundada',48,-15),
  estelas:site('estelas','Desfiladeiro das Estelas',41,42)
});
export const VALLEY_NAMES=Object.freeze({abbey:'Cripta da Abadia',cistern:'Cisternas da Cidade',estelas:'Túnel das Estelas'});
export const isValleyRoom=id=>Object.hasOwn(VALLEY_SITES,id);
export const RUIN_START=pt(0,8),RUIN_EXIT=pt(0,8.8,1.24);
export const CAVE_SHORTCUT=pt(-20,8);
export const HOUSE_SHORTCUT=pt(1.5,-2.25,1.05);
const abbeyLake=pt(0,-12),cityHouse=pt(-3.8,-12),cityTunnel=pt(3.8,-12),tunnelCity=pt(0,-12);
const abbeyWall=pt(0,-3.7,1.25),cityValve=pt(2.7,-3,1.45),clue=pt(0,4,1.25);
const runeSites=Object.freeze({sol:pt(4.8,0),estrela:pt(0,-3),lua:pt(-4.8,0)});
export const RUNE_ORDER=Object.freeze(['sol','estrela','lua']);
export const ESTELAS_CLUE='Quando o sol se põe, a estrela guia, e a lua vigia.';
export const nearValleyPoint=(a,b)=>Boolean(a&&b&&Math.hypot(a.x-b.x,a.y-b.y)<=b.range);
const gate=(id,label,to,point)=>({kind:'valley-link',id,to,point,label:'E · '+label});
const action=(id,label)=>({kind:'valley-action',id,label:'E · '+label});
export function valleyTarget(id,a,s={}){
  if(isValleyRoom(id)&&nearValleyPoint(a,RUIN_EXIT))return {kind:'valley-exit',label:'E · Voltar à superfície'};
  if(id==='abbey'){
    if(!s.abbey&&nearValleyPoint(a,abbeyWall))return action('abbey','Examinar a parede rachada');
    if(s.abbey&&nearValleyPoint(a,abbeyLake))return gate('abbey','Seguir até a caverna do lago',CAVE_ID,CAVE_SHORTCUT);
  }
  if(id===CAVE_ID&&s.abbey&&nearValleyPoint(a,CAVE_SHORTCUT))return gate('abbey','Seguir para a cripta','abbey',abbeyLake);
  if(id==='cistern'){
    if(!s.cistern&&nearValleyPoint(a,cityValve))return action('cistern','Girar a válvula da comporta');
    if(s.cistern&&nearValleyPoint(a,cityHouse))return gate('cistern','Subir à casa abandonada',ABANDONED_ID,HOUSE_SHORTCUT);
    if(s.cistern&&s.estelas&&nearValleyPoint(a,cityTunnel))return gate('estelas','Seguir pelo túnel das estelas','estelas',tunnelCity);
    if(s.cistern&&!s.estelas&&nearValleyPoint(a,cityTunnel))return action('blocked','Examinar a grade');
  }
  if(id===ABANDONED_ID&&s.cistern&&nearValleyPoint(a,HOUSE_SHORTCUT))return gate('cistern','Descer às cisternas','cistern',cityHouse);
  if(id==='estelas'){
    if(s.estelas&&s.cistern&&nearValleyPoint(a,tunnelCity))return gate('estelas','Entrar nas cisternas','cistern',cityTunnel);
    if(s.estelas&&!s.cistern&&nearValleyPoint(a,tunnelCity))return gate('estelas','Entrar no patamar da comporta','cistern',pt(0,0));
    if(!s.estelas&&nearValleyPoint(a,clue))return action('clue','Ler a inscrição');
    if(!s.estelas)for(const [key,loc] of Object.entries(runeSites)){
      if(nearValleyPoint(a,loc))return action(key,'Tocar o selo: '+key[0].toUpperCase()+key.slice(1));
    }
  }
  return null;
}
const KEY='cronicas_eter_vale_v1';
export function loadValley(storage){
  let rows;
  try{rows=JSON.parse((storage??globalThis.localStorage)?.getItem(KEY)||'{}');}catch{}
  return {abbey:rows?.abbey===true,cistern:rows?.cistern===true,estelas:rows?.estelas===true,sequence:[]};
}
export function saveValley(st,storage){
  const {abbey,cistern,estelas}=st;
  try{(storage??globalThis.localStorage)?.setItem(KEY,JSON.stringify({abbey,cistern,estelas}));}catch{}
}
export function applyValleyAction(s,id){
  if(id==='clue')return ESTELAS_CLUE;
  if(id==='blocked')return 'A grade só abre pelo lado das estelas.';
  if(id==='abbey'){s.abbey=true;return 'A pedra cedeu. Um corredor desce em direção ao lago.';}
  if(id==='cistern'){s.cistern=true;return 'A água baixou e revelou as passagens da cisterna.';}
  if(!RUNE_ORDER.includes(id)||s.estelas)return '';
  if(id!==RUNE_ORDER[s.sequence.length]){
    s.sequence=id===RUNE_ORDER[0]?[id]:[];
    return 'Os selos se apagam. A inscrição indica a ordem.';
  }
  s.sequence.push(id);
  if(s.sequence.length===RUNE_ORDER.length){
    s.estelas=true;
    return 'As estelas respondem. A passagem para a cidade se abriu.';
  }
  return 'O selo acendeu. Siga a inscrição.';
}
const solidBox=(x,z,l,r,t,b,margin)=>x>l-margin&&x<r+margin&&z>t-margin&&z<b+margin;
export function ruinWalkable(x,y,radius,id,st){
  const a=x/50,b=y/50,m=radius/50;
  if(a-m< -8||a+m>8||b-m< -15||b+m>10)return false;
  if(Math.abs(b+5)<.46+m&&(!st[id]||Math.abs(a)>1.6-m))return false;
  if(id==='estelas'&&Object.values(runeSites).some(q=>
    Math.hypot(a-q.x/50,b-q.y/50+.65)<.58+m))return false;
  if(id==='cistern'&&solidBox(a,b,2.24,3.14,-4.1,-3.61,m))return false;
  return true;
}
function sweep(actor,x1,y1,walkable,radius){
  const dx=x1-actor.x,dy=y1-actor.y;
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/9));
  let {x,y}=actor;
  for(let i=0;i<n;i++){
    if(walkable(x+dx/n,y,radius))x+=dx/n;
    if(walkable(x,y+dy/n,radius))y+=dy/n;
  }
  return {x,y};
}
export const moveInRuin=(id,s,p,dx,dy,r)=>sweep(p,p.x+dx,p.y+dy,(x,y,m)=>ruinWalkable(x,y,m,id,s),r);
const facadeWalls=Object.freeze({
  abbey:[[-.72,-5.15,-.66,.66],[.72,5.65,-.66,.66],[-4.8,-4.06,-5,.45],[4.06,4.8,-5,.45],[-3.91,3.91,-5.7,-5.0]],
  cistern:[[-.73,-4.93,-.66,.66],[.73,5.08,-.66,.66],[-4.45,-3.72,-4.70,.1],[3.72,4.45,-4.7,.1],[-4.14,2.18,-5.36,-4.64]],
  estelas:[[-1.69,-.68,-.66,.66],[.68,1.69,-.66,.66]],
});
const valleyWalkable=(x,y,r)=>{
  const m=r/50,z=y/50;
  if(trailBlocked(x/50,z,m))return false;
  if(!riverAllowsFoot(x/50,z,m))return false;
  for(const {id,x:sx,y:sy} of Object.values(VALLEY_SITES)){
    const lx=(x-sx)/50,lz=(y-sy)/50;
    if(Math.abs(lx)<8&&Math.abs(lz)<8&&facadeWalls[id].some(([a,b,t,bot])=>
      solidBox(lx,lz,Math.min(a,b),Math.max(a,b),t,bot,m)))return false;
  }
  return true;
};
export function moveAtValleySurface(p,next,radius){
  // Fast path keeps the old terrain and volcano rules outside the river.
  const right=Math.max(p.x,next.x),left=Math.min(p.x,next.x);
  const byRiver=right>=1200&&left<=2000;
  const byRuins=Object.values(VALLEY_SITES).some(site=>
    Math.abs(next.x-site.x)<430&&Math.abs(next.y-site.y)<430);
  if(!byRiver&&!byRuins&&!trailNear(next.x/50,next.y/50,1))return next;
  return sweep(p,next.x,next.y,valleyWalkable,radius);
}
export const occupiesValleyScenery=(x,z)=>(riverNear(x,z)&&inValleyWater(x,z,1.65))||trailBlocked(x,z,.72)||
  Object.values(VALLEY_SITES).some(s=>Math.hypot(x-s.x/50,z-s.y/50)<10.5);
export function valleyArea(p){
  const site=Object.values(VALLEY_SITES).find(s=>Math.hypot(p.x-s.x,p.y-s.y)<420);
  if(volcanicDistance(p.x/50,p.y/50)<=VOLCANO.mantle)return VOLCANO_NAME;
  return site?.name??trailName(p.x/50,p.y/50);
}
