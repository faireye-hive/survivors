// Geometry-only embellishments for the existing four market stalls and two
// wells. All solid feet/counters stay inside the navigation obstacles already
// authored for these objects; their gameplay coordinates never move.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cityGround } from '../../world/SantuarioCity.js';

const SAND=['#baa078','#cfb48b','#b59c74','#d0b497','#a99374'];
const WOOD=['#754329','#855232','#92633b','#61412e'];
const LEAF=['#4e7536','#719244','#849e49'];
const PETAL=['#e7b251','#bb536d','#e8d1ac','#9a83bf'];
const BRASS='#ba914a', IRON='#483e32';
export const PLAZA_DETAILS=Object.freeze([
  {kind:'market',x:-6,z:5,palette:'green',trade:'garden'},
  {kind:'market',x:-6,z:7,palette:'wine',trade:'orchard'},
  {kind:'market',x:6,z:-5,palette:'wine',trade:'pottery'},
  {kind:'market',x:6,z:-7,palette:'green',trade:'bakery'},
  {kind:'well',x:-6,z:-5,roof:true},
  {kind:'well',x:6,z:5,roof:false},
].map(Object.freeze));
const TAU=Math.PI*2;
const color=new T.Color(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
class Batch {
  constructor(){this.parts=[];this.triangles=0;}
  add(g,shade,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const geom=g.index?g.toNonIndexed():g;
    if(geom!==g)g.dispose();
    geom.deleteAttribute('uv');geom.rotateX(rx);geom.rotateY(ry);geom.rotateZ(rz);geom.translate(x,y,z);
    color.set(shade);
    const pos=geom.getAttribute('position'),rgb=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++)color.toArray(rgb,i*3);
    geom.setAttribute('color',new T.BufferAttribute(rgb,3));
    this.triangles+=pos.count/3;this.parts.push(geom);
  }
  box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){this.add(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);}
  cylinder(x,y,z,top,bottom,h,c,sides=10,rx=0,rz=0){this.add(new T.CylinderGeometry(top,bottom,h,sides,1),c,x,y,z,rx,0,rz);}
  ball(x,y,z,r,sx,sy,sz,c,subdiv=0){
    const g=new T.IcosahedronGeometry(r,subdiv);g.scale(sx,sy,sz);this.add(g,c,x,y,z);
  }
  beam(a,b,w,d,c){
    const start=new T.Vector3(...a),end=new T.Vector3(...b);
    v.subVectors(end,start);const len=v.length(),g=new T.BoxGeometry(w,len,d);
    if(len<.0001){g.dispose();return;}
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()));
    const center=start.add(end).multiplyScalar(.5);this.add(g,c,...center.toArray());
  }
  faces(points,faces,c){
    const arr=[];for(const face of faces)for(let i=1;i<face.length-1;i++)for(const j of [face[0],face[i],face[i+1]])arr.push(...points[j]);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();this.add(g,c);
  }
  ring(x,y,z,inner,outer,height,c,n=20,phase=0,arc=TAU){
    // Closed, tiled sandstone/woven ring; segment gaps provide legible joints.
    const pts=[],faces=[];
    for(let i=0;i<=n;i++){
      const a=phase+arc*i/n;
      for(const yy of [-height/2,height/2])for(const r of [inner,outer])
        pts.push([x+Math.cos(a)*r,y+yy,z+Math.sin(a)*r]);
    }
    for(let i=0;i<n;i++){
      const k=i*4,l=k+4;
      faces.push([k,l,l+2,k+2],[k+1,k+3,l+3,l+1],[k+2,l+2,l+3,k+3],[k,k+1,l+1,l]);
    }
    if(arc<TAU-.001)faces.push([0,2,3,1],[n*4,n*4+1,n*4+3,n*4+2]);
    this.faces(pts,faces,c);
  }
  finish(){
    const geometry=mergeGeometries(this.parts);for(const part of this.parts)part.dispose();
    this.parts.length=0;geometry.computeBoundingSphere();return geometry;
  }
}
function flowerPot(b,x,z,base=.015,seed=0){
  b.cylinder(x,base+.16,z,.155,.109,.30,'#b9633e',12);
  b.ring(x,base+.303,z,.112,.167,.056,'#cc8052',12);
  b.cylinder(x,base+.29,z,.122,.122,.028,'#483629',12);
  for(let i=0;i<5;i++){
    const a=i*2.39+seed,dx=Math.cos(a)*.105,dz=Math.sin(a)*.105,yy=base+.34+(i%3)*.055;
    b.beam([x,base+.29,z],[x+dx,yy+.07,z+dz],.022,.022,LEAF[i%3]);
    b.ball(x+dx,yy,z+dz,.102,1,.45,.58,LEAF[i%3]);
    b.ball(x+dx,yy+.08,z+dz,.053,1,.65,1,PETAL[(i+seed)%4]);
  }
}
function produceCrate(b,x,z,y,trade,seed){
  const w=.60,d=.49,h=.23;
  b.box(x,y+.025,z,w,.05,d,WOOD[2]);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      b.box(x,y+.075+i*.065,z+side*d/2,w,.058,.036,WOOD[(i+seed)%3]);
      b.box(x+side*w/2,y+.075+i*.065,z,.036,.058,d,WOOD[(i+seed+1)%3]);
    }
    for(const end of [-1,1])b.box(x+end*(w*.42),y+.125,z+side*d/2,.062,.25,.041,WOOD[3]);
  }
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const xx=x+(i-1)*.16,zz=z+(j-.5)*.17,top=y+.27;
    if(trade==='garden'){
      b.ball(xx,top,zz,.104,1,.89,1,LEAF[(i+j)%3],1);
      b.ball(xx+.025,top+.054,zz,.082,.72,.2,1,LEAF[(i+j+1)%3]);
      b.ball(xx-.03,top+.041,zz,.082,.9,.3,.71,LEAF[(i+j+2)%3]);
    }else if(trade==='orchard'){
      b.ball(xx,top,zz,.079,1,.92,1,['#c34d31','#dfa63c','#b56c36'][(i+j+seed)%3],1);
      b.cylinder(xx,top+.075,zz,.009,.01,.04,WOOD[3],5);
    }else if(trade==='bakery'){
      b.ball(xx,top,zz,.108,.74,.58,1.38,'#d9a15c',1);
      b.box(xx-.027,top+.058,zz,.018,.008,.069,'#8f5e37',0,.23);
      b.box(xx+.029,top+.058,zz,.018,.008,.069,'#8f5e37',0,.23);
    }else{
      const col=['#b96b48','#d1bc95','#8ba2a1'][(i+j)%3];
      b.cylinder(xx,top-.045,zz,.074,.058,.085,col,10);
      b.cylinder(xx,top+.013,zz,.036,.074,.050,col,10);
      b.ring(xx,top+.052,zz,.028,.048,.020,BRASS,10);
    }
  }
}
function basket(b,x,z,y,trade){
  const shade=trade==='pottery'?'#ad7853':'#bb955f';
  b.cylinder(x,y+.085,z,.22,.15,.17,'#8a643b',12);
  for(let i=0;i<5;i++)b.ring(x,y+.028+i*.043,z,.15+i*.014,.177+i*.014,.026,i%2?shade:'#97713f',14);
  b.ring(x,y+.225,z,.202,.239,.043,'#bb9560',14);
  for(let i=0;i<7;i++){
    const a=i*2.399,z2=z+Math.sin(a)*.12,x2=x+Math.cos(a)*.12;
    b.ball(x2,y+.23+(i%2)*.027,z2,.077,.85,1,.88,trade==='garden'?LEAF[i%3]:trade==='bakery'?'#d1a064':'#c4782f',0);
  }
}
function market(b,p){
  const cloth=p.palette==='green'?['#426349','#597b50','#63815a']:['#813d47','#9d5260','#8b4954'];
  // Existing roof rises to 2.78 m. Cover its two flat planes with a slightly
  // raised draped surface, seams and scalloped edging, avoiding z-fighting.
  for(let i=0;i<12;i++){
    const a=-1.27+i*2.54/12,bb=-1.27+(i+1)*2.54/12;
    for(const s of [-1,1]){
      b.faces([[a,2.813,0],[bb,2.813,0],[bb,2.349,s*.9],[a,2.349,s*.9]],s>0?[[0,3,2,1]]:[[0,1,2,3]],cloth[i%3]);
      b.faces([[a,2.754,0],[bb,2.754,0],[bb,2.294,s*.88],[a,2.294,s*.88]],s>0?[[0,1,2,3]]:[[0,3,2,1]],cloth[(i+1)%3]);
      b.faces([[a,2.35,s*.90],[bb,2.35,s*.90],[bb,2.23,s*.90],[(a+bb)/2,2.15,s*.905],[a,2.23,s*.90]],s>0?[[0,1,2,3,4]]:[[4,3,2,1,0]],cloth[(i+1)%3]);
      b.beam([a,2.23,s*.907],[(a+bb)/2,2.15,s*.908],.011,.014,'#d3ae66');
      b.beam([(a+bb)/2,2.15,s*.908],[bb,2.23,s*.907],.011,.014,'#d3ae66');
    }
  }
  b.beam([-1.23,2.813,0],[1.23,2.813,0],.027,.027,cloth[2]);
  // Braced posts and iron fastening bands inside the already-blocked stall.
  for(const x of [-1.07,1.07])for(const z of [-.65,.65]){
    b.box(x,2.22,z,.139,.09,.139,IRON);
    b.box(x,.18,z,.145,.10,.145,IRON);
    b.beam([x,1.95,z],[x*.72,2.32,z],.091,.09,WOOD[2]);
    b.beam([x,2.02,z],[x,2.32,z*.62],.083,.09,WOOD[1]);
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)b.box(-.935+i*.267,.45,s*.438,.255,.64,.025,WOOD[i%4]);
    b.box(0,.16,s*.462,2.14,.07,.039,WOOD[3]);b.box(0,.77,s*.462,2.14,.09,.039,WOOD[1]);
    b.box(0,.914,s*.449,2.2,.036,.056,WOOD[2]);
    for(let i=0;i<4;i++)b.box(s*1.112,.45,-.306+i*.204,.024,.64,.185,WOOD[(i+1)%4]);
    b.box(s*1.132,.16,0,.036,.07,.84,WOOD[3]);b.box(s*1.132,.76,0,.036,.085,.84,WOOD[1]);
    b.box(s*1.14,.45,0,.035,.33,.27,WOOD[0]);
    b.box(s*1.16,.47,0,.014,.11,.035,BRASS,0,Math.PI/2);
  }
  // Merchandise sits on the existing 0.90 m counter. Keep all crates inside
  // the 2.2 m width and 0.85 m depth; extra flowers remain within the stall.
  const seed=p.x<0?1:2;
  produceCrate(b,-.57,0,.93,p.trade,seed);produceCrate(b,.13,-.025,.93,p.trade,seed+1);
  basket(b,.78,.065,.93,p.trade);
  flowerPot(b,.82,-.61,.02,seed);flowerPot(b,-.81,.61,.02,seed+1);
}
function well(b,p){
  // Segmented ashlar coping just above the existing limestone rim and water.
  for(let i=0;i<20;i++){
    const a=TAU*i/20;
    b.ring(0,.535,0,1.078,1.244,.10,SAND[i%5],2,a+.008,TAU/20-.016);
    b.ring(0,.275,0,1.237,1.249,.14,SAND[(i+2)%5],2,a+.012,TAU/20-.024);
    b.ring(0,.09,0,1.234,1.249,.12,SAND[(i+3)%5],2,a+.007,TAU/20-.014);
  }
  // Ring segments on the lower cylinder visually read as carved stone bench
  // coping while preserving the circular block radius.
  b.ring(0,.438,0,1.218,1.245,.065,'#a88c66',24);
  if(p.roof){
    for(const x of [-.72,.72]){
      b.box(x,1.43,.035,.19,1.94,.19,WOOD[0]);b.box(x,.64,.035,.24,.13,.24,WOOD[2]);
      for(const z of [-1,1])b.beam([x,1.87,.035],[x,2.30,z*.52],.12,.12,WOOD[1]);
      b.box(x,2.08,.035,.22,.07,.22,IRON);
    }
    b.box(0,2.28,0,1.93,.16,.16,WOOD[1]);
    b.cylinder(0,1.39,0,.27,.23,.098,SAND[1],16);
    b.ring(0,1.435,0,.142,.257,.026,SAND[3],16);
    b.cylinder(0,1.464,0,.12,.19,.049,SAND[2],12);
    b.cylinder(0,1.504,0,.052,.08,.043,BRASS,10);
    b.box(0,2.65,0,2.36,.12,.12,WOOD[3]);
    for(const x of [-.99,-.55,0,.55,.99])for(const s of [-1,1])
      b.beam([x,2.65,0],[x,2.26,s*.70],.095,.10,WOOD[2]);
    for(const s of [-1,1]){
      b.faces([[-1.19,2.69,0],[1.19,2.69,0],[1.19,2.28,s*.76],[-1.19,2.28,s*.76]],s>0?[[0,3,2,1]]:[[0,1,2,3]],'#a95c3c');
      for(let i=0;i<12;i++)for(let j=0;j<3;j++){
        const x=-1.08+i*.195,z0=s*(j*.235+.021),z1=s*((j+1)*.235+.027);
        // Half-tiles, same Mediterranean terracotta as house roofs.
        b.beam([x,2.735-Math.abs(z0)*.55,z0],[x,2.735-Math.abs(z1)*.55,z1],.135,.085,['#b86d48','#c87e53','#a95938'][(i+j)%3]);
      }
      b.beam([-1.2,2.29,s*.77],[1.2,2.29,s*.77],.085,.104,WOOD[3]);
    }
    b.cylinder(0,2.70,0,.081,.081,2.45,'#bc7148',10,0,Math.PI/2);
    // Existing central fountain column remains the water jet. An offset
    // bucket and rope provide the well silhouette without obscuring the story marker.
    b.cylinder(.44,1.99,0,.064,.064,1.26,WOOD[3],10,0,Math.PI/2);
    for(let i=0;i<7;i++)b.cylinder(.25+i*.055,1.99,0,.097,.097,.037,'#d4ae72',10,0,Math.PI/2);
    b.beam([.49,1.99,.08],[.49,.95,.08],.019,.019,'#b79053');
    b.cylinder(.49,.83,.08,.152,.117,.24,WOOD[2],10);
    b.ring(.49,.93,.08,.126,.160,.045,IRON,10);
    b.ring(.49,.76,.08,.111,.138,.037,IRON,10);
    b.beam([.36,.96,.08],[.49,1.03,.08],.019,.018,IRON);b.beam([.49,1.03,.08],[.62,.96,.08],.019,.018,IRON);
  }else{
    // A carved acorn/compass finial suits the uncovered southern fountain.
    b.cylinder(0,1.38,0,.30,.245,.12,SAND[1],12);
    b.cylinder(0,1.46,0,.19,.29,.10,SAND[2],12);
    b.ball(0,1.62,0,.165,.88,1.2,.88,SAND[1],1);
    b.cylinder(0,1.80,0,.012,.07,.12,BRASS,8);
  }
}
export function buildSantuarioPlazaDetails(room){
  const group=new T.Group();group.name='Praça · detalhes do mercado e fontes';room.add(group);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide});
  const entries=[];
  for(const p of PLAZA_DETAILS){
    const b=new Batch();if(p.kind==='market')market(b,p);else well(b,p);
    const geometry=b.finish(),mesh=new T.Mesh(geometry,mat);
    mesh.name='Praça · '+(p.trade??'fonte');
    mesh.position.set(p.x,cityGround(p.x,p.z),p.z);
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);entries.push({p,mesh,triangles:b.triangles});
  }
  function update(x,z){
    for(const {p,mesh} of entries){
      const d=Math.hypot(x-p.x,z-p.z);
      // Stable near/medium distance; a tiny one-mesh detail batch per object.
      mesh.visible=d<52;mesh.castShadow=d<23;
    }
  }
  return {group,entries,update,dispose(){group.removeFromParent();for(const {mesh} of entries)mesh.geometry.dispose();mat.dispose();}};
}
