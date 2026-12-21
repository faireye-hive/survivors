import {northReserved} from '../../world/NorthDistrict.js';
import {onGardenCurb} from '../../world/VillageGardens.js';
import * as T from 'three';
import {hash2,smoothNoise} from '../../core/math.js';
import {nearSewerHatch} from '../../world/Sewer.js';
import {FARM_ENTRY,inFarmland} from '../../world/Farmland.js';
import {districtReserved} from '../../world/VillageDistrict.js';
import {VILLAGE_BASE,VILLAGE_PLOTS,VILLAGE_SITES} from '../../world/Village.js';
import {villageElevation} from '../../world/VillageElevation.js';
import {villagePathCoverage,villageStreetDistance} from './VillageScenery.js';
import {villageRockSites} from './VillageRocks.js';
import {grassHabitat,RELVA,TUFOS,CAPIM} from './GrassHabitat.js';

const TAU=Math.PI*2,NEAR=19.5,FAR=38;
const clamp=v=>Math.max(0,Math.min(1,v));
const n=(i,j)=>hash2(i*13+7,j*37+3,654);
const rocks=villageRockSites();
const tint=new T.Color();
const style=[
  ['#4e5e2c','#6c843e','#9aa357'],
  ['#43572b','#617a36','#929c4e'],
  ['#555f2d','#77843c','#b8a756'],
];
// Nominal blade height, variation, width and bend, all in metres.
const ranges=[[.090,.090,.016,.11],[.17,.205,.018,.28],[.34,.29,.014,.26]];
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
  const tri=(p,q,r,shade=null)=>{for(const x of [p,q,r]){
    pos.push(x[0],x[1],x[2]);cols.push(...(shade??rgb(x[3])));
  }};
  const count=far?3:type===RELVA?8:type===TUFOS?7:6;
  for(let b=0;b<count;b++){
    const a=b*2.39996+n(b,type)*.74,k=n(b+13,type+6);
    const len=range[0]+range[1]*k,base=.023+n(b+18,type)*(type===RELVA?.145:.17);
    const w=range[2]*(.72+n(b+20,type)*.75);
    const lean=range[3]*(.48+n(b+27,type)*.65+k*.33);
    const dx=Math.cos(a),dz=Math.sin(a),wx=-dz,wz=dx;
    const ox=dx*base,oz=dz*base,h=.001;
    const at=(t,s)=>{
      const curve=lean*(.15*t+.85*t*t*t),spread=s*w*Math.pow(1-t,.65);
      const twist=t*.025*Math.sin(a*3.1);
      return [ox+dx*curve+wx*(spread+twist),h+len*t,oz+dz*curve+wz*(spread+twist),t];
    };
    let left=at(0,-1),right=at(0,1);
    for(const t of far?[.56]:[.37,.71]){
      const L=at(t,-1),R=at(t,1);
      tri(left,right,L);tri(right,R,L);left=L;right=R;
    }
    tri(left,right,at(1,0));
    // A few golden seed heads on mature stems; no extra draw or texture.
    if(type===CAPIM&&!far&&b%2===0){
      const ochre=[.47,.35,.15];
      for(let i=0;i<3;i++){
        const t=.78+i*.072,q=at(t,0),sign=i%2?1:-1;
        const point=[q[0]+sign*wx*.039,q[1]+.029,q[2]+sign*wz*.039,t];
        const low=[q[0]+dx*.005,q[1]-.004,q[2]+dz*.005,t];
        const high=[q[0]+sign*wx*.016,q[1]+.048,q[2]+sign*wz*.016,t];
        tri(low,point,high,ochre);
      }
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  g.computeVertexNormals();
  // Orient leaf lighting toward the sky to approximate diffuse transmission
  // through thin blades; otherwise the broad strips go almost black edge-on.
  const normals=g.attributes.normal;
  for(let i=0;i<normals.count;i++){
    const x=normals.getX(i),y=.65+.35*Math.abs(normals.getY(i)),z=normals.getZ(i);
    const l=Math.hypot(x*.48,y,z*.48)||1;
    normals.setXYZ(i,x*.48/l,y/l,z*.48/l);
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
const rect=(x,z,x0,z0,x1,z1)=>x>x0&&x<x1&&z>z0&&z<z1;
export function grassReserved(x,z){
  if(northReserved(x,z,.16)||districtReserved(x,z)||onGardenCurb(x,z))return true;
  if(x>-21.39&&x<10.55&&z>-6.74&&z<6.48&&Math.abs(villageStreetDistance(x,z)-.28)<.12)return true;
  if(nearSewerHatch(x*50,z*50,53))return true;
  if(inFarmland(x*50,z*50,8)&&Math.abs(x*50-FARM_ENTRY.x)<52)return true;
  if(villagePathCoverage(x,z)>.10)return true;
  if(Object.values(VILLAGE_PLOTS).some(p=>Math.abs(x-p.x/50)<(p.width??2.75)/2+.28&&Math.abs(z-p.y/50)<(p.depth??1.62)/2+.26))return true;
  if(Object.values(VILLAGE_SITES).some(p=>Math.hypot(x-p.x/50,z-p.y/50)<.57))return true;
  if(rect(x,z,-8.65,-6.62,-4.1,-2.55)||rect(x,z,.65,-6.43,4.13,-3.77))return true;
  if(rect(x,z,1.18,-2.26,5.64,-.79)||(x+.82)**2+(z-.12)**2<.98)return true;
  if(x>VILLAGE_BASE.left/50-.35&&x<18.1&&[(VILLAGE_BASE.top-220)/50,VILLAGE_BASE.top/50,7].some(w=>Math.abs(z-w)<.23))return true;
  if(z>(VILLAGE_BASE.top-220)/50-.3&&z<7.35&&[VILLAGE_BASE.left/50,11,17.7].some(w=>Math.abs(x-w)<.23))return true;
  return rocks.some(p=>{
    if(Math.abs(x-p.x)>p.sx+p.sz||Math.abs(z-p.z)>p.sx+p.sz)return false;
    const dx=x-p.x,dz=z-p.z,cs=Math.cos(p.angle),sn=Math.sin(p.angle);
    return ((dx*cs+dz*sn)/(p.sx*.86))**2+((dz*cs-dx*sn)/(p.sz*.86))**2<1;
  });
}
const slope=(x,z)=>Math.hypot(villageElevation(x+.31,z)-villageElevation(x-.31,z),villageElevation(x,z+.31)-villageElevation(x,z-.31))/.62;
// The first four samples are spread across the tile, and are identical at
// both distances. Switching LOD removes detail without relocating clumps.
const SLOTS=[0,10,2,8,5,15,7,13,1,11,3,9,4,14,6,12];
export function grassAtTile(tx,tz,x,z,biome,village,near){
  const pieces=[];
  const r=i=>hash2(tx*23+i*7,tz*37-i*11,337+i);
  const useful=village&&x> -50&&x<62&&z> -37&&z<58;
  const max=near?(useful?16:8):4;
  for(let i=0;i<max;i++){
    const slot=SLOTS[i],ox=((slot%4+.5)/4-.5)*1.92+(r(i*9+11)-.5)*.39;
    const oz=((Math.floor(slot/4)+.5)/4-.5)*1.92+(r(i*9+12)-.5)*.39;
    const xx=x+ox,zz=z+oz,habitat=grassHabitat(xx,zz,biome,village);
    if(!habitat||(village&&grassReserved(xx,zz)))continue;
    const {greenness,edge}=habitat;
    const type=habitat.type===TUFOS&&greenness>.15&&r(i*9+14)<.29?RELVA:habitat.type;
    if(type===RELVA&&village&&slope(xx,zz)>.52)continue;
    // Two patch frequencies create dense islands and sparse seams, not a
    // uniform carpet. Terrain tint uses the same broad variation.
    const patch=smoothNoise(xx*.31,zz*.31,425),detail=smoothNoise(xx*.78,zz*.78,526);
    const sparse=biome==='blight'||biome==='ruins';
    let density=type===RELVA?.87:type===CAPIM?.62:.38+.44*greenness;
    if(sparse)density*=.45+.50*greenness;
    density+=(patch-.50)*.89+(detail-.50)*.30;
    if(r(i*9+13)>clamp(density))continue;
    const trim=edge<.60||type===RELVA&&village&&Math.max(villagePathCoverage(xx+.25,zz),villagePathCoverage(xx-.25,zz),
      villagePathCoverage(xx,zz+.25),villagePathCoverage(xx,zz-.25))>.10;
    const height=(type===RELVA?.73:type===TUFOS?.92:.84)*(.75+r(i*9+15)*.55)*(trim?.67:1);
    const nearEdge=edge<.60?.78:1;
    pieces.push({type,x:xx,z:zz,height,width:nearEdge*(.86+r(i*9+16)*.52),angle:TAU*r(i*9+17),
      tint:Math.floor(r(i*9+18)*TINTS.length)});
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
      // Both sides of each thin blade receive the same sky-facing lighting.
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        #ifdef DOUBLE_SIDED
          normal *= faceDirection;
        #endif`);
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
    this.material.customProgramCacheKey=()=>'valley-grass-wind-v3';
    this.batches=[0,1,2].map((type)=>[false,true].map(far=>{
      const cap=far?1750:2550;
      const mesh=new T.InstancedMesh(buildGrassBlades(type,far),this.material,cap);
      mesh.name=`Grama · ${['relva baixa','tufos irregulares','capim da margem'][type]} · ${far?'distante':'próxima'}`;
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
