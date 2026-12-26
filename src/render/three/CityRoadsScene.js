import {buildNorthRoadFinish} from './CityNorthRoadFinishScene.js';
import {EAST_ROAD_SIGNS,EAST_ROAD_TONES} from '../../world/CityEastRoads.js';
// Continuous exterior road ribbons, following the *runtime* terrain height
// at sub-metre intervals. No collision, frame callbacks or added lights.
import * as T from 'three';
import {CITY_ROAD_LINES,cityRoadWidth,cityRoadDistance} from '../../world/CityRoads.js';
import {CITY_FIELDS,CITY_BOUNDS,cityGround,cityWalkHeight} from '../../world/SantuarioCity.js';

const fract=n=>n-Math.floor(n),hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7+53)*43758.5453);
const fractal=(x,y)=>hash(x,y)*.16+hash(x>>2,y>>2)*.14+hash(x>>4,y>>4)*.10;
function dirtTexture(){
 const n=128,data=new Uint8Array(n*n*4);
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){
  const cellX=Math.floor(x/5),cellZ=Math.floor(z/5),u=x/5-cellX,v=z/5-cellZ,
   sx=.13+hash(cellX,cellZ)*.72,sz=.13+hash(cellZ+30,cellX)*.72,d=Math.hypot(u-sx,v-sz),
   grit=d<.15?(hash(cellX+85,cellZ)>.4?.15:-.18)*(1-d/.15):0,
   value=Math.min(1,.59+fractal(x,z)+grit),k=(z*n+x)*4;
  data[k]=value*255;data[k+1]=value*249;data[k+2]=value*240;data[k+3]=255;
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
const profiles={main:['#8c744e','#bc9b69','#b28d59','#99784a','#bfa16f','#99784a','#b28d59','#bc9b69','#8c744e'],
 branch:['#8a774f','#bca16c','#b89766','#aa8754','#bda16d','#aa8754','#b89766','#bca16c','#8a774f']};
// Feather outer edge on both sides, lighter compressed center, darker wheel
// grooves on the main routes. Vertex alpha fades shoulders and branch ends.
const regionalProfiles={
 west:['#887453','#b6a176','#aa936c','#917e5d','#ad9a70','#917e5d','#aa936c','#b6a176','#887453'],
 north:['#8e8167','#c1ab86','#ab9571','#8e775c','#b9a07b','#8e775c','#ab9571','#c1ab86','#8e8167'],
 east:['#8a8872','#c6b99c','#b5ab8d','#9a8f73','#c2b497','#9a8f73','#b5ab8d','#c6b99c','#8a8872'],
 south:['#89734b','#c5a675','#b99a6c','#987848','#c3a575','#987848','#b99a6c','#c5a675','#89734b']
};
export function roadFinishTheme(r){
 const [x,z]=r.knots.at(-1);return r.theme&&regionalProfiles[r.theme]?r.theme:x<-45?'west':x>50?'east':z< -40?'north':z>40?'south':null;
}
export function cityRoadGeometry(r){
 const verts=[],colors=[],uv=[],indices=[],cols=9,offsets=[-1,-.88,-.68,-.42,0,.42,.68,.88,1],
  tint=(EAST_ROAD_TONES[r.id]??regionalProfiles[roadFinishTheme(r)]??profiles[r.kind]).map(c=>new T.Color(c));
 const points=r.points;
 for(let i=0;i<points.length;i++){
  const [x,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,
   nx=-(b[1]-a[1])/d,nz=(b[0]-a[0])/d,half=cityRoadWidth(r,x,z)/2,
   start=Math.hypot(x-points[0][0],z-points[0][1]),end=Math.hypot(x-points.at(-1)[0],z-points.at(-1)[1]),
   cap=Math.min(1,start/(r.kind==='main'?.35:.72),end/(r.kind==='main'?.35:.72));
  for(let j=0;j<cols;j++){
   const o=offsets[j],w=o*half*(1-.022*Math.sin(i*.71+j*1.3)),xx=x+nx*w,zz=z+nz*w;
   verts.push(xx,cityGround(xx,zz)+.085+(r.kind==='main'?.013:0),zz);
   uv.push(xx/2.4,zz/2.4);const c=tint[j],shade=.92+.08*hash(i,j);
   colors.push(c.r*shade,c.g*shade,c.b*shade,(j===0||j===cols-1?0:j===1||j===cols-2?.78:1)*cap);
   if(i&&j){const a=(i-1)*cols+j-1,b=a+1,c=a+cols,d=c+1;indices.push(a,b,c,b,d,c);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
const labels=[
 ...EAST_ROAD_SIGNS,
 {id:'caminho-cais-rio',text:['CAIS DO RIO','↑ Mar das Três Marés'],p:[55.6,-7.8],yaw:0},
 {id:'trilha-carvoeiros',text:['CARVOEIROS','mirante · mina'],p:[-99.5,-4],yaw:.35},
 {id:'acesso-mirante-carvoeiro',text:['MIRANTE','abrigo antigo'],p:[-90.0,-39.5],yaw:.35},
 {id:'rota-pomar-sul',text:['SINO PERDIDO','circuito rural'],p:[33.5,81.5],yaw:Math.PI/2},
 {id:'acesso-pomar-sinos',text:['POMAR DOS SINOS','ramal do pomar'],p:[48.5,77.5],yaw:Math.PI/2},
 {id:'pedreira',text:['PEDREIRA','↖ trilha da serra'],p:[-59,-3],yaw:0},
 {id:'bosque',text:['BOSQUE','↓ fibras e lenha'],p:[-57,5.4],yaw:Math.PI},
 {id:'vigia',text:['VIGIA','↑ marco antigo'],p:[3,-46],yaw:0},
 {id:'pico-sem-nome',text:['PICO SEM NOME','← inscrições antigas'],p:[-3.4,-50.2],yaw:0},
 {id:'serra-brasa',text:['SERRA DE BRASA','↗ caminho do vulcão'],p:[2,-89],yaw:0},
 {id:'serra',text:['ASTROLÁBIO','↗ trilha da serra'],p:[3,-59],yaw:0},
 {id:'travessia',text:['TRAVESSIA','↑ caminho do leste'],p:[85,3.5],yaw:Math.PI/2},
 {id:'farol',text:['FAROL','↖ trilha setentrional'],p:[98,-4.5],yaw:Math.PI/2},
 {id:'horta',text:['HORTAS','↓ talhões do sul'],p:[4.2,43.5],yaw:Math.PI},
 {id:'campos',text:['TALHÕES','← poente · nascente →'],p:[3.8,57.8],yaw:Math.PI},
 {id:'trilha-ambar',text:['MINA DO ÂMBAR','trilha da pedreira'],p:[-72,-27],yaw:0},
 {id:'trilha-abadia',text:['ABADIA DO SINO','trilha da serra'],p:[32,-72],yaw:0},
 {id:'trilha-cisternas',text:['CIDADE AFUNDADA','trilha das comportas'],p:[91,4],yaw:Math.PI},
 {id:'fenda-cinza',text:['SUMIDOURO','↙ Cidade de Cinza'],p:[-36.2,62.8],yaw:Math.PI/2},
 {id:'trilha-estelas',text:['DESFILADEIRO DAS ESTELAS','trilha dos monólitos'],p:[-40,79],yaw:Math.PI/2}
];
function clearSign(x,z){
 const h=cityGround(x,z);
 return x>CITY_BOUNDS.left+1&&x<CITY_BOUNDS.right-1&&z>CITY_BOUNDS.top+1&&z<CITY_BOUNDS.bottom-1&&cityRoadDistance(x,z)>.40&&
 !CITY_FIELDS.some(f=>Math.abs(x-f.x)<f.w/2+.4&&Math.abs(z-f.z)<f.d/2+.4)&&cityWalkHeight({x:x*50,y:z*50,h:h+.055},x,z)!==null;
}
export const CITY_ROAD_SIGNS=Object.freeze(labels.map(l=>{
 let p=l.p;for(let j=-1;j<3&&!clearSign(...p);j++)for(let k=-2;k<=2&&!clearSign(...p);k++){p=[l.p[0]+k*.6,l.p[1]+j*.7];}
 return clearSign(...p)?Object.freeze({...l,p:Object.freeze(p)}):null;
}).filter(Boolean));
function signs(root){
 const group=new T.Group();group.name='Placas das estradas';root.add(group);
 const post=new T.BoxGeometry(.14,1.32,.14),board=new T.BoxGeometry(1.85,.56,.12),cap=new T.BoxGeometry(.29,.18,.29),
  wood=new T.MeshStandardMaterial({color:'#64503a',roughness:.86}),dark=new T.MeshStandardMaterial({color:'#3a4c33',roughness:.87});
 for(const l of CITY_ROAD_SIGNS){
  const [x,z]=l.p,h=cityGround(x,z),g=new T.Group();g.position.set(x,h,z);g.rotation.y=l.yaw;group.add(g);
  for(const [geo,mat,y] of [[post,wood,.66],[board,dark,1.47],[cap,wood,1.79]]){const m=new T.Mesh(geo,mat);m.position.y=y;m.receiveShadow=true;g.add(m);}
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=512;c.height=180;const ctx=c.getContext('2d');
   ctx.fillStyle='#354636';ctx.fillRect(0,0,512,180);ctx.strokeStyle='#d6bb80';ctx.lineWidth=8;ctx.strokeRect(8,8,496,164);
   ctx.fillStyle='#f1e2b9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 46px Georgia';ctx.fillText(l.text[0],256,61,470);ctx.font='31px Georgia';ctx.fillText(l.text[1],256,125,470);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   for(const side of [-1,1]){const face=new T.Mesh(new T.PlaneGeometry(1.77,.49),new T.MeshBasicMaterial({map:tex}));face.position.set(0,1.47,.081*side);face.rotation.y=side<0?Math.PI:0;face.userData.roadSign=true;g.add(face);}
  }
 }
 return ()=>{group.removeFromParent();for(const x of [post,board,cap])x.dispose();wood.dispose();dark.dispose();const maps=new Set();group.traverse(m=>{if(m.userData.roadSign){maps.add(m.material.map);m.geometry.dispose();m.material.dispose();}});maps.forEach(t=>t.dispose());};
}
export function buildCityRoads(room){
 const root=new T.Group();root.name='Rede de estradas do Novo Santuário';room.add(root);const tex=dirtTexture(),mat=new T.MeshStandardMaterial({map:tex,vertexColors:true,transparent:true,alphaTest:.022,depthWrite:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1});
 const roads=CITY_ROAD_LINES.map(r=>{let m=new T.Mesh(cityRoadGeometry(r),mat);m.name='Estrada · '+r.name;m.castShadow=false;m.receiveShadow=true;root.add(m);return m;});
 const disposeSigns=signs(root),northFinish=buildNorthRoadFinish(root);
 return {root,roads,dispose:()=>{northFinish.dispose();disposeSigns();root.removeFromParent();roads.forEach(m=>m.geometry.dispose());mat.dispose();tex.dispose();}};
}
