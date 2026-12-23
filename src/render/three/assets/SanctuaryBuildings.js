import {Color} from 'three';
import data from './SanctuaryBuildings.mesh.js';

// Blender-authored millimetre coordinates, flat, per-face palette. Decode once
// per archetype. All town placements append directly to their existing batches.
const raw=encoded=>Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
function ints(encoded,signed) {
  const bytes=raw(encoded), values=signed?new Int16Array(bytes.length/2):new Uint16Array(bytes.length/2);
  // DataView makes the checked-in little-endian payload portable.
  const v=new DataView(bytes.buffer);
  for(let i=0;i<values.length;i++)values[i]=signed?v.getInt16(i*2,true):v.getUint16(i*2,true);
  return values;
}
const names=Object.keys(data.colors),base=names.map(n=>new Color('#'+data.colors[n]));
const models=new Map();
const dimensions={cottage:[3.16,2.41,2.0],academy:[5.0,3.05,2.71]};
export const architectureTriangles=Object.freeze(Object.fromEntries(Object.entries(data.models).map(([k,v])=>[k,v.triangles])));
function model(name){
  if(models.has(name))return models.get(name);
  const m=data.models[name],out={xyz:ints(m.points,true),ids:ints(m.faces,false),paint:raw(m.paint)};
  models.set(name,out);return out;
}
export function stampSanctuaryBuilding(parts,name,{x,z,y=0,w,d,h,turn=false,tiles,wall}){
  const [bw,bd,bh]=dimensions[name],sx=(w??bw)/bw*(turn?-1:1),sz=(d??bd)/bd*(turn?-1:1),sy=(h??bh)/bh;
  // Lot variants can stretch their roof silhouette, not people-sized openings.
  const heightOf=name==='cottage'?(v=>v+Math.max(0,v-2300)*(sy-1)):(v=>v*sy);
  const roof=tiles?.map(t=>new Color(t)), wallColor=wall?new Color(wall):null;
  const colors=names.map((slot,i)=>{
    if(roof&&/^roof[A-D]$/.test(slot))return base[i].clone().lerp(roof[(slot.charCodeAt(4)-65)%roof.length],.81);
    if(wallColor&&slot==='plaster')return base[i].clone().lerp(wallColor,.56);
    return base[i];
  });
  const {xyz,ids,paint}=model(name),glass=names.indexOf('glass');
  for(let t=0;t<paint.length;t++){
    const a=ids[t*3]*3,b=ids[t*3+1]*3,c=ids[t*3+2]*3;
    const ux=(xyz[b]-xyz[a])*sx,uy=heightOf(xyz[b+1])-heightOf(xyz[a+1]),uz=(xyz[b+2]-xyz[a+2])*sz;
    const vx=(xyz[c]-xyz[a])*sx,vy=heightOf(xyz[c+1])-heightOf(xyz[a+1]),vz=(xyz[c+2]-xyz[a+2])*sz;
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const n=Math.hypot(nx,ny,nz);if(!n)continue;nx/=n;ny/=n;nz/=n;
    const [positions,normals,colorsOut]=paint[t]===glass?parts.glow:parts.structure, col=colors[paint[t]];
    for(let k=0;k<3;k++){
      const j=ids[t*3+k]*3;
      positions.push(x+xyz[j]*sx*.001,y+heightOf(xyz[j+1])*.001,z+xyz[j+2]*sz*.001);
      normals.push(nx,ny,nz);colorsOut.push(col.r,col.g,col.b);
    }
  }
}
