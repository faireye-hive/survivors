// Riverside access to the existing sea expedition. Metres, not engine units.
// The new-city room is retained only in the live expedition, never in a save.
const U=50,freeze=Object.freeze;
export const CITY_FERRY=freeze({id:'cais-do-rio',name:'Cais do Rio · Mar das Três Marés',
 x:67.8,z:-37,range:1.16,startX:61.5,endX:68.45,deckHalf:1.45,walkHalf:1.07});
export const CITY_FERRY_ROAD=freeze({id:'caminho-cais-rio',name:'Caminho do Cais do Rio',width:2.3,kind:'branch',theme:'east',
 knots:freeze([[59,-4.5],[57.4,-8.8],[56.9,-15],[58,-22],[59,-29],[60,-34],[CITY_FERRY.startX,CITY_FERRY.z]].map(freeze))});
export const FERRY_SHELTER=freeze({x:61,z:-40,w:2.4,d:2.0});
export const FERRY_POSTS=freeze([-1,1].flatMap(a=>[-1,1].map(b=>freeze({x:FERRY_SHELTER.x+a*FERRY_SHELTER.w/2,z:FERRY_SHELTER.z+b*FERRY_SHELTER.d/2,r:.17}))));
export const FERRY_CRATES=freeze([
 freeze({x:60.05,z:-40.65,w:.65,d:.66,h:.61}),
 freeze({x:60.8,z:-40.65,w:.61,d:.60,h:.43})
]);
const clamp=t=>Math.max(0,Math.min(1,t));
export function cityFerryDeckTop(x,z,ground){
 const f=CITY_FERRY,start=ground(f.startX,z)+.08;
 if(x<=63.8)return start+(.65-start)*clamp((x-f.startX)/(63.8-f.startX));
 if(x<=67.8)return .65+(-.58-.65)*clamp((x-63.8)/4);
 return -.58;
}
export function onCityFerryDeck(x,z){
 const f=CITY_FERRY;
 return x>=f.startX&&x<=f.endX-.28&&Math.abs(z-f.z)<=f.walkHalf;
}
// undefined = normal city terrain; null = blocked by real deck rails. Never
// globally relax the river barrier: entry/exit are only at the dry ramp mouth.
export function cityFerryWalkHeight(actor,x,z,ground){
 const f=CITY_FERRY;
 const ax=actor.x/U,az=actor.y/U,next=onCityFerryDeck(x,z),prior=onCityFerryDeck(ax,az);
 if(prior&&!next&&x>=f.startX)return null;
 if(!next)return undefined;
 if(!prior&&(ax>f.startX+.02||Math.abs(az-f.z)>f.walkHalf+.1))return null;
 const h=cityFerryDeckTop(x,z,ground)+.055;
 if(!prior&&Number.isFinite(actor.h)&&Math.abs(actor.h-h)>.30)return null;
 return h;
}
export function cityFerryLandmarkReserve(x,z,pad=0){
 const f=CITY_FERRY,s=FERRY_SHELTER;
 return (x>f.startX-1.0-pad&&x<f.endX+.2+pad&&Math.abs(z-f.z)<f.deckHalf+.6+pad)||
 (Math.abs(x-s.x)<s.w/2+.65+pad&&Math.abs(z-s.z)<s.d/2+.65+pad);
}
export function cityFerryReserve(x,z,pad=0){
 if(cityFerryLandmarkReserve(x,z,pad))return true;
 const r=CITY_FERRY_ROAD;
 for(let i=1;i<r.knots.length;i++){
  const a=r.knots[i-1],b=r.knots[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));
  if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<r.width/2+pad+.65)return true;
 }
 return false;
}
export function cityFerryBlocked(x,z,r=.28){
 return FERRY_POSTS.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r)||
 FERRY_CRATES.some(p=>Math.abs(x-p.x)<p.w/2+r&&Math.abs(z-p.z)<p.d/2+r);
}
export function cityFerryTarget(room,ground){
 if(room?.id!=='santuario-ampliado'||!room.actor)return null;
 const a=room.actor,x=a.x/U,z=a.y/U,f=CITY_FERRY,d=Math.hypot(x-f.x,z-f.z);
 if(!onCityFerryDeck(x,z)||d>f.range||!Number.isFinite(a.h)||Math.abs(a.h-cityFerryDeckTop(x,z,ground)-.055)>.18)return null;
 return {kind:'city-ferry',key:f.id,x:f.x*U,y:f.z*U,dist:d*U,label:'E · Embarcar para o Mar das Três Marés'};
}
