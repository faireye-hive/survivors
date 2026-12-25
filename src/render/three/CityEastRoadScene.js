import * as T from 'three';
import {compileModel,group,part} from './Models.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../../world/CityRoads.js';
import {CITY_BOUNDS,cityGround,cityRiverX,cityWalkHeight} from '../../world/SantuarioCity.js';
import {EAST_ROADS,EAST_DISCOVERY,EAST_WAYMARKS,EAST_SHELTERS,EAST_RUINS,EAST_END,eastShelterPosts,eastRuinColumns,eastRoadBlocked} from '../../world/CityEastRoads.js';

const stones=['#938d79','#aaa48f','#8b8b79','#b3a58c','#96977f'],wood=['#755033','#956842','#64482f'];
const teal='#527c73',brass='#b59b6a',moss='#71864a',mortar='#737866';
const rnd=n=>{const a=Math.sin(n*73.827+4.134)*42573.081;return a-Math.floor(a);};
const pick=(a,n)=>a[Math.abs(n)%a.length];

export function buildCityEastRoads(room){
 const root=group(room);root.name='Leste · caminhos ribeirinhos e ruínas';
 const chunks=new Map();
 const zone=(x,z)=>{
  const k=Math.floor(x/18)+':'+Math.floor(z/18);
  if(!chunks.has(k)){const c=group(root);c.name='Trecho leste '+k;chunks.set(k,c);}
  return chunks.get(k);
 };
 function make(g,kind,c,x,y,z,w,h,d,yaw=0,rz=0){
  const o=part(g,kind,c,[x,y,z],[w,h,d]);o.rotation.set(0,yaw,rz,'YXZ');o.castShadow=false;return o;
 }
 const b=(g,c,x,y,z,w,h,d,yaw=0,rz=0)=>make(g,'box',c,x,y,z,w,h,d,yaw,rz);
 function clear(x,z){
  if(x<CITY_BOUNDS.left+.4||x>CITY_BOUNDS.right-.4||z<CITY_BOUNDS.top+.4||z>CITY_BOUNDS.bottom-.4||eastRoadBlocked(x,z,.05))return false;
  return cityWalkHeight({x:x*50,y:z*50,h:cityGround(x,z)+.055},x,z)!==null;
 }
 for(const route of CITY_ROAD_LINES.filter(r=>EAST_ROADS.some(e=>e.id===r.id))){
  let walked=0,seed=0,next=0;
  const spacing=route.id==='east-river'?.68:route.id==='east-ridge'?1.45:1.05;
  for(let i=1;i<route.points.length-1;i++){
   const [x,z]=route.points[i],[px,pz]=route.points[i-1],[nx,nz]=route.points[i+1];
   walked+=Math.hypot(x-px,z-pz);if(walked<next)continue;next+=spacing;
   const dx=nx-px,dz=nz-pz,d=Math.hypot(dx,dz)||1,yaw=Math.atan2(dx,dz);
   for(const side of [-1,1]){
    const offset=route.width/2+.24,xx=x+side*(-dz/d)*offset,zz=z+side*(dx/d)*offset;
    if(!clear(xx,zz)||cityRoadDistance(xx,zz)<.12||rnd(seed*13+side+2)<(route.id==='east-river'?.08:.28))continue;
    const g=zone(xx,zz),h=cityGround(xx,zz),lo=seed+side+1;
    // Broad, low rounded curbs: no collision change in the walking surface.
    make(g,'box',pick(stones,lo),xx,h+.055,zz,.27+rnd(lo)*.10,.090,.49,yaw+.18*(rnd(lo+21)-.5),.08);
    if(seed%7===1){
      for(let j=0;j<5;j++){
       const a=j*2.4,fx=xx+side*(-dz/d)*.44+Math.cos(a)*.23,fz=zz+side*(dx/d)*.44+Math.sin(a)*.23;
       if(!clear(fx,fz))continue;
       const hh=cityGround(fx,fz),H=.13+rnd(lo+j+29)*.18;
       make(g,'cone',moss,fx,hh+H*.48,fz,.033,H,.037,a,.18);
       if(j%2===0)make(g,'crystal',route.id==='east-canal'?'#c8d8ca':'#e6d5a1',fx,hh+H,fz,.046,.025,.046,a);
      }
    }
   }
   if(seed%4===0){
    // Scattered small chips sit in the visual trail surface, below ankle height.
    const o=(rnd(seed+90)-.5)*route.width*.66,xx=x-dz/d*o,zz=z+dx/d*o,h=cityGround(xx,zz);
    make(zone(xx,zz),'shard',pick(stones,seed+2),xx,h+.095,zz,.055,.015,.084,yaw);
   }
   seed++;
  }
 }
 // Riparian reeds grow on the real sloping shore outside the traversable trail.
 // Nearby bank geometry remains the original collision barrier.
 for(let i=0;i<23;i++){
  const z=-7-i*2.85,x=cityRiverX(z)+7.65+rnd(i)*.85,g=zone(x,z);
  for(let j=0;j<7;j++){
   const a=j*2.4+rnd(i)*6,xx=x+Math.cos(a)*.34,zz=z+Math.sin(a)*.42,h=cityGround(xx,zz),
     H=.38+rnd(i*11+j)*.49;
   const n=make(g,'cone',j%2?'#849447':'#6d894b',xx,h+H*.45,zz,.035,H,.039,a,.11*(j-3));
   n.rotation.y=a;
   if(j%3===0)make(g,'cylinder','#b18c4a',xx,h+H*.88,zz,.044,.18,.044,a,.10*(j-3));
  }
  make(g,'shard',pick(stones,i),x+.75,cityGround(x+.75,z)+.12,z,.30,.19,.39,i*.45);
 }
 function waymark(x,z,yaw){
  const g=zone(x,z),h=cityGround(x,z),p=.28,c=Math.cos(yaw),s=Math.sin(yaw);
  b(g,mortar,x,h+.09,z,.53,.18,.53);
  b(g,pick(stones,2),x,h+.58,z,.41,.84,.38,yaw);
  make(g,'shard',pick(stones,1),x,h+1.02,z,.26,.18,.25,yaw,.1);
  for(const q of [-1,1]){
   const xx=x+s*q*.205,zz=z+c*q*.205;
   b(g,teal,xx,h+.65,zz,.31,.38,.034,yaw);
   b(g,brass,xx+s*q*.03,h+.67,zz+c*q*.03,.15,.025,.03,yaw);
   for(const t of [-1,1]){
    const X=xx+c*t*.052+s*q*.031,Z=zz-s*t*.052+c*q*.031;
    b(g,brass,X,h+.72,Z,.023,.13,.027,yaw,t*.56);
   }
  }
 }
 EAST_WAYMARKS.forEach(v=>waymark(...v));
 function bench(g,x,z,yaw=0){
  const h=cityGround(x,z),c=Math.cos(yaw),s=Math.sin(yaw),at=(a,d)=>[x+c*a+s*d,z-s*a+c*d];
  for(const a of [-.58,.58]){
   const [xx,zz]=at(a,0);b(g,mortar,xx,h+.21,zz,.25,.42,.30,yaw);
  }
  for(const d of [-.13,0,.13]){
   const [xx,zz]=at(0,d);b(g,wood[1],xx,h+.46,zz,1.55,.075,.11,yaw);
  }
  for(const a of [-.58,.58]){
   const [xx,zz]=at(a,.17);b(g,wood[2],xx,h+.64,zz,.075,.43,.08,yaw);
  }
  const [xx,zz]=at(0,.18);b(g,wood[0],xx,h+.75,zz,1.55,.14,.08,yaw);
 }
 for(const s of EAST_SHELTERS){
  const g=zone(s.x,s.z),posts=eastShelterPosts(s),floor=Math.max(...posts.map(([x,z])=>cityGround(x,z))),roof= floor+2.48;
  for(const [x,z] of posts){
   const h=cityGround(x,z);b(g,mortar,x,h+.16,z,.42,.32,.42);
   b(g,wood[0],x,(h+.30+roof)/2,z,.17,roof-h-.30,.17);
   b(g,wood[1],x,roof-.10,z,.28,.18,.28);
  }
  for(const side of [-1,1]){
   b(g,wood[2],s.x+side*s.w/2,roof,s.z,.20,.23,s.d+.42);
   b(g,wood[2],s.x,roof,s.z+side*s.d/2,s.w+.40,.23,.19);
  }
  // Pitched roof and shingles using small flat wooden boards.
  for(let side of [-1,1])for(let i=0;i<7;i++){
   const xx=s.x+side*(i+.5)*(s.w/2+.26)/7,y=roof+.61-(i+.5)*.57/7;
   b(g,pick(wood,i+1),xx,y,s.z,.20,.09,s.d+.55,0,side*-.42);
  }
  b(g,wood[2],s.x,roof+.66,s.z,.16,.15,s.d+.66);
  for(let i=0;i<5;i++){
   const x=s.x-.58+i*.29,z=s.z-.56,h=cityGround(x,z);
   b(g,pick(stones,i),x,h+.018,z,.27,.055,.42);
  }
  bench(g,s.x,s.z+.74);
 }
 function stoneColumn(g,x,z,H,seed){
  const h=cityGround(x,z);
  b(g,mortar,x,h+.08,z,.83,.16,.83);
  b(g,pick(stones,seed),x,h+.20,z,.68,.14,.67);
  const courses=Math.max(1,Math.ceil((H-.22)/.31)),course=(H-.22)/courses;
  for(let i=0;i<courses;i++){
   const y=h+.27+course*(i+.5);
   b(g,pick(stones,i+seed),x+.016*Math.sin(i),y,z,.49,course+.004,.48,.025*Math.sin(i*2));
   if(i%4===1)b(g,moss,x-.16,y+.10,z+.24,.13,.075,.028);
  }
  b(g,mortar,x,h+H+.04,z,.60,.13,.58);
  b(g,pick(stones,seed+2),x,h+H+.14,z,.72,.11,.68);
  return h+H+.14;
 }
 for(const r of EAST_RUINS){
  const g=zone(r.x,r.z),columns=eastRuinColumns(r),top=Math.max(...columns.map(([x,z])=>cityGround(x,z)))+2.30;
  const heights=columns.map(([x,z],i)=>stoneColumn(g,x,z,r.kind==='compass'?top-cityGround(x,z):i?1.48:2.20,i+5));
  const c=Math.cos(r.yaw),s=Math.sin(r.yaw),base=Math.min(...heights),radius=r.span/2;
  if(r.kind==='compass'){
   // A human-scale brass armillary raised between two weathered pillars.
   const beamY=Math.max(...heights)+.12,y=beamY+.26;
   b(g,wood[2],r.x,beamY,r.z,r.span+.36,.16,.33,r.yaw);
   const ring=part(g,'ring',brass,[r.x,y+.63,r.z],[.92,.92,.92]);ring.rotation.y=r.yaw;
   const inner=part(g,'ring',teal,[r.x,y+.63,r.z],[.74,.74,.74]);inner.rotation.set(.50,r.yaw+.78,.26);
   make(g,'sphere',brass,r.x,y+.63,r.z,.17,.17,.17,r.yaw);
   b(g,brass,r.x,y+.63,r.z,.055,1.95,.06,r.yaw,.58);
   b(g,brass,r.x,y+.63,r.z,1.95,.055,.06,r.yaw,.58);
  }else{
   // Broken former conduit arches, raised away from the walking route.
   for(let j=0;j<6;j++){
    const theta=Math.PI*(j+.5)/11,a=radius*Math.cos(theta),y=base+.7*Math.sin(theta),
     xx=r.x+c*a,zz=r.z-s*a;
    b(g,pick(stones,j),xx,y,zz,.38,.40,.44,r.yaw,Math.atan2(.7*Math.cos(theta),-radius*Math.sin(theta)));
   }
  }
  // Loose low fragments are confined to the side of the ruin away from the road.
  for(let j=0;j<7;j++){
   const a=j*2.399,xx=r.x+Math.cos(a)*(1.5+rnd(j)*.44),zz=r.z+Math.sin(a)*.94;
   if(!clear(xx,zz)||cityRoadDistance(xx,zz)<.65)continue;
   make(g,'shard',pick(stones,j),xx,cityGround(xx,zz)+.07,zz,.18,.12,.24,a);
  }
 }
 // The discovery reads from the ridge junction, not from inside a solid ruin.
 const d=EAST_DISCOVERY,dh=cityGround(d.x,d.z),mark=zone(d.x,d.z);
 const halo=part(mark,'ring','#b8a06d',[d.x,dh+.125,d.z],[.66,.66,.11]);halo.rotation.x=-Math.PI/2;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=d.x+Math.sin(a)*.47,z=d.z+Math.cos(a)*.47;
  b(mark,teal,x,cityGround(x,z)+.115,z,.065,.026,.25,a);
 }
 const end=zone(EAST_END.x,EAST_END.z),h=cityGround(EAST_END.x,EAST_END.z);
 stoneColumn(end,EAST_END.x,EAST_END.z,1.44,4);
 make(end,'sphere',teal,EAST_END.x,h+1.80,EAST_END.z,.21,.23,.21,0);
 bench(end,104.5,83);
 // One static batch per spatial chunk, frustum culled; no new dynamic lights.
 for(const g of chunks.values()){
  compileModel(g);g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.geometry.computeBoundingSphere();}});
 }
 return {root,dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh&&o.userData.ownGeometry)o.geometry.dispose();});}};
}
