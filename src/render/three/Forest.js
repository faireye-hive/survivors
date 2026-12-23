import {districtReserved} from '../../world/VillageDistrict.js';
import * as T from 'three';
import {hash2} from '../../core/math.js';
import {villagePathCoverage} from './VillageScenery.js';
import {createWoodlandAssets,createForestBrush} from './assets/forest/BlenderWoodland.js';

// Concentrate detailed foliage around the player rather than raising the forest triangle budget.
const NEAR=20,NEAR_CAP=640,FAR_CAP=3100;
const ZERO=()=>0;
const f=Math.PI*2;
const tones=['#ffffff','#f6f0db','#ecf2dc','#eff6e8','#f2ead9'];
import {POTTERY_TREES} from '../../world/PotteryQuarter.js';
// Fixed trees frame courtyard, gates and forest edge without occupying paths.
export const VILLAGE_TREES=Object.freeze([
  ...POTTERY_TREES.map((p,i)=>({...p,species:i?3:2,width:.72,height:.77,angle:1.3+i})),
  {species:2,x:-10.3,z:1.96,width:.99,height:.91,angle:1.1},
  {species:3,x:-2.6,z:-5.73,width:.94,height:1.03,angle:4.4},
  {species:2,x:7.55,z:-5.95,width:.87,height:.92,angle:2.5},
  {species:3,x:-10,z:5.36,width:.75,height:.71,angle:3.6},
  {species:0,x:-12.45,z:-2.65,width:.98,height:1.04,angle:1.3},
  {species:1,x:-12.9,z:8.6,width:.89,height:1.0,angle:3.9},
  {species:2,x:-8.8,z:9.68,width:1.0,height:1.01,angle:4.9},
  {species:3,x:13.4,z:14.1,width:.88,height:.97,angle:.87},
  {species:2,x:19.4,z:5.7,width:1.13,height:.96,angle:4.83},
  {species:3,x:-14.2,z:-10.5,width:.79,height:.85,angle:.7},
  {species:2,x:-6.85,z:-8.38,width:.75,height:.87,angle:2.2},
  {species:0,x:-19.3,z:-16.65,width:.88,height:.88,angle:1.85},
  {species:1,x:-13.28,z:-20.3,width:.82,height:.82,angle:.3},
  {species:3,x:-7.1,z:-20.9,width:.71,height:.81,angle:3.2},
  {species:2,x:6.4,z:-22.4,width:.88,height:.92,angle:2.6},
  {species:3,x:-.4,z:-16.2,width:.80,height:.79,angle:.2},
  {species:1,x:-18.9,z:-22.5,width:.76,height:.83,angle:4.6},
  {species:1,x:-19.8,z:-11.8,width:.64,height:.73,angle:.67},
  {species:3,x:-15.8,z:-9.2,width:.71,height:.77,angle:2.7},
  {species:2,x:-7.1,z:-10.65,width:.72,height:.76,angle:1.8},
  {species:0,x:-.65,z:-9.4,width:.70,height:.70,angle:.9},
].map(Object.freeze));

export function treeAtTile(tx,tz,x,z,edge=false){
  const r=i=>hash2(tx*19+i*3,tz*29-i*7,791+i);
  const patch=hash2(Math.floor(tx/4),Math.floor(tz/4),431);
  const threshold=edge?.30+.19*patch:.42+.15*patch;
  if(r(2)<threshold)return null;
  const xx=x+(r(8)-.5)*1.31,zz=z+(r(9)-.5)*1.31;
  if(edge&&districtReserved(xx,zz,1.10))return null;
  if(edge&&VILLAGE_TREES.some(p=>Math.hypot(xx-p.x,zz-p.z)<2.0))return null;
  const mix=r(3)*.76+patch*.24;
  const species=mix<(edge?.29:.38)?0:mix<(edge?.53:.72)?1:mix<.81?2:3;
  return {species,x:xx,z:zz,width:.73+r(1)*.42,height:(edge?.68:.58)+r(4)*.47,angle:r(11)*f,tint:Math.floor(r(7)*tones.length)};
}
const color=new T.Color();
export class Forest {
  constructor(root){
    this.material=new T.MeshStandardMaterial({map:createForestBrush(),alphaTest:.42,vertexColors:true,roughness:.96,metalness:0,flatShading:false});
    this.detailed=createWoodlandAssets();
    this.batches=this.detailed.map(({id,geometry,coarse})=>{
      const level=(asset,n,shadow)=>{
        const mesh=new T.InstancedMesh(asset,this.material,n);
        mesh.name=`Bosque · ${id} · ${shadow?'próximo':'distante'}`;
        mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.count=0;
        mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.setColorAt(0,color.set('#ffffff'));root.add(mesh);
        return {mesh,max:n,cursor:0};
      };
      return {near:level(geometry,NEAR_CAP,true),far:level(coarse,FAR_CAP,false)};
    });
    this.pose=new T.Object3D();
  }
  begin(x,z,ground=ZERO){
    this.x=x;this.z=z;this.ground=ground;
    for(const {near,far} of this.batches)near.cursor=far.cursor=0;
  }
  add(p){
    const variants=this.batches[p.species];
    if(!variants)return;
    const d=Math.hypot(p.x-this.x,p.z-this.z);
    if(d>48)return; // beyond the playable camera's forest coverage and fog.
    const batch=d<=NEAR?variants.near:variants.far;
    if(batch.cursor>=batch.max)return;
    const o=this.pose;
    o.position.set(p.x,this.ground(p.x,p.z),p.z);
    o.scale.set(p.width,p.height,p.width);
    o.rotation.set(0,p.angle,0);o.updateMatrix();
    batch.mesh.setMatrixAt(batch.cursor,o.matrix);
    batch.mesh.setColorAt(batch.cursor,color.set(tones[p.tint??0]??tones[0]));
    batch.cursor++;
  }
  village(){
    for(const tree of VILLAGE_TREES)if(villagePathCoverage(tree.x,tree.z)<.15)this.add(tree);
  }
  finish(){
    for(const {near,far} of this.batches)for(const b of [near,far]){
      b.mesh.count=b.cursor;
      if(b.cursor){b.mesh.instanceMatrix.needsUpdate=true;b.mesh.instanceColor.needsUpdate=true;}
    }
  }
  destroy(){
    for(const {near,far} of this.batches)for(const {mesh} of [near,far]){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose();
    }
    this.material.map.dispose();this.material.dispose();
  }
}
