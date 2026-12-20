import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FARM_PADDOCK,FARM_ENTRY} from '../../world/Farmland.js';
import {villageElevation} from '../../world/VillageElevation.js';

export function createFarmlandScenery(){
  const root=new T.Group();
  root.name='Fazenda do Portão Sul';
  const base=new T.BoxGeometry(1,1,1).toNonIndexed(),parts=[];
  const node=new T.Object3D(),color=new T.Color();
  function box(x,z,y,w,d,h,c,angle=0,tilt=0){
    const geo=base.clone();
    node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.set(0,angle,tilt);
    node.updateMatrix();geo.applyMatrix4(node.matrix);
    const data=new Float32Array(geo.attributes.position.count*3);
    color.set(c);
    for(let i=0;i<data.length;i+=3)color.toArray(data,i);
    geo.setAttribute('color',new T.BufferAttribute(data,3));
    parts.push(geo);
  }
  const {left,right,bottom}=FARM_PADDOCK;
  const gx=FARM_ENTRY.x/50,inner=FARM_ENTRY.half/50;
  const west=left/50,east=right/50,south=bottom/50;
  function fence(x0,z0,x1,z1){
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.7);
    const angle=Math.atan2(z0-z1,x1-x0),wood=[0x846246,0x95734e,0x79634d];
    let prev=null;
    for(let i=0;i<=n;i++){
      const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n,y=villageElevation(x,z);
      box(x,z,y+.47,.146,.157,.97,wood[i%3],.07*(i%3-1));
      box(x,z,y+.962,.181,.186,.072,0xab8963,0,.06);
      if(prev){
        const [a,b,g]=prev,w=Math.hypot(x-a,z-b)+.04;
        for(const h of [.32,.69]){
          box((x+a)/2,(z+b)/2,(y+g)/2+h,w,.083,.108,wood[(i+1)%3],angle,Math.atan2(y-g,w));
        }
      }
      prev=[x,z,y];
    }
  }
  fence(west,7,west,south);fence(east,7,east,south);
  fence(west,south,gx-inner,south);fence(gx+inner,south,east,south);
  // Dark compacted trail between the two gates, following the terrain at each vertex.
  const verts=[],colors=[];
  for(let z=7.0;z<south;z+=.24){
    const nz=Math.min(z+.24,south),edge=v=>.94+.065*Math.sin(v*2.5)+.089*Math.cos(v*1.1);
    const points=[[gx-edge(z),z],[gx-edge(nz),nz],[gx+edge(nz),nz],[gx+edge(z),z]];
    for(const k of [0,1,2,0,2,3]){
      const [x,pz]=points[k];
      verts.push(x,villageElevation(x,pz)+.015,pz);
      color.set(0xa08256).multiplyScalar(.98+Math.sin(z*4+k*.31)*.029);
      colors.push(color.r,color.g,color.b);
    }
  }
  const path=new T.BufferGeometry();
  path.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  path.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  path.computeVertexNormals();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  material.userData.ownMaterial=true;
  for(const [geometry,shadow] of [[mergeGeometries(parts),true],[path,false]]){
    const mesh=new T.Mesh(geometry,material);
    mesh.userData.ownGeometry=true;mesh.castShadow=shadow;mesh.receiveShadow=true;
    root.add(mesh);
  }
  for(const g of parts)g.dispose();
  base.dispose();
  return root;
}
