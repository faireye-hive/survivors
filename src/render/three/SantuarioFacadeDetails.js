import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CITY_LOTS,cityWalkHeight,CITY_UNIT} from '../../world/SantuarioCity.js';
import {GUILD_LOT} from '../../world/Guild.js';
import {valleyHour} from '../../world/ValleyClock.js';

// The approved Blender kit has front window boxes, ivy and outdoor lights.
// Dress its otherwise plain side/rear façades and use purpose-specific signs
// without moving any of the existing buildings. All dimensions are metres.
const wood='#6f472d',edge='#a47446',shadow='#3d3026',brass='#c3a26b',gold='#deb855';
const leaves=['#527337','#799346','#365b36','#97aa55','#708844'];
const blooms=[['#cb553e','#f19b90','#f3d38b'],['#8e69b4','#c6a4de','#e8d9ee'],['#e0b63d','#f6e3a6','#f0a453']];
const signs={
 'sobrado-06':'loom','sobrado-07':'kitchen','casa-12':'clinic','casa-15':'school','casa-04':'wood'
};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const mat=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(1,1,1),axis=new T.Vector3(0,1,0),color=new T.Color();
function add(g,geometry,hex,pos=[0,0,0],rot=null){
 let geo=geometry.index?geometry.toNonIndexed():geometry;
 if(geo!==geometry)geometry.dispose();
 for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal')geo.deleteAttribute(k);
 v.set(...pos);if(rot)q.copy(rot);else q.identity();mat.compose(v,q,s);geo.applyMatrix4(mat);
 const c=new Float32Array(geo.getAttribute('position').count*3);color.set(hex);
 for(let i=0;i<c.length;i+=3){c[i]=color.r;c[i+1]=color.g;c[i+2]=color.b;}
 geo.setAttribute('color',new T.BufferAttribute(c,3));g.push(geo);
}
function box(g,w,h,d,x,y,z,c,angle=0){add(g,new T.BoxGeometry(w,h,d),c,[x,y,z],new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle));}
function sphere(g,x,y,z,r,c,sx=1,sy=1,sz=1){const geo=new T.IcosahedronGeometry(r,0);geo.scale(sx,sy,sz);add(g,geo,c,[x,y,z]);}
function rod(g,a,b,r,c,edges=6){
 const from=new T.Vector3(...a),to=new T.Vector3(...b),d=to.clone().sub(from);
 add(g,new T.CylinderGeometry(r,r,d.length(),edges,1),c,from.add(to).multiplyScalar(.5).toArray(),new T.Quaternion().setFromUnitVectors(axis,d.normalize()));
}
function ribbon(g,points,col,r=.018){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 add(g,new T.TubeGeometry(curve,Math.max(5,points.length*3),r,5,false),col);
}
function poly(g,pts,col){
 // Thin double-sided decoration, with triangle fan plus reversed faces;
 // vertices are convex or individual petals/diamonds.
 const data=[];for(let j=1;j<pts.length-1;j++)for(const idx of [0,j,j+1,0,j+1,j])data.push(...pts[idx]);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.computeVertexNormals();add(g,geo,col);
}
function leaf(g,x,y,z,len,angle,c){
 // Folded pointed leaves, both sides with a subtly brighter central vein.
 const dx=Math.cos(angle)*len,dy=Math.sin(angle)*len,wx=-dy*.25,wy=dx*.25;
 poly(g,[[x,y,z],[x+dx*.42+wx,y+dy*.42+wy,z+.025],[x+dx,y+dy,z+.012],[x+dx*.47,y+dy*.47,z+.055]],c);
 poly(g,[[x,y,z],[x+dx*.47,y+dy*.47,z+.055],[x+dx,y+dy,z+.012],[x+dx*.42-wx,y+dy*.42-wy,z-.005]],leaves[1]);
}
function flower(g,x,y,z,size,palette,n){
 for(let i=0;i<5;i++){const a=i*2*Math.PI/5;poly(g,[[x,y,z+.01],[x+size*.52*Math.cos(a-.52),y+size*.52*Math.sin(a-.52),z+.02],[x+size*Math.cos(a),y+size*Math.sin(a),z+.035],[x+size*.52*Math.cos(a+.52),y+size*.52*Math.sin(a+.52),z+.02]],palette[n%palette.length]);}
 sphere(g,x,y,z+.035,size*.22,'#efcf78',1,1,.5);
}
function flowerbox(g,seed,variant){
 const random=rng(seed),palette=blooms[variant%3];
 // Width 1.1m; attached under the existing sill, never extends farther
 // out than the sill. Back face is at z=0 (existing exterior wall).
 box(g,1.12,.17,.19,0,.035,.105,wood);
 box(g,1.17,.045,.225,0,.145,.115,edge);
 box(g,1.17,.04,.22,0,-.065,.112,edge);
 for(let i=0;i<5;i++)box(g,.015,.14,.009,-.44+i*.22,.038,.204,shadow);
 box(g,1.03,.023,.16,0,.158,.103,'#493b2c');
 for(let i=0;i<16;i++){
  const x=(random()-.5)*.98,y=.16+random()*.10,z=.045+random()*.11;
  leaf(g,x,y,z,.12+random()*.11,.45+random()*2.1,leaves[i%5]);
  leaf(g,x,y,z,.10+random()*.11,2.4+random()*1.6,leaves[(i+2)%5]);
  if(i%2===0)flower(g,x,y+.13+random()*.10,z+.025,.05+random()*.026,palette,i);
 }
 for(let i=0;i<4;i++){const x=-.43+i*.27;leaf(g,x,.10,.178,.18,4.4+random()*.65,leaves[i]);}
}
function trellis(g,seed,variant){
 const random=rng(seed),p=blooms[variant%3],w=1.10,h=1.62;
 for(const x of [-w/2,w/2])box(g,.055,h,.049,x,h/2,.035,wood);
 for(const y of [.05,h-.05])box(g,w,.055,.046,0,y,.038,wood);
 // Diamond lattice within the side wall's blank area.
 for(const sign of [-1,1])for(let i=-3;i<=3;i++){
  const intercept=i*.38;
  // Clip with parametric endpoint ordering (including negative slope).
  const candidates=[[-w/2,sign*(-w/2)+.81+intercept],[w/2,sign*w/2+.81+intercept],[(0-.81-intercept)/sign,0],[(h-.81-intercept)/sign,h]].filter(([x,y])=>Math.abs(x)<=w/2+.001&&y>=-.001&&y<=h+.001);
  if(candidates.length>=2&&Math.hypot(candidates[0][0]-candidates[1][0],candidates[0][1]-candidates[1][1])>.015)rod(g,[...candidates[0],.07],[...candidates[1],.07],.019,edge,4);
 }
 const vine=[];for(let i=0;i<15;i++){const y=.08+i*.108,x=Math.sin(i*.62+variant)*.33;vine.push([x,y,.09]);for(const [side,a] of [[-1,2.5],[1,.35]]){
  const theta=a+(random()-.5)*.9,len=.13+random()*.09;
  leaf(g,x+side*.03,y,.09,len,theta,leaves[(i+variant)%5]);
 }if(i%4===2)flower(g,x+.05,y+.05,.13,.077,p,i);}
 ribbon(g,vine,'#465d31',.022);
}
function banner(g,variant){
 const base=['#713b36','#335664','#3e6048'][variant%3],w=.70,h=1.23;
 const z=(x,y)=>.062+.033*Math.sin(x*8.3)*Math.sin((y+.01)*2.7);
 // Sheet cut into draped panels; bottom forms heraldic fishtail.
 for(let i=0;i<8;i++){const a=-w/2+i*w/8,b=a+w/8,ya=-h+(.12*(1-Math.abs(a)/(w/2))),yb=-h+(.12*(1-Math.abs(b)/(w/2)));
  poly(g,[[a,0,z(a,0)],[b,0,z(b,0)],[b,yb,z(b,yb)],[a,ya,z(a,ya)]],base);
 }
 for(const x of [-w/2+.035,w/2-.035])rod(g,[x,-.04,z(x,0)+.015],[x,-h+.09,z(x,-h)+.02],.012,gold,4);
 rod(g,[-.46,.04,.07],[.46,.04,.07],.035,brass,8);
 for(const x of [-.46,.46])sphere(g,x,.04,.07,.052,gold);
 // Recognizable gold compass rose, built from four kite shapes.
 for(let i=0;i<4;i++){const a=Math.PI/2*i,points=[[0,-.49,.115],[Math.cos(a+.42)*.065,-.49+Math.sin(a+.42)*.065,.115],[Math.cos(a)*.205,-.49+Math.sin(a)*.205,.12],[Math.cos(a-.42)*.065,-.49+Math.sin(a-.42)*.065,.115]];poly(g,points,gold);}
 sphere(g,0,-.49,.129,.038,gold,1,1,.4);
}
function lantern(g,glow){
 // Warm brass, curved wrought-iron bracket, tapered pane cage.
 box(g,.15,.30,.035,0,.41,.025,shadow);
 ribbon(g,[[0,.49,.05],[0,.65,.13],[0,.63,.30],[0,.47,.33]],brass,.027);
 rod(g,[0,.47,.33],[0,.36,.33],.023,brass);
 const foot=.09,top=.12,y0=-.005,y1=.29,zz=.33;
 for(const x of [-1,1])for(const z of [-1,1])
  rod(g,[x*foot,y0,zz+z*foot],[x*top,y1,zz+z*top],.017,shadow);
 for(const y of [y0,y1]){const r=y===y0?foot+.015:top+.015;box(g,r*2,.045,r*2,0,y,zz,brass);}
 add(g,new T.CylinderGeometry(.06,.19,.105,4,1,false,Math.PI/4),shadow,[0,.36,zz]);
 sphere(g,0,.43,zz,.04,brass);
 add(glow,new T.CylinderGeometry(.164,.126,.265,4,1,false,Math.PI/4),'#ffcd80',[0,.14,zz]);
}
function trade(g,kind){
 // A readable pictogram, not a font or texture. Mounted on porch side post.
 box(g,.10,.32,.08,0,.21,.02,shadow);
 rod(g,[0,.34,.03],[0,.34,.37],.028,shadow);
 box(g,.74,.59,.10,0,-.045,.38,wood);
 for(const x of [-.35,.35])box(g,.046,.59,.033,x,-.045,.445,brass);
 for(const y of [-.32,.23])box(g,.74,.046,.033,0,y,.445,brass);
 for(const x of [-.23,.23])rod(g,[x,.25,.38],[x,.34,.38],.023,shadow);
 const z=.475, icon=(pts)=>poly(g,pts.map(([x,y])=>[x,y,z]),gold);
 if(kind==='loom'){
  for(const x of [-.17,.17])box(g,.035,.31,.022,x,-.05,z,gold);
  for(const y of [-.19,.10])box(g,.38,.036,.022,0,y,z,gold);
  for(let i=0;i<7;i++)box(g,.014,.265,.015,-.135+i*.045,-.04,z,gold);
  box(g,.34,.041,.018,0,-.025,z+.014,brass);
 }else if(kind==='kitchen'){
  icon([[-.20,.01],[.2,.01],[.14,-.12],[.075,-.17],[-.075,-.17],[-.14,-.12]]);
  box(g,.43,.025,.021,0,.031,z,gold);
  for(const x of [-.10,0,.10])ribbon(g,[[x,.07,z],[x-.024,.12,z],[x+.01,.17,z]],gold,.013);
 }else if(kind==='clinic'){
  rod(g,[-.12,-.18,z],[.12,.13,z],.018,gold,4);
  for(let i=0;i<3;i++){
   const y=-.13+i*.10,x=-.09+i*.07;leaf(g,x,y,z,.14,2.45,gold);leaf(g,x,y,z,.12,.18,gold);
  }
 }else if(kind==='school'){
  icon([[-.22,.11],[-.023,.067],[-.023,-.18],[-.22,-.12]]);
  icon([[.023,.067],[.22,.11],[.22,-.12],[.023,-.18]]);
  for(const d of [-1,1])for(let i=0;i<2;i++)rod(g,[d*.045,-.006-i*.065,z+.012],[d*.19,.022-i*.065,z+.012],.009,wood,4);
 }else{
  icon([[-.19,-.12],[.16,.14],[.21,.06],[-.15,-.20]]);
  for(let i=0;i<6;i++){const x=-.13+i*.046,y=-.16+i*.034;icon([[x,y],[x+.042,y+.032],[x+.039,y-.028]]);}
  rod(g,[-.20,-.09,z],[-.25,-.18,z],.038,gold);
 }
}
function merge(parts){
 if(!parts.length)return null;const m=mergeGeometries(parts);for(const p of parts)p.dispose();m.computeBoundingSphere();return m;
}
const transform=(lot,lx,ly,lz)=>{
 const yaw=lot.rotacao_graus*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw);
 return [lot.x+lx*cos+lz*sin,lot.h+ly,lot.z-lx*sin+lz*cos];
};
function place(list,lot,kind,lx,y,lz,yaw,seed,variant,far=false,name=null){
 // Coordinates here refer to the original glTF (+Z front). Local attachment
 // normal is +Z; yaw ±90 points to ±X side; 180 points rearward.
 list.push({lot:lot.id,asset:lot.asset,kind,origin:transform(lot,lx,y,lz),angle:yaw+lot.rotacao_graus*Math.PI/180,seed,variant,far,name,local:[lx,y,lz]});
}
export function santuarioFacadePlacements(){
 const result=[];
 for(const [i,lot] of CITY_LOTS.entries()){
  if(lot.id===GUILD_LOT)continue; // its own tailored external kit
  const variety=(i*7)%3,seed=1103+i*1009;
  const side=(lot.x<0?1:-1)*Math.cos(lot.rotacao_graus*Math.PI/180),yaw=side*Math.PI/2;
  const house=lot.asset==='residencia',tall=lot.asset==='sobrado',wall=house?4.65:tall?6.17:4.15;
  // Side-facing gardens use the same sill centres as modelar.py.
  if(house){
   for(const [j,z] of [-2.55,2.55].entries())place(result,lot,'flowers',side*wall,.73,z,yaw,seed+j,variety);
   if(i%2===0)place(result,lot,'trellis',side*wall,.79,0,yaw,seed,variety);
   else place(result,lot,'banner',side*wall,2.71,0,yaw,seed,variety,true);
  }else if(tall){
   for(const [j,z] of [3.1,-2.35].entries()){
    place(result,lot,'flowers',side*wall,3.80,z,yaw,seed+j,variety);
    if(i%2===0)place(result,lot,'flowers',side*wall,.73,z,yaw,seed+11+j,(variety+1)%3);
   }
   place(result,lot,'banner',side*wall,5.25,0,yaw,seed,variety,true);
  }else{
   // Workshops already have signs and ivy on their open porches, so place
   // only a modest side banner on the solid central wall between windows.
   place(result,lot,'banner',side*wall,2.62,0,yaw,seed,variety,true);
  }
  // Alternate homes and workshops receive a side lantern above head height.
  if(i%2===1||!house)place(result,lot,'lantern',side*wall,2.10,4.08,yaw,seed,variety,true);
  const name=signs[lot.id];
  if(name)place(result,lot,'trade',tall?-3.45:1.44,2.34,tall?6.91:5.99,0,seed,variety,true,name);
 }
 return result;
}
function groupsFor(placements){
 const map=new Map();
 for(const d of placements){let group=map.get(d.lot);if(!group){group={near:[],far:[],glow:[]};map.set(d.lot,group);}
  const parts=[],light=[];
  if(d.kind==='flowers')flowerbox(parts,d.seed,d.variant);
  if(d.kind==='trellis')trellis(parts,d.seed,d.variant);
  if(d.kind==='banner')banner(parts,d.variant);
  if(d.kind==='lantern')lantern(parts,light);
  if(d.kind==='trade')trade(parts,d.name);
  const frame=new T.Matrix4().makeRotationY(d.angle);frame.setPosition(...d.origin);
  for(const g of parts){g.applyMatrix4(frame);group.near.push(g);if(d.far)group.far.push(g.clone());}
  for(const g of light){g.applyMatrix4(frame);group.glow.push(g);}
 }
 return map;
}
export function buildSantuarioFacadeDetails(room){
 const root=new T.Group();root.name='Fachadas · jardins, lanternas e ofícios';room.add(root);
 const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
 const warm=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,emissive:'#e8a14a',emissiveIntensity:.4});
 const all=[],stats={lots:0,near:0,far:0,triangles:0,drawCalls:0};
 const placements=santuarioFacadePlacements();
 for(const [id,g] of groupsFor(placements)){
  const lot=CITY_LOTS.find(l=>l.id===id),entry={lot};
  for(const type of ['near','far','glow']){
   const merged=merge(g[type]);if(!merged)continue;
   const m=new T.Mesh(merged,type==='glow'?warm:surface);m.name=id+' • '+type;m.receiveShadow=type!=='glow';m.castShadow=false;m.visible=false;root.add(m);entry[type]=m;
  }
  all.push(entry);
 }
 stats.lots=all.length;
 let lastX=Infinity,lastZ=Infinity,lastHour=Infinity;
 function update(x,z,economy){
  const hour=valleyHour(economy);
  if(Math.abs(hour-lastHour)>.04||!Number.isFinite(lastHour)){lastHour=hour;warm.emissiveIntensity=(hour<6||hour>=19)?1.7:hour<7||hour>=18?.75:.16;}
  if(Math.hypot(x-lastX,z-lastZ)<1.0)return;lastX=x;lastZ=z;stats.near=stats.far=stats.triangles=stats.drawCalls=0;
  for(const a of all){const d=Math.hypot(x-a.lot.x,z-a.lot.z),near=d<27,far=d<51&&!near;
   a.near.visible=near;if(a.far)a.far.visible=far;if(a.glow)a.glow.visible=d<35;
   stats.near+=Number(near);stats.far+=Number(far&&Boolean(a.far));
   for(const k of ['near','far','glow'])if(a[k]?.visible){stats.drawCalls++;stats.triangles+=a[k].geometry.getAttribute('position').count/3;}
  }
 }
 function dispose(){root.removeFromParent();for(const a of all)for(const k of ['near','far','glow'])a[k]?.geometry.dispose();surface.dispose();warm.dispose();}
 return {root,placements,stats,update,dispose};
}
