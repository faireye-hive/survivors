// Camera-space fantasy weapon kit. Original geometry, small reusable meshes,
// no giant hero meshes, network assets, or per-frame geometry construction.
import * as T from 'three';
import {group,part,material,compileModel} from '../Models.js';

const sleeve={guardian:'#545638',ranger:'#606548',mage:'#65556d'};
const metals={edge:'#dce3e0',steel:'#8aabae',dark:'#3c5456',brass:'#bc9454',leather:'#4b3526',wrap:'#877157'};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function solid(parent,geo,color,x=0,y=0,z=0){
 const m=new T.Mesh(geo,material(color));m.position.set(x,y,z);m.userData.ownGeometry=true;parent.add(m);return m;
}
function limb(parent,type,kind){
 const s=sleeve[type]??sleeve.guardian;
 const fore=part(parent,'cylinder',s,[.13,-.45,.06],[.125,.48,.115]);fore.rotation.z=.24;
 const cuff=part(parent,'cylinder','#514638',[.073,-.24,.045],[.137,.17,.125]);cuff.rotation.z=.24;
 for(let i=0;i<2;i++){const band=part(parent,'cylinder',metals.brass,[.065+i*.023,-.20-i*.073,.042],[.14,.016,.128]);band.rotation.z=.24;}
 part(parent,'sphere','#a87a57',[.027,-.072,.045],[.114,.115,.08]);
 part(parent,'box','#544838',[.025,-.005,.065],[.165,.115,.124]);
 // Four separate curled fingers and a thumb hold the grip; cuff conceals
 // the wrist at the camera boundary.
 for(let i=0;i<4;i++){
  const y=.047-i*.034;
  const f=part(parent,'sphere','#ad825e',[-.052,y,.088],[.039,.026,.037]);
  f.rotation.z=-.16;
 }
 const thumb=part(parent,'sphere','#b98c64',[.079,.045,.052],[.051,.031,.039]);thumb.rotation.z=-.48;
 if(kind==='bow')part(parent,'box','#877157',[.018,.087,.064],[.091,.038,.10]);
}
function blade(parent,small=false){
 const length=small?.51:1.08,base=small?.059:.086;
 const shape=new T.Shape();shape.moveTo(-base,.14);shape.lineTo(-base*.86,length*.77);shape.lineTo(0,length+.14);
 shape.lineTo(base*.86,length*.77);shape.lineTo(base,.14);shape.closePath();
 solid(parent,new T.ExtrudeGeometry(shape,{depth:.023,bevelEnabled:true,bevelThickness:.009,bevelSize:.008,bevelSegments:1,steps:1}),metals.steel,0,0,-.04);
 const ridge=new T.Shape();ridge.moveTo(0,.16);ridge.lineTo(-base*.50,length*.77);ridge.lineTo(0,length+.12);ridge.lineTo(base*.50,length*.77);ridge.closePath();
 solid(parent,new T.ShapeGeometry(ridge),metals.edge,0,0,-.001);
 part(parent,'box',metals.brass,[0,.14,-.018],[small?.23:.36,.065,.085]);
 for(const x of [-1,1]){
  const q=part(parent,'box',metals.brass,[x*(small?.105:.168),.163,-.018],[.065,.105,.076]);
  q.rotation.z=x*.53;
 }
 part(parent,'cylinder',metals.leather,[0,.006,-.016],[.052,.26,.052]);
 for(let i=0;i<6;i++)part(parent,'cylinder',metals.wrap,[0,-.103+i*.038,-.016],[.055,.013,.055]);
 part(parent,'sphere',metals.brass,[0,-.145,-.016],[.073,.055,.062]);
 part(parent,'crystal',metals.dark,[0,.148,.035],[.032,.039,.021]);
}
function bow(parent){
 const curve=new T.CatmullRomCurve3([
  new T.Vector3(-.18,-.70,-.017),new T.Vector3(.025,-.54,-.04),new T.Vector3(.13,-.27,-.03),
  new T.Vector3(.09,0,0),new T.Vector3(.13,.27,-.03),new T.Vector3(.025,.54,-.04),new T.Vector3(-.18,.70,-.017)]);
 solid(parent,new T.TubeGeometry(curve,28,.044,7,false),'#916640');
 solid(parent,new T.TubeGeometry(new T.CatmullRomCurve3(curve.getPoints(14).map(v=>v.clone().add(new T.Vector3(-.042,0,0)))),28,.013,5,false),'#d1aa71');
 for(const y of [-.62,-.12,.12,.62])part(parent,'sphere',metals.brass,[Math.abs(y)>.5?-.10:.102,y,-.023],[.055,.036,.046]);
 part(parent,'cylinder',metals.leather,[.09,0,0],[.065,.25,.060]);
 for(let i=0;i<6;i++)part(parent,'cylinder',metals.wrap,[.09,-.104+i*.041,0],[.067,.014,.063]);
 // The cord and fantasy arrow move independently of the static bow.
}
function staff(parent){
 part(parent,'cylinder',metals.leather,[0,.30,-.025],[.047,.92,.047]);
 for(const y of [.03,.20,.55,.72])part(parent,'cylinder',metals.brass,[0,y,-.025],[.068,.05,.068]);
 part(parent,'crystal','#99ddd8',[0,.91,-.025],[.15,.23,.12],true);
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const c=part(parent,'box',metals.brass,[.12*Math.cos(a),.77,.12*Math.sin(a)-.03],[.045,.27,.043]);c.rotation.z=.20*Math.cos(a);}
}
export function buildExpeditionWeapon(id,type){
 const root=group();root.name='Arma em primeira pessoa · '+id;
 const grip=group(root);limb(grip,type,id);
 if(id==='bow')bow(grip);
 else if(id==='bolt'||id==='aura')staff(grip);
 else blade(grip,id==='knife'||id==='dagger');
 compileModel(grip);
 let cord=null,arrow=null;
 if(id==='bow'){
  cord=[part(root,'cylinder','#e8dbc0',[0,0,0],[.009,1,.009]),part(root,'cylinder','#e8dbc0',[0,0,0],[.009,1,.009])];
  arrow=group(root);
  const shaft=part(arrow,'cylinder','#d5b688',[0,0,0],[.011,.54,.011]);shaft.rotation.z=-Math.PI/2;
  const tip=part(arrow,'cone',metals.edge,[.30,0,0],[.034,.075,.034]);tip.rotation.z=-Math.PI/2;
  for(const d of [-1,1]){const feather=part(arrow,'box','#f3dfc6',[-.22,0,d*.025],[.09,.023,.045]);feather.rotation.x=d*.7;}
  compileModel(arrow);
 }
 root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;}});
 return {root,grip,cord,arrow};
}
const up=new T.Vector3(0,1,0);
function stretch(mesh,a,b){
 const d=b.clone().sub(a);mesh.position.copy(a.clone().add(b).multiplyScalar(.5));
 mesh.quaternion.setFromUnitVectors(up,d.clone().normalize());mesh.scale.y=d.length();
}
export function poseExpeditionWeapon(model,id,aspect,t,moving,reduced,actor,player){
 const a=Math.max(.25,aspect),scale=Math.min(.76,a*.98),attack=clamp((actor?.attackPose||0)/.27,0,1),
  phase=1-attack,stroke=attack>0?Math.sin(phase*Math.PI):0,
  guard=player?.guardPose>0?1:0,evade=reduced?0:clamp((player?.dodgePose||0)/.30,0,1),bob=reduced||!moving?0:Math.sin(t*7)*.013;
 const root=model.root;
 root.scale.setScalar(scale);root.position.set(a*(a<.8?.54:.57)-stroke*.20*scale-guard*.22*scale,-.66+bob+guard*.26+stroke*.18-evade*.18,0);
 root.rotation.set(-.18-stroke*.20+evade*.28,stroke*.23,id==='bow'?-.16+stroke*.11:-.37+stroke*.90+guard*.76);
 if(model.cord){
  const pull=attack>0?.22*Math.max(0,1-phase*3):.08;
  const middle=new T.Vector3(-.18-pull,0,-.015);
  stretch(model.cord[0],new T.Vector3(-.18,-.70,-.017),middle);
  stretch(model.cord[1],middle,new T.Vector3(-.18,.70,-.017));
  model.arrow.position.set(middle.x+.25,0,.028);model.arrow.visible=attack===0||phase<.30||phase>.87;
 }
}
export function releaseExpeditionWeapon(model){
 model?.root.removeFromParent();model?.root.traverse(o=>{if(o.isMesh&&o.userData.ownGeometry)o.geometry.dispose();});
}
