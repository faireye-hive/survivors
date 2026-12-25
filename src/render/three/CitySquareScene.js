// Civic furniture, access steps and gardens for the actual Novo Santuário.
// Everything is world-scaled, static, and vertex-colour batched; no dynamic
// shadow casters, lamps, independent plant objects or per-frame mesh generation.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {CITY_SQUARE_TERRACE as TERRACE,CITY_SQUARE_POCKETS,CITY_SQUARE_BENCHES,CITY_SQUARE_PLANTERS,CITY_SQUARE_CURBS,citySquareHeight} from '../../world/CitySquares.js';

const PALE=['#c5b394','#b6a48a','#d6c4a3','#bdb191','#a99c82'];
const DARK=['#776956','#807460','#8c7c66','#9e9175'];
const OAK=['#906343','#795133','#a6764d','#815939'];
const LEAF=['#4f7438','#658648','#3c6338','#819a52'];
const PETALS=[['#e7cf7d','#d9ae4b','#f3e3a1'],['#9d83bb','#b9a4cf','#e0c9e3'],['#c35a65','#e39084','#edbd92']];
const BRONZE='#a58a63',IRON='#4b4a3c';
const vec=new T.Vector3(),up=new T.Vector3(0,1,0),colour=new T.Color();
const hash=(a,b)=>{const n=Math.sin(17.43*a+71.24*b+19.2)*42191.127;return n-Math.floor(n);};
const pick=(arr,a,b)=>arr[Math.floor(hash(a,b)*arr.length)];
class Batch{
 constructor(){this.parts=[];this.origin=[0,0,0];this.yaw=0;}
 anchor(x,y,z,yaw=0){this.origin=[x,y,z];this.yaw=yaw;}
 add(geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo;if(g!==geo)geo.dispose();
  for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z).rotateY(this.yaw).translate(...this.origin);
  colour.set(c);const a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3){a[i]=colour.r;a[i+1]=colour.g;a[i+2]=colour.b;}
  g.setAttribute('color',new T.BufferAttribute(a,3));this.parts.push(g);
 }
 box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){this.add(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
 cyl(x,y,z,r1,r2,h,c,n=10,rx=0,ry=0,rz=0){this.add(new T.CylinderGeometry(r1,r2,h,n),c,x,y,z,rx,ry,rz);}
 ball(x,y,z,r,sx,sy,sz,c,n=0){const g=new T.IcosahedronGeometry(r,n);g.scale(sx,sy,sz);this.add(g,c,x,y,z);}
 rod(a,b,r,c,n=6){
  const p=new T.Vector3(...a),q=new T.Vector3(...b);vec.subVectors(q,p);const h=vec.length();
  if(h<.0001)return;
  const g=new T.CylinderGeometry(r,r,h,n,1);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,vec.normalize()));p.lerp(q,.5);this.add(g,c,p.x,p.y,p.z);
 }
 poly(points,faces,c){
  const pos=[];for(const face of faces)for(let i=1;i<face.length-1;i++)for(const k of [face[0],face[i],face[i+1]])pos.push(...points[k]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();this.add(g,c);
 }
 finish(name,mat,room){
  if(!this.parts.length)return null;
  const g=mergeGeometries(this.parts);for(const a of this.parts)a.dispose();this.parts.length=0;
  g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;m.castShadow=false;m.receiveShadow=true;room.add(m);return m;
 }
}
function paving(b,a,id,raised=false){
 // Subtle ashlar tile joints, a border and warm/cool randomly varied sandstone.
 const dx=a.x1-a.x0,dz=a.z1-a.z0,cols=Math.ceil(dx/.44),rows=Math.ceil(dz/.40);
 const cx=(a.x0+a.x1)/2,cz=(a.z0+a.z1)/2;
 const surface=(x,z)=>raised?TERRACE.y:cityGround(x,z)+.055;
 // Build a sloped four-corner surface so the existing gently graded street is preserved.
 b.anchor(0,0,0);
 const slab=(xa,xb,za,zb,c,bump=.008)=>{
  const pts=[[xa,surface(xa,za)+bump,za],[xb,surface(xb,za)+bump,za],[xb,surface(xb,zb)+bump,zb],[xa,surface(xa,zb)+bump,zb]];
  b.poly(pts,[[0,3,2,1]],c);
 };
 const floorY=(x,z)=>raised?TERRACE.y-.012:cityGround(x,z)+.052;
 b.poly([[a.x0,floorY(a.x0,a.z0),a.z0],[a.x1,floorY(a.x1,a.z0),a.z0],[a.x1,floorY(a.x1,a.z1),a.z1],[a.x0,floorY(a.x0,a.z1),a.z1]],[[0,3,2,1]],'#8f826b');
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  let xa=a.x0+i*dx/cols+.014,xb=a.x0+(i+1)*dx/cols-.014,za=a.z0+j*dz/rows+.014,zb=a.z0+(j+1)*dz/rows-.014;
  const border=i===0||j===0||i===cols-1||j===rows-1;
  slab(xa,xb,za,zb,border?pick(DARK,i+id,j):pick(PALE,i+id,j));
 }
 // Small radial inlay only on the raised central terrace. Exactly coplanar
 // relief lines are not required for collision.
 if(raised){
  const y=TERRACE.y+.011,r=.43;
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,rad=j=>[cx+Math.cos(j)*r,y,cz+Math.sin(j)*r];
   b.poly([[cx,y,cz],rad(a),[cx+Math.cos(a+.39)*r*.38,y,cz+Math.sin(a+.39)*r*.38],rad(a+Math.PI/4)],[[0,3,2,1]],i%2?'#8d8069':'#d2b778');
  }
 }
}
function bench(b,p,seed){
 const y=citySquareHeight(p.x,p.z,cityGround(p.x,p.z));b.anchor(p.x,y,p.z,p.yaw);
 const width=p.w,depth=p.d,foot=width*.38,H=.455,back=-depth/2+.045;
 const stone=p.style==='stone-oak',base=stone?'#99896d':IRON;
 for(const x of [-foot,foot]){
  if(stone){
   b.box(x,.045,0,.25,.09,depth*.91,'#8b7e66');
   b.box(x,.225,0,.185,.33,depth*.79,base);
   b.box(x,.395,0,.27,.085,depth*.92,'#b5a68a');
  }else{
   const a=depth*.29;
   b.rod([x,.025,-a],[x,.39,0],.029,base,8);
   b.rod([x,.025,a],[x,.39,0],.029,base,8);
   b.box(x,.025,-a,.13,.05,.16,IRON);b.box(x,.025,a,.13,.05,.16,IRON);
   b.rod([x,.24,-.1],[x,.24,.1],.026,base);
  }
  // Small cast straps and wood screws hold the backrest.
  b.rod([x,.34,back+.04],[x,.91,back],.028,IRON,6);
  b.box(x,.69,back-.006,.067,.16,.037,IRON);
  b.cyl(x,.493,-.16,.017,.017,.012,BRONZE,8);
  b.cyl(x,.493,.16,.017,.017,.012,BRONZE,8);
 }
 for(let i=0;i<4;i++)b.box(0,H,-depth*.25+i*depth*.168,width,.067,depth*.15,pick(OAK,i,seed));
 for(let i=0;i<3;i++)b.box(0,.65+i*.106,back,width,.078,.066,pick(OAK,i+9,seed),-.10);
 b.box(0,.912,back+.012,width,.055,.09,'#ab7a4c');
 // Scroll-shaped iron arm rests, attached within the modeled footprint.
 for(const x of [-width*.455,width*.455]){
  const z1=back+.02,z2=depth*.34;
  b.rod([x,.43,z2],[x,.68,z2],.025,IRON,6);
  b.rod([x,.68,z2],[x,.74,z2-.035],.025,IRON,6);
  b.rod([x,.74,z2-.035],[x,.74,z1+.07],.025,IRON,6);
  b.rod([x,.74,z1+.07],[x,.79,z1],.025,IRON,6);
 }
}
function planter(b,p,seed){
 const y=citySquareHeight(p.x,p.z,cityGround(p.x,p.z));b.anchor(p.x,y,p.z);const r=p.r,h=p.h,pat=p.palette;
 const terracotta=pat===2;
 if(terracotta){
  b.cyl(0,h*.46,0,r*.91,r*.66,h*.88,'#ad6244',12);
  b.cyl(0,h*.12,0,r*.72,r*.73,.055,'#854b38',12);
  b.cyl(0,h*.94,0,r,r,.055,'#d18a5a',12);
  b.cyl(0,h*.72,0,r*.88,r*.86,.033,'#c67b4e',12);
 }else{
  b.cyl(0,h*.39,0,r*.91,r*.80,h*.78,'#9e8f76',10);
  b.cyl(0,.06,0,r*.87,r*.83,.105,'#796c54',10);
  b.cyl(0,h*.89,0,r,r*.96,.10,'#bfb092',10);
  for(let i=0;i<10;i++){let a=i*Math.PI/5;
   b.box(Math.cos(a)*r*.82,h*.42,Math.sin(a)*r*.82,.018,h*.45,.035,'#766a57',0,-a);
  }
 }
 b.cyl(0,h+.002,0,r*.78,r*.78,.035,'#57442f',12);
 // Three-dimensional blossoming foliage and stalks with small shaded leaves.
 // All soft foliage remains above the already-blocked planter.
 for(let i=0;i<17;i++){
  const a=hash(seed,i)*Math.PI*2,rr=r*(.12+.54*hash(seed+9,i));
  const bx=Math.cos(a)*rr,bz=Math.sin(a)*rr,hh=.18+.25*hash(seed+3,i),sx=bx+Math.cos(a)*.055,sz=bz+Math.sin(a)*.055;
  b.rod([bx,h,bz],[sx,h+hh,sz],.008,LEAF[i%4],5);
  for(let j=0;j<3;j++){
   const a2=a+j*2.2,ly=h+hh*(.24+j*.16),l=.065+.04*hash(seed+j,i);
   b.ball(bx+Math.cos(a2)*l*.55,ly,bz+Math.sin(a2)*l*.55,l,.86,.29,.63,pick(LEAF,i,j));
  }
  if(i%3===0||pat!==0){
   const py=h+hh+.011,petal=PETALS[pat][i%3],radius=.047+.02*hash(seed+7,i);
   for(let j=0;j<5;j++){const a2=a+j*Math.PI*2/5;
    b.ball(sx+Math.cos(a2)*radius*.7,py,sz+Math.sin(a2)*radius*.7,radius,.78,.35,.70,petal);
   }
   b.ball(sx,py+.02,sz,radius*.42,1,.62,1,'#e1b54c');
  }
 }
 // A central full cluster of leaves, low and dense with a clear rim.
 b.ball(0,h+.10,0,r*.47,1,.54,1.03,'#607c41',1);
}
function raisedAccess(b){
 b.anchor(0,0,0);
 const t=TERRACE,s=t.stair,r=t.ramp;
 // Visible continuous supporting terrace. Tile overlay defines the actual walk plane.
 b.box((t.x0+t.x1)/2,.10,(t.z0+t.z1)/2,t.x1-t.x0,(t.y-.10)*2,t.z1-t.z0,'#92816a');
 paving(b,t,31,true);
 // Stairs and sloped approach share the same exact boundaries and absolute
 // rise as citySquareHeight. Each riser has a shallow contrasting nosing.
 for(let i=0;i<s.count;i++){
  const x0=s.x0+(s.x1-s.x0)*i/s.count,x1=s.x0+(s.x1-s.x0)*(i+1)/s.count,top=s.from+(t.y-s.from)*(i+1)/s.count;
  const x=(x0+x1)/2,z=(s.z0+s.z1)/2,d=s.z1-s.z0;
  b.box(x,(top+.10)/2,z,x1-x0,top-.10,d,'#ac9a80');
  b.box(x,top-.014,z,x1-x0,.028,d-.025,pick(PALE,i,41));
  b.box(x0+.020,top-.023,z,.04,.045,d-.020,'#796d55');
  for(let j=1;j<4;j++)b.box(x,top+.002,s.z0+j*d/4,x1-x0,.004,.015,'#8c7d63');
 }
 // Closed wedge, flat accessible ramp; top uses exact planned elevations.
 const [xa,xb,za,zb]=[r.x0,r.x1,r.z0,r.z1],a=r.from,z=t.y;
 b.poly([[xa,.09,za],[xb,.09,za],[xb,.09,zb],[xa,.09,zb],[xa,a,za],[xb,a,za],[xb,z,zb],[xa,z,zb]],
  [[4,7,6,5],[0,4,5,1],[0,3,7,4],[1,5,6,2],[2,6,7,3]],'#b4a58b');
 for(let i=1;i<7;i++){
  const zz=za+(zb-za)*i/7,H=a+(z-a)*i/7;
  b.box((xa+xb)/2,H+.002,zz,xb-xa-.042,.004,.019,'#8c826f');
 }
 // Slender retaining/guide walls. They have a matching world collision
 // rectangle, including side walls of the staircase and ramp.
 for(const c of CITY_SQUARE_CURBS){
  const d=c.z1-c.z0,w=c.x1-c.x0,n=Math.max(1,Math.ceil(Math.max(d,w)/.42)),alongX=w>d;
  for(let i=0;i<n;i++){
   const x0=alongX?c.x0+i*w/n:c.x0,x1=alongX?c.x0+(i+1)*w/n:c.x1,
    z0=alongX?c.z0:c.z0+i*d/n,z1=alongX?c.z1:c.z0+(i+1)*d/n;
   const x=(x0+x1)/2,z=(z0+z1)/2;
   // Curb centre lies just outside a stair/ramp edge; sample the adjacent
   // walking surface so the retaining wall never disappears below it.
   const deck=c.id.startsWith('rampa')?citySquareHeight((r.x0+r.x1)/2,z,r.from):c.id.startsWith('escada')?citySquareHeight(x,(s.z0+s.z1)/2,s.from):t.y;
   const top=deck+.12,base=.06;
   b.box(x,(top+base)/2,z,x1-x0-.005,top-base,z1-z0-.005,pick(DARK,i,c.id.length));
   b.box(x,top+.015,z,x1-x0,.034,z1-z0,pick(PALE,i+12,c.id.length));
  }
 }
}
export function buildCitySquares(room){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
 const meshes=[];
 const groups=[['Jardim do Sol • terraço',CITY_SQUARE_BENCHES.filter(p=>p.raised),CITY_SQUARE_PLANTERS.filter(p=>p.raised),true],
  ...CITY_SQUARE_POCKETS.map(p=>[p.id,CITY_SQUARE_BENCHES.filter(q=>!q.raised&&q.x>=p.x0&&q.x<=p.x1&&q.z>=p.z0&&q.z<=p.z1),CITY_SQUARE_PLANTERS.filter(q=>!q.raised&&q.x>=p.x0&&q.x<=p.x1&&q.z>=p.z0&&q.z<=p.z1),p])];
 for(const [name,benches,plants,surface] of groups){
  const b=new Batch();if(surface===true)raisedAccess(b);else paving(b,surface,name.length);
  benches.forEach((p,i)=>bench(b,p,name.length*7+i));
  plants.forEach((p,i)=>planter(b,p,name.length*11+i));
  const m=b.finish(name,mat,room);if(m)meshes.push(m);
 }
 const triangles=meshes.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0);
 return {meshes,triangles,benchCount:CITY_SQUARE_BENCHES.length,planterCount:CITY_SQUARE_PLANTERS.length,
  update(x,z){for(const m of meshes){const s=m.geometry.boundingSphere;m.visible=Math.hypot(x-s.center.x,z-s.center.z)<44+s.radius;}},
  dispose(){for(const m of meshes){m.removeFromParent();m.geometry.dispose();}mat.dispose();}};
}
