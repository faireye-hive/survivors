// Six human-scale property enclosures with planted gardens. Each lot is one static mesh
// and one shared material; no lights, timers, live plants or per-piece draws.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CITY_YARDS} from '../../world/CityYards.js';
import {cityGround} from '../../world/SantuarioCity.js';

const wood=['#946b49','#b1855d','#997d5b','#836045','#bb9063'];
const stone=['#a49e86','#bcb29a','#978e77','#c3b8a0','#989a83'];
const leaf=['#4b7437','#668b42','#81984a','#527a48'];
const bloom={mauve:['#b17baf','#dbaacc','#ddc3df'],gold:['#e5a63a','#f5d378','#e6cc9a'],
 rose:['#ba4c62','#d7717e','#e9a49c'],herb:['#9580bd','#d4d1ef','#c4bc68']};
const rng=(n,a)=>{const f=Math.sin(n*31.19+a*73.281+9.55)*43758.5453;return f-Math.floor(f);};
const color=new T.Color(),up=new T.Vector3(0,1,0);
class Batch{
 constructor(){this.parts=[];}
 add(geometry,c,x,y,z,q=null){
  let g=geometry.index?geometry.toNonIndexed():geometry;
  if(g!==geometry)geometry.dispose();
  for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);
  if(q)g.applyQuaternion(q);g.translate(x,y,z);color.set(c);
  const rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));this.parts.push(g);
 }
 box(x,y,z,w,h,d,c,yaw=0){this.add(new T.BoxGeometry(w,h,d),c,x,y,z,new T.Quaternion().setFromAxisAngle(up,yaw));}
 rock(x,y,z,r,sx,sy,sz,c,detail=0){
  const g=new T.IcosahedronGeometry(r,detail);g.scale(sx,sy,sz);this.add(g,c,x,y,z);
 }
 beam(a,b,w,d,c){
  const v=new T.Vector3(...a),e=new T.Vector3(...b),axis=e.clone().sub(v);
  const len=axis.length();if(len<1e-5)return;
  v.add(e).multiplyScalar(.5);this.add(new T.BoxGeometry(w,len,d),c,...v.toArray(),new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
 }
 shape(points,c){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.computeVertexNormals();this.add(g,c,0,0,0);
 }
 terrainRect(x,z,w,d,c,dy=.012){
  // Follows the exact height field, so soil and stepping stones stay grounded
  // on the city's actual sloping surface rather than floating on a flat slab.
  const pos=[],columns=Math.max(1,Math.ceil(w/.24)),rows=Math.max(1,Math.ceil(d/.24)),
   p=(i,j)=>{const xx=x-w/2+w*i/columns,zz=z-d/2+d*j/rows;return [xx,cityGround(xx,zz)+dy,zz];};
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)pos.push(...p(i,j),...p(i,j+1),...p(i+1,j+1),...p(i,j),...p(i+1,j+1),...p(i+1,j));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();this.add(g,c,0,0,0);
 }
 finish(){
  const merged=mergeGeometries(this.parts,false);this.parts.forEach(p=>p.dispose());this.parts=[];
  merged.computeBoundingSphere();return merged;
 }
}
function point(f,t){return [f.ax+(f.bx-f.ax)*t,f.az+(f.bz-f.az)*t];}
function fence(b,f,i,posts,yard){
 const length=Math.hypot(f.bx-f.ax,f.bz-f.az),yaw=Math.atan2(f.bx-f.ax,f.bz-f.az),dirX=Math.sin(yaw),dirZ=Math.cos(yaw),railYaw=Math.atan2(dirX,dirZ);
 const ground=t=>cityGround(...point(f,t));
 const addPost=(t)=>{
  const [x,z]=point(f,t),id=x.toFixed(4)+':'+z.toFixed(4);if(posts.has(id))return;posts.add(id);
  const g=ground(t),shade=wood[(i+posts.size)%wood.length];
  const pier=yard.gates.some(g=>Math.abs(z-g.z)<.001&&Math.abs(Math.abs(x-g.x)-g.width/2)<.001);
  const corner=Math.abs(x-yard.left)<.001||Math.abs(x-yard.right)<.001;
  if(pier||corner&&(Math.abs(z-yard.front)<.001||Math.abs(z-yard.back)<.001)){
   const h=pier?1.04:.86;
   b.box(x,g+.08,z,.40,.16,.40,stone[3],yaw);
   b.box(x,g+(h+.13)/2,z,.33,h-.13,.33,stone[1],yaw);
   for(let y=.25;y<h-.08;y+=.19)b.box(x,g+y,z,.335,.018,.335,stone[0],yaw);
   b.box(x,g+h,z,.40,.095,.40,stone[3],yaw);
   b.box(x,g+h+.067,z,.33,.045,.33,stone[1],yaw);
  }else if(f.style==='stone'){
   b.box(x,g+.39,z,.34,.85,.34,stone[0],yaw);b.box(x,g+.83,z,.41,.12,.41,stone[3],yaw);
  }else{
   b.box(x,g+.40,z,.16,.88,.16,shade,yaw);
   b.box(x,g+.87,z,.19,.065,.19,wood[1],yaw);
   b.rock(x,g+.927,z,.095,.93,.55,.93,wood[2]);
  }
 };
 if(f.style==='stone'){
  // Staggered individual blocks, dark joints, and paler coping.
  for(let row=0;row<4;row++){
   const start=row===1?-.26:0,cell=.57;
   for(let p=start,j=0;p<length;p+=cell,j++){
    const a=Math.max(0,p),d=Math.min(length,p+cell);if(d-a<.045)continue;
    const t=(a+d)/2/length,[x,z]=point(f,t),g=ground(t);
    b.box(x,g+.08+.178*row,z,.32,.17,d-a-.014,stone[(row+j+i)%stone.length],railYaw);
    if(row===3)b.box(x,g+.727,z,.38,.087,d-a-.011,stone[(j+i+1)%stone.length],railYaw);
   }
  }
  addPost(0);addPost(1);
  return;
 }
 // Low ashlar footing beneath the timber, with visible staggered joints:
 // a garden wall rather than floating short fence fragments.
 for(let row=0;row<2;row++){
  const cell=.68;
  for(let p=row?-.34:0,j=0;p<length;p+=cell,j++){
   const a=Math.max(0,p),d=Math.min(length,p+cell);if(d-a<.025)continue;
   const t=(a+d)/2/length,[x,z]=point(f,t),g=ground(t);
   b.box(x,g+.055+.105*row,z,.24,.106,d-a-.012,stone[(row+j+i)%stone.length],railYaw);
  }
 }
 const spans=Math.max(1,Math.ceil(length/1.7));
 for(let n=0;n<=spans;n++)addPost(n/spans);
 for(let n=0;n<spans;n++){
  const a=n/spans,d=(n+1)/spans,[x,z]=point(f,a),[xx,zz]=point(f,d);
  for(const height of f.style==='rail'?[.36,.67]:[.35,.65]){
   b.beam([x,ground(a)+height,z],[xx,ground(d)+height,zz],.075,.096,wood[(n+i)%wood.length]);
  }
 }
 if(f.style==='picket'){
  const count=Math.max(1,Math.ceil(length/.29));
  for(let n=1;n<count;n++){
   const t=n/count,[x,z]=point(f,t),g=ground(t),h=.71+rng(n,i)*.075;
   if(Array.from({length:spans+1},(_,k)=>Math.abs(t-k/spans)*length).some(v=>v<.105))continue;
   b.box(x,g+.16+(h-.16)/2,z,.065,h-.16+.04,.109,wood[(n+i+2)%wood.length],yaw);
   const tip=new T.ConeGeometry(.069,.106,4,1);tip.rotateY(Math.PI/4);tip.scale(.75,1,1.12);
   b.add(tip,wood[(n+i+2)%wood.length],x,g+h+.046,z,new T.Quaternion().setFromAxisAngle(up,yaw));
  }
 }
}
function flowers(b,bed,palette,seed){
 const {x,z,w,d}=bed;
 b.terrainRect(x,z,w,d,'#594b35',.018);
 // Natural, low edging built from flat stones. Step-over curb height < 7 cm.
 for(const s of [-1,1]){
  for(let i=0;i<Math.ceil(d/.26);i++){
   const zz=z-d/2+(i+.5)*d/Math.ceil(d/.26),xx=x+s*(w/2-.034);
   b.rock(xx,cityGround(xx,zz)+.025,zz,.105,.68,.38,1.08,stone[(i+seed)%stone.length]);
  }
  for(let i=0;i<Math.ceil(w/.24);i++){
   const xx=x-w/2+(i+.5)*w/Math.ceil(w/.24),zz=z+s*(d/2-.035);
   b.rock(xx,cityGround(xx,zz)+.026,zz,.10,1.1,.39,.68,stone[(i+seed+1)%stone.length]);
  }
 }
 const dz=.32,dx=bed.w<1?.34:.40,cols=Math.max(1,Math.floor((w-.16)/dx)),rows=Math.max(1,Math.floor((d-.16)/dz));
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const n=row*cols+col,px=x-w/2+.15+(col+.4)*Math.max(.18,(w-.30)/cols)+(rng(n,seed)-.5)*.09,
   pz=z-d/2+.15+(row+.4)*Math.max(.18,(d-.30)/rows)+(rng(n+50,seed)-.5)*.08,
   h=(palette==='herb'?.26:.23)+rng(n+19,seed)*.17,g=cityGround(px,pz)+.02,
   a=rng(n+9,seed)*Math.PI*2,cc=bloom[palette][Math.floor(rng(n+123,seed)*3)];
  const hX=px+Math.cos(a)*.035,hZ=pz+Math.sin(a)*.035,tip=[hX,g+h,hZ];
  // Folded leaves and cupped petals are real geometry, but avoid hundreds of
  // little solid spheres per flower; this is a low-cost static city layer.
  for(const angle of [a,a+Math.PI/2]){
   const sx=Math.cos(angle)*.009,sz=Math.sin(angle)*.009;
   b.shape([[px-sx,g,pz-sz],[px+sx,g,pz+sz],tip],leaf[(n+seed)%4]);
  }
  for(let j=0;j<4;j++){
   const angle=a+j*2.39,dx=Math.cos(angle),dz=Math.sin(angle),yy=g+.065+j*.042,
    start=[px,yy,pz],mid=[px+dx*.067,yy+.042,pz+dz*.067],end=[px+dx*.143,yy+.023,pz+dz*.143];
   b.shape([start,[mid[0]-dz*.031,mid[1]-.006,mid[2]+dx*.031],end,start,end,[mid[0]+dz*.031,mid[1]-.007,mid[2]-dx*.031]],leaf[(j+n)%4]);
  }
  const petal=(angle,yy,r)=>{
   const dx=Math.cos(angle),dz=Math.sin(angle),p=[hX,g+yy,hZ],mid=[hX+dx*r*.6,g+yy+.021,hZ+dz*r*.6],end=[hX+dx*r,g+yy+.037,hZ+dz*r];
   b.shape([p,[mid[0]-dz*r*.42,mid[1],mid[2]+dx*r*.42],end,p,end,[mid[0]+dz*r*.42,mid[1],mid[2]-dx*r*.42]],cc);
  };
  if(palette==='herb'){
   // Lavender spires among narrow herbs, with several little flower whorls.
   for(let tier=0;tier<3;tier++)for(let k=0;k<3;k++)petal(a+k*2.09+tier*.6,h-tier*.041,.046-tier*.005);
  }else{
   for(let k=0;k<5;k++)petal(a+k*Math.PI*2/5,h,.075);
   const c=[hX,g+h+.014,hZ];for(let j=0;j<5;j++){
    const t=a+j*2*Math.PI/5,u=t+2*Math.PI/5,r=.028;
    b.shape([c,[hX+Math.cos(t)*r,g+h+.011,hZ+Math.sin(t)*r],[hX+Math.cos(u)*r,g+h+.011,hZ+Math.sin(u)*r]],'#e1bd55');
   }
  }
 }
}
export function buildCityYards(room){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
 const meshes=CITY_YARDS.map((yard,i)=>{
  const b=new Batch(),posts=new Set();
  yard.fences.forEach((f,j)=>fence(b,f,i*7+j,posts,yard));
  // The hinged leaves are shown fully swung apart against the adjacent
  // frontage; their thickness fits within the fence's physical envelope.
  for(const g of yard.gates){
   for(const side of [-1,1]){
    const hinge=g.x+side*g.width/2,limit=side<0?yard.left:yard.right;
    // Small corner-adjacent garden gates have no room for long folded doors.
    const leafWidth=Math.min(g.width*.42,Math.abs(limit-hinge)-.26);
    if(leafWidth<.25)continue;
    const other=yard.gates.filter(q=>q!==g&&Math.sign(q.x-g.x)===side)[0];
    const room=other?Math.abs(other.x-other.width/2*side-hinge)-.15:leafWidth;
    const width=Math.min(leafWidth,room);if(width<.25)continue;
    const xx=hinge+side*(width/2+.10),zz=g.z+yard.s*.075;
    const ground=cityGround(xx,zz),count=Math.max(2,Math.ceil(width/.19));
    for(let k=0;k<count;k++)b.box(xx-width/2+(k+.5)*width/count,ground+.49,zz,width/count-.008,.58,.055,wood[(k+i)%wood.length]);
    for(const y of [.28,.70])b.box(xx,ground+y,zz,width,.062,.102,'#5b4437');
   }
  }
  yard.beds.forEach((bed,j)=>flowers(b,bed,yard.palette,i*2+j));
  for(const [j,p] of yard.paving.entries()){
   // Alternating bond of broad paving slabs instead of tiny floating steps.
   const columns=j%2?2:3;
   for(let k=0;k<columns;k++)b.terrainRect(p.x-p.w/2+(k+.5)*p.w/columns,p.z,p.w/columns-.018,p.d,stone[(j+k+i)%stone.length],.029);
  }
  const geometry=b.finish(),mesh=new T.Mesh(geometry,material);mesh.name='Quintal • '+yard.name;
  mesh.castShadow=false;mesh.receiveShadow=true;room.add(mesh);
  return mesh;
 });
 return {count:CITY_YARDS.length,update(x,z){for(const m of meshes){const s=m.geometry.boundingSphere;m.visible=Math.hypot(x-s.center.x,z-s.center.z)<34+s.radius;}},
  dispose(){for(const m of meshes){m.removeFromParent();m.geometry.dispose();}material.dispose();}};
}
