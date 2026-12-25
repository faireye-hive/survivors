// Civic micro-places in the central square (metres, X/Z positive south).
// These data drive the visible furniture and both pedestrian and NPC collision.
// Raised stone surfaces are walkable; only the real retaining curbs, benches
// and planters block movement. Ground never changes outside the terrace footprint.
const frozen = a => Object.freeze(a.map(Object.freeze));
const rect=(id,x0,x1,z0,z1)=>({id,x0,x1,z0,z1});

export const CITY_SQUARE_TERRACE=Object.freeze({
 id:'jardim-do-sol',x0:8.10,x1:11.55,z0:5.75,z1:8.90,y:.56,
 stair:Object.freeze({x0:7.02,x1:8.10,z0:6.55,z1:8.15,count:3,from:.20}),
 ramp:Object.freeze({x0:9.65,x1:11.15,z0:3.30,z1:5.75,from:.30155264})
});

export const CITY_SQUARE_POCKETS=frozen([
 {id:'recanto-da-fonte',x0:-10.32,x1:-7.65,z0:-8.85,z1:-3.45},
 {id:'recanto-do-mercado',x0:3.36,x1:4.40,z0:-9.05,z1:-5.15},
 {id:'recanto-do-viajante',x0:-4.45,x1:-3.43,z0:6.75,z1:9.70}
]);

// yaw 0: bench sits along X facing south; PI: facing north; +/- PI/2:
// runs along Z. A footprint covers the feet, back, and seat.
export const CITY_SQUARE_BENCHES=frozen([
 {id:'sol-nascente',x:10.96,z:7.55,yaw:-Math.PI/2,w:1.62,d:.57,style:'stone-oak',raised:true},
 {id:'sol-sul',x:9.19,z:8.46,yaw:Math.PI,w:1.65,d:.56,style:'stone-oak',raised:true},
 {id:'fonte',x:-9.28,z:-6.12,yaw:Math.PI/2,w:1.92,d:.63,style:'iron-oak'},
 {id:'mercado',x:3.87,z:-6.36,yaw:-Math.PI/2,w:1.74,d:.59,style:'iron-oak'},
 {id:'viajante',x:-3.96,z:8.05,yaw:Math.PI/2,w:1.64,d:.57,style:'stone-oak'}
]);

export const CITY_SQUARE_PLANTERS=frozen([
 {id:'sol-alecrim',x:8.59,z:6.20,r:.33,h:.43,palette:0,raised:true},
 {id:'sol-violetas',x:11.21,z:8.52,r:.29,h:.39,palette:1,raised:true},
 {id:'fonte-roseira',x:-9.43,z:-8.07,r:.47,h:.51,palette:2},
 {id:'fonte-lavanda',x:-9.38,z:-4.25,r:.40,h:.46,palette:1},
 {id:'mercado-ervas',x:3.87,z:-8.42,r:.30,h:.42,palette:0},
 {id:'viajante-flores',x:-3.95,z:9.28,r:.28,h:.37,palette:2}
]);

// Low stone retaining walls with the west stair and north ramp openings.
// Separate real curbs are also visible along the stair/ramp sides; no hidden
// collision around the complete yard. Their ends leave a clear accessible mouth.
export const CITY_SQUARE_CURBS=frozen([
 rect('terraço-oeste-norte',8.10,8.23,5.75,6.55),
 rect('terraço-oeste-sul',8.10,8.23,8.15,8.90),
 rect('terraço-norte-poente',8.10,9.65,5.75,5.88),
 rect('terraço-norte-nascente',11.15,11.55,5.75,5.88),
 rect('terraço-leste',11.42,11.55,5.75,8.90),
 rect('terraço-sul',8.10,11.55,8.77,8.90),
 rect('escada-norte',7.02,8.10,6.48,6.61),
 rect('escada-sul',7.02,8.10,8.09,8.22),
 rect('rampa-poente',9.58,9.71,3.30,5.75),
 rect('rampa-nascente',11.09,11.22,3.30,5.75)
]);

function inside(a,x,z){return x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1;}
export function citySquareHeight(x,z,base){
 const t=CITY_SQUARE_TERRACE;
 if(inside(t,x,z))return t.y;
 if(inside(t.stair,x,z)){
  const s=t.stair,step=Math.min(s.count,1+Math.floor((x-s.x0)/(s.x1-s.x0)*s.count));
  return s.from+(t.y-s.from)*step/s.count;
 }
 if(inside(t.ramp,x,z)){
  const r=t.ramp;
  return r.from+(t.y-r.from)*(z-r.z0)/(r.z1-r.z0);
 }
 return base;
}
function rectBlocked(a,x,z,r){
 const dx=Math.max(a.x0-x,0,x-a.x1),dz=Math.max(a.z0-z,0,z-a.z1);
 return dx*dx+dz*dz<=r*r;
}
function benchBlocked(a,x,z,r){
 const dx=x-a.x,dz=z-a.z,c=Math.cos(a.yaw),s=Math.sin(a.yaw),
  l=dx*c-dz*s,v=dx*s+dz*c;
 const qx=Math.max(Math.abs(l)-a.w/2,0),qz=Math.max(Math.abs(v)-a.d/2,0);
 return qx*qx+qz*qz<=r*r;
}
export function citySquareBlocked(x,z,r=.28){
 if(Math.abs(x)>13+r||Math.abs(z)>11+r)return false;
 return CITY_SQUARE_CURBS.some(b=>rectBlocked(b,x,z,r))||
  CITY_SQUARE_BENCHES.some(b=>benchBlocked(b,x,z,r))||
  CITY_SQUARE_PLANTERS.some(p=>Math.hypot(x-p.x,z-p.z)<=p.r+r);
}
