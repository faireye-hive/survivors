// The original Dao courtyard is accessible without changing maps. Its local
// geometry and saved archaeology ledger are shared with the historic Vale.
import {DAO_RUINS,daoBlocked,daoReserve} from './DaoRuins.js';
export const CITY_DAO=Object.freeze({...DAO_RUINS,x:-27,z:-52,level:1.12});
export const CITY_DAO_ROAD=Object.freeze({id:'pico-sem-nome',name:'Trilha das Inscrições',width:2,kind:'branch',
 knots:Object.freeze([[0,-48],[-7,-47],[-15,-46.8],[-22,-46.8],[-25,-47.1],[-27,-47.8]].map(Object.freeze))});
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
export function cityDaoGround(x,z,base){
 const dx=Math.abs(x-CITY_DAO.x),dz=z-CITY_DAO.z;
 const edge=Math.max(dx-7.1,-7.45-dz,dz-4.2,0);
 if(edge>=2)return base;
 return base+(Math.max(base,CITY_DAO.level)-base)*(1-smooth(edge/2));
}
export function cityDaoReserve(x,z,pad=0){
 if(daoReserve(x,z,pad+2.1,CITY_DAO))return true;
 const p=CITY_DAO_ROAD.knots;
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));
  if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<CITY_DAO_ROAD.width/2+pad+.35)return true;
 }
 return false;
}
export const cityDaoBlocked=(x,z,r)=>daoBlocked(x,z,r,CITY_DAO);
