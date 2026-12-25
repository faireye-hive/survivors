import * as T from 'three';
import {CITY_DAO,CITY_DAO_ROAD} from '../../world/CityDaoSite.js';
import {DAO_COLUMNS,DAO_WALLS} from '../../world/DaoRuins.js';
import {cityGround} from '../../world/SantuarioCity.js';

// The old ruin is reclaimed by the forest, not rebuilt. Small non-solid details
// are deliberately attached to existing solids or below ankle height in gaps.
// All pigments + geometry are batched into one static, deterministic mesh.
const seed=n=>{const a=Math.sin(n*23.11+5.39)*43758.5453;return a-Math.floor(a);};
export function buildDaoAtmosphere(){
 const p=[],c=[],color=new T.Color();
 const pigments=['#84984d','#94a457','#748c40','#adbb63','#70894a'];
 const emit=(a,b,d,tint)=>{
  color.set(tint);
  for(const v of [a,b,d]){p.push(...v);c.push(color.r,color.g,color.b);}
 };
 const blade=(x,y,z,a,l,h,w,tint)=>{
  const dx=Math.cos(a),dz=Math.sin(a),ux=-dz*w,uz=dx*w;
  const b=[x,y,z],m=[x+dx*l*.56,y+h*.72,z+dz*l*.56],
   s1=[m[0]+ux,m[1]-.035,m[2]+uz],s2=[m[0]-ux,m[1]-.035,m[2]-uz],tip=[x+dx*l,y+h,z+dz*l];
  emit(b,s1,m,tint);emit(b,m,s2,tint);emit(m,s1,tip,tint);emit(m,tip,s2,tint);
 };
 const fern=(x,z,s,n)=>{
  const y=cityGround(x,z)+.035;
  // Five arched fronds, alternating individual leaflets on each rib;
  // the broad silhouette stays under the shoulder's decorative envelope.
  for(let k=0;k<5;k++){
   const a=k*Math.PI*2/5+seed(n)*.7,ux=Math.cos(a),uz=Math.sin(a),
    l=s*(.68+.28*seed(n+k*7)),h=s*(.28+.18*seed(n+k));
   const at=t=>[x+ux*l*t,y+h*Math.sin(t*2.1),z+uz*l*t];
   for(let j=0;j<3;j++){
    const t=.29+j*.21,mid=at(t),front=at(t+.22),back=at(t-.13),w=s*(.20-j*.045);
    for(const side of [-1,1]){
     const tip=[mid[0]-uz*w*side+ux*s*.065,mid[1]+s*.045,mid[2]+ux*w*side+uz*s*.065];
     emit(back,tip,front,pigments[(n+j+k)%5]);
    }
   }
   const start=at(.78),tip=at(1);
   emit([start[0]-uz*s*.05,start[1],start[2]+ux*s*.05],tip,[start[0]+uz*s*.05,start[1],start[2]-ux*s*.05],pigments[(n+k)%5]);
  }
 };
 const moss=(x,z,r,n)=>{
  const y=cityGround(x,z)+.025+((Math.abs(x-CITY_DAO.x)<6.8&&z-CITY_DAO.z<3.7&&z-CITY_DAO.z> -7.2)?.065:0);
  const middle=[x,y+.022,z];
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3,b=(j+1)*Math.PI/3,rad=r*(.65+.25*seed(n+j));
   emit(middle,[x+rad*Math.cos(a),y,z+rad*Math.sin(a)],[x+rad*Math.cos(b),y,z+rad*Math.sin(b)],pigments[(n+j)%5]);
  }
 };
 const blossom=(x,z,n)=>{
  const y=cityGround(x,z)+.035,h=.17+seed(n)*.12;
  blade(x,y,z,seed(n)*6.28,.08,h,.017,'#718453');
  for(let k=0;k<5;k++){
   const a=k*2*Math.PI/5,b=a+.63;
   emit([x,y+h,z],[x+.052*Math.cos(a),y+h+.023,z+.052*Math.sin(a)],[x+.052*Math.cos(b),y+h+.023,z+.052*Math.sin(b)],'#eee5bd');
  }
 };
 // Road shoulders follow the actual authored waypoints and never protrude
 // across the two-metre walkable road. Keep both the gate and road unobstructed.
 let n=0;
 for(let i=1;i<CITY_DAO_ROAD.knots.length;i++){
  const a=CITY_DAO_ROAD.knots[i-1],b=CITY_DAO_ROAD.knots[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  for(let d=1.4;d<l-.55;d+=2.15)for(const side of [-1,1]){
   const off=1.46+.19*seed(n+61),x=a[0]+dx*d/l-side*dz/l*off,z=a[1]+dz*d/l+side*dx/l*off;
   // Last segment joins the ruin itself; its landscaping is handled below.
   if(Math.hypot(x-CITY_DAO.x,z-(CITY_DAO.z+3.05))<2.25)continue;
   fern(x,z,.32+.17*seed(n+5),n++);if(n%3===0)blossom(x+.13,z-.18,n+70);
  }
 }
 // Overgrowth hugs the side perimeter, pillar feet and original stone seams.
 for(const side of [-1,1]){
  for(let i=0;i<8;i++){
   const z=CITY_DAO.z+3.65-i*1.35,x=CITY_DAO.x+side*(6.0+.48*seed(i+side*7));
   fern(x,z,.38+.22*seed(i*3+19),i+(side===1?30:0));
   if(i%2===0)blossom(x+side*.19,z-.15,i+86);
  }
  for(let i=0;i<5;i++){
   const x=CITY_DAO.x+side*(3.65+.51*i),z=CITY_DAO.z+3.78+seed(i+23)*.33;
   moss(x,z,.19+.10*seed(i+45),i+14);if(i%2===0)blossom(x,z+.15,i+73);
  }
 }
 for(let i=0;i<34;i++){
  // Visible paving joints; only a very thin layer, no false collision.
  const col=i%6,row=Math.floor(i/6),x=CITY_DAO.x+(col-2.5)*1.91+.07*(row%2),z=CITY_DAO.z+3.03-row*1.60;
  moss(x,z,.11+.16*seed(i+141),i+111);
 }
 // Ivy follows the outward pillars' stone face, away from the reading plaques.
 for(const [i,col] of DAO_COLUMNS.entries()){
  const x=CITY_DAO.x+col.x,z=CITY_DAO.z+col.z+col.d*.51+.035,h=col.h;
  for(let k=0;k<Math.min(13,Math.floor(h/.19));k++){
   const y=CITY_DAO.level+h-.15-k*.19,xx=x+Math.sin(k*.83+i)*.14;
   const sign=k%2===0?1:-1,tint=pigments[(i+k)%5];
   const b=[xx,y,z],m=[xx+sign*.085,y-.075,z+.055],tip=[xx+sign*.20,y-.18,z+.022];
   emit(b,[m[0]-.078,m[1]+.017,m[2]],m,tint);emit(b,m,[m[0]+.078,m[1]-.017,m[2]],tint);
   emit(m,[m[0]-.078,m[1]+.017,m[2]],tip,tint);emit(m,tip,[m[0]+.078,m[1]-.017,m[2]],tint);
  }
  fern(x+(i%2===0?-.47:.47),CITY_DAO.z+col.z+.58,.40,i+93);
 }
 // Top edges only, never cover the readable inscriptions.
 for(const [i,wall] of DAO_WALLS.entries())for(let k=0;k<8;k++){
  const side=k<4?-1:1,j=k%4,x=CITY_DAO.x+wall.x+side*(wall.w*.42-j*.105),
   z=CITY_DAO.z+wall.z+wall.d*.51+.035,y=CITY_DAO.level+wall.h-.59-j*.11;
  emit([x-.11,y,z],[x+.13,y+.03,z],[x+.05,y-.13,z+.045],pigments[(i+k)%5]);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true,emissive:0x526437,emissiveIntensity:.22}));
 m.name='Pico · hera, musgo e margem da trilha';m.receiveShadow=true;m.castShadow=false;m.userData.ownGeometry=true;m.userData.ownMaterial=true;
 return m;
}
