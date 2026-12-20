import * as T from 'three';
import {baseVillageElevation} from '../../../world/VillageElevation.js';
import {VILLAGE_GARDENS,GARDEN_CURB_HEIGHT,STREET_CURB_HEIGHT,gardenDistance,gardenRise,gardenRamp} from '../../../world/VillageGardens.js';
import {villageStreetDistance} from '../VillageScenery.js';
import {smoothNoise} from '../../../core/math.js';

// Rounded outline with an outward normal. Add straight samples between arcs
// so long runs are individual stones, not one featureless concrete slab.
function perimeter(g){
  const {x0,z0,x1,z1,corner:r}=g;
  const corners=[[x1-r,z1-r,0],[x0+r,z1-r,Math.PI/2],[x0+r,z0+r,Math.PI],[x1-r,z0+r,1.5*Math.PI]];
  const arc=[];
  for(const [x,z,a] of corners)for(let i=0;i<=3;i++){
    const t=a+i*Math.PI/6,nx=Math.cos(t),nz=Math.sin(t);
    arc.push({x:x+r*nx,z:z+r*nz,nx,nz});
  }
  return arc.flatMap((a,i)=>{
    const b=arc[(i+1)%arc.length],count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.42);
    return Array.from({length:count},(_,j)=>{
      const t=j/count;return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,nx:a.nx,nz:a.nz};
    });
  });
}
const green=new T.Color(),soil=new T.Color('#8b784b'),lawn=new T.Color('#849348'),shade=new T.Color('#697942');
function mesh(name,pos,col){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}));
  m.name=name;m.receiveShadow=true;m.userData.ownGeometry=m.userData.ownMaterial=true;return m;
}
export function createVillageGardens(){
  const group=new T.Group();group.name='Jardins elevados do Santuário';
  const dirt=[],dirtColors=[],stones=[],stoneColors=[],street=[],streetColors=[];
  const stoneTints=['#bca795','#b3a28d','#a8927b','#c0ad95','#bba890'].map(c=>new T.Color(c));
  const tint=new T.Color();
  const emit=(p,c,vals,color)=>{for(const v of vals){p.push(...v);color.toArray(c,c.length);}};
  for(const [k,g] of VILLAGE_GARDENS.entries()){
    const {x0,z0,x1,z1}=g;
    const nx=Math.ceil((x1-x0+.10)/.14),nz=Math.ceil((z1-z0+.10)/.14);
    const ground=(i,j)=>{const x=x0-.05+i/nx*(x1-x0+.10),z=z0-.05+j/nz*(z1-z0+.10);
      return [x,baseVillageElevation(x,z)+gardenRise(g,x,z)+.003,z];};
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const a=ground(i,j),b=ground(i+1,j),c=ground(i+1,j+1),d=ground(i,j+1);
      const x=(a[0]+c[0])*.5,z=(a[2]+c[2])*.5,edge=gardenDistance(g,x,z);
      if(edge>.012)continue;
      const noise=smoothNoise(x*2.9,z*2.9,437);
      const dirtEdge=Math.max(0,(edge+.18)/.19);
      green.copy(shade).lerp(lawn,.42+.56*noise).lerp(soil,Math.min(1,dirtEdge)*.5);
      green.multiplyScalar(.99+.016*smoothNoise(x*5.1,z*5.1,619));
      emit(dirt,dirtColors,[a,d,b,b,d,c],green);
    }
    const rim=perimeter(g);
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len<.015)continue;
      const point=(t,offset,raised)=>{
        const x=a.x+dx*t,z=a.z+dz*t,nx=a.nx+(b.nx-a.nx)*t,nz=a.nz+(b.nz-a.nz)*t;
        const px=x+nx*offset,pz=z+nz*offset;
        const alt=baseVillageElevation(px,pz);
        const lip=GARDEN_CURB_HEIGHT*gardenRamp(g,x,z);
        return [px,alt+(raised?lip:-.025),pz];
      };
      const factor=gardenRamp(g,a.x+dx*.5,a.z+dz*.5);
      if(factor<.055)continue;
      // Small joints expose dark grout; a thin bevel catches the daylight.
      const t=Math.min(.21,.009/len),L=[t,1-t];
      const outside=L.map(v=>point(v,.063,false)),inside=L.map(v=>point(v,-.073,false));
      const top=L.map(v=>point(v,.035,true)),cap=L.map(v=>point(v,-.061,true));
      const color=stoneTints[(i+2*k)%stoneTints.length];
      emit(stones,stoneColors,[top[0],top[1],cap[0],cap[0],top[1],cap[1]],tint.copy(color));
      emit(stones,stoneColors,[outside[0],outside[1],top[0],top[0],outside[1],top[1]],tint.copy(color).multiplyScalar(.70));
      emit(stones,stoneColors,[inside[0],cap[0],inside[1],inside[1],cap[0],cap[1]],tint.copy(color).multiplyScalar(.82));
    }
  }
  // Extract the outer boundary of the union of actual street ribbons, so
  // junctions stay open and a curb never cuts across the paved route.
  const threshold=.28,step=.20,startX=-15.94,startZ=-6.72,cols=133,rows=66;
  const distances=Array.from({length:rows+1},(_,j)=>Array.from({length:cols+1},(_,i)=>
    villageStreetDistance(startX+i*step,startZ+j*step)-threshold));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=startX+i*step,z=startZ+j*step;
    const values=[distances[j][i],distances[j][i+1],distances[j+1][i+1],distances[j+1][i]];
    const pts=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]],cuts=[];
    for(let k=0;k<4;k++){
      const l=(k+1)%4,a=values[k],b=values[l];
      if((a<0)===(b<0))continue;
      const t=a/(a-b);
      cuts.push([pts[k][0]+(pts[l][0]-pts[k][0])*t,pts[k][1]+(pts[l][1]-pts[k][1])*t]);
    }
    if(cuts.length!==2)continue;
    const [a,b]=cuts,mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5;
    if(VILLAGE_GARDENS.some(g=>gardenDistance(g,mx,mz)<.22))continue;
    // Existing market, well/sewer landing and access to the farming plots.
    if((mx>1.21&&mx<5.55&&mz<-.58&&mz>-2.51)||
       Math.hypot(mx+.82,mz-.12)<1.08||
       (mx<-.63&&mx>-2.48&&mz>1.38&&mz<5.55))continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    if(len<.001)continue;
    const nx=dz/len,nz=-dx/len;
    const endFade=Math.min(1,(10.55-mx)/.40,(6.48-mz)/.32);
    if(endFade<=.02)continue;
    const pt=([px,pz],sign,top)=>{
      const x=px+nx*sign*.071,z=pz+nz*sign*.071;
      return [x,baseVillageElevation(x,z)+(top?STREET_CURB_HEIGHT*endFade:-.035),z];
    };
    const A=pt(a,1,true),B=pt(b,1,true),C=pt(b,-1,true),D=pt(a,-1,true);
    const color=stoneTints[(i+2*j)%stoneTints.length];
    emit(street,streetColors,[A,B,C,A,C,D],tint.copy(color));
    const al=pt(a,1,false),bl=pt(b,1,false),cl=pt(b,-1,false),dl=pt(a,-1,false);
    emit(street,streetColors,[al,bl,A,A,bl,B,dl,D,cl,cl,D,C],tint.copy(color).multiplyScalar(.79));
  }
  group.add(mesh('Relva dos lotes inteiros',dirt,dirtColors),mesh('Guias dos lotes',stones,stoneColors),
    mesh('Guia baixa que segue a rua',street,streetColors));
  return group;
}
