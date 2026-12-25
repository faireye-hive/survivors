// Small, nonblocking, distance-culled models define real gathering points.
// Each state uses merged vertex-colored geometry; no per-frame allocations.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CITY_SUPPLY_SITES,CITY_PROVISIONS,supplyReady} from '../../world/CitySupply.js';
import {cityGround} from '../../world/SantuarioCity.js';
const rgb=new T.Color();
class Props{
 constructor(site){this.site=site;this.parts=[];}
 add(g,c,x,y,z,rx=0,ry=0,rz=0){
  const {x:sx,z:sz}=this.site,v=g.index?g.toNonIndexed():g;if(v!==g)g.dispose();
  v.deleteAttribute('uv');v.rotateX(rx);v.rotateY(ry);v.rotateZ(rz);v.translate(x,cityGround(sx+x,sz+z)+y,z);
  rgb.set(c);const a=new Float32Array(v.attributes.position.count*3);for(let i=0;i<a.length;i+=3)rgb.toArray(a,i);
  v.setAttribute('color',new T.BufferAttribute(a,3));this.parts.push(v);
 }
 plank(x,y,z,w,h,d,c,ry=0){this.add(new T.BoxGeometry(w,h,d),c,x,y,z,0,ry);}
 disk(x,y,z,r,h,c,n=12){this.add(new T.CylinderGeometry(r*.92,r,h,n),c,x,y,z);}
 rock(x,y,z,r,c,sx=1,sy=.6,sz=1){const g=new T.IcosahedronGeometry(r,0);g.scale(sx,sy,sz);this.add(g,c,x,y,z,0,x*4);}
 stem(x,z,h,c){this.add(new T.CylinderGeometry(.024,.038,h,5),c,x,h/2,z,0,0,.08*Math.sign(x));}
 finish(mat){const geo=mergeGeometries(this.parts);for(const v of this.parts)v.dispose();geo.computeBoundingSphere();const m=new T.Mesh(geo,mat);m.position.set(this.site.x,0,this.site.z);m.receiveShadow=true;return m;}
}
function base(p,s){
 // A few ground stones define a subtle circular collection perimeter.
 for(let i=0;i<8;i++){const a=i*Math.PI/4;p.rock(.59*Math.cos(a),.025,.54*Math.sin(a),.095,i%2?'#9d9980':'#727969',1,.35,.8);}
 if(s.id==='agua'){p.disk(0,.09,0,.47,.17,'#807462',12);p.disk(0,.19,0,.40,.055,'#988a6f');}
 if(s.id==='botica'){
  p.plank(0,.17,0,.86,.14,.64,'#80583f');
  for(const x of [-.33,.33])for(const z of [-.23,.23])p.plank(x,.08,z,.08,.18,.07,'#5c4738');
 }
}
function goods(p,s){
 switch(s.id){
 case 'lenha':
  for(let i=0;i<7;i++){
   const x=(i%3-.7)*.20,z=(Math.floor(i/3)-.75)*.19;
   p.add(new T.CylinderGeometry(.053,.072,.61+(i%3)*.08,7),i%2?'#795537':'#a97846',x,.08+(i%2)*.055,z,Math.PI/2,i*.14,.48);
  }break;
 case 'minerio':
  for(let i=0;i<6;i++){const x=Math.sin(i*2.4)*.34,z=Math.cos(i*2.4)*.29;p.rock(x,.1,z,.16+(i%3)*.035,'#7b7c82',1,.75,.86);p.rock(x+.04,.18,z-.02,.08,i%2?'#b59e69':'#9fb0ac',.58,.48,1);}
  break;
 case 'ervas':
  for(let i=0;i<11;i++){
   const x=Math.sin(i*2.4)*.38,z=Math.cos(i*2.4)*.33,h=.17+(i%3)*.055;p.stem(x,z,h,'#507a49');
   p.rock(x,h*.72,z,.13,'#83a85f',1,.16,.61);
   if(i%2===0)p.rock(x,h+.035,z,.055,'#e1bc7e',.8,.94,.8);
  }break;
 case 'fibras':
 case 'graos':
  for(let i=0;i<15;i++){
   const x=Math.sin(i*2.4)*(.12+.10*(i%4)),z=Math.cos(i*2.4)*(.14+.09*(i%4)),h=.28+(i%4)*.10;
   p.stem(x,z,h,s.id==='graos'?'#b6a250':'#759850');
   p.rock(x+.012,h+.025,z,.085,s.id==='graos'?'#e5be58':'#b1be70',.4,1.49,.42);
  }break;
 case 'agua':
  p.disk(0,.227,0,.353,.019,'#6ca9af',16);
  for(let i=0;i<3;i++){
   const x=-.22+i*.23;p.disk(x,.29,.19,.085,.15,'#b89464',10);p.disk(x,.38,.19,.075,.025,'#634e38');
  }break;
 case 'botica':
  for(let i=0;i<3;i++){
   const x=-.27+i*.26;
   p.disk(x,.31,.03,.085,.16,'#80a994',10);p.disk(x,.40,.03,.051,.055,'#d3b888',10);
  }
  p.plank(.1,.26,-.18,.38,.014,.19,'#e4d4aa',.14);p.rock(-.22,.27,-.19,.10,'#759c57',1,.22,.6);break;
 }
}
function ring(p,c){
 const g=new T.TorusGeometry(.48,.025,5,24);p.add(g,c,0,.045,0,-Math.PI/2);
 const q=new T.OctahedronGeometry(.108,0);q.scale(.85,1.3,.85);p.add(q,c,0,.85,0);
}
export function buildCitySupply(room){
 const root=new T.Group();root.name='Reserva comunitária';room.add(root);
 const matter=new T.MeshStandardMaterial({vertexColors:true,roughness:.87});
 const available=new T.MeshBasicMaterial({color:'#74d1b2',depthWrite:true}),empty=new T.MeshBasicMaterial({color:'#938d73',depthWrite:true});
 const entries=[...CITY_SUPPLY_SITES,CITY_PROVISIONS].map(s=>{
  const b=new Props(s);base(b,s);
  const a=new Props(s);goods(a,s);
  const g=new Props(s);ring(g,'#ffffff');
  const meshes=[b.finish(matter),a.finish(matter),g.finish(available)],entry={s,meshes};
  for(const m of meshes){m.visible=false;root.add(m);}
  return entry;
 });
 let lastX=Infinity,lastZ=Infinity,last='';
 return {entries,update(x,z,town){
  const signature=entries.map(e=>Number(e.s===CITY_PROVISIONS||supplyReady(town?.wallet,town?.economy,e.s.id))).join('');
  if(signature===last&&Math.hypot(x-lastX,z-lastZ)<.7)return;
  last=signature;lastX=x;lastZ=z;
  for(let i=0;i<entries.length;i++){
   const {s,meshes}=entries[i],ready=signature[i]==='1',d=Math.hypot(x-s.x,z-s.z);
   meshes[0].visible=d<30;meshes[1].visible=ready&&d<30;
   meshes[2].visible=d<24;meshes[2].material=ready?available:empty;
  }
 },dispose(){root.removeFromParent();for(const e of entries)for(const m of e.meshes)m.geometry.dispose();matter.dispose();available.dispose();empty.dispose();}};
}
