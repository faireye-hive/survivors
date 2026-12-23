import * as T from 'three';
import kit from './GatewalkKit.js';
import {GATEWALK_ROWS,GATEWALK_FURNITURE,NORTH_GALLERY} from '../../../../world/Gatewalk.js';
import {villageElevation} from '../../../../world/VillageElevation.js';

const floorLift=.028,unit=4.8;
const swatches=kit.swatches.map(s=>new T.Color(s)),models=new Map();
function decode(id){
  if(models.has(id))return models.get(id);
  const [p,f]=kit.kit[id].map(s=>new DataView(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer));
  const pieces=[];
  for(let k=0;k<f.byteLength;k+=7){
    const xyz=[];for(let v=0;v<3;v++){
      const i=f.getUint16(k+v*2,true)*6;
      xyz.push(p.getInt16(i,true)*.001,p.getInt16(i+2,true)*.001,p.getInt16(i+4,true)*.001);
    }
    pieces.push([xyz,swatches[f.getUint8(k+6)]]);
  }
  models.set(id,pieces);return pieces;
}
const n=new T.Vector3(),edge=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
function triangle(dst,A,B,C,tint){
  n.subVectors(B,A).cross(edge.subVectors(C,A)).normalize();
  for(const v of [A,B,C]){
    dst[0].push(v.x,v.y,v.z);dst[1].push(n.x,n.y,n.z);dst[2].push(tint.r,tint.g,tint.b);
  }
}
function stamp(dst,id,x,z,yaw){
  const cs=Math.cos(yaw),sn=Math.sin(yaw),y=villageElevation(x,z);
  for(const [v,color]of decode(id)){
    for(let i=0;i<3;i++){const j=i*3;
      [a,b,c][i].set(x+v[j]*cs+v[j+2]*sn,y+v[j+1],z-v[j]*sn+v[j+2]*cs);}
    triangle(dst,a,b,c,color);
  }
}
function seal(dst){
  // Flat masonry inlays (no collision or new material); north tip points at the gate.
  const x=-10.42,z=-15.60,R=1.05,olive=new T.Color('#8b795d'),honey=new T.Color('#b7a17c'),pale=new T.Color('#c8baa0');
  const pt=(r,t)=>{const u=x+r*Math.sin(t),v=z-r*Math.cos(t);return new T.Vector3(u,villageElevation(u,v)+floorLift+.006,v);};
  for(let i=0;i<32;i++){
    const s=(i+.10)*Math.PI/16,e=(i+.90)*Math.PI/16;
    const p=pt(R,s),q=pt(R,e),r=pt(R-.042,e),t=pt(R-.042,s);
    triangle(dst,p,t,r,olive);triangle(dst,p,r,q,olive);
  }
  for(let i=0;i<8;i++){
    const t=i*Math.PI*.25,w=i%2?.12:.17,r=i%2?.46:.90;
    triangle(dst,pt(0,0),pt(r,t),pt(w,t-.70),i===0?pale:honey);
    triangle(dst,pt(0,0),pt(w,t+.70),pt(r,t),olive);
  }
}
// The original district keeps its independent budget. This derives each addition
// from actual baked faces, not from vertices shared by an indexed floor.
export function gatewalkDecorationTriangles(){
  return 80 + decode('galeria').length + GATEWALK_FURNITURE.reduce((n,p)=>n+decode(p.kind).length,0);
}
export const stampGatewalkGarden=(layer,x,z,yaw=0)=>stamp(layer,'jardim',x,z,yaw);
export function addGatewalkDetails(parts){
  for(const p of GATEWALK_FURNITURE)stamp(parts.structure,p.kind,p.x,p.z,p.turn);
  stamp(parts.structure,'galeria',NORTH_GALLERY.x,NORTH_GALLERY.z,NORTH_GALLERY.turn);
  seal(parts.ground);
}
function setupTextures(material){
  if(typeof document==='undefined')return;
  // TextureLoader is asynchronous: keep the solid fallback visible even when
  // one download fails. Both maps are shared by the whole avenue and disposed
  // even if a slow response arrives after leaving the renderer.
  const loader=new T.TextureLoader(),owned=[];
  let disposed=false;
  material.addEventListener('dispose',()=>{disposed=true;for(const t of owned)t.dispose();});
  const assign=(href,key)=>{
    loader.load(href,map=>{
      if(disposed){map.dispose();return;}
      map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=2;
      if(key==='map'){map.colorSpace=T.SRGBColorSpace;material.color.set('#ffffff');}
      material[key]=map;owned.push(map);material.needsUpdate=true;
    },undefined,()=>{}); // Original untextured walkway remains playable.
  };
  assign(new URL('./calcario.webp',import.meta.url).href,'map');
  assign(new URL('./relevo.webp',import.meta.url).href,'normalMap');
}
export function createGatewalkSurface(){
  const pos=[],uv=[],col=[],indices=[];
  const across=[0,.032,.085,.235,.38,.50,.62,.765,.915,.968,1],columns=across.length;
  function row(z,l,r){
    for(const t of across){
      const x=l+t*(r-l);pos.push(x,villageElevation(x,z)+floorLift,z);
      // Cooler strip adjacent to the setts, warm pale carriageway, subtle edge.
      const tone=(t===0||t===1)?.79:(t<.04||t>.96)?.96:1.0;
      col.push(tone,tone*(t===0||t===1?1.025:1),tone);
      uv.push((x+13)/unit,(-z-7)/unit);
    }
  }
  for(let k=1;k<GATEWALK_ROWS.length;k++){
    const [az,al,ar]=GATEWALK_ROWS[k-1],[bz,bl,br]=GATEWALK_ROWS[k],rows=Math.ceil((bz-az)/.62);
    for(let j=k===1?0:1;j<=rows;j++){const s=j/rows;row(az+(bz-az)*s,al+(bl-al)*s,ar+(br-ar)*s);}
  }
  for(let i=0;i<pos.length/3-columns;i++)if(i%columns<columns-1)indices.push(i,i+columns,i+1,i+1,i+columns,i+columns+1);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({color:'#b3a591',vertexColors:true,roughness:.95,normalScale:new T.Vector2(.57,.57)});
  setupTextures(mat);const mesh=new T.Mesh(geo,mat);
  mesh.name='Alameda do Portão Norte · calcário';mesh.receiveShadow=true;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;return mesh;
}
