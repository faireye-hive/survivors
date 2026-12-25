import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {VOLCANO as V} from '../../world/Volcano.js';
import {NORTH_VOLCANO_NAME,NORTH_VOLCANO_EXIT,northVolcanoApproach,northVolcanoGround} from '../../world/NorthVolcano.js';
import {NORTH_VOLCANO_PASS} from '../../world/NorthVolcanoRoad.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {createVolcanoScenery} from './VolcanoScenery.js';

const color=new T.Color();
function batch(root,name,parts){
 const stock={box:new T.BoxGeometry(1,1,1),rock:new T.IcosahedronGeometry(1,0),beam:new T.CylinderGeometry(.5,.6,1,6)};
 const node=new T.Object3D(),geos=[];
 for(const p of parts){
  const source=stock[p[0]],g=source.index?source.toNonIndexed():source.clone();node.position.set(...p[2]);node.scale.set(...p[3]);node.rotation.set(...(p[4]??[0,0,0]));node.updateMatrix();g.applyMatrix4(node.matrix);
  color.set(p[1]);const c=new Float32Array(g.attributes.position.count*3);for(let i=0;i<c.length;i+=3)color.toArray(c,i);
  g.setAttribute('color',new T.BufferAttribute(c,3));geos.push(g);
 }
 const geometry=mergeGeometries(geos),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.96});
 geos.forEach(g=>g.dispose());Object.values(stock).forEach(g=>g.dispose());
 const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function pass(root,{x,z,yaw,ground,title,subtitle}){
 const g=new T.Group();g.name=title;g.position.set(x,ground(x,z),z);g.rotation.y=yaw;root.add(g);
 const parts=[];
 const rockColors=['#655c55','#77706a','#8a7762','#645552'];
 for(const side of [-1,1]){
  for(let i=0;i<5;i++)parts.push(['box',rockColors[i%4],[side*2.35,.26+i*.5,0],[1.18,.47,1.11],[0,(i%2-.5)*.07,0]]);
  parts.push(['box','#4a423c',[side*2.35,.14,0],[1.38,.28,1.26]]);
  parts.push(['box','#514b43',[side*2.35,2.8,0],[1.34,.28,1.26]]);
  parts.push(['rock','#8f5c44',[side*2.35,3.17,0],[.38,.4,.38]]);
 }
 // Three voussoirs per side form an overhead opening above human clearance.
 for(let i=0;i<7;i++){
  const angle=(.15+i/6*(Math.PI-.3)),r=2.35;
  parts.push(['box',rockColors[(i+1)%4],[r*Math.cos(angle),2.52+r*Math.sin(angle),0],[.97,.77,.94],[0,0,angle-Math.PI/2]]);
 }
 batch(g,title+' · basalto',parts);
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=220;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#302924';ctx.fillRect(0,0,768,220);ctx.strokeStyle='#d7b883';ctx.lineWidth=9;ctx.strokeRect(9,9,750,202);
  ctx.fillStyle='#ead8b4';ctx.textAlign='center';ctx.font='bold 59px Georgia';ctx.fillText(title,384,88,710);ctx.font='35px Georgia';ctx.fillText(subtitle,384,158,700);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  // A front face on either side of the arch: DoubleSide alone reverses lettering.
  for(const side of [-1,1]){
   const sign=new T.Mesh(new T.PlaneGeometry(2.7,.77),new T.MeshBasicMaterial({map}));
   sign.position.set(0,3.8,.54*side);sign.rotation.y=side<0?Math.PI:0;g.add(sign);
   sign.userData.ownMaterial=sign.userData.ownGeometry=true;
   if(side===1)sign.userData.ownTexture=true;
  }
 }
 return g;
}
export function buildNorthPass(room){
 const p=NORTH_VOLCANO_PASS;
 const arch=pass(room,{x:15.8,z:p.z,yaw:Math.PI/2,ground:cityGround,title:'Passo da Serra',subtitle:'E · Vulcão da Brasa'});
 // A flush stone threshold connects the last dirt metre to the arch opening.
 const slabs=[];
 for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
  const x=13.95+i*.61,z=p.z+j*1.01;
  slabs.push(['box',((i+j+1)%2===0?'#9d8b71':'#8a7b68'),[x,cityGround(x,z)+.035,z],[.59,.11,.98],[0,0,-.155]]);
 }
 batch(room,'Limiar da passagem',slabs);
 return arch;
}
function ground(root){
 // Thin apron beneath exactly the same stratified terrain mesh as the old
 // volcano. Rugged rim beyond the walkable boundary hides the edge.
 const N=96,rings=18,xyz=[],rgb=[],idx=[];
 for(let i=0;i<=rings;i++)for(let j=0;j<=N;j++){
  const r=67*i/rings,a=j/N*Math.PI*2,x=V.x+r*Math.cos(a),z=V.z+r*Math.sin(a),h=r>45?.93*(r-45)/6*(1+.48*Math.sin(a*5+.4)+.32*Math.cos(a*11)):-.06;
  xyz.push(x,h-.06,z);color.set('#837663').lerp(new T.Color('#594f49'),Math.min(.65,Math.max(0,(r-27)/30)));color.multiplyScalar(.92+.09*Math.sin(x*.37+z*.17)+.06*Math.cos(z*.8-x*.4));rgb.push(color.r,color.g,color.b);
  if(i&&j){let a=(i-1)*(N+1)+j-1,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1);}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geometry.setIndex(idx);geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));mesh.name='Encosta baixa de cinza';mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;root.add(mesh);
}
function approach(room){
 const xyz=[],colors=[],idx=[],cols=5;
 for(let i=0;i<=84;i++){
  const t=i/84;
  for(let j=0;j<cols;j++){
   const {x,z}=northVolcanoApproach(t,(j-2)*1.08);
   xyz.push(x,northVolcanoGround(x,z)+.035,z);
   color.set(j===0||j===4?'#806e58':'#c3a37b');color.multiplyScalar(.94+.055*Math.sin(i*.84+j));colors.push(color.r,color.g,color.b);
   if(i&&j){const k=(i-1)*cols+j-1;idx.push(k,k+cols,k+1,k+1,k+cols,k+cols+1);}
  }
 }
 const geometry=new T.BufferGeometry();geometry.setIndex(idx);geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));mesh.name='Estrada do passo';mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;room.add(mesh);
 // Marker cairns frame route without reducing its 4.3-metre centre.
 const parts=[];
 for(let t=.16;t<.86;t+=.25)for(let s of [-1,1]){
  const {x,z}=northVolcanoApproach(t,s*2.65);
  for(let j=0;j<3;j++)parts.push(['rock',['#61554b','#887361','#a0835e'][j],[x,northVolcanoGround(x,z)+.17+j*.24,z],[.43-.085*j,.21,.38-.055*j],[.1,t*8+j,0]]);
 }
 batch(room,'Marcos da estrada',parts);
 const e=NORTH_VOLCANO_EXIT;pass(room,{...e,yaw:e.yaw,ground:northVolcanoGround,title:'Novo Santuário',subtitle:'E · Voltar pelo passo'});
}
function rim(room){
 const p=[];
 for(let i=0;i<72;i++){
  const a=i/72*Math.PI*2,dist=49+2*Math.sin(i*2.7),x=V.x+dist*Math.cos(a),z=V.z+dist*Math.sin(a),h=2.5+4.5*(.5+.5*Math.sin(i*1.77));
  p.push(['rock',i%4===0?'#57505a':i%4===1?'#6a5b57':'#716359',[x,h*.40,z],[4.9,h,4.2],[.12,a,.2*Math.sin(i)]]);
 }
 batch(room,'Escarpas distantes do passo',p);
}
export function buildNorthVolcano(){
 const room=new T.Group(),scene=new T.Scene();scene.name=NORTH_VOLCANO_NAME;
 scene.background=new T.Color('#c9ae9f');scene.fog=new T.Fog('#c9ae9f',47,112);
 const hemi=new T.HemisphereLight('#f6dcc1','#6b514d',2.05),sun=new T.DirectionalLight('#ffe1ad',2.55),rimLight=new T.DirectionalLight('#b8c6e2',.55);
 sun.position.set(-110,40,-12);rimLight.position.set(-52,28,-65);scene.add(room,hemi,sun,rimLight);
 ground(room);approach(room);rim(room);
 const volcano=createVolcanoScenery();room.add(volcano.group);
 return {scene,room,cutaway:[],northVolcano:true,update:(time,reduced)=>volcano.update(time,reduced)};
}
