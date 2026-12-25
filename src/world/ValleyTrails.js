// All dimensions are metres. This layout drives routing, ground height,
// water/obstacle collision, and the render meshes.
const freeze=arr=>Object.freeze(arr.map(Object.freeze));
export const TRAIL_ROUTES=Object.freeze({
  west:freeze([[1.5,25.11],[1.5,25.9],[-2.4,26.65],[-7.3,27.15],[-11.55,26.45],[-15.3,22.75],[-17.9,16.4],[-20.35,11.35],[-22.70,8.35],[-24.65,6.05],[-27.05,4.82],[-29.65,4.58],[-32.35,5.82],[-34.48,8.12],[-34.70,11.20],[-34.63,14.60],[-35.80,16.65],[-37.6,17.7],[-39.45,17.75],[-40.78,16.55],[-41,14.6]]),
  east:freeze([[11.1,0],[16.5,-.7],[21.4,-.6],[26,0],[31,0],[33.7,0],[35.5,-5.8],[37.5,-9.1],[40.6,-9.5],[44.9,-8.3],[48,-10.3],[48,-14.4]]),
  // Bend south around the eagle perch (14,24), not through its solid base.
  southeast:freeze([[1.5,25.11],[1.5,25.9],[5.2,26.7],[10.9,27.1],[13.8,26.75],[16.7,27.0],[18.1,32.7],[22.5,35.65],[26.2,34.22],[29.8,34],[32.35,34],[35.1,34.35],[39.8,35.75],[43.66,39.02],[43.4,43.25],[42.23,45.8],[41,46],[41,42.6]])
});
export const TRAIL_FEATURES=freeze([
  {id:'fallen-oak', kind:'log', x:-27.40,z:8.20,rx:2.75,rz:.42,angle:-.27},
  {id:'moss-boulder',kind:'rock',x:-29.2,z:8.5,rx:1.38,rz:.91,angle:.22},
  {id:'aqueduct-stone',kind:'rubble',x:40.2,z:-5.8,rx:2.05,rz:1.26,angle:-.37},
  {id:'cliff-ward',kind:'rock',x:23.65,z:28.5,rx:1.65,rz:1.1,angle:.3},
  {id:'cut-stela',kind:'rock',x:38.4,z:43.6,rx:.86,rz:1.22,angle:.54}
]);
export const TRAIL_WATERS=freeze([
  {id:'forest-pool',kind:'pool',x:-27,z:13,rx:4.9,rz:3.2,angle:-.24}
]);
export const TRAIL_PITS=freeze([
  {id:'sinkhole',kind:'pit',x:21.1,z:31.1,rx:2.15,rz:1.72,angle:.33,depth:3.9},
  {id:'fissure',kind:'pit',x:37.7,z:40.2,rx:1.9,rz:3.4,angle:-.19,depth:5.4},
  {id:'loose-scree',kind:'pit',x:47,z:46,rx:2.4,rz:2.9,angle:.35,depth:3.2}
]);
export const TRAIL_SHAPES=Object.freeze([...TRAIL_FEATURES,...TRAIL_WATERS,...TRAIL_PITS]);
const HILLS=freeze([
  [-19.8,1.4,7.2,4.6,1.35],[-29.8,4.6,5.7,4.7,.82],
  [-42,-10.1,7.3,7.2,1.85],[-52,2.35,10.8,6.4,2.9],
  [-61,-19,9.0,7.15,3.0],[-68.2,-7,8.2,6.0,1.8],
  [38.7,-9.25,8.15,6.9,1.36],[43.4,-9.4,5.75,5.5,1.17],
  [16.1,24.9,4.7,4.1,.83],[20.15,27.8,3.4,3.0,.98],
  [41.6,38.6,6.40,6.0,1.13],[43.7,46.55,5.45,4.05,.84],
]);
export const trailNear=(x,z,pad=0)=>
  (x>=-47-pad&&x<=-10+pad&&z>=-7-pad&&z<=24+pad)||
  (x>=-77-pad&&x<=-34+pad&&z>=-27-pad&&z<=9+pad)||
  (x>=10-pad&&x<=52+pad&&z>=-17-pad&&z<=13+pad)||
  (x>=11-pad&&x<=51+pad&&z>=19-pad&&z<=52+pad);
export function trailRatio(shape,x,z,pad=0){
  const dx=x-shape.x,dz=z-shape.z;
  if(Math.abs(dx)>Math.max(shape.rx,shape.rz)+pad||Math.abs(dz)>Math.max(shape.rx,shape.rz)+pad)return Infinity;
  const c=Math.cos(shape.angle),s=Math.sin(shape.angle);
  return Math.hypot((dx*c+dz*s)/(shape.rx+pad),(-dx*s+dz*c)/(shape.rz+pad));
}
export const trailBlocked=(x,z,pad=0)=>TRAIL_SHAPES.some(f=>trailRatio(f,x,z,pad)<1);
export function trailRawHeight(x,z){
  if(!trailNear(x,z))return 0;
  let result=0;
  for(const [cx,cz,rx,rz,h] of HILLS){
    const a=(x-cx)/rx,b=(z-cz)/rz,d=a*a+b*b;
    if(d>=1)continue;
    const t=1-d;
    result=Math.max(result,h*t*t*(3-2*t));
  }
  // Blend out the old trail hill where its shoulder formerly entered the city.
  if(x< -12&&z<10&&z> -9){
    const inner=Math.min(x+23.5,9.25-z,z+9);
    const t=Math.max(0,Math.min(1,inner/1.55));
    result*=1-t*t*(3-2*t);
  }
  return result;
}
// Interpolate along the same world-space triangle diagonal as the terrain.
const GRID=96/50;
export function trailElevation(x,z){
  if(!trailNear(x,z,GRID))return 0;
  const gx=Math.floor(x/GRID)*GRID,gz=Math.floor(z/GRID)*GRID;
  const u=(x-gx)/GRID,v=(z-gz)/GRID;
  if(u+v<=1)return trailRawHeight(gx,gz)*(1-u-v)+trailRawHeight(gx+GRID,gz)*u+trailRawHeight(gx,gz+GRID)*v;
  return trailRawHeight(gx+GRID,gz+GRID)*(u+v-1)+trailRawHeight(gx+GRID,gz)*(1-v)+trailRawHeight(gx,gz+GRID)*(1-u);
}
export const trailName=(x,z)=>{
  if(x< -38&&x> -79&&z>=-24&&z<6)return 'Contrafortes da Brasa';
  if(x< -13&&x> -40&&z>=-3&&z<18)return 'Bosque do Lago';
  if(x>=15&&x<46&&z>=-13&&z<=9)return 'Margens do Aqueduto';
  if(x>=12&&x<44&&z>=21&&z<43)return 'Trilha das Fendas';
};
