import * as T from 'three';
import {herbarium} from './herbarium.js';

// The studio's plants are local-space, rooted at y=0, with a real fold and
// artist-painted leaf ridge. Expand corners only for the six persistent batches.
export function buildGrassBlades(type,far=false){
  const [points,triangles,encoded]=herbarium[type][Number(far)];
  const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const data=new DataView(raw.buffer),positions=new Float32Array(triangles*9),colors=new Float32Array(triangles*9);
  const pigment=new T.Color();
  for(let i=0;i<triangles*3;i++){
    const off=raw[points*9+i]*9,k=i*3;
    positions[k]=data.getInt16(off,true)/1000;
    positions[k+1]=data.getInt16(off+2,true)/1000;
    positions[k+2]=data.getInt16(off+4,true)/1000;
    pigment.setRGB(raw[off+6]/255,raw[off+7]/255,raw[off+8]/255,T.SRGBColorSpace);
    colors[k]=pigment.r;colors[k+1]=pigment.g;colors[k+2]=pigment.b;
  }
  const g=new T.BufferGeometry();
  g.name=['Relva rasteira','Festuca em leque','Junco de espiga dupla'][type]+' · Blender '+(far?'longe':'perto');
  g.setAttribute('position',new T.BufferAttribute(positions,3));
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  g.computeVertexNormals();
  const norm=g.getAttribute('normal');
  for(let i=0;i<norm.count;i++){
    // Keep the modeled ridge but soften backlighting of paper-thin leaves.
    const x=norm.getX(i)*.43,y=.67+.33*Math.abs(norm.getY(i)),z=norm.getZ(i)*.43;
    const l=Math.hypot(x,y,z);norm.setXYZ(i,x/l,y/l,z/l);
  }
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}

let fieldUniform;
// One fetch and one sampler shared by both ground layers. If the print can't
// be loaded the neutral texel preserves the original palette and roads.
export function groundPlateUniform(){
  if(fieldUniform)return fieldUniform;
  const fallback=new T.DataTexture(new Uint8Array([128,128,0,255]),1,1,T.RGBAFormat);
  fallback.needsUpdate=true;fieldUniform={value:fallback};
  if(typeof document!=='undefined'){
    new T.TextureLoader().load(new URL('./ground-plates.png',import.meta.url).href,map=>{
      map.colorSpace=T.NoColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
      map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
      map.anisotropy=2;map.needsUpdate=true;fieldUniform.value=map;fallback.dispose();
    },undefined,()=>{ /* Network/asset failure is non-fatal. */ });
  }
  return fieldUniform;
}
