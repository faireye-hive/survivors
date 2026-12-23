import * as T from 'three';
import {fauna, palette} from './MeshData.js';

// Blender exports indexed, metre-scaled mesh data (not scene descriptions).
// A synchronous import also works on raw GitHub Pages without fetch/load races.
const colors = palette.map(hex => new T.Color('#' + hex));
let material;
function shader() {
  return material ??= new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: .65, metalness: .10, side: T.DoubleSide
  });
}
function bytes(b64) {return Uint8Array.from(atob(b64), char => char.charCodeAt(0));}
function words(b64, signed=true) {
  const raw=bytes(b64), view=new DataView(raw.buffer);
  const values = signed ? new Int16Array(raw.length/2) : new Uint16Array(raw.length/2);
  for(let i=0;i<values.length;i++) values[i]=signed?view.getInt16(i*2,true):view.getUint16(i*2,true);
  return values;
}
function surface(data, pivot=[0,0,0]) {
  const g=new T.BufferGeometry(), positions=Float32Array.from(words(data.p), (n,i)=>n/4096-pivot[i%3]);
  g.setAttribute('position', new T.BufferAttribute(positions,3));
  const pigments=bytes(data.c), rgb=new Float32Array(positions.length);
  pigments.forEach((color,i)=>colors[color].toArray(rgb,3*i));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setIndex(new T.BufferAttribute(words(data.i,false),1));
  g.computeVertexNormals();
  if(data.m) {
    g.morphTargetsRelative=true;
    g.morphAttributes.position=data.m.map((packed,k)=>{
      const entries=words(packed), deltas=new Float32Array(positions.length);
      for(let i=0;i<entries.length;i+=4){
        const v=entries[i]*3;
        for(let j=0;j<3;j++)deltas[v+j]=entries[i+1+j]/4096;
      }
      const attribute=new T.BufferAttribute(deltas,3);
      attribute.name=['stride','liftA','liftB'][k];return attribute;
    });
  }
  g.computeBoundingSphere();
  const mesh=new T.Mesh(g,shader());
  mesh.castShadow=mesh.receiveShadow=true;mesh.userData.ownGeometry=true;
  return mesh;
}

export function ruinSpider(root, model) {
  const body=surface(fauna.spider.body);
  model.add(body);root.userData.gait=body;
}
export function duskBat(root, model, {group}) {
  model.add(surface(fauna.bat.body));
  root.userData.wings=[-1,1].map(side=>{
    const pivot=[side*.106,1.026,.022],wing=group(model,pivot);
    wing.add(surface(fauna.bat[side<0?'left':'right'],pivot));
    return wing;
  });
}
export function animateFauna(root, actor, t, moving, reduced=false) {
  const isAsleep=actor.territory?.life?.activity==='sleeping';
  const phase=t*8.5+(actor.id||0)*.73;
  if(root.userData.gait){
    const weights=root.userData.gait.morphTargetInfluences;
    const pace=moving&&!reduced&&!isAsleep?1:0;
    weights[0]=pace*Math.sin(phase);
    weights[1]=pace*Math.max(0,Math.cos(phase));
    weights[2]=pace*Math.max(0,-Math.cos(phase));
  } else if(root.userData.wings) {
    const beat=isAsleep?0:Math.sin(t*14+(actor.id||0)*.73)*(reduced?.09:.6);
    for(let i=0;i<2;i++){
      const side=i?1:-1,wing=root.userData.wings[i];
      wing.rotation.z=side*(isAsleep?-.94:beat);
      wing.rotation.y=side*(isAsleep?.65:.08+.07*Math.cos(t*14+(actor.id||0)*.73)*(reduced?0:1));
    }
  }
}
export function disposeFaunaMaterial(){material?.dispose();material=undefined;}
