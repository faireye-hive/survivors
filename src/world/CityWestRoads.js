// New western exploration circuit in metres. Data shared by the road, Atlas,
// placement reserve, collisions and authored scene (never depend on renderer).
const freezeList=items=>Object.freeze(items.map(Object.freeze));
const road=(id,name,width,knots)=>Object.freeze({id,name,width,kind:'branch',theme:'west',knots:freezeList(knots)});
export const WEST_ROADS=Object.freeze([
 road('trilha-carvoeiros','Trilha dos Carvoeiros',2.8,[[-94,1.5],[-97,-3],[-98,-10],[-98,-20],[-96,-26],[-94,-31],[-90,-34],[-86,-38],[-80,-42],[-75,-40],[-70,-36],[-67,-35]]),
 road('acesso-mirante-carvoeiro','Acesso ao Mirante',2.0,[[-86,-38],[-86.6,-39.45],[-87.2,-41.1]])
]);
export const WEST_DISCOVERY=Object.freeze({
 id:'mirante-carvoeiro',name:'Mirante do Carvoeiro',x:-87.2,z:-41.1,
 hint:'Trilha dos Carvoeiros, entre o Poente e a Mina do Âmbar',
 description:'Um abrigo antigo dos carvoeiros. Nas pedras escurecidas e na braseira apagada ainda se veem sinais da rota que levava o carvão à pedreira.'
});
export const WEST_ROCKS=freezeList([
 {x:-101,z:-8,r:1.10,h:1.35},{x:-94.7,z:-10,r:1.0,h:1.30},
 {x:-101,z:-19,r:1.05,h:1.65},{x:-94.7,z:-20,r:1.10,h:1.70},
 {x:-100.3,z:-25,r:1.30,h:1.75},{x:-91.2,z:-28,r:1.2,h:1.00},
 {x:-94,z:-36.5,r:1.2,h:1.24},{x:-82,z:-45,r:1.10,h:1.44},
 {x:-77,z:-36.5,r:.90,h:.90}
]);
export const WEST_WALLS=freezeList([
 {x:-87.5,z:-44.45,w:4.85,d:.72,h:2.30},
 {x:-89.55,z:-43.12,w:.72,d:2.50,h:1.90},
 {x:-85.45,z:-43.12,w:.72,d:2.50,h:1.55},
 {x:-89.08,z:-41.70,w:.74,d:.74,h:2.20},
 {x:-85.92,z:-42.12,w:.74,d:.74,h:1.50}
]);
export const WEST_BRAZIER=Object.freeze({x:-88,z:-43.45,r:.52});
export const WEST_WAYSTONES=freezeList([
 {x:-100.65,z:-3.4,r:.36,h:1.15,yaw:.34},
 {x:-95.50,z:-15.2,r:.35,h:.94,yaw:.21},
 {x:-92.0,z:-35.5,r:.35,h:1.05,yaw:.15},
 {x:-75.8,z:-43.25,r:.35,h:1.02,yaw:-.85}
]);
const circles=[...WEST_ROCKS,...WEST_WAYSTONES,WEST_BRAZIER];
function distance(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
export function westRoadLandmarkReserve(x,z,pad=0){
 // Allow the clearing to contain only the authored ruins. Scenery collision
 // and visible natural-instance filtering use the same reserve.
 return (x>-90.35-pad&&x<-84.65+pad&&z>-45.1-pad&&z<-41.15+pad)||
 circles.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+pad+.25);
}
export function westRoadReserve(x,z,pad=0){
 if(x< -106-pad||x> -63+pad||z< -48-pad||z>7+pad)return false;
 if(westRoadLandmarkReserve(x,z,pad))return true;
 return WEST_ROADS.some(r=>r.knots.slice(1).some((p,i)=>distance(x,z,r.knots[i],p)<r.width/2+pad+.65));
}
export function westRoadBlocked(x,z,r=.28){
 if(x< -105-r||x> -74+r||z< -47-r||z>0+r)return false;
 return circles.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+r)||
 WEST_WALLS.some(s=>Math.abs(x-s.x)<s.w/2+r&&Math.abs(z-s.z)<s.d/2+r);
}
