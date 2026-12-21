import {DAO_RUINS,daoBlocked,daoReserve} from './DaoRuins.js';
// Small, authored discoveries in the open Vale. All trails and models use
// metres; prompts and save-facing actor movements use 50 world units per metre.
const U=50;
const freeze=a=>Object.freeze(a.map(v=>Object.freeze(v)));
const site=(id,kind,name,room,note,points,face='entry')=>{
  const [mx,mz]=points.at(-1),[px,pz]=points.at(-2),yaw=Math.atan2(px-mx,pz-mz);
  return Object.freeze({id,kind,name,room,note,face,yaw,mx,mz,
    x:mx*U,y:mz*U,range:104,points:freeze(points)});
};
export const EXPLORATION_SITES=Object.freeze([
  site('toca','den','Toca dos Musgos',null,'Pegadas pequenas somem entre as raízes. A toca está ocupada, mas os bichos não são hostis.',
    [[-11.55,26.45],[-13.55,29.40],[-14.60,32.55],[-15.2,36.2]]),
  site('eco','cave','Gruta do Eco','eco','Gotas de água ecoam no fundo. As pedras azuis parecem guardar um brilho próprio.',
    [[16.5,-.7],[15.3,-4],[14,-7.9],[11,-11.8],[7,-14.6],[1,-16.3],[-4,-18.8],[-8,-22],[-12.5,-24],[-16.5,-26.5]]),
  site('elfos','elf','Clareira dos Elfos',null,'Os elfos esculpiram esta praça sem derrubar a árvore do centro. As luzes apontam para a gruta do norte.',
    [[16.5,-.7],[19.55,-4.1],[18.75,-8.5],[18.25,-14.75],[16.65,-20.2]]),
  site('orcs','orc','Posto dos Orcs',null,'A fogueira ainda está acesa. Os orcs usam este posto para vigiar a margem, não para atacar a vila.',
    [[34.9,-3.7],[36.5,-2.9],[38.6,-.7],[41.5,2.4],[47,5.2],[53.8,7.65],[59,8]]),
  site('teia','spider','Ninho da Teia','teia','As marcas nas pedras avisam: as aranhas guardam o ninho, mas não seguem viajantes pelo Vale inteiro.',
    [[43.66,39.02],[46,38.8],[48.5,39.2],[51,40.5],[53,42]]),
  site('atalho-oeste','tunnel','Entrada da Várzea','atalho','O ramal antigo passa por baixo do rio. As duas escadas levam de volta à superfície.',
    [[5.2,26.7],[7.63,29.5],[9.65,33.55],[10.4,36.35]]),
  site('atalho-leste','tunnel','Entrada do Barranco','atalho','O ramal antigo passa por baixo do rio. As duas escadas levam de volta à superfície.',
    [[39.8,35.75],[40.95,31.20],[43.4,27.45],[46.2,23.9 ]],'far'),
  site('vigia','lookout','Ruínas do Vigia',null,'Da torre caída, o antigo vigia enxergava a Abadia. No rodapé da parede, há o sinal dos contrabandistas.',
    [[-37.6,17.7],[-40.4,19.2],[-43,21.9],[-47.5,24.2],[-52,26]]),
  site(DAO_RUINS.id,'dao-ruins',DAO_RUINS.name,null,'Três paredes ainda guardam inscrições. Nem todas as palavras sobreviveram.',
    [[-8,-22],[-7.9,-25.35],[-5.4,-28.4],[-2.55,-33.8],[-2.6,-37.3],[-5,-41.1],[DAO_RUINS.x,DAO_RUINS.z]])
]);
export const EXPLORATION_BY_ID=Object.freeze(Object.fromEntries(EXPLORATION_SITES.map(s=>[s.id,s])));
export const EXPLORATION_UNIT=U;
export const TRAP=Object.freeze({x:51.4*U,y:40.78*U,r:26,range:104});
const key='cronicas_eter_descobertas_v1';
export function loadDiscoveries(storage){
  try{
    const raw=JSON.parse((storage??globalThis.localStorage)?.getItem(key)||'[]');
    return new Set(Array.isArray(raw)?raw.filter(id=>Object.hasOwn(EXPLORATION_BY_ID,id)):[]);
  }catch{return new Set();}
}
export function recordDiscovery(found,id,storage){
  if(!Object.hasOwn(EXPLORATION_BY_ID,id)||found.has(id))return false;
  found.add(id);
  try{(storage??globalThis.localStorage)?.setItem(key,JSON.stringify([...found]));}catch{}
  return true;
}
export const explorationNear=(p,s)=>Math.hypot(p.x-s.x,p.y-s.y)<=s.range;
export function reserveExploration(x,z,pad=0){
  return daoReserve(x,z,pad)||EXPLORATION_SITES.some(s=>s.id!==DAO_RUINS.id&&Math.abs(x-s.mx)<4.5+pad&&Math.abs(z-s.mz)<4.5+pad);
}
export function explorationExteriorName(p,found){
  return EXPLORATION_SITES.find(s=>found?.has(s.id)&&Math.hypot(p.x-s.x,p.y-s.y)<315)?.name;
}
// Models face local +Z. A solid rear footprint prevents walking through their
// rock/timber backdrop while preserving the front approach and interaction.
export function explorationBlocked(x,y,radius=0){
  return daoBlocked(x/U,y/U,radius/U)||EXPLORATION_SITES.some(s=>{
    if(s.id===DAO_RUINS.id)return false;
    const dx=(x-s.x)/U,dz=(y-s.y)/U,r=radius/U;
    if(Math.abs(dx)>6||Math.abs(dz)>6)return false;
    const c=Math.cos(s.yaw),n=Math.sin(s.yaw),l=dx*c-dz*n,d=dx*n+dz*c+.8;
    if(s.kind==='elf'||s.kind==='orc')return Math.abs(l)<1.8+r&&d< -1.17+r&&d> -2.7-r;
    if(s.kind==='lookout')return Math.abs(l)<1.28+r&&d< -1.12+r&&d> -2.77-r;
    if(s.kind==='tunnel')return Math.abs(l)<.75+r&&d< -.06+r&&d> -1.54-r;
    return Math.abs(l)<1.43+r&&d< .12+r&&d> -2.65-r;
  });
}
export function moveAtExplorationWall(p,next,radius=0){
  if(!reserveExploration(next.x/U,next.y/U,.65))return next;
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(next.x-p.x),Math.abs(next.y-p.y))/10));
  let {x,y}=p;
  const dx=(next.x-x)/n,dy=(next.y-y)/n;
  for(let j=0;j<n;j++){
    if(!explorationBlocked(x+dx,y,radius))x+=dx;
    if(!explorationBlocked(x,y+dy,radius))y+=dy;
  }
  return {x,y};
}
export const tunnelExitSite=(id,exit)=>id==='atalho'?
  EXPLORATION_BY_ID[exit==='far'?'atalho-leste':'atalho-oeste']:EXPLORATION_BY_ID[id];
