// A real impact basin in the southwest of Novo Santuário. This is another
// surface access to the same Cidade de Cinza, not a separate dungeon/save.
export const CITY_METEOR=Object.freeze({x:-47,z:65,outer:9.5,depth:3.1,trigger:1.06,
 returnX:-36.5,returnZ:65});
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
export const cityMeteorDistance=(x,z)=>Math.hypot(x-CITY_METEOR.x,z-CITY_METEOR.z);
export function cityMeteorDelta(x,z){
 const {x:cx,z:cz,outer,depth}=CITY_METEOR,dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz);
 if(r>=outer)return 0;
 const a=Math.atan2(dz,dx),road=smooth(dx/Math.max(r,1)*3-2);
 // Soft toe and rounded rim; the east approach is deliberately gentler.
 const bowl=-depth*(1-smooth((r-1.2)/(outer-1.2)));
 const rim=.22*Math.exp(-((r-8.75)**2)/.65)*(1-road);
 const strata=.09*Math.sin(a*9+.5)*Math.sin(Math.PI*r/outer)*smooth(r/3)*(1-road);
 return (bowl+rim+strata)*smooth((outer-r)/.55);
}
export const cityMeteorReserve=(x,z,pad=0)=>cityMeteorDistance(x,z)<CITY_METEOR.outer+pad+.25;
export const cityMeteorTrigger=(x,z)=>cityMeteorDistance(x/50,z/50)<=CITY_METEOR.trigger;
