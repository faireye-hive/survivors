import * as T from 'three';
import palette from './Palette.js';
const pigments=palette.map(p=>new T.Color(p));
function bytes(value){
  const text=atob(value),buf=new Uint8Array(text.length);
  for(let i=0;i<text.length;i++)buf[i]=text.charCodeAt(i);
  return new DataView(buf.buffer);
}
// A baked pigment per triangle: three reusable materials would still split
// the scene by pigment. Expanding once on room creation gives one draw/batch.
export function basaltBatch(name,packed){
  const vertices=bytes(packed[0]),faces=bytes(packed[1]);
  const count=faces.byteLength/7,positions=new Float32Array(count*9),colors=new Float32Array(count*9);
  for(let n=0;n<count;n++){
    const f=n*7,tint=pigments[faces.getUint8(f+6)];
    for(let j=0;j<3;j++){
      const v=faces.getUint16(f+j*2,true)*6,i=n*9+j*3;
      for(let k=0;k<3;k++)positions[i+k]=vertices.getInt16(v+k*2,true)*.01;
      tint.toArray(colors,i);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.94,metalness:.035,side:T.DoubleSide}));
  mesh.name=name;mesh.receiveShadow=true;
  mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;
  return mesh;
}
