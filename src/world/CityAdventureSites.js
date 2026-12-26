import {cityFerryReserve,cityFerryLandmarkReserve,cityFerryBlocked} from './CityFerry.js';
import {westRoadReserve,westRoadLandmarkReserve,westRoadBlocked} from './CityWestRoads.js';
import {CITY_METEOR,cityMeteorReserve} from './CityMeteor.js';
import {northVolcanoReserve,northPassBlocked} from './NorthVolcanoRoad.js';
import {cityDaoReserve} from "./CityDaoSite.js";
// Authored entrances within the Novo Santuário terrain (metres).
// Existing dungeon IDs and progress are reused, never duplicated.
function entrance(id,kind,name,mx,mz,yaw,front,road,approach,width=1.6,sign=null) {
 const sx=Math.sin(yaw),sz=Math.cos(yaw);
 return Object.freeze({id,kind,name,mx,mz,yaw,x:mx+sx*front,z:mz+sz*front,
  returnX:mx+sx*(front+2.6),returnZ:mz+sz*(front+2.6),range:1.85,
  road,width,sign,approach:Object.freeze(approach.map(p=>Object.freeze(p)))});
}
export const CITY_ADVENTURE_SITES=Object.freeze([
 entrance('eco','cave','Gruta do Eco',-12,-70,Math.PI/2,1.7,'eco-gruta',[[-.72,-69.7],[-4.1,-69.8],[-7.7,-70],[-10.3,-70]]),
 entrance('teia','spider','Ninho da Teia',107,15,Math.PI,1.7,'teia-ninho',[[105.85,-1.59],[106.25,3],[106.6,7],[107,11],[107,13.3]]),
 entrance('atalho-oeste','tunnel','Entrada da Várzea',54,7,Math.PI,1.7,'atalho-varzea',[[54,0],[54,3],[54,5.3]]),
 entrance('atalho-leste','tunnel','Entrada do Barranco',85,10,Math.PI,1.7,'atalho-barranco',[[84.3,0],[84.7,3.4],[85,7.3],[85,8.3]]),
 entrance('tres-brasas','dragon-aerie','Furna das Três Brasas',-87,15,Math.PI,5.1,'furna-brasas',[[-87.05,1.85],[-87,5],[-87,9.9]]),
 Object.freeze({...entrance('meteor','fissure','Sumidouro da Estrela Caída',CITY_METEOR.x,CITY_METEOR.z,Math.PI/2,0,'fenda-cinza',[[-34.5,65],[-37.1,65.2],[-40.2,65.1],[-43.6,65],[-47,65]],2.6,'Cidade de Cinza'),returnX:CITY_METEOR.returnX,returnZ:CITY_METEOR.returnZ}),
 entrance('mina-ambar','amber-mine','Mina do Âmbar',-62,-47,0,3.1,'trilha-ambar',[[-70,-23],[-69,-29],[-67,-35],[-64,-39],[-62,-41.3],[-62,-43.9]],2.10,'Mina abandonada'),
 entrance('abbey','abbey-ruins','Abadia do Sino',44,-80.5,0,3.7,'trilha-abadia',[[29,-70],[35,-71],[39,-71.5],[42,-73],[43.5,-74.7],[44,-76.8]],2.10,'Cripta antiga'),
 entrance('cistern','cistern-ruins','Cidade Afundada',100,38,Math.PI,3.2,'trilha-cisternas',[[92,-.6],[94,8],[95,16],[99,24],[100,30],[100,34.8]],2.30,'Canal das cisternas'),
 entrance('estelas','estelas-pass','Desfiladeiro das Estelas',-73,76,Math.PI/2,4.2,'trilha-estelas',[[-32,79],[-35,81],[-45,81],[-54,79],[-62,77.5],[-68.8,76]],2.30,'Passagem dos monólitos')
]);
export const CITY_ADVENTURE_BY_ID=Object.freeze(Object.fromEntries(CITY_ADVENTURE_SITES.map(s=>[s.id,s])));
const FOOTPRINTS=Object.freeze({'amber-mine':[3.8,4.5,2.55],'abbey-ruins':[4,4.4,2.68],'cistern-ruins':[4.2,4.5,2.65],'estelas-pass':[4.8,5.1,3.55]});
function local(p,x,z){const dx=x-p.mx,dz=z-p.mz,c=Math.cos(p.yaw),n=Math.sin(p.yaw);return {l:dx*c-dz*n,d:dx*n+dz*c};}
// Reserve only the visible model body. Its front is walkable and leads to a
// real room transition rather than allowing players through a dark backdrop.
export function cityAdventureBlocked(x,z,r=.28){
 return cityFerryBlocked(x,z,r)||westRoadBlocked(x,z,r)||northPassBlocked(x,z,r)||CITY_ADVENTURE_SITES.some(p=>{
  const {l,d}=local(p,x,z);
  const f=FOOTPRINTS[p.kind];if(f)return Math.abs(l)<f[0]+r&&d>-f[1]-r&&d<f[2]+r;
  if(p.kind==='dragon-aerie')return Math.abs(l)<7.4+r&&d>-11.4-r&&d<3.55+r;
  if(p.kind==='tunnel')return Math.abs(l)<2.65+r&&d>-2.30-r&&d<1.18+r;
  if(p.kind==='fissure')return false; // basin and luminous core are walkable
  return Math.abs(l)<3.45+r&&d>-3.15-r&&d<1.15+r;
 });
}
export function cityAdventureLandmarkReserve(x,z,pad=0){
 return cityFerryLandmarkReserve(x,z,pad)||westRoadLandmarkReserve(x,z,pad)||northVolcanoReserve(x,z,pad)||cityMeteorReserve(x,z,pad)||cityDaoReserve(x,z,pad)|| CITY_ADVENTURE_SITES.some(p=>{if(p.kind==='fissure')return false;const {l,d}=local(p,x,z);const a=FOOTPRINTS[p.kind]??(p.kind==='dragon-aerie'?[7.45,11.45,3.6]:p.kind==='fissure'?[2.6,2.6,1.7]:p.kind==='tunnel'?[2.7,2.4,1.3]:[3.5,3.2,1.3]);return Math.abs(l)<a[0]+pad&&d>-a[1]-pad&&d<a[2]+pad;});
}

export function cityAdventureReserve(x,z,pad=0){
 return cityFerryReserve(x,z,pad)||westRoadReserve(x,z,pad)||cityAdventureLandmarkReserve(x,z,pad)||expeditionPathReserve(x,z,pad);
}
function expeditionPathReserve(x,z,pad){
 return CITY_ADVENTURE_SITES.some(s=>{
  if(!FOOTPRINTS[s.kind]&&s.kind!=='fissure')return false;
  for(let i=1;i<s.approach.length;i++){
   const [ax,az]=s.approach[i-1],[bx,bz]=s.approach[i],dx=bx-ax,dz=bz-az;
   const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
   if(Math.hypot(x-ax-t*dx,z-az-t*dz)<s.width/2+pad+.45)return true;
  }
  return false;
 });
}
