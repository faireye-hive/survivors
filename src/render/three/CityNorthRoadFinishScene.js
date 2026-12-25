import * as T from 'three';
import {CITY_ROAD_LINES,cityRoadWidth,cityRoadDistance} from '../../world/CityRoads.js';
import {cityGround,cityWalkHeight} from '../../world/SantuarioCity.js';
import {NORTH_ROAD_MILESTONES} from '../../world/CityNorthRoadFinish.js';
const frac=x=>x-Math.floor(x),hash=(i,j)=>frac(Math.sin(i*51.79+j*76.43+132.91)*43758.55);
const TINTS=[0xa99d85,0xb4ab95,0x8d8878,0xc2b9a1,0x9b9583];
const owned=(o)=>{o.userData.ownGeometry=o.userData.ownMaterial=true;return o;};
export function buildNorthRoadFinish(room){
 const group=new T.Group();group.name='Vigia · piso histórico e marcos';room.add(group);
 const verts=[],colors=[],indices=[];
 function patch(x,z,nx,nz,w,d,tint,seed,lift=.138){
  const cut=Math.min(Math.min(w,d)*.24,.06+hash(seed,49)*.06),col=new T.Color(tint),base=verts.length/3;
  // Beveled corners with a terrain-following surface, not collision steps.
  const shape=[[-w/2+cut,-d/2],[w/2-cut,-d/2],[w/2,-d/2+cut],[w/2,d/2-cut],[w/2-cut,d/2],[-w/2+cut,d/2],[-w/2,d/2-cut],[-w/2,-d/2+cut]];
  if(lift<.12){
   for(const [a,b] of shape){const xx=x+a*nx+b*nz,zz=z+a*nz-b*nx;verts.push(xx,cityGround(xx,zz)+lift,zz);colors.push(col.r,col.g,col.b);}
   const mid=verts.length/3;verts.push(x,cityGround(x,z)+lift+.006,z);colors.push(col.r,col.g,col.b);
   for(let i=0;i<8;i++)indices.push(mid,base+i,base+(i+1)%8);return;
  }
  for(const [a,b] of shape){
   const xx=x+a*nx+b*nz,zz=z+a*nz-b*nx;
   verts.push(xx,cityGround(xx,zz)+Math.max(.1,lift-.03),zz);colors.push(col.r*.65,col.g*.65,col.b*.65);
  }
  for(const [a,b] of shape){
   const xx=x+a*.85*nx+b*.85*nz,zz=z+a*.85*nz-b*.85*nx;
   verts.push(xx,cityGround(xx,zz)+lift,zz);colors.push(col.r,col.g,col.b);
  }
  const mid=verts.length/3;verts.push(x,cityGround(x,z)+lift+.008,z);colors.push(col.r*1.04,col.g*1.04,col.b*1.04);
  for(let i=0;i<8;i++){const j=(i+1)%8;indices.push(mid,base+8+i,base+8+j,base+i,base+j,base+8+i,base+j,base+8+j,base+8+i);}
 }
 const road=CITY_ROAD_LINES.find(r=>r.id==='vigia');
 let met=0,last=road.points[0],row=0;
 for(let i=1;i<road.points.length-1;i++){
  const a=road.points[i-1],b=road.points[i+1],[x,z]=road.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  met+=Math.hypot(x-last[0],z-last[1]);last=[x,z];
  if(met<.42||z>-44.2)continue;met%=.42;row++;
  const nx=-dz/len,nz=dx/len;
  // Sporadic old paving in two ruts; dirt still reads as main surface.
  const interval=Math.sin(row*.37)+.35*Math.cos(row*.63);
  for(const side of [-1,1]){
   if(interval<-.45&&hash(row,side+7)<.82)continue;
   for(let lane=0;lane<2;lane++){
    if(hash(row,lane+side*7)<.13)continue;
    const r=side*(.91+lane*.43),xx=x+nx*r,zz=z+nz*r;
    patch(xx,zz,nx,nz,.36+.13*hash(row,lane+5),.34+.12*hash(row,lane+13),
      TINTS[Math.floor(hash(row,lane+side*11)*TINTS.length)],row*7+lane);
   }
  }
  // Irregular gravel at the road edge, below the boot height.
  for(const side of [-1,1])if(hash(row,side+55)>.25){
   const r=side*(cityRoadWidth(road,x,z)/2-.14),xx=x+nx*r,zz=z+nz*r;
   const size=.075+.06*hash(row,side+66);patch(xx,zz,nx,nz,size,size*.8,0xa59b80,row*11+side,.112);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 const tile=owned(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})));tile.name='Vigia · lajes e cascalho';tile.receiveShadow=true;group.add(tile);
 // Moss-covered carved roadside markers; no extra lights and no obstacles
 // in the path. Their radius is shared with the city movement solver.
 const stemGeo=new T.CylinderGeometry(.26,.33,.77,6),footGeo=new T.CylinderGeometry(.38,.40,.13,7),
  topGeo=new T.ConeGeometry(.28,.16,6),markGeo=new T.BoxGeometry(.028,.20,.012);
 const stone=new T.MeshStandardMaterial({color:0xa49c83,roughness:.95}),baseMat=new T.MeshStandardMaterial({color:0x777758,roughness:1}),carved=new T.MeshStandardMaterial({color:0x514d39,roughness:1});
 for(const [i,p] of NORTH_ROAD_MILESTONES.entries()){
  const h=cityGround(p.x,p.z),m=new T.Group();m.name='Marco da Vigia '+p.label;m.position.set(p.x,h,p.z);m.rotation.y=(p.x>0?-1:1)*Math.PI/2;group.add(m);
  for(const [geo,mat,y] of [[footGeo,baseMat,.06],[stemGeo,stone,.49],[topGeo,stone,.955]]){const o=new T.Mesh(geo,mat);o.position.y=y;o.receiveShadow=true;m.add(o);}
  for(let k=0;k<i+1;k++){const glyph=new T.Mesh(markGeo,carved);glyph.position.set((k-i/2)*.055,.56,.268);m.add(glyph);}
 }
 // Dense but small tufts placed only on safe grassy verges, not the road,
 // station markers, river or branches. One mesh for grass, ferns and flowers.
 const vp=[],vc=[];
 const tri=(a,b,c,t)=>{vp.push(...a,...b,...c);const col=new T.Color(t);for(let k=0;k<3;k++)vc.push(col.r,col.g,col.b);};
 let placed=0;
 for(let i=4;i<road.points.length-5;i+=3){
  const [x,z]=road.points[i],a=road.points[i-1],b=road.points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(z>-44.7)continue;
  for(const side of [-1,1]){
   const off=side*(cityRoadWidth(road,x,z)/2+.35+hash(i,side+90)*.88),xx=x-dz/len*off,zz=z+dx/len*off;
   const y=cityGround(xx,zz);
   if(cityRoadDistance(xx,zz)<.38||cityWalkHeight({x:xx*50,y:zz*50,h:y+.055},xx,zz)===null||
      NORTH_ROAD_MILESTONES.some(p=>Math.hypot(p.x-xx,p.z-zz)<.60))continue;
   placed++;
   for(let j=0;j<8;j++){
    const angle=j*2.4+hash(i,side)*6.28,px=xx+Math.cos(angle)*.22,pz=zz+Math.sin(angle)*.22,
     py=cityGround(px,pz),h=.16+hash(i,j+side*17)*.22,w=.025+hash(j,i)*.018,l=.10+hash(i,j+20)*.07,
     dx=Math.cos(angle),dz=Math.sin(angle);
    tri([px-dz*w,py+.015,pz+dx*w],[px+dz*w,py+.015,pz-dx*w],[px+dx*l,py+h,pz+dz*l],j%3===0?0x819552:0x647b39);
    if((i+j)%6===0){
     const top=[px+dx*l,py+h,pz+dz*l],c=j%2?0x9e7dc7:0xe5d8a7;
     for(let k=0;k<5;k++){const a=k*6.283/5,b=(k+1)*6.283/5;tri(top,[top[0]+Math.cos(a)*.062,top[1]+.023,top[2]+Math.sin(a)*.062],[top[0]+Math.cos(b)*.062,top[1]+.023,top[2]+Math.sin(b)*.062],c);}
    }
   }
  }
 }
 const foliageGeo=new T.BufferGeometry();foliageGeo.setAttribute('position',new T.Float32BufferAttribute(vp,3));foliageGeo.setAttribute('color',new T.Float32BufferAttribute(vc,3));foliageGeo.computeVertexNormals();foliageGeo.computeBoundingSphere();
 const foliage=owned(new T.Mesh(foliageGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})));foliage.name='Vigia · flores e tufos';foliage.receiveShadow=true;group.add(foliage);
 return {root:group,triangles:g.index.count/3+vp.length/9,tufts:placed,dispose(){group.removeFromParent();g.dispose();tile.material.dispose();foliageGeo.dispose();foliage.material.dispose();for(const geom of [stemGeo,footGeo,topGeo,markGeo])geom.dispose();for(const mat of [stone,baseMat,carved])mat.dispose();}};
}
