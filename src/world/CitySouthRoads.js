// A rural loop from the southern fields to the east road, without crossing
// the river or modifying the farms. Coordinates in metres (X east, Z south).
const freeze=Object.freeze;
const road=(id,name,width,knots)=>freeze({id,name,width,kind:'branch',theme:'south',knots:freeze(knots.map(freeze))});
export const CITY_SOUTH_ROADS=freeze([
 road('rota-pomar-sul','Caminho dos Sinos Perdidos',2.8,[[32,79],[37.5,79.55],[43,81],[47.2,79.5],[50,76],[52.9,72.5],[54,69],[53,64.7],[53,61],[50.8,57],[48,53],[50.9,48.6],[55,44],[54.9,39.1],[53,35],[53.7,28.4],[54,22],[56.5,16],[58.86,10],[58.9,7],[58.7,3.5],[58,0]]),
 road('acesso-pomar-sinos','Acesso ao Pomar dos Sinos',2.25,[[50,76],[46.8,74.5],[43.7,74],[41.8,73.8]])
]);
export const SOUTH_DISCOVERY=freeze({id:'pomar-dos-sinos',name:'Pomar dos Sinos Perdidos',x:43.7,z:74,range:1.45,
 description:'O sino verde de bronze ainda pendura no arco. Antes das muralhas, os agricultores o tocavam quando as cheias do rio ameaçavam os talhões. As macieiras guardam o silêncio desse pomar abandonado.',
 hint:'Pelo portão sul, siga a Alameda das Hortas, os Talhões do Nascente e a estrada dos Sinos Perdidos até o arco de pedra.'});
// Four old orchard trees and a ruined stone enclosure; the east entrance is
// deliberately more than three metres clear and aligned with the spur.
export const SOUTH_ORCHARD_TREES=freeze([[38.7,70.9],[41.8,71],[38.7,76],[41.7,76]].map(freeze));
export const SOUTH_ORCHARD_WALLS=freeze([[37.3,73.4,.44,8.1],[40.25,69.35,6.3,.44],[40.25,77.45,6.3,.44],[43.4,70.87,.44,3.04],[43.4,76.82,.44,1.24]].map(freeze));
export const SOUTH_BELL=freeze({x:39.7,z:73.7});
export const SOUTH_TABLET=freeze({x:40.7,z:74.3});
export const SOUTH_SIGN=freeze({x:44.05,z:75.75});
export const SOUTH_LOOKOUT=freeze({x:56.25,z:61.2});
export const SOUTH_WAYMARKS=freeze([[36.2,82.4],[51.4,78.6],[55.7,65.6],[45.9,51.9],[56.4,24.8]].map(freeze));
const box=(x,z,w,d)=>freeze({x,z,w,d}),circle=(x,z,r)=>freeze({x,z,r});
export const SOUTH_SOLIDS=freeze([
 ...SOUTH_ORCHARD_WALLS.map(a=>box(...a)),
 ...SOUTH_ORCHARD_TREES.map(([x,z])=>circle(x,z,.41)),
 box(SOUTH_BELL.x,SOUTH_BELL.z-1.03,.73,.68),box(SOUTH_BELL.x,SOUTH_BELL.z+1.03,.73,.68),
 circle(SOUTH_BELL.x,SOUTH_BELL.z,.43),box(SOUTH_TABLET.x,SOUTH_TABLET.z,.48,.69),
 circle(SOUTH_SIGN.x,SOUTH_SIGN.z,.24),box(SOUTH_LOOKOUT.x,SOUTH_LOOKOUT.z,.64,1.92),
 ...SOUTH_WAYMARKS.map(([x,z])=>circle(x,z,.24))
]);
export function southRoadBlocked(x,z,r=.28){
 if(x<34-r||x>60+r||z<20-r||z>85+r)return false;
 return SOUTH_SOLIDS.some(s=>s.r!=null?Math.hypot(x-s.x,z-s.z)<s.r+r:Math.abs(x-s.x)<s.w/2+r&&Math.abs(z-s.z)<s.d/2+r);
}
function distance(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
export function southRoadReserve(x,z,pad=0){
 if(x<29-pad||x>63+pad||z< -4-pad||z>86+pad)return false;
 if(x>36.85-pad&&x<44.45+pad&&z>68.9-pad&&z<77.95+pad)return true;
 if(SOUTH_SOLIDS.some(s=>Math.hypot(x-s.x,z-s.z)<(s.r??Math.max(s.w,s.d)/2)+pad+.4))return true;
 return CITY_SOUTH_ROADS.some(r=>r.knots.some((p,i)=>i&&distance(x,z,r.knots[i-1],p)<r.width/2+pad+.45));
}
