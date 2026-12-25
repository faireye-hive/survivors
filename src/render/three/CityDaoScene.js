import * as T from 'three';
import {CITY_DAO} from '../../world/CityDaoSite.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {createDaoRuins} from './assets/DaoRuins.js';
import {buildDaoAtmosphere} from './CityDaoAtmosphere.js';

// A small raised earthen terrace, grounded continuously into the existing
// landscape. Geometry and walks sample the same height function.
export function buildCityDao(room){
 const root=new T.Group();root.name='Pico Sem Nome · terraço de inscrições';room.add(root);
 const step=.25,nx=75,nz=65,positions=[],colors=[],indices=[];
 const earth=new T.Color('#a39b7e'),edge=new T.Color('#87935d'),color=new T.Color();
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const dx=-9.25+i*step,dz=-9.5+j*step,x=CITY_DAO.x+dx,z=CITY_DAO.z+dz;
  positions.push(x,cityGround(x,z)+.012,z);
  const t=Math.max(0,Math.min(1,Math.max(Math.abs(dx)-7.1,-7.45-dz,dz-4.2,0)/1.9));
  color.copy(earth).lerp(edge,t);
  const noise=.95+.05*Math.sin(i*1.71+j*.73);
  colors.push(color.r*noise,color.g*noise,color.b*noise,1-t*t);
 }
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
  const a=j*nx+i,b=a+1,c=a+nx,d=c+1;indices.push(a,c,b,b,c,d);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));geometry.setIndex(indices);geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const ground=new T.Mesh(geometry,material);ground.receiveShadow=true;ground.renderOrder=1;root.add(ground);
 const model=createDaoRuins({weathered:true});model.position.set(CITY_DAO.x,CITY_DAO.level+.02,CITY_DAO.z);root.add(model);
 model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 const atmosphere=buildDaoAtmosphere();root.add(atmosphere);
 return {root,update:wallet=>model.userData.rain?.(wallet?.rainArchive),dispose(){
  root.removeFromParent();geometry.dispose();material.dispose();atmosphere.geometry.dispose();atmosphere.material.dispose();
  model.traverse(o=>{if(!o.isMesh)return;if(o.userData.ownGeometry)o.geometry.dispose();if(o.userData.ownMaterial){if(o.userData.ownTexture)o.material.map?.dispose();o.material.dispose();}});
 }};
}
