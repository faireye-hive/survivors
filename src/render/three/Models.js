import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildSurvivorHero} from './assets/SurvivorHero.js';
import {animateFauna} from './assets/fauna/AtlasFauna.js';
import {animateHero} from './HeroMotion.js';
import {buildOpponent,disposeOpponentResources} from './Opponents.js';

// Shared low-poly geometry: every character is a lit, articulated 3D model.
const geometries=new Map(),materials=new Map();
export function geometry(kind){
  if(!geometries.has(kind))geometries.set(kind,{
    box:()=>new T.BoxGeometry(1,1,1),sphere:()=>new T.IcosahedronGeometry(1,1),
    shard:()=>new T.IcosahedronGeometry(1,0),round:()=>new T.SphereGeometry(1,10,7),
    smooth:()=>new T.SphereGeometry(1,16,12),cone:()=>new T.ConeGeometry(1,1,7),
    cylinder:()=>new T.CylinderGeometry(1,1,1,10),crystal:()=>new T.OctahedronGeometry(1),
    ring:()=>new T.TorusGeometry(1,.055,5,40),plane:()=>new T.PlaneGeometry(1,1)
  }[kind]());
  return geometries.get(kind);
}
export function material(color,glow=false){
  const key=color+':'+glow;
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:.8,metalness:glow?.35:.12,flatShading:true,emissive:glow?color:0,emissiveIntensity:glow?.75:0}));
  return materials.get(key);
}
export function part(parent,kind,color,position=[0,0,0],scale=[1,1,1],glow=false){
  const m=new T.Mesh(geometry(kind),material(color,glow));m.position.set(...position);m.scale.set(...scale);
  m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
export function group(parent,position=[0,0,0]){const g=new T.Group();g.position.set(...position);parent?.add(g);return g;}
// Merge rigid surfaces per joint, keeping the skeleton animated while reducing
// a creature from dozens of draw calls to one call per moving part.
export function compileModel(root,{smooth=false}={}){
  if(root.userData.compiled||root.userData.dynamic)return root;
  for(const child of [...root.children])if(child.isGroup)compileModel(child,{smooth});
  const buckets=new Map();
  for(const child of root.children.filter(o=>o.isMesh&&!o.isInstancedMesh)){
    const glow=child.material.emissiveIntensity>0,key=glow?child.material.uuid:'solid';
    if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(child);
  }
  for(const [key,meshes] of buckets){
    if(meshes.length<2 && !(smooth && key==='solid'))continue;
    const pieces=meshes.map(mesh=>{
      mesh.updateMatrix();const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();g.applyMatrix4(mesh.matrix);
      if(key==='solid'){
        const colors=new Float32Array(g.attributes.position.count*3),color=mesh.material.color;
        // Artist-authored linear vertex pigments (cheeks, jaw shadow) must
        // survive batching; solid colour remains the default for existing art.
        const painted=smooth?g.getAttribute('color'):null;
        for(let i=0,v=0;i<colors.length;i+=3,v++){
          colors[i]=color.r*(painted?painted.getX(v):1);
          colors[i+1]=color.g*(painted?painted.getY(v):1);
          colors[i+2]=color.b*(painted?painted.getZ(v):1);
        }
        g.setAttribute('color',new T.BufferAttribute(colors,3));
      }
      return g;
    });
    let mat=meshes[0].material;
    if(key==='solid'){
      const id=smooth?'vertex-portrait':'vertex';
      if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({vertexColors:true,flatShading:!smooth,roughness:smooth?.86:.8,metalness:smooth?.035:.12}));
      mat=materials.get(id);
    }
    const merged=mergeGeometries(pieces,false);for(const piece of pieces)piece.dispose();
    if(!merged)continue;
    const mesh=new T.Mesh(merged,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.ownGeometry=true;
    for(const old of meshes){root.remove(old);if(old.userData.ownGeometry)old.geometry.dispose();if(old.userData.ownMaterial)old.material.dispose();}root.add(mesh);
  }
  root.userData.compiled=true;return root;
}
function limb(parent,x,color,leg=false){
  const g=group(parent,[x,leg?.78:1.43,0]);
  part(g,'box',color,[0,leg?-.3:-.24,0],leg?[.23,.58,.26]:[.22,.48,.25]);
  part(g,'box',leg?'#323e44':'#bd946e',[0,leg?-.61:-.5,leg?.1:0],leg?[.27,.2,.4]:[.2,.18,.22]);
  if(!leg)part(g,'sphere',color,[0,-.02,0],[.2,.2,.22]);return g;
}
export function humanoid(type='guardian'){
  if(type!=='skeleton'&&type!=='colossus'){
    const heroType=type==='mage'||type==='ranger'?type:'guardian';
    return buildSurvivorHero(heroType,{group,part,material,compileModel});
  }
  const root=group(),model=group(root);root.userData.model=model;
  const palettes={skeleton:['#d8d3b8','#666e66','#b58b62'],colossus:['#647c77','#374d4c','#f1b968']};
  const [primary,dark,accent]=palettes[type];
  const bone=type==='skeleton',stone=type==='colossus';
  const left=limb(model,-.19,bone?primary:dark,true),right=limb(model,.19,bone?primary:dark,true);
  const armL=limb(model,-.43,primary),armR=limb(model,.43,primary);
  part(model,'box',primary,[0,1.15,0],[bone?.43:.67,.7,.39]);
  part(model,'box',dark,[0,.86,0],[.69,.12,.43]);part(model,'box',accent,[0,.86,.235],[.16,.12,.05]);
  const head=group(model,[0,1.83,0]);
  part(head,'sphere',bone?primary:stone?dark:'#d1a180',[0,0,0],[.29,.33,.27]);
  for(const x of [-.105,.105])part(head,'box',bone?'#24353c':stone?accent:'#213036',[x,.025,.25],[bone?.095:.055,.055,.035],stone);
  if(bone){
    for(let i=0;i<3;i++)part(model,'box','#eee7c9',[0,1.03+i*.15,.23],[.5,.055,.075]);
    part(head,'box','#ece4c5',[0,-.25,.1],[.3,.1,.22]);
  }else if(stone){
    for(const arm of [armL,armR])part(arm,'sphere',primary,[0,.02,0],[.34,.33,.3]);
    part(model,'crystal',accent,[0,1.21,.28],[.19,.26,.13],true);
    for(const x of [-.24,.24])part(head,'cone',primary,[x,.32,0],[.13,.42,.15]);
    root.scale.setScalar(1.8);
  }
  root.userData.rig={left,right,armL,armR,head,type};compileModel(root);
  return root;
}
export function creature(type){
  return buildOpponent(type,{group,part,material,compileModel});
}
export function animateActor(root,actor,time,options){
  if(root.userData.asset==='survivor-v2')return animateHero(root,actor,time,options);
  const model=root.userData.model,rig=root.userData.rig;
  const moving=Math.hypot(actor.vx||0,actor.vy||0)>4;
  const phase=time*10+(actor.id||0),stride=moving?Math.sin(phase)*.65:Math.sin(time*2)*.025;
  model.rotation.y=Math.PI/2-(actor.facing??Math.atan2(actor.vy||0,actor.vx||0));
  model.position.y=moving?Math.abs(Math.sin(phase))*.045:Math.sin(time*2)*.015;
  if(rig){
    rig.left.rotation.x=stride;rig.right.rotation.x=-stride;
    rig.armL.rotation.x=-stride*.6;rig.armR.rotation.x=stride*.6;
    if(actor.attackPose>0)rig.armR.rotation.x=-1.6*Math.sin((1-actor.attackPose/.27)*Math.PI);
  }else if(root.userData.type==='slime'){
    model.scale.set(1+Math.sin(phase)*.06,1-Math.sin(phase)*.08,1+Math.sin(phase)*.04);
  }else if(['bat','wraith'].includes(root.userData.type))model.position.y+=.16+Math.sin(time*5+(actor.id||0))*.12;
  if(root.userData.wings||root.userData.gait)animateFauna(root,actor,time,moving,options?.reducedMotion);
  root.visible=!(actor.inv>0&&Math.floor(time*18)%2===0);
}
export function disposeModelResources(){disposeOpponentResources();for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose();geometries.clear();materials.clear();}
