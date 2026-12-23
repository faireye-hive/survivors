import {BufferGeometry,Color,Float32BufferAttribute} from 'three';
import {woodland,swatches} from './WoodlandData.js';

const inks=swatches.map(hex=>new Color('#'+hex));

/** Expand the baked Blender mesh only once per species/LOD, never per tree.
 * Corners are distinct for hard facets and per-face material colours; positions
 * in the pack are signed little-endian millimetres, followed by triangle/ink.
 */
function readMesh([pointCount,bytes],name){
  const raw=Uint8Array.from(atob(bytes),char=>char.charCodeAt(0));
  const view=new DataView(raw.buffer);
  const faceOffset=pointCount*6;
  const count=(raw.length-faceOffset)/7;
  const positions=new Float32Array(count*9),colors=new Float32Array(count*9);
  for(let i=0,p=0;i<count;i++){
    const offset=faceOffset+i*7;
    const ink=inks[raw[offset+6]];
    for(let j=0;j<3;j++){
      const v=view.getUint16(offset+2*j,true)*6;
      positions[p]=view.getInt16(v,true)*.001;colors[p++]=ink.r;
      positions[p]=view.getInt16(v+2,true)*.001;colors[p++]=ink.g;
      positions[p]=view.getInt16(v+4,true)*.001;colors[p++]=ink.b;
    }
  }
  const geometry=new BufferGeometry();
  geometry.name='Bosque do Vale · '+name;
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

export function createWoodlandAssets(){
  return woodland.map(([id,near,far])=>({id,geometry:readMesh(near,id),coarse:readMesh(far,id+' · longe')}));
}
