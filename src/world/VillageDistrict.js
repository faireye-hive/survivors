import {potteryReserved} from './PotteryQuarter.js';
// The west district shares its footprint between scenery, movement and map.
// Coordinates are metres; the gameplay façade bounds are converted below.
export const WEST_DISTRICT_EDGE=-585; // world units
export const WEST_HOMES=Object.freeze([
  {id:'cedro',x:-18.85,z:-5.48,w:2.95,d:2.48,h:2.12,rise:1.13,wall:'#b99269',tiles:['#95624b','#82543f','#a57657','#773f32']},
  {id:'hera',x:-13.90,z:-5.20,w:3.40,d:2.65,h:2.48,rise:1.01,wall:'#a8aa8f',tiles:['#52665c','#5e7668','#637b6c','#475a55']},
  {id:'laranja',x:-18.30,z:4.27,w:3.17,d:2.53,h:2.17,rise:.95,turn:true,wall:'#ba967f',tiles:['#626179','#706881','#53556e','#7e748a']}
].map(h=>Object.freeze({...h,tiles:Object.freeze(h.tiles)})));
export const WEST_FOUNTAIN=Object.freeze({x:-18.65,z:-1.70,r:.69});
export const westSquare=Object.freeze({x:-18.58,z:.50,rx:1.95,rz:1.30});
export const WEST_STREETS=Object.freeze([
  {width:.90,points:[[-14.25,.52],[-16.48,.44],[-18.58,.50],[-19.53,.65]]},
  {width:.58,points:[[-19.57,.60],[-19.87,-1.44],[-19.53,-3.05],[-18.85,-3.70]]},
  {width:.57,points:[[-15.08,.51],[-14.47,-1.52],[-13.90,-3.32]]},
  {width:.58,points:[[-18.58,.50],[-18.32,1.62],[-18.30,2.47]]}
]);
export function districtReserved(x,z,pad=0){
  if(potteryReserved(x,z,pad))return true;
  if(x< -22-pad||x> -11+pad||z< -7.8-pad||z>6+pad)return false;
  return WEST_HOMES.some(h=>Math.abs(x-h.x)<h.w/2+.26+pad&&Math.abs(z-h.z)<h.d/2+.33+pad)
    ||Math.hypot(x-WEST_FOUNTAIN.x,z-WEST_FOUNTAIN.z)<WEST_FOUNTAIN.r+.13+pad;
}
export const WEST_FACADES=Object.freeze(WEST_HOMES.map(h=>Object.freeze({
  left:(h.x-h.w/2-.10)*50,right:(h.x+h.w/2+.10)*50,
  top:(h.z-h.d/2-.125)*50,bottom:(h.z+h.d/2+.125)*50
})));
export const WEST_FOUNTAIN_BOUNDS=Object.freeze({
  left:(WEST_FOUNTAIN.x-WEST_FOUNTAIN.r*.84)*50,right:(WEST_FOUNTAIN.x+WEST_FOUNTAIN.r*.84)*50,
  top:(WEST_FOUNTAIN.z-WEST_FOUNTAIN.r*.84)*50,bottom:(WEST_FOUNTAIN.z+WEST_FOUNTAIN.r*.84)*50
});
