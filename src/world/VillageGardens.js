import {WEST_HOMES} from './VillageDistrict.js';
// City gardens, in metres. Each opening is on a side at its local coordinate
// along that side. Gates and the main street itself are not raised.
const garden=(id,x0,z0,x1,z1,edge,entry)=>Object.freeze({
  id,x0,z0,x1,z1,edge,entry,corner:Math.min(.24,(x1-x0)*.33,(z1-z0)*.33)
});
// One landscaped lot per existing walk-in building, including its footprint
// and yard, rather than separate raised flower boxes beside the path.
export const VILLAGE_GARDENS=Object.freeze([
  garden('oficina',-9.55,-6.82,-3.90,-1.90,'south',-6.72),
  garden('casa',.36,-6.72,4.29,-2.97,'south',2.38),
  ...WEST_HOMES.map(h=>garden(h.id,h.x-h.w/2-.46,h.z-h.d/2-(h.turn?.76:.40),
    h.x+h.w/2+.46,h.z+h.d/2+(h.turn?.40:.70),h.turn?'north':'south',h.x))
]);
export const GARDEN_RISE=.045;
export const GARDEN_CURB_HEIGHT=.069;
export const STREET_CURB_HEIGHT=.074;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};

export function gardenDistance(g,x,z){
  const qx=Math.abs(x-(g.x0+g.x1)*.5)-(g.x1-g.x0)*.5+g.corner;
  const qz=Math.abs(z-(g.z0+g.z1)*.5)-(g.z1-g.z0)*.5+g.corner;
  return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-g.corner;
}
export function gardenRamp(g,x,z){
  if(!g.edge)return 1;
  const row=g.edge==='north'||g.edge==='south';
  const across=row?x:z,front=g.edge==='north'?g.z0:g.edge==='south'?g.z1:g.x0;
  const inward=g.edge==='south'?front-z:(row?z:x)-front;
  const width=smooth((Math.abs(across-g.entry)-.57)/.29);
  const depth=smooth((inward-.02)/.77);
  return Math.max(width,depth);
}
export function gardenRise(g,x,z){
  const inset=-gardenDistance(g,x,z);
  if(inset<-.045)return 0;
  return GARDEN_RISE*smooth((inset+.045)/.16)*gardenRamp(g,x,z);
}
export function villageGardenRise(x,z){
  if(x< -20.86||x>4.35||z< -7.31||z> 6.02)return 0;
  let h=0;
  for(const g of VILLAGE_GARDENS){
    if(x<g.x0-.05||x>g.x1+.05||z<g.z0-.05||z>g.z1+.05)continue;
    h=Math.max(h,gardenRise(g,x,z));
  }
  return h;
}
export const onGardenCurb=(x,z)=>VILLAGE_GARDENS.some(g=>x>g.x0-.16&&x<g.x1+.16&&z>g.z0-.16&&z<g.z1+.16&&
  Math.abs(gardenDistance(g,x,z))<.135);
