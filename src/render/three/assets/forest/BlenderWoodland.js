import {BufferGeometry,Color,Float32BufferAttribute,DataTexture,RGBAFormat,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {woodland,swatches,leafAtlas} from './WoodlandData.js';

const inks=swatches.map(hex=>new Color('#'+hex));

/** Expand the baked Blender mesh only once per species/LOD, never per tree.
 * Corners are distinct for hard facets and per-face material colours; positions
 * in the pack are signed little-endian millimetres and editable Blender vertex
 * normals. The high bit of the face swatch requests smooth (canopy) shading.
 */
function readMesh([pointCount,count,bytes],name){
  const raw=Uint8Array.from(atob(bytes),char=>char.charCodeAt(0));
  const view=new DataView(raw.buffer);
  const faceOffset=pointCount*9;
  let uvOffset=faceOffset+count*7;
  const uvs=new Float32Array(count*6);
  const positions=new Float32Array(count*9),colors=new Float32Array(count*9);
  for(let i=0,p=0;i<count;i++){
    const offset=faceOffset+i*7;
    const flags=raw[offset+6],ink=inks[flags&63];
    for(let j=0;j<3;j++){
      const v=view.getUint16(offset+2*j,true)*9;
      const uv=(i*3+j)*2;
      uvs[uv]=flags&64?raw[uvOffset++]/255:.05;uvs[uv+1]=flags&64?raw[uvOffset++]/255:.05;
      positions[p]=view.getInt16(v,true)*.001;colors[p++]=ink.r;
      positions[p]=view.getInt16(v+2,true)*.001;colors[p++]=ink.g;
      positions[p]=view.getInt16(v+4,true)*.001;colors[p++]=ink.b;
    }
  }
  const geometry=new BufferGeometry();
  geometry.name='Bosque do Vale · '+name;
  geometry.setAttribute('uv',new Float32BufferAttribute(uvs,2));
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  for(let i=0;i<count;i++){
    const off=faceOffset+i*7;
    if(!(raw[off+6]&128))continue;
    for(let j=0;j<3;j++){
      const v=view.getUint16(off+2*j,true)*9+6;
      const x=view.getInt8(v),y=view.getInt8(v+1),z=view.getInt8(v+2);
      const length=Math.hypot(x,y,z);
      if(length)normals.setXYZ(i*3+j,x/length,y/length,z/length);
    }
  }
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

export function createWoodlandAssets(){
  return woodland.map(([id,near,far])=>({id,geometry:readMesh(near,id),coarse:readMesh(far,id+' · longe')}));
}


// Shared opaque-cutout brush; no per-instance texture or alpha sorting.
export function createForestBrush(){
  const [size,encoded]=leafAtlas,data=new Uint8Array(size*size*4);
  const runs=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  let o=0;
  for(let i=0;i<runs.length;i+=2){
    const n=runs[i],k=runs[i+1],tone=Math.round(255*(k ? .43+.57*k/15 : .70));
    for(let j=0;j<n;j++){
      data[o++]=tone;data[o++]=tone;data[o++]=tone;data[o++]=k?255:0;
    }
  }
  const texture=new DataTexture(data,size,size,RGBAFormat);
  texture.name='Pincel de folhas do vale';
  texture.magFilter=LinearFilter;texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return texture;
}
