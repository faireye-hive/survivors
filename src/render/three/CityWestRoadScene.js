import * as T from 'three';
import {WEST_ROCKS,WEST_WALLS,WEST_WAYSTONES,WEST_BRAZIER,WEST_DISCOVERY} from '../../world/CityWestRoads.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {group,part,compileModel} from './Models.js';

const palette=['#8c8976','#a29b80','#746e60','#999382','#6d6b5b','#86806d'];
const green=['#77844a','#95a458','#617743','#a5a96a'];
const seed=n=>{const k=Math.sin(n*115.19+.27)*43758.5453;return k-Math.floor(k);};
const stone=n=>palette[Math.floor(seed(n)*palette.length)];
const ground=(x,z)=>cityGround(x,z);
function makeRock(root,s,n){
 const h=ground(s.x,s.z);
 // Irregular slabs seated in the hillside, every solid footprint fits the
 // authored collision disc. No large decoration spans the road.
 for(let j=0;j<3;j++){
  const a=seed(n*7+j)*Math.PI*2,r=j===0?0:s.r*.50;
  const x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r,l=j===0?s.r*.80:s.r*.36,hh=s.h*(j===0?.58:.27);
  const o=part(root,'shard',stone(n*5+j),[x,ground(x,z)+hh*.69,z],[l,hh,l*.86]);
  o.rotation.set(.17*seed(n+j),a,.16*(seed(n+j+44)-.5));
  const moss=part(root,'shard',green[(n+j)%4],[x,ground(x,z)+hh*1.18,z],[l*.63,.045,l*.47]);moss.rotation.y=a;
 }
}
function masonry(root,s,n){
 const alongX=s.w>s.d,len=alongX?s.w:s.d,depth=alongX?s.d:s.w,brickH=.32,cols=Math.max(1,Math.ceil(len/.70));
 for(let row=0;row<Math.ceil(s.h/brickH);row++){
  // Offset courses and chipped upper edges, continuous foundations.
  for(let col=0;col<cols;col++){
   if(row>=Math.ceil(s.h/brickH)-1&&cols>=4&&seed(n*931+col)>.62)continue;
   const width=len/cols-.035,along=(col+.5)*len/cols-len/2,
     x=s.x+(alongX?along:0),z=s.z+(alongX?0:along),y=ground(x,z)+(row+.5)*brickH-.015;
   const b=part(root,'box',stone(n*71+row*17+col),[x,y,z],alongX?[width,brickH-.018,depth-.027]:[depth-.027,brickH-.018,width]);
   // tiny tilt kept inside wall envelope: visually rough but reliably solid
   b.rotation.y=(seed(n*31+row*11+col)-.5)*.035;
   if((row===Math.ceil(s.h/brickH)-1||(row===Math.ceil(s.h/brickH)-2&&cols>=4&&seed(n*931+col)>.62))&&seed(n*13+col)>.23){
    part(root,'shard',green[(col+n)%4],[x,y+brickH*.50,z],[Math.min(width*.47,.32),.074,depth*.42]);
   }
  }
 }
}
function mark(root,s,n){
 const y=ground(s.x,s.z),g=group(root,[s.x,y,s.z]);g.rotation.y=s.yaw;
 part(g,'box','#777263',[0,.10,0],[.53,.20,.47]);
 const upright=part(g,'box','#918a73',[0,s.h*.50+.09,0],[.38,s.h,.28]);upright.rotation.z=(n%2===0?.055:-.04);
 part(g,'shard','#8f9160',[.015,s.h+.07,0],[.23,.14,.18]);
 // Readable carved fork symbol, seen on approach. Gold stone inlay, not HUD.
 const shade='#d6b98a',face=.158;
 part(g,'box',shade,[0,s.h*.57,face],[.036,.36,.028]);
 for(const side of [-1,1]){
  const b=part(g,'box',shade,[side*.08,s.h*.70,face],[.033,.22,.028]);b.rotation.z=side*.78;
 }
}
function foliage(root,x,z,n){
 const y=ground(x,z)+.08;
 for(let k=0;k<6;k++){
  const a=k*Math.PI/3+seed(n)*.4,h=.31+.23*seed(n+k);
  const m=part(root,'cone',green[(k+n)%4],[x+Math.cos(a)*.14,y+h*.30,z+Math.sin(a)*.14],[.078,h,.105]);
  m.rotation.set(Math.sin(a)*.51,a,-Math.cos(a)*.51);
 }
}
export function buildCityWestRoadScene(room){
 const root=new T.Group();root.name='Poente · Trilha dos Carvoeiros e Mirante';room.add(root);
 // Geometry split into local chunks for ordinary frustum culling.
 const chunks=new Map();
 const chunk=(x,z)=>{
  const k=Math.floor(x/16)+':'+Math.floor(z/16);
  if(!chunks.has(k))chunks.set(k,group(root));return chunks.get(k);
 };
 WEST_ROCKS.forEach((s,i)=>{
  const g=chunk(s.x,s.z);makeRock(g,s,i);
  for(let k=0;k<3;k++){const a=seed(i*16+k)*6.28,x=s.x+Math.cos(a)*s.r*.75,z=s.z+Math.sin(a)*s.r*.75;foliage(g,x,z,i*5+k);}
 });
 WEST_WAYSTONES.forEach((s,i)=>mark(chunk(s.x,s.z),s,i));
 const station=group(root);station.name='Mirante · abrigo dos carvoeiros';
 WEST_WALLS.forEach((s,i)=>masonry(station,s,i+15));
 // Roofless structure. A broken beam rests high on rear masonry (clear of
 // room circulation), remnants of the original charcoal-burner's shelter.
 const beamX=-87.5,beamZ=-44.42,beamY=ground(beamX,beamZ)+2.29;
 const beam=part(station,'box','#654b36',[beamX,beamY,beamZ],[4.35,.22,.25]);beam.rotation.z=.042;
 const broken=part(station,'box','#78604a',[-89.52,ground(-89.52,-43.43)+1.90,-43.43],[.22,.21,2.4]);broken.rotation.x=.12;
 // Broken arch fragment perched on the existing front stone pillar, never
 // suspended across the walkable opening.
 const a=WEST_WALLS[3],by=ground(a.x,a.z)+a.h;
 for(let k=0;k<4;k++){
  const t=k*.22,o=part(station,'box',stone(k+42),[a.x+.70*Math.sin(t),by+.10+.70*(1-Math.cos(t)),a.z],[.43,.24,.58]);o.rotation.z=-t;
 }
 // Flush, worn paving across the platform. Local ground heights are shared
 // with walking (no fake stairs/raised platform on uneven terrain).
 for(let i=0;i<7;i++)for(let j=0;j<4;j++){
  const x=-89.03+i*.49,z=-43.87+j*.54;
  if(seed(i*19+j)<.16)continue;
  const y=ground(x,z);
  const tile=part(station,'box',stone(i*31+j),[x,y+.014,z],[.44,.042,.47]);
  const dx=(ground(x+.18,z)-ground(x-.18,z))/.36,dz=(ground(x,z+.18)-ground(x,z-.18))/.36;
  tile.rotation.set(-Math.atan(dz),0,Math.atan(dx));
 }
 const {x,z}=WEST_BRAZIER,y=ground(x,z);
 for(let k=0;k<3;k++){
  const a=k*Math.PI*2/3;const leg=part(station,'box','#4c4236',[x+.20*Math.cos(a),y+.31,z+.20*Math.sin(a)],[.063,.57,.063]);leg.rotation.set(Math.sin(a)*.19,0,-Math.cos(a)*.19);
 }
 part(station,'cylinder','#51483b',[x,y+.64,z],[.42,.13,.42]);
 part(station,'ring','#8d7658',[x,y+.76,z],[.40,.40,.40]).rotation.x=-Math.PI/2;
 for(let k=0;k<12;k++){
  const a=k*Math.PI/6;part(station,'box','#76604a',[x+.36*Math.cos(a),y+.70,z+.36*Math.sin(a)],[.050,.25,.050]);
 }
 for(let k=0;k<8;k++){const a=k*2.4;part(station,'shard','#312d2a',[x+.24*Math.cos(a),y+.72+seed(k)*.03,z+.24*Math.sin(a)],[.075,.06,.08]);}
 // A weathered soot-stained notice on the wall and the remains of stacked
 // fuel are attached to existing solids or lie below ankle height.
 const notice=group(station,[-87.1,ground(-87.1,-44.45)+1.20,-44.03]);
 part(notice,'box','#896c48',[0,0,0],[1.18,.60,.09]);
 part(notice,'box','#332c23',[0,0,.051],[.99,.46,.018]);
 for(const [rx,rz,rot] of [[-.15,0,.7],[.15,0,-.7],[0,.13,0]]){
  const m=part(notice,'box','#cfac77',[rx,rz,.072],[.055,.27,.02]);m.rotation.z=rot;
 }
 for(let i=0;i<5;i++){
  const x=-89.31+i*.12,z=-43.9+seed(i+8)*.13,y=ground(x,z);
  const m=part(station,'cylinder','#785940',[x,y+.08,z],[.078,.59,.078]);m.rotation.x=Math.PI/2;
 }
 for(const [i,[x,z]] of [[-89.88,-41.52],[-85.03,-41.5],[-84.98,-44.22],[-89.96,-43.05]].entries())foliage(station,x,z,i+90);
 // Landmark remains unobstructed; only the existing shared discovery handler
 // adds gameplay state. No local reward or save ledger.
 root.userData.discovery=WEST_DISCOVERY.id;
 for(const g of [...chunks.values(),station])compileModel(g);
 root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.geometry.computeBoundingSphere();}});
 return {root,dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh&&o.userData.ownGeometry)o.geometry.dispose();});}};
}
