import * as T from 'three';
import kit from './PotteryKit.js';
import {stampSanctuaryBuilding} from '../SanctuaryBuildings.js';
import {stampGatewalkGarden} from '../alameda/GatewalkArt.js';
import {POTTERY,POTTERY_ROAD,POTTERY_HOUSE,POTTERY_KILN,POTTERY_STALL,POTTERY_GARDENS} from '../../../../world/PotteryQuarter.js';
import {villageElevation} from '../../../../world/VillageElevation.js';

const paints=kit.colors.map(s=>new T.Color(s)),models=new Map();
const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),N=new T.Vector3(),E=new T.Vector3();
const raw=s=>new DataView(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
function geometry(key){
 if(models.has(key))return models.get(key);
 const [p,f]=kit.models[key].map(raw),v=new Float32Array(p.byteLength/2),faces=[];
 for(let i=0;i<v.length;i++)v[i]=p.getInt16(i*2,true)*.001;
 for(let i=0;i<f.byteLength;i+=7)faces.push([f.getUint16(i,true)*3,f.getUint16(i+2,true)*3,f.getUint16(i+4,true)*3,f.getUint8(i+6)]);
 const m={v,faces};models.set(key,m);return m;
}
function put(buf,a,b,c,paint){
 N.subVectors(b,a).cross(E.subVectors(c,a)).normalize();
 for(const v of [a,b,c]){buf[0].push(v.x,v.y,v.z);buf[1].push(N.x,N.y,N.z);buf[2].push(paint.r,paint.g,paint.b);}
}
function stamp(dst,key,x,z,turn=0,alt=villageElevation(x,z)){
 const {v,faces}=geometry(key),cs=Math.cos(turn),sn=Math.sin(turn);
 const vs=[X,Y,Z];
 for(const row of faces){for(let j=0;j<3;j++){const k=row[j];vs[j].set(x+cs*v[k]+sn*v[k+2],alt+v[k+1],z-sn*v[k]+cs*v[k+2]);}
  put(dst,X,Y,Z,paints[row[3]]);}
}
const vec=(x,z,h)=>new T.Vector3(x,villageElevation(x,z)+h,z);
const color=new T.Color();
function panel(dst,pts,col){
 color.set(col);for(let i=1;i<pts.length-1;i++)put(dst,pts[0],pts[i],pts[i+1],color);
}
const clay=['#b88a6e','#c19979','#bc9475','#a87f69','#c6aa87','#b9977c','#d0ac85'];
const stone=['#a49c87','#b0a68a','#c0af92','#ac9b86'];
const hash=(i,j)=>{const f=Math.sin(i*41.413+j*97.17)*43758.55;return f-Math.floor(f);};
function street(dst){
 // Each strip shares its exact border with the next. All joints are painted,
 // not holes; figures cannot catch their feet on a row of tiny brick meshes.
 for(let k=1;k<POTTERY_ROAD.length;k++){
  const [xa,n0,s0]=POTTERY_ROAD[k-1],[xb,n1,s1]=POTTERY_ROAD[k],steps=Math.ceil((xb-xa)/.39);
  for(let j=0;j<steps;j++){
   const t=j/steps,u=(j+1)/steps,ax=xa+(xb-xa)*t,bx=xa+(xb-xa)*u;
   const lo=n0+(n1-n0)*t,hi=s0+(s1-s0)*t,lon=n0+(n1-n0)*u,hin=s0+(s1-s0)*u;
   const edgeA=ax<=-21.5?-.01:.001;
   panel(dst,[vec(ax,lo,.037+edgeA),vec(ax,hi,.037+edgeA),vec(bx,hin,.037+edgeA),vec(bx,lon,.037+edgeA)],'#a78d70');
   const columns=Math.ceil((hi-lo)/.70),shift=(j+k)%2?.43:0,knots=[0];
   for(let c=1;c<=columns;c++){const q=(c-shift)/columns;if(q>.07&&q<.93)knots.push(q);}knots.push(1);
   for(let c=1;c<knots.length;c++){
    const l=knots[c-1],r=knots[c],aa=ax+.012,bb=bx-.012;
    const a=lo+(hi-lo)*l+.010,b=lo+(hi-lo)*r-.010,an=lon+(hin-lon)*l+.010,bn=lon+(hin-lon)*r-.010;
    const edge=c===1||c===knots.length-1,pal=edge?stone:clay,alt=(edge?.066:.050)+edgeA;
    panel(dst,[vec(aa,a,alt),vec(aa,b,alt),vec(bb,bn,alt),vec(bb,an,alt)],pal[Math.floor(hash(k*9+j,c)*pal.length)]);
   }
  }
 }
 // Eight broad terracotta and limestone lozenges mark the courtyard center.
 for(let i=0;i<8;i++){
  const cx=-27.55,cz=-15.05,a=i*Math.PI/4,pt=(r,d)=>vec(cx+r*Math.sin(a+d),cz-r*Math.cos(a+d),.054);
  panel(dst,[pt(.27,-.25),pt(.27,.25),pt(.78,.24),pt(.78,-.24)],i%2?'#6d8273':'#d4ba92');
 }
}
function make(data,name){
 const geo=new T.BufferGeometry();for(let i=0;i<3;i++)geo.setAttribute(['position','normal','color'][i],new T.Float32BufferAttribute(data[i],3));
 geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({roughness:.95,vertexColors:true}));
 mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=name!=='Rua dos Oleiros';mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;return mesh;
}
export function addPotterStudio(room){
 const layer=[[],[],[]];stamp(layer,'roda',-3,1.2,.5,0);stamp(layer,'jarras',-3.71,2.26,-.4,0);
 room.name='Casa do Oleiro';room.add(make(layer,'Torno e peças vidradas'));return room;
}
export function createPotteryDistrict(){
 const root=new T.Group(),parts={ground:[[],[],[]],structure:[[],[],[]],glow:[[],[],[]]};root.name='Santuário · Bairro da Olaria';
 const h=POTTERY_HOUSE;stampSanctuaryBuilding(parts,'cottage',{...h,y:villageElevation(h.x,h.z),wall:'#cda388',tiles:['#985644','#b46d4e','#9e5f4c','#bd7856']});
 stamp(parts.structure,'forno',POTTERY_KILN.x,POTTERY_KILN.z);stamp(parts.structure,'banca',POTTERY_STALL.x,POTTERY_STALL.z,Math.PI);
 stamp(parts.structure,'roda',-28.13,-18.52);stamp(parts.structure,'jarras',-28.08,-11.04,.53);
 for(const p of POTTERY_GARDENS)stampGatewalkGarden(parts.structure,p.x,p.z,0);
 street(parts.ground);root.add(make(parts.ground,'Rua dos Oleiros'),make(parts.structure,'Forno · casa · banca de moringas'),make(parts.glow,'Vidros da Olaria'));
 return root;
}
