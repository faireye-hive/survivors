// A small procedural colour/relief atlas for the existing Blender paving.
// No additional geometry, lights, collision or frame-time work. Four staggered
// courses and four columns match the .60 x .48 m authored pavement grid.
import * as T from 'three';
const N=256, COLS=4, ROWS=4, W=.60, D=.48;
const palette=[[.56,.49,.37],[.64,.58,.44],[.50,.46,.38],[.72,.65,.52],[.48,.42,.34],[.31,.25,.16]];
const fract=x=>x-Math.floor(x),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7+19.2)*43758.5453);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=smooth(fract(x)),v=smooth(fract(y));
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
export function pavementAtlas(size=N){
 const bytes=new Uint8Array(size*size*4);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const vx=(i+.5)/size*COLS,vy=(j+.5)/size*ROWS,row=Math.floor(vy),ux=vx-(row%2)*.5,cell=Math.floor(ux);
  const u=fract(ux),v=fract(vy),variant=hash((cell+COLS)%COLS,row);
  // Rounded, irregular edge and fine pits, simulated by the colour atlas.
  const wave=(noise(u*11+variant*8,v*11+row*2)-.5)*.017;
  const dx=Math.min(u,1-u),dy=Math.min(v,1-v);
  const edge=Math.min(dx,dy)+wave;
  const bevel=smooth(clamp((edge-.003)/.055,0,1));
  const mottling=.84+noise(u*6+variant*17,v*5+row*7)*.11+noise(u*22+variant*22,v*19)*.045;
  const grain=(hash(i,j)-.5)*.045;
  const grainFine=noise(u*48+cell,v*38+row);
  // Broad light wear, tiny pores, darker mortar lip. The vertex colour
  // remains the colour of the individual stone; this texture is a multiplier.
  const lip=.57+.43*bevel, highlight=(1-bevel)*Math.max(0,1-edge/.07)*.05*(v>.5?1:0);
  let shade=clamp((mottling+grain+highlight-(grainFine>.83?.075:0))*lip,.40,1);
  const k=(j*size+i)*4;
  bytes[k]=Math.round(shade*255);bytes[k+1]=Math.round(shade*.995*255);bytes[k+2]=Math.round(shade*.98*255);bytes[k+3]=255;
 }
 return bytes;
}
export function isPavementMesh(mesh){
 const g=mesh?.geometry,c=g?.getAttribute('color'),p=g?.getAttribute('position');
 if(!c||!p||p.count<100||c.count!==p.count)return false;
 const counts=new Set();
 for(let i=0;i<c.count;i++){
  const k=palette.findIndex(v=>Math.abs(c.getX(i)-v[0])<.013&&Math.abs(c.getY(i)-v[1])<.013&&Math.abs(c.getZ(i)-v[2])<.013);
  if(k<0)return false;
  if(k<5)counts.add(k);
 }
 // The pavers contain several shades of limestone, never trees, walls,
 // furniture, water or single-colour paths. Ground trails alone are excluded.
 return counts.size>=3;
}
// Pure gravel chunks are exported separately from mixed limestone paving.
export function isGravelMesh(mesh){
 const g=mesh?.geometry,c=g?.getAttribute('color'),p=g?.getAttribute('position');
 if(!c||!p||p.count<70||c.count!==p.count)return false;
 for(let i=0;i<c.count;i++){
  if(Math.abs(c.getX(i)-palette[5][0])>=.013||Math.abs(c.getY(i)-palette[5][1])>=.013||Math.abs(c.getZ(i)-palette[5][2])>=.013)return false;
 }
 return true;
}
export function gravelAtlas(size=N){
 const bytes=new Uint8Array(size*size*4);
 // Tileable jittered grit: tiny light faces and dark pits, with a broad
 // compacted-earth variation. Pattern has no slab joints on dirt roads.
 const cells=34,wrap=n=>(n%cells+cells)%cells;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size*cells,v=y/size*cells,ix=Math.floor(u),iy=Math.floor(v);
  let d=9,tone=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const a=ix+i,b=iy+j,k=wrap(a),l=wrap(b);
   const dx=u-a-.19-.62*hash(k,l),dy=v-b-.19-.62*hash(k+55,l+81);
   const r=dx*dx+dy*dy;if(r<d){d=r;tone=hash(k+91,l+29);}
  }
  const grit=d<.075?(tone>.42?.18:-.16)*(1-d/.075):0;
  const broad=Math.sin(u*2*Math.PI/cells)*Math.sin(v*4*Math.PI/cells);
  const n=clamp(.81+.095*broad+grit+(hash(x,y)-.5)*.12,.48,1);
  const k=(y*size+x)*4;
  bytes[k]=Math.round(n*255);bytes[k+1]=Math.round(n*.98*255);bytes[k+2]=Math.round(n*.94*255);bytes[k+3]=255;
 }
 return bytes;
}
export function applyPavementUV(mesh){
 const p=mesh.geometry.getAttribute('position'),uv=new Float32Array(p.count*2),v=new T.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
  uv[i*2]=v.x/(W*COLS);uv[i*2+1]=-v.z/(D*ROWS);
 }
 mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}
export function createSantuarioStone(){
 const atlas=new T.DataTexture(pavementAtlas(),N,N,T.RGBAFormat);
 atlas.wrapS=atlas.wrapT=T.RepeatWrapping;atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;
 atlas.generateMipmaps=true;atlas.anisotropy=4;atlas.needsUpdate=true;
 const material=new T.MeshStandardMaterial({map:atlas,vertexColors:true,roughness:.96,metalness:0});
 const gravel=new T.DataTexture(gravelAtlas(),N,N,T.RGBAFormat);
 gravel.wrapS=gravel.wrapT=T.RepeatWrapping;gravel.magFilter=T.LinearFilter;gravel.minFilter=T.LinearMipmapLinearFilter;
 gravel.generateMipmaps=true;gravel.anisotropy=4;gravel.needsUpdate=true;
 const gravelMaterial=new T.MeshStandardMaterial({map:gravel,vertexColors:true,roughness:1,metalness:0});gravelMaterial.color.setScalar(1.16);
 return {material,gravelMaterial,appliesGravel:mesh=>{if(!isGravelMesh(mesh))return false;if(!mesh.geometry.getAttribute('uv'))applyPavementUV(mesh);return true;},applies:mesh=>{if(!isPavementMesh(mesh))return false;if(!mesh.geometry.getAttribute('uv'))applyPavementUV(mesh);return true;},
 dispose(){material.dispose();atlas.dispose();gravelMaterial.dispose();gravel.dispose();}};
}
