// City gardens, in metres. Each opening is on a side at its local coordinate
// along that side. Gates and the main street itself are not raised.
const garden=(id,x0,z0,x1,z1,edge,entry)=>Object.freeze({
  id,x0,z0,x1,z1,edge,entry,corner:Math.min(.24,(x1-x0)*.33,(z1-z0)*.33)
});
export const VILLAGE_GARDENS=Object.freeze([
  garden('oficina',-5.32,-3.48,-2.39,-2.12,'south',-3.90),
  garden('torre',7.16,-3.49,8.94,-1.52,'south',8.05),
  garden('mercado',4.10,1.71,7.74,3.39,'north',5.31),
  garden('pomar',2.90,3.87,5.78,6.43,'west',5.18)
]);
export const GARDEN_RISE=.16;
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
  const width=smooth((Math.abs(across-g.entry)-.44)/.29);
  const depth=smooth((inward-.02)/.77);
  return Math.max(width,depth);
}
export function gardenRise(g,x,z){
  const inset=-gardenDistance(g,x,z);
  if(inset<-.045)return 0;
  return GARDEN_RISE*smooth((inset+.045)/.16)*gardenRamp(g,x,z);
}
export function villageGardenRise(x,z){
  if(x< -5.61||x>10.46||z< -3.55||z>6.49)return 0;
  let h=0;
  for(const g of VILLAGE_GARDENS){
    if(x<g.x0-.05||x>g.x1+.05||z<g.z0-.05||z>g.z1+.05)continue;
    h=Math.max(h,gardenRise(g,x,z));
  }
  return h;
}
export const onGardenCurb=(x,z)=>VILLAGE_GARDENS.some(g=>x>g.x0-.16&&x<g.x1+.16&&z>g.z0-.16&&z<g.z1+.16&&
  Math.abs(gardenDistance(g,x,z))<.135);
