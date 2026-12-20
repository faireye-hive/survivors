import * as T from 'three';
import {hash2} from '../../core/math.js';
import {nearSewerHatch} from '../../world/Sewer.js';
import {FARM_ENTRY,inFarmland} from '../../world/Farmland.js';
import {VILLAGE_PLOTS,VILLAGE_SITES} from '../../world/Village.js';
import {villageElevation} from '../../world/VillageElevation.js';
import {villagePathCoverage} from './VillageScenery.js';
import {villageRockSites} from './VillageRocks.js';
import {VILLAGE_TREES} from './Forest.js';

const TAU=Math.PI*2,NEAR=19.5,FAR=38;
const clamp=v=>Math.max(0,Math.min(1,v));
const n=(i,j)=>hash2(i*13+7,j*37+3,654);
const rocks=villageRockSites();
const tint=new T.Color();
const style=[
  ['#344c25','#688443','#a0a851'],
  ['#293e28','#537743','#819a5f'],
  ['#45522a','#7f8843','#c1b365'],
];
const ranges=[[.24,.34,.019],[.18,.30,.028],[.30,.40,.019]];
const TINTS=['#fff5e2','#e8f2d9','#e4e6c5','#f9efd0','#edf6e4'];
const color=new T.Color();
const rootColor=new T.Color(),bodyColor=new T.Color(),tipColor=new T.Color();

export function buildGrassBlades(type,far=false){
  const g=new T.BufferGeometry(),pos=[],cols=[];
  const theme=style[type],range=ranges[type];
  rootColor.set(theme[0]);bodyColor.set(theme[1]);tipColor.set(theme[2]);
  const rgb=t=>{
    const c=t<.62?color.copy(rootColor).lerp(bodyColor,t/.62):color.copy(bodyColor).lerp(tipColor,(t-.62)/.38);
    return [c.r,c.g,c.b];
  };
  const tri=(p,q,r)=>{for(const x of [p,q,r]){pos.push(x[0],x[1],x[2]);cols.push(...rgb(x[3]));}};
  const count=far?3:type===1?7:8;
  for(let b=0;b<count;b++){
    const a=b*2.39996+n(b,type)*.74,k=n(b+13,type+6);
    const len=range[0]+range[1]*k,base=.026+n(b+18,type)*.11;
    const w=range[2]*(.72+n(b+20,type)*.75);
    const lean=(type===1?.17:.21+n(b+27,type)*.13)*(.68+k*.49);
    const dx=Math.cos(a),dz=Math.sin(a),wx=-dz,wz=dx;
    const ox=dx*base,oz=dz*base,h=.001;
    const at=(t,s)=>{
      const curve=lean*t*t,spread=s*w*Math.pow(1-t,.64);
      return [ox+dx*curve+wx*spread,h+len*t,oz+dz*curve+wz*spread,t];
    };
    let left=at(0,-1),right=at(0,1);
    for(const t of far?[.54]:[.34,.68]){
      const L=at(t,-1),R=at(t,1);
      tri(left,right,L);tri(right,R,L);left=L;right=R;
    }
    tri(left,right,at(1,0));
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
const rect=(x,z,x0,z0,x1,z1)=>x>x0&&x<x1&&z>z0&&z<z1;
export function grassReserved(x,z){
  if(nearSewerHatch(x*50,z*50,53))return true;
  if(inFarmland(x*50,z*50,8)&&Math.abs(x*50-FARM_ENTRY.x)<52)return true;
  if(villagePathCoverage(x,z)>.10)return true;
  if(Object.values(VILLAGE_PLOTS).some(p=>Math.abs(x-p.x/50)<(p.width??2.75)/2+.28&&Math.abs(z-p.y/50)<(p.depth??1.62)/2+.26))return true;
  if(Object.values(VILLAGE_SITES).some(p=>Math.hypot(x-p.x/50,z-p.y/50)<.57))return true;
  if(rect(x,z,-8.65,-6.62,-4.1,-2.55)||rect(x,z,.65,-6.43,4.13,-3.77))return true;
  if(rect(x,z,1.18,-2.26,5.64,-.79)||(x+.82)**2+(z-.12)**2<.98)return true;
  if(x>-11.35&&x<18.1&&[-11.4,-7,7].some(w=>Math.abs(z-w)<.23))return true;
  if(z>-11.7&&z<7.35&&[-11,11,17.7].some(w=>Math.abs(x-w)<.23))return true;
  return rocks.some(p=>{
    if(Math.abs(x-p.x)>p.sx+p.sz||Math.abs(z-p.z)>p.sx+p.sz)return false;
    const dx=x-p.x,dz=z-p.z,cs=Math.cos(p.angle),sn=Math.sin(p.angle);
    return ((dx*cs+dz*sn)/(p.sx*.86))**2+((dz*cs-dx*sn)/(p.sz*.86))**2<1;
  });
}
const slope=(x,z)=>Math.hypot(villageElevation(x+.31,z)-villageElevation(x-.31,z),villageElevation(x,z+.31)-villageElevation(x,z-.31))/.62;
export function grassAtTile(tx,tz,x,z,biome,village,near){
  const pieces=[];
  const r=i=>hash2(tx*23+i*7,tz*37-i*11,337+i);
  const local=village&&Math.abs(x)<24&&Math.abs(z)<21;
  const lawn=local&&rect(x,z,-10.8,-6.9,10.95,6.9);
  const cropRim=local&&rect(x,z,-9.83,1,-1.68,6.52);
  const patch=hash2(Math.floor(tx/3),Math.floor(tz/3),425);
  const underTree=local&&VILLAGE_TREES.some(t=>Math.hypot(x-t.x,z-t.z)<2.3);
  const shade=biome==='grove'||underTree;
  const wild=!lawn&&!shade;
  const type=shade?1:wild&&patch>.61?2:0;
  const candidates=near?(local?16:8):3;
  for(let i=0;i<candidates;i++){
    const spread=near&&local?4:near?3:2;
    const ox=((i%spread+.5)/spread-.5)*1.92+(r(i*9+11)-.5)*.39;
    const oz=((Math.floor(i/spread)+.5)/spread-.5)*1.92+(r(i*9+12)-.5)*.39;
    const xx=x+ox,zz=z+oz;
    const density=lawn?(cropRim?.73:.43):local?.69:shade?.70:.48;
    if(r(i*9+13)>clamp(density+(patch-.5)*.38)||(biome==='ruins'&&r(i*9+14)<.72)||(biome==='blight'&&r(i*9+14)<.61))continue;
    if(local&&(grassReserved(xx,zz)||slope(xx,zz)>.49))continue;
    const trim=local&&Math.max(villagePathCoverage(xx+.26,zz),villagePathCoverage(xx-.26,zz),
      villagePathCoverage(xx,zz+.26),villagePathCoverage(xx,zz-.26))>.10;
    const height=(lawn?(cropRim?.61:.37):shade?.76:1.02)*(.64+r(i*9+15)*.47)*(trim?.60:1);
    pieces.push({type,x:xx,z:zz,height,width:(trim?.6:1)*(.80+r(i*9+16)*.48),angle:TAU*r(i*9+17),tint:Math.floor(r(i*9+18)*TINTS.length)});
  }
  return pieces;
}
const flat=()=>0;
export class GrassCover{
  constructor(root){
    this.wind={value:0};this.motion={value:1};
    this.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide});
    this.material.onBeforeCompile=shader=>{
      shader.uniforms.grassWind=this.wind;
      shader.uniforms.grassMotion=this.motion;
      shader.vertexShader='uniform float grassWind;\nuniform float grassMotion;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 root=instanceMatrix[3].xyz;
          float y=max(transformed.y-0.002,0.0);
          float phase=root.x*0.53+root.z*0.32+grassWind*1.65;
          transformed.x+=grassMotion*y*y*(0.15+0.12*sin(phase)+0.05*sin(phase*1.54));
          transformed.z+=grassMotion*y*y*(0.10*sin(phase*0.76));
        #endif`);
    };
    this.material.customProgramCacheKey=()=>'sanctuary-grass-wind-v1';
    this.batches=[0,1,2].map((type)=>[false,true].map(far=>{
      const cap=far?1500:2850;
      const mesh=new T.InstancedMesh(buildGrassBlades(type,far),this.material,cap);
      mesh.name=`Grama · ${['relva','sombra','capim alto'][type]} · ${far?'distante':'próxima'}`;
      mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0,tint.set('#ffffff'));root.add(mesh);
      return {mesh,cap,cursor:0};
    }));
    this.pose=new T.Object3D();
  }
  begin(x,z,ground=flat){
    this.x=x;this.z=z;this.ground=ground;
    for(const type of this.batches)for(const b of type)b.cursor=0;
  }
  addTile(tx,tz,x,z,biome,village){
    const distance=Math.hypot(x-this.x,z-this.z);
    if(distance>FAR)return;
    const near=distance<=NEAR;
    for(const p of grassAtTile(tx,tz,x,z,biome,village,near)){
      const b=this.batches[p.type][near?0:1];
      if(b.cursor>=b.cap)continue;
      const o=this.pose;o.position.set(p.x,this.ground(p.x,p.z)-.011,p.z);
      o.rotation.y=p.angle;o.scale.set(p.width,p.height,p.width);o.updateMatrix();
      b.mesh.setMatrixAt(b.cursor,o.matrix);
      b.mesh.setColorAt(b.cursor,tint.set(TINTS[p.tint]));
      b.cursor++;
    }
  }
  finish(){
    for(const type of this.batches)for(const b of type){
      b.mesh.count=b.cursor;
      if(b.cursor){b.mesh.instanceMatrix.needsUpdate=true;b.mesh.instanceColor.needsUpdate=true;}
    }
  }
  setWind(time,reduced){this.wind.value=time;this.motion.value=reduced?0:1;}
  destroy(){
    for(const type of this.batches)for(const {mesh} of type){mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose();}
    this.material.dispose();
  }
}
