// Impact site metres. The terrain mesh, foot height and trigger share this.
export const METEOR=Object.freeze({x:18,z:-35,outer:9.35,depth:3.45,trigger:1.02});
export const METEOR_PATH=Object.freeze([[17.75,-15.48],[20.05,-18.3],[20.7,-22.2],[19.82,-25.05],[18.17,-27.05]].map(Object.freeze));
export const METEOR_DISCOVERY='cronicas_eter_cratera_v1';
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
export const meteorDistance=(x,z)=>Math.hypot(x-METEOR.x,z-METEOR.z);
export function meteorTerrain(x,z){
  const dx=x-METEOR.x,dz=z-METEOR.z,r=Math.hypot(dx,dz);
  if(r>=METEOR.outer)return 0;
  const bearing=Math.atan2(dz,dx),south=smooth((dz/Math.max(1,r)-.58)/.35);
  const rim=.53*Math.exp(-((r-7.88)**2)/.75)*(1-south*.94);
  const bowl=-METEOR.depth*(1-smooth((r-1.23)/6.02));
  const uneven=.16*Math.cos(bearing*7+.51)*Math.sin(Math.PI*r/METEOR.outer)*(1-south*.78)*smooth(r/4);
  return (bowl+rim+uneven)*smooth((METEOR.outer-r)/.55);
}
export function crossesMeteor(previous,next){
  const x=previous.x-METEOR.x*50,z=previous.y-METEOR.z*50,dx=next.x-previous.x,dz=next.y-previous.y;
  const t=clamp(-(x*dx+z*dz)/(dx*dx+dz*dz||1)),r=METEOR.trigger*50;
  return (x+t*dx)**2+(z+t*dz)**2<=r*r;
}
export function knowsMeteor(storage){
  try{return (storage??globalThis.localStorage)?.getItem(METEOR_DISCOVERY)==='1';}catch{return false;}
}
export function rememberMeteor(storage){
  try{(storage??globalThis.localStorage)?.setItem(METEOR_DISCOVERY,'1');}catch{}
}
