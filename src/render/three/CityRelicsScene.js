// Lightweight diegetic quest props on terrain. The physical object disappears
// only after collection is persisted. No extra lights or generated textures.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CITY_RELICS,relicStatus} from '../../world/CityRelics.js';
import {cityGround} from '../../world/SantuarioCity.js';
const col=new T.Color(),tau=Math.PI*2;
const stone=['#746d61','#9c947e','#827b69'];
class Batch{
 constructor(s){this.s=s;this.parts=[];}
 add(g,c,x,y,z,rx=0,ry=0,rz=0){
  const out=g.index?g.toNonIndexed():g;if(out!==g)g.dispose();
  out.deleteAttribute('uv');out.rotateX(rx);out.rotateY(ry);out.rotateZ(rz);
  out.translate(x,cityGround(this.s.x+x,this.s.z+z)+y,z);
  col.set(c);const rgb=new Float32Array(out.attributes.position.count*3);
  for(let i=0;i<out.attributes.position.count;i++)col.toArray(rgb,i*3);
  out.setAttribute('color',new T.BufferAttribute(rgb,3));this.parts.push(out);
 }
 box(x,y,z,w,h,d,c,ry=0){this.add(new T.BoxGeometry(w,h,d),c,x,y,z,0,ry);}
 disk(x,y,z,r,h,c,n=12){this.add(new T.CylinderGeometry(r*.95,r,h,n),c,x,y,z);}
 rock(x,y,z,r,sx,sy,sz,c){const g=new T.IcosahedronGeometry(r,0);g.scale(sx,sy,sz);this.add(g,c,x,y,z,0,.7+x);}
 finish(){const g=mergeGeometries(this.parts);for(const p of this.parts)p.dispose();g.computeBoundingSphere();return g;}
}
function bed(b,s){
 // Ground-level archeological context remains after the artefact is removed.
 for(let i=0;i<7;i++){
  const a=i*tau/7,sx=Math.cos(a),sz=Math.sin(a);
  b.rock(sx*.95,.055,sz*.72,.22,1.2,.55,.85,stone[i%3]);
 }
 if(s.id==='selo-carvoeiro'){
  b.box(0,.04,0,1.35,.08,.98,'#645341',.18);
  for(let i=0;i<5;i++)b.box(-.50+i*.25,.086,0,.21,.04,.94,i%2?'#956a43':'#a37a51',.18);
  b.box(0,.12,0,.83,.037,.72,'#907057',.18);
 }else if(s.id==='astrolabio-norte'){
  b.disk(0,.065,0,.69,.13,'#989180',10);
  b.disk(0,.142,0,.57,.024,'#5e6665',12);
  for(let i=0;i<8;i++){const a=i*tau/8;b.box(Math.cos(a)*.49,.163,Math.sin(a)*.49,.025,.014,.065,'#c7bc98',-a);}
 }else{
  b.box(0,.044,0,1.35,.088,.94,'#8b744c',-.16);
  for(let i=0;i<4;i++)b.box(-.49+i*.32,.100,0,.28,.025,.84,'#7b5c3c',-.16);
  b.box(0,.156,0,.77,.11,.50,'#586b6b',-.16);
  b.box(0,.214,0,.70,.025,.44,'#294041',-.16);
 }
}
function signet(b){
 b.disk(0,.19,0,.27,.095,'#8f6438',8);
 b.disk(0,.255,0,.23,.055,'#cba763',8);
 b.disk(0,.289,0,.18,.015,'#a8773b',12);
 b.box(0,.305,0,.19,.017,.05,'#e5ce91',.55);
 b.rock(.08,.32,.04,.08,.8,.20,1.45,'#5a775d');
 for(let i=0;i<3;i++)b.rock(-.125+i*.12,.321,.11,.033,1,.34,1,'#f2d28b');
}
function disk(b){
 b.disk(0,.205,0,.41,.11,'#9c7442',16);
 b.disk(0,.271,0,.36,.034,'#d5b47b',16);
 b.disk(0,.299,0,.28,.015,'#695c42',16);
 for(let i=0;i<12;i++){const a=i*tau/12;b.box(Math.cos(a)*.324,.295,Math.sin(a)*.324,.025,.016,i%3===0?.066:.045,'#554c37',-a);}
 b.box(0,.321,0,.58,.024,.041,'#d9c58d',.65);
 b.box(0,.337,0,.47,.025,.036,'#ae8c58',-1.03);
 b.rock(0,.35,0,.10,.85,.24,.85,'#73a9a3');
}
function prism(b){
 b.box(0,.267,0,.57,.078,.35,'#94744b',-.16);
 for(const x of [-.22,.22])b.box(x,.306,0,.091,.13,.40,'#bfa674',-.16);
 const g=new T.OctahedronGeometry(.28,0);g.scale(1.1,.67,.83);b.add(g,'#82c3c7',0,.41,0,0,.16,Math.PI/2);
 b.rock(.07,.47,-.05,.15,.80,.24,1.1,'#bee8dd');
}
function signal(s,material){
 const b=new Batch(s),g=new T.TorusGeometry(.55,.024,5,24);g.rotateX(-Math.PI/2);
 b.add(g,'#d1b765',0,.56,0);
 const gem=new T.OctahedronGeometry(.115,0);gem.scale(.8,1.3,.8);b.add(gem,'#efd48c',0,.85,0);
 const mesh=new T.Mesh(b.finish(),material);mesh.name=s.item+' • sinal';mesh.position.set(s.x,0,s.z);return mesh;
}
export function buildCityRelics(room){
 const root=new T.Group();root.name='Relíquias • lugares do arquivo';room.add(root);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74}),marker=new T.MeshBasicMaterial({vertexColors:true});
 const entries=CITY_RELICS.map(s=>{
  const base=new Batch(s);bed(base,s);
  const item=new Batch(s);
  if(s.id==='selo-carvoeiro')signet(item);else if(s.id==='astrolabio-norte')disk(item);else prism(item);
  const context=new T.Mesh(base.finish(),mat),object=new T.Mesh(item.finish(),mat),hint=signal(s,marker);
  for(const p of [context,object]){p.position.set(s.x,0,s.z);p.castShadow=false;p.receiveShadow=true;}
  context.name=s.name;object.name=s.item;
  const meshes=[context,object,hint];root.add(...meshes);meshes.forEach(m=>m.visible=false);
  return {s,context,object,hint,meshes};
 });
 let previous=null,px=Infinity,pz=Infinity;
 function update(x,z,wallet){
  const future=wallet?.cityRelics?.version>1;
  const state=future?'future':CITY_RELICS.map(s=>relicStatus(wallet,s.id)).join('/');
  if(state===previous&&Math.hypot(x-px,z-pz)<.5)return;
  previous=state;px=x;pz=z;
  for(const e of entries){
   const d=Math.hypot(x-e.s.x,z-e.s.z),present=!future&&relicStatus(wallet,e.s.id)==='available';
   e.context.visible=d<34;e.object.visible=present&&d<34;e.hint.visible=present&&d<26;
  }
 }
 return {root,entries,update,dispose(){root.removeFromParent();for(const e of entries)for(const m of e.meshes)m.geometry.dispose();mat.dispose();marker.dispose();}};
}
