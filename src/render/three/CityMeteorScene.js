import * as T from 'three';
import {cityMeteorDistance,cityMeteorDelta,cityMeteorReserve,CITY_METEOR} from '../../world/CityMeteor.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {group,part,compileModel} from './Models.js';
import {createMeteorCore} from './assets/MeteorCrater.js';
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const fract=x=>x-Math.floor(x);
const hash=n=>fract(Math.sin(n*73.169+19.41)*43758.5453);
const ash=new T.Color('#54474a'),cinder=new T.Color('#745348'),rim=new T.Color('#907649'),dust=new T.Color();
// City.glb contains the original 1m terrain triangulation in static_0000..0167.
// Adapt only overlapping geometry; original cached GLTF remains immutable.
// The following static groups are baked grass/stones, not the terrain or buildings.
export function cityMeteorGeometry(source){
 const tag=source.name.match(/^static_(\d{4})$/),num=tag?Number(tag[1]):-1;
 const terrain=num>=0&&num<=167,cover=num>=294&&num<=383;
 if(!terrain&&!cover)return null;
 const g=source.geometry,p=g.getAttribute('position'),c=g.getAttribute('color');
 if(!p)return null;
 if(!g.boundingBox)g.computeBoundingBox();
 const b=g.boundingBox.clone().applyMatrix4(source.matrixWorld),cx=CITY_METEOR.x,cz=CITY_METEOR.z;
 if(!cityMeteorReserve(clampTo(cx,b.min.x,b.max.x),clampTo(cz,b.min.z,b.max.z),1))return null;
 const v=new T.Vector3();
 if(cover){
  const ids=[],ix=g.index,count=ix?.count??p.count;
  for(let i=0;i<count;i+=3){
   const tri=[0,1,2].map(j=>ix?ix.getX(i+j):i+j);
   if(tri.some(j=>{v.fromBufferAttribute(p,j).applyMatrix4(source.matrixWorld);return cityMeteorReserve(v.x,v.z,.35);}))continue;
   ids.push(...tri);
  }
  if(ids.length===count)return null;
  const copy=g.clone();copy.setIndex(ids);return copy;
 }
 const inv=source.matrixWorld.clone().invert(),copy=g.clone(),xyz=new Float32Array(p.count*3),rgba=c?new Float32Array(p.count*c.itemSize):null;
 const normal=g.getAttribute('normal'),normals=normal?new Float32Array(p.count*3):null;
 let changed=false;
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(source.matrixWorld);
  const x=Math.round(v.x),z=Math.round(v.z),r=cityMeteorDistance(x,z),delta=cityMeteorDelta(x,z);
  if(r<CITY_METEOR.outer){changed=true;v.y+=delta;}
  v.applyMatrix4(inv).toArray(xyz,i*3);
  if(c){
   dust.setRGB(c.getX(i),c.getY(i),c.getZ(i));
   if(r<CITY_METEOR.outer){
    const t=r/CITY_METEOR.outer,a=Math.atan2(z-cz,x-cx),band=.5+.5*Math.sin(28*t+Math.sin(a*12)*2);
    const shade=ash.clone().lerp(cinder,band*.52).lerp(rim,smooth((t-.55)/.33)*.70);
    dust.lerp(shade,1-smooth((t-.88)/.12));
   }
   dust.toArray(rgba,i*c.itemSize);if(c.itemSize===4)rgba[i*c.itemSize+3]=c.getW(i);
  }
  if(normals){
   v.fromBufferAttribute(normal,i);
   if(r<CITY_METEOR.outer){
    const h=cityGround(x,z),dx=(cityGround(x+.5,z)-cityGround(x-.5,z)),dz=(cityGround(x,z+.5)-cityGround(x,z-.5));
    if(Number.isFinite(h))v.set(-dx,1,-dz).normalize();
   }
   v.toArray(normals,i*3);
  }
 }
 if(!changed){copy.dispose();return null;}
 copy.setAttribute('position',new T.BufferAttribute(xyz,3));
 if(rgba)copy.setAttribute('color',new T.BufferAttribute(rgba,c.itemSize));
 if(normals)copy.setAttribute('normal',new T.BufferAttribute(normals,3));else copy.computeVertexNormals();
 copy.computeBoundingBox();copy.computeBoundingSphere();return copy;
}
function clampTo(n,min,max){return Math.min(max,Math.max(min,n));}
// All scenery is low, walkable fragments. There is deliberately no invisible
// wall around the bowl. The real glowing core is the interaction/auto-fall point.
export function createCityMeteorLandmark(site){
 const root=group(),g=group(root),origin=cityGround(site.mx,site.mz)-.05,c=Math.cos(site.yaw),s=Math.sin(site.yaw),pigments=['#443d48','#5c4650','#695044','#796653'];
 const loc=(x,z)=>[x*c-z*s,cityGround(site.mx+x,site.mz+z)-origin,x*s+z*c];
 for(let i=0;i<81;i++){
  const a=hash(i+2)*Math.PI*2,r=2.3+6.5*Math.sqrt(hash(i+191)),dx=Math.cos(a)*r,dz=Math.sin(a)*r;
  if(dx>0&&Math.abs(dz)<1.85)continue;
  const [lx,y,lz]=loc(dx,dz),h=.05+.27*Math.pow(hash(i+91),2),w=.16+hash(i+17)*.26;
  const rock=part(g,'shard',pigments[i%4],[lx,y+h*.12,lz],[w,h,w*.7]);
  rock.rotation.set(.15,a,.22);
 }
 for(let i=0;i<22;i++){
  const a=2.2+i*.16,r=5.75+hash(i+31)*1.7,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
  const [lx,y,lz]=loc(dx,dz),h=.18+hash(i+63)*.23;
  const shard=part(g,'crystal',i%3?'#976dba':'#a5d9ed',[lx,y+h*.5,lz],[.12,h,.13],true);
  shard.rotation.set(.38*Math.sin(a),a,.4*Math.cos(a));
 }
 compileModel(g);
 const core=createMeteorCore(0,.05,0);root.add(core);
 root.userData.update=core.userData.update;
 return root;
}
