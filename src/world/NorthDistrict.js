import {GATEWALK_OBSTACLES,NORTH_GALLERY} from './Gatewalk.js';
// Coordinates in metres; streets, meshes, façades and minimap share this plan.
const freeze=xs=>Object.freeze(xs.map(Object.freeze));
export const NORTH_HOMES=freeze([
  {id:'silva',x:-17.1,z:-12.35,w:3.2,d:2.75,h:2.3,roof:'#53665e',wall:'#bca688'},
  {id:'tear',x:-16.8,z:-19.05,w:4.45,d:2.95,h:2.5,roof:'#69617e',wall:'#b5a0a2'},
  {id:'botica',x:-3.75,z:-19.45,w:3.55,d:3.0,h:2.15,roof:'#757e58',wall:'#b0ab86'},
  {id:'escola',x:2.80,z:-20.55,w:5.0,d:3.05,h:2.71,roof:'#515c75',wall:'#b2a187'},
  {id:'forja',x:7.9,z:-17.15,w:3.65,d:3.0,h:2.44,roof:'#7a5546',wall:'#a59a8d'},
  {id:'cozinha',x:-2.85,z:-11.7,w:3.25,d:2.43,h:2.2,roof:'#925c4a',wall:'#c3a67d'},
  {id:'carpintaria',x:2.65,z:-13.9,w:3.9,d:2.64,h:2.4,roof:'#53664e',wall:'#b2a17a'}
]);
export const NORTH_SQUARE=Object.freeze({x:-9.8,z:-15.65,rx:5.0,rz:3.36});
export const NORTH_WELL=Object.freeze({x:-7.55,z:-15.35,r:.65});
export const NORTH_STREETS=freeze([
  {width:1.08,points:[[-10.26,.27],[-10.28,-5],[-10.65,-9.5],[-10.5,-14],[-10,-17.5],[-10,-29]]},
  {width:.82,points:[[-16.8,-17.15],[-16.4,-15.66],[-13,-15.24],[-10.8,-15.42],[-8.9,-16.75],[-5.2,-17.05],[-3.8,-17.38],[-1.22,-17.20],[-.45,-17.19],[1.78,-17.64],[2.80,-18.46]]},
  {width:.40,points:[[-14.00,-15.35],[-14.70,-14.58],[-14.97,-12.12],[-15.04,-10.42],[-17.10,-10.34]]},
  {width:.65,points:[[-9.42,-14.46],[-7.55,-13.38],[-6.25,-11.81],[-5.35,-10.10],[-4.68,-9.86],[-2.96,-9.86]]},
  {width:.66,points:[[-6.25,-11.81],[-5.40,-13.30],[-4.64,-14.05],[-1.03,-14.12],[-.44,-13.40],[-.46,-12.07],[0,-11.78],[2.65,-11.82]]},
  {width:.66,points:[[2.8,-18.46],[4.50,-17.30],[5.22,-16.34],[5.47,-14.98],[6.45,-14.95],[7.90,-15.00]]}
]);
const rect=(x,z,w,d)=>Object.freeze({left:(x-w/2)*50,right:(x+w/2)*50,top:(z-d/2)*50,bottom:(z+d/2)*50});
export const NORTH_FACADES=Object.freeze(NORTH_HOMES.map(({x,z,w,d})=>rect(x,z,w+.19,d+.21)));
export const NORTH_WELL_BOUNDS=rect(NORTH_WELL.x,NORTH_WELL.z,1.03,1.03);
const blocks=[...NORTH_FACADES,NORTH_WELL_BOUNDS,...GATEWALK_OBSTACLES,
  rect(NORTH_GALLERY.x,NORTH_GALLERY.z,NORTH_GALLERY.width,NORTH_GALLERY.depth)];
export function northReserved(x,z,pad=0){
  if(z> -8+pad||z< -24-pad||x< -21-pad||x>11+pad)return false;
  return blocks.some(r=>
    x>r.left/50-pad&&x<r.right/50+pad&&z>r.top/50-pad&&z<r.bottom/50+pad);
}
