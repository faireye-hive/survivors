// These two residents exist at fixed terrestrial habitats. They are NOT enemies,
// don't consume a patrol slot, never chase and never produce loot or XP.
import {volcanoTrail,surfaceElevation} from './Volcano.js';
import {trailBlocked} from './ValleyTrails.js';

const freeze=Object.freeze;
export const SPECIES=freeze({
  fox:freeze({name:'Raposa-de-luva',habitat:'Bosque do Lago',hint:'Contorne a lagoa pela trilha oeste. Procure pegadas na margem seca.',notes:'Fareja as raízes e escuta a margem antes de voltar à toca. As patas escuras e a ponta clara da cauda denunciam a raposa entre as folhas.'}),
  ibex:freeze({name:'Íbex-da-brasa',habitat:'Vulcão da Brasa',hint:'Na subida do vulcão, procure marcas de casco na curva alta do flanco oeste.',notes:'Percorre a laje em passos curtos, lambe sais das pedras e ergue a cabeça para vigiar o vale. Os anéis nas hastes recurvas ficam claros contra a rocha escura.'})
});
const mod=(n,m)=>((n%m)+m)%m;
const smooth=x=>x*x*(3-2*x);
const segment=(start,end,t)=>start+(end-start)*t;
// Pauses are different behaviours, not more spawns. Slow turns stay continuous
// when the animal reaches an endpoint. The volcano path follows the real road.
export function fieldPose(id,time=0){
  if(!Object.hasOwn(SPECIES,id))return null;
  const fox=id==='fox',move=fox?6.8:9.5,pauseA=fox?8:11,pauseB=fox?6:9;
  const t=mod(Number.isFinite(time)?time:0,2*move+pauseA+pauseB);
  let along,heading,job,speed=0;
  if(t<pauseA){along=0;heading=Math.PI*(1-smooth(t/pauseA));job=fox?'Farejando raízes':'Lambendo o sal da rocha';}
  else if(t<pauseA+move){const u=(t-pauseA)/move;along=smooth(u);heading=0;speed=Math.sin(Math.PI*u);job=fox?'Trotando pela margem':'Subindo a laje';}
  else if(t<pauseA+move+pauseB){along=1;heading=Math.PI*smooth((t-pauseA-move)/pauseB);job=fox?'Escutando a lagoa':'Vigiando o vale';}
  else{const u=(t-pauseA-move-pauseB)/move;along=1-smooth(u);heading=Math.PI;speed=Math.sin(Math.PI*u);job=fox?'Voltando à toca':'Voltando à salina';}
  const point=u=>fox?{x:segment(-33.0,-32.0,u),z:segment(10.7,13.6,u)}:volcanoTrail(segment(.402,.428,u),1.19);
  const p=point(along),a=point(Math.max(0,along-.001)),b=point(Math.min(1,along+.001));
  return {...p,id,job,speed,headDown:job==='Farejando raízes'||job==='Lambendo o sal da rocha',yaw:Math.atan2(b.x-a.x,b.z-a.z)+heading};
}
const rough=freeze({fox:[-33,12],ibex:[-122,-33]});
export function nearHabitat(id,p,metres){const c=rough[id];return !!c&&Math.abs(p.x/50-c[0])<=metres&&Math.abs(p.y/50-c[1])<=metres;}
export function fieldTarget(game,id){
  if(game.interior||!game.villageActive||!nearHabitat(id,game.player,6))return null;
  const q=fieldPose(id,game.worldTime),x=q.x*50,y=q.z*50,dist=Math.hypot(game.player.x-x,game.player.y-y);
  if(dist>169)return null;
  const px=game.player.x/50,pz=game.player.y/50;
  // Only observe across clear ground, not from below the mountain's bank.
  if(Math.abs(surfaceElevation(px,pz)-surfaceElevation(q.x,q.z))>1.2)return null;
  for(const k of [.25,.50,.75])if(trailBlocked(segment(px,q.x,k),segment(pz,q.z,k)))return null;
  return {kind:'field-fauna',key:id,x,y,dist,label:'E · Observar · '+SPECIES[id].name};
}
const KEY='cronicas_eter_caderno_fauna_v1';
export function loadFieldNotes(storage){
  try{const a=JSON.parse((storage??globalThis.localStorage)?.getItem(KEY)||'[]');return new Set(Array.isArray(a)?a.filter(v=>typeof v==='string'&&Object.hasOwn(SPECIES,v)):[]);}catch{return new Set();}
}
export function observeFieldFauna(g,id,storage){
  if(g.state!=='playing'||g.paused||g.safeZoneOpen||!fieldTarget(g,id))return false;
  const seen=g.fieldNotes??=loadFieldNotes(storage),q=fieldPose(id,g.worldTime),s=SPECIES[id];
  if(seen.has(id))return s.name+': '+q.job.toLowerCase()+'. '+s.notes;
  // Preserve field notes written by another session between the two visits.
  const next=new Set([...loadFieldNotes(storage),...seen,id]);
  let saved=false;try{const target=storage??globalThis.localStorage;if(target){target.setItem(KEY,JSON.stringify([...next]));saved=true;}}catch{}
  for(const known of next)seen.add(known);return 'Ficha de campo: '+s.name+' · '+s.habitat+'. '+s.notes+(saved?'':' (Só nesta sessão.)');
}
