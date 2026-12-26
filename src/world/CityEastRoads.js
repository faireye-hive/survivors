// Novo Santuário, east bank. Real terrain metres (positive Z south).
// Independent authored routes with no dependencies on the city collision module.
const frozen=Object.freeze;
const road=(id,name,width,knots)=>frozen({id,name,width,kind:'branch',theme:'east',knots:frozen(knots.map(frozen))});
export const EAST_ROADS=frozen([
 road('east-river','Caminho dos Cartógrafos',2.4,[[85,0],[86,-4],[87,-10],[87,-19],[88,-24],[86,-31],[85.5,-39],[84.5,-47],[85.5,-55],[88,-61],[91,-66],[94,-71],[98,-75],[100,-78]]),
 road('east-ridge','Circuito da Crista',2.3,[[100,-78],[103,-76],[106,-70],[108,-62],[109,-54],[110,-46],[109,-38],[107,-31],[106,-22],[104,-16],[103,-12],[102,-8]]),
 road('east-canal','Trilha das Comportas Perdidas',2.2,[[95,16],[92,22],[92,26],[90,33],[90,41],[91,46],[92,51],[94,54],[97,57],[98,62],[100,68],[100.8,74],[102,80]])
]);
export const EAST_DISCOVERY=frozen({
 id:'mirante-cartografos',name:'Mirante dos Cartógrafos',x:100,z:-78,range:2.1,
 hint:'Atravesse a ponte, tome a estrada ribeirinha e siga os marcos verdes até a crista.',
 description:'Uma rosa de bronze marca o antigo observatório dos cartógrafos. Os canais desenhados nas pedras seguem o rio até a Cidade Afundada: as comportas eram parte de uma enorme máquina de medir as cheias.'
});
export const EAST_ROAD_TONES=frozen({
 'east-river':frozen(['#8f8764','#b6a27a','#c1ab82','#aa9269','#c7b18a','#aa9269','#c1ab82','#b6a27a','#8f8764']),
 'east-ridge':frozen(['#8e805d','#ab956e','#bd9e71','#a98c5e','#c1a573','#a98c5e','#bd9e71','#ab956e','#8e805d']),
 'east-canal':frozen(['#818477','#9fa18c','#b2ad9a','#9d9987','#b7b2a0','#9d9987','#b2ad9a','#9fa18c','#818477'])
});
export const EAST_ROAD_SIGNS=frozen([
 {id:'east-river',text:['CARTÓGRAFOS','↑ margem do rio'],p:[83.6,-4.2],yaw:0},
 {id:'east-ridge',text:['CIRCUITO DA CRISTA','↗ retorno ao Farol'],p:[103,-79.5],yaw:Math.PI},
 {id:'east-canal',text:['COMPORTAS PERDIDAS','↓ trilha meridional'],p:[92.4,18.5],yaw:Math.PI}
].map(frozen));
export const EAST_WAYMARKS=frozen([
 [89.4,-20.4,0],[83.2,-36.1,0],[90,-60.5,0],[108.8,-71.5,Math.PI],
 [112,-38,Math.PI],[109.2,-16.5,Math.PI],[88,29.5,Math.PI],[95,49,Math.PI],
 [103,67,Math.PI],[101.8,-79.2,Math.PI]
].map(frozen));
export const EAST_SHELTERS=frozen([
 {id:'posto-aguas',x:91.2,z:-24.4,w:2.0,d:2.55,kind:'river'},
 {id:'posto-crista',x:112.4,z:-55.4,w:2.1,d:2.50,kind:'ridge'}
].map(frozen));
export const EAST_RUINS=frozen([
 {id:'aqueduto-partido',x:90.2,z:-44.8,yaw:Math.PI/2,span:2.8,kind:'aqueduct'},
 {id:'mirante-cartografos',x:99.7,z:-72.3,yaw:0,span:2.3,kind:'compass'},
 {id:'canal-antigo',x:93.4,z:37.75,yaw:Math.PI/2,span:2.5,kind:'canal'}
].map(frozen));
export const EAST_END=frozen({x:105.1,z:81.1});
const foot=(x,z,w,d)=>frozen({x,z,w,d});
export function eastShelterPosts(s){
 return [-1,1].flatMap(a=>[-1,1].map(b=>frozen([s.x+a*s.w/2,s.z+b*s.d/2])));
}
export function eastRuinColumns(r){
 const c=Math.cos(r.yaw),s=Math.sin(r.yaw);
 return [-1,1].map(q=>frozen([r.x+q*r.span*c/2,r.z-q*r.span*s/2]));
}
export const EAST_ROAD_SOLIDS=frozen([
 ...EAST_WAYMARKS.map(([x,z])=>foot(x,z,.54,.54)),
 ...EAST_SHELTERS.flatMap(s=>[...eastShelterPosts(s).map(([x,z])=>foot(x,z,.42,.42)),foot(s.x,s.z+.74,1.45,.47)]),
 ...EAST_RUINS.flatMap(r=>eastRuinColumns(r).map(([x,z])=>foot(x,z,.83,.83))),
 foot(EAST_END.x,EAST_END.z,.83,.83),foot(104.5,83,1.75,.46)
]);
const dist=(x,z,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
};
// Authored route reserve for wildlife and scenery. Rounded corners have a
// conservative margin; existing trees do not need removal for the route.
export function eastRoadReserve(x,z,pad=0){
 if(x<79-pad||x>115+pad||z<-85-pad||z>86+pad)return false;
 return EAST_ROADS.some(r=>r.knots.slice(1).some((b,i)=>dist(x,z,r.knots[i],b)<r.width/2+pad+.35));
}
export function eastRoadBlocked(x,z,r=.28){
 if(x<82-r||x>115+r||z< -85-r||z>85+r)return false;
 return EAST_ROAD_SOLIDS.some(p=>Math.abs(x-p.x)<p.w/2+r&&Math.abs(z-p.z)<p.d/2+r);
}
