// A stone compass rose laid flush with the existing limestone crossing. All
// faces are shaded static geometry, not additional collision or an overlay UI.
import * as T from 'three';
import {cityGround} from '../../world/SantuarioCity.js';

export const CITY_MOSAIC=Object.freeze({x:0,z:0,radius:2.27});
const tau=Math.PI*2;
const hues={dark:'#665e50',slate:'#657a7c',slateLight:'#91a2a1',sand:'#c7ae83',gold:'#b89b66',cream:'#e3d2ac',earth:'#927858'};

export function buildCityCompassMosaic(room) {
 const {x,z}=CITY_MOSAIC,vertices=[],colors=[],color=new T.Color();
 const p=(r,a)=>[x+r*Math.sin(a),z-r*Math.cos(a)];
 const polygon=(points,hex,variation=0)=>{
  color.set(hex);color.multiplyScalar(1+variation);
  // Each triangle faces +Y; auto-correct winding for mirrored compass points.
  for(let i=1;i<points.length-1;i++){
   const a=points[0],b=points[i],c=points[i+1],cross=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
   for(const [px,pz] of cross>=0?[a,b,c]:[a,c,b]){
    vertices.push(px,cityGround(px,pz)+.062,pz);colors.push(color.r,color.g,color.b);
   }
  }
 };
 function ring(inner,outer,n,hexA,hexB,phase=0){
  for(let i=0;i<n;i++){
   const a=tau*i/n+phase+.005,b=tau*(i+1)/n+phase-.005;
   polygon([p(inner,a),p(outer,a),p(outer,b),p(inner,b)],i%2?hexA:hexB,Math.sin(i*1.93)*.035);
  }
 }
 // Broken courses read as individually cut inlay stones; the existing paving
 // remains the negative space between the inset pieces.
 ring(2.12,2.27,32,hues.dark,hues.earth);
 ring(2.07,2.121,32,hues.cream,hues.gold,.03);
 ring(1.89,2.045,32,hues.sand,hues.cream);
 ring(.39,.46,16,hues.dark,hues.earth);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,cardinal=i%2===0,r=cardinal?1.86:1.32,w=cardinal?.19:.14;
  // Split the tapered points into two asymmetrical colours as on engraved maps.
  const inner=p(.32,a),left=p(.77,a-w),right=p(.77,a+w),tip=p(r,a);
  polygon([inner,left,tip],cardinal?hues.slate:hues.gold);
  polygon([inner,tip,right],cardinal?hues.slateLight:hues.cream);
 }
 for(let i=0;i<8;i++){
  const a=i*tau/8,b=(i+1)*tau/8;
  polygon([[x,z],p(.36,a+.012),p(.36,b-.012)],i%2?hues.gold:hues.cream);
 }
 // Small cardinal ticks, leaving the walking surface completely flat.
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2;polygon([p(1.99,a-.036),p(2.09,a-.036),p(2.09,a+.036),p(1.99,a+.036)],hues.slate);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new T.Mesh(g,material);mesh.name='Praça · Rosa dos Ventos em pedra';mesh.castShadow=false;mesh.receiveShadow=true;room.add(mesh);
 return {mesh,dispose(){mesh.removeFromParent();g.dispose();material.dispose();}};
}
