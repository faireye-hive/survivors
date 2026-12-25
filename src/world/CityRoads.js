import {CITY_FERRY_ROAD} from './CityFerry.js';
import {WEST_ROADS} from './CityWestRoads.js';
import {CITY_SOUTH_ROADS} from './CitySouthRoads.js';
import {EAST_ROADS} from './CityEastRoads.js';
import {NORTH_VOLCANO_ROAD} from './NorthVolcanoRoad.js';
import {CITY_DAO_ROAD} from './CityDaoSite.js';
import {CITY_ADVENTURE_SITES} from './CityAdventureSites.js';
// The roads of the new Santuário, not the old Vale. Coordinates in metres.
// These lines are also used by the Atlas and edge decoration. Existing gates,
// bridge, fields, sites, collision and city footprint remain authoritative.
const road=(id,name,width,kind,knots)=>Object.freeze({id,name,width,kind,knots:Object.freeze(knots.map(Object.freeze))});
export const CITY_ROADS=Object.freeze([
 road('poente','Estrada do Poente',4.6,'main',[[-48.3,0],[-51.3,0],[-55,.7],[-62,1.3],[-70,1.8],[-78,2],[-86,1.9],[-94,1.5],[-100,1]]),
 road('pedreira','Caminho da Pedreira',2.6,'branch',[[-62,1.3],[-61.5,-4],[-61,-9],[-58,-13],[-57,-16]]),
 road('carvoeiro','Trilha do Selo',2.4,'branch',[[-57,-16],[-62,-16.5],[-66,-20.5],[-70,-23],[-74,-24],[-77.5,-25]]),
 road('bosque','Caminho das Fibras',2.6,'branch',[[-58,1],[-59,5],[-57.5,8],[-56,11],[-55.8,13],[-58,16],[-61,18]]),
 road('vigia','Estrada da Antiga Vigia',4.7,'main',[[0,-40.3],[0,-44],[0,-48],[0,-55],[-.7,-62],[-.8,-69],[0,-76],[0,-83],[-1.2,-87],[-1,-92]]),
 road('marco','Acesso ao Marco',1.8,'branch',[[0,-54],[-1.5,-56.8],[-3,-57.9],[-4.3,-58]]),
 road('serra','Trilha do Astrolábio',2.8,'branch',[[-.7,-62],[6,-63],[9,-67],[15,-68],[21,-66],[25,-68],[29,-70],[33,-67],[35,-63],[34,-59]]),
 road('leste-portao','Avenida da Ponte',2.8,'main',[[54,0],[57,0],[59,0],[61.1,0]]),
 road('aguadeiro','Margem do Aguadeiro',2.3,'branch',[[54,0],[57,-1.5],[58.5,-3],[59,-4.5]]),
 road('travessia','Estrada da Travessia',4.4,'main',[[79.0,0],[85,0],[92,-.6],[100,-1.3],[108,-1.7],[113,-1.9]]),
 road('malote','Acesso à Paragem da Travessia',1.8,'branch',[[98,-1.1],[98,1.2],[98,3.2]]),
 road('farol','Trilha do Farol',2.3,'branch',[[96,-1],[99,-3],[101,-5],[102,-8]]),
 road('horta','Alameda das Hortas',4.7,'main',[[0,40.3],[0,44],[0,49],[0,57],[0,61],[0,68],[0,76],[0,83]]),
 road('campos-oeste','Caminho dos Talhões do Poente',3.1,'branch',[[0,61],[-7,61],[-12,61],[-18,61],[-24,61],[-32,61],[-34.5,65],[-34.5,76],[-32,79]]),
 road('campos-leste','Caminho dos Talhões do Nascente',3.1,'branch',[[0,61],[7,61],[13,61],[19,61],[25,61],[32,61],[34.5,65],[34.5,76],[32,79]]),
 CITY_DAO_ROAD,
 NORTH_VOLCANO_ROAD,
 ...CITY_ADVENTURE_SITES.map(s=>road(s.road,s.name,s.width,'branch',s.approach)),
 ...WEST_ROADS,
 ...EAST_ROADS,
 ...CITY_SOUTH_ROADS,
 CITY_FERRY_ROAD
]);
// Rounded, resampled line for consistent mesh footprint. Catmull-like
// quadratic smoothing only at authored corners; no interpolation beyond endpoints.
export function sampleCityRoad(r,step=.38){
 const k=r.knots,out=[k[0]];
 const push=(a,b)=>{let n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let j=1;j<=n;j++){let t=j/n;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}};
 const toward=(a,b,n)=>{let d=Math.hypot(a[0]-b[0],a[1]-b[1]);let t=Math.min(.3,n/d);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
 for(let i=1;i<k.length-1;i++){
  const a=k[i],before=toward(a,k[i-1],1.4),after=toward(a,k[i+1],1.4);
  push(out.at(-1),before);
  let n=Math.max(2,Math.ceil((Math.hypot(a[0]-before[0],a[1]-before[1])+Math.hypot(after[0]-a[0],after[1]-a[1]))/step));
  for(let j=1;j<=n;j++){let t=j/n,u=1-t;out.push([u*u*before[0]+2*u*t*a[0]+t*t*after[0],u*u*before[1]+2*u*t*a[1]+t*t*after[1]]);}
 }
 push(out.at(-1),k.at(-1));return out;
}
export const CITY_ROAD_LINES=Object.freeze(CITY_ROADS.map(r=>Object.freeze({...r,points:Object.freeze(sampleCityRoad(r).map(Object.freeze))})));
function distSeg(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
export function cityRoadWidth(r,x,z){
 // Pinch within the real gate's opening, then widen smoothly after walls.
 const d=Math.hypot(x-r.knots[0][0],z-r.knots[0][1]);
 if(r.kind!=='main')return r.width;
 return Math.min(r.width,2.9+Math.max(0,d-1.55)*.7);
}
export function cityRoadDistance(x,z){
 let d=Infinity;
 for(const r of CITY_ROAD_LINES)for(let i=1;i<r.points.length;i++)d=Math.min(d,distSeg(x,z,r.points[i-1],r.points[i])-r.width/2);
 return d;
}
