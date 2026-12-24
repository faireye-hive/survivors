import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cityGround} from '../../../../world/SantuarioCity.js';
import {CITY_ANIMAL_POSES,CITY_ANIMAL_SUPPORTS} from './CityAnimalPoses.js';

// Static URLs are compatible with both the Vite build and raw ESM page.
const urls={
 fox:new URL('../../../../../assets/bestiario/fox.glb',import.meta.url).href,
 ibex:new URL('../../../../../assets/bestiario/ibex.glb',import.meta.url).href,
 rabbit:new URL('../../../../../assets/bestiario/rabbit.glb',import.meta.url).href,
 sheep:new URL('../../../../../assets/bestiario/sheep.glb',import.meta.url).href,
 duck:new URL('../../../../../assets/bestiario/duck.glb',import.meta.url).href,
};
const models={
 fox:{h:.51,w:.105,l:.36,body:[.16,.145,.37],head:[.12,.13,.15],colors:['#be7438','#2c2827','#e4c7a1'],stride:.26},
 ibex:{h:.90,w:.17,l:.49,body:[.225,.22,.52],head:[.15,.16,.21],colors:['#927b60','#544c3e','#d4bf90'],stride:.29},
 sheep:{h:.63,w:.15,l:.36,body:[.25,.23,.39],head:[.12,.145,.17],colors:['#e7dfcc','#745c52','#a49988'],stride:.22},
 rabbit:{h:.14,w:.067,l:.13,body:[.093,.10,.19],head:[.08,.08,.095],colors:['#a5835f','#65513d','#edddc8'],stride:.47},
 duck:{h:.16,w:.055,l:.16,body:[.113,.105,.24],head:[.065,.071,.072],colors:['#8c806a','#d09c37','#245e4c'],stride:.38},
};
const color=new T.Color(),rot=new T.Quaternion(),euler=new T.Euler(),matrix=new T.Matrix4();
function release(root){
 const geometry=new Set(),material=new Set();
 root.traverse(n=>{if(n.isMesh){geometry.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])material.add(m);}});
 for(const g of geometry)g.dispose();for(const m of material)m.dispose();
}
function joints(model){
 const out={};model.traverse(n=>{if(n.userData.joint)out[n.userData.joint]={n,rest:n.quaternion.clone()};});return out;
}
function rotate(j,k,x=0,y=0,z=0){const t=j[k];if(t)t.n.quaternion.copy(t.rest).multiply(rot.setFromEuler(euler.set(x,y,z)));}

// One shared vertex-colored low-detail silhouette per species. Near fallback
// remains articulated even offline; the distant variant is a single mesh.
function fallback(species){
 const m=models[species],root=new T.Group(),material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9});
 const joint=(parent,id,x,y,z)=>{const n=new T.Group();n.position.set(x,y,z);n.userData.joint=id;parent.add(n);return n;};
 const blob=(node,c,x,y,z,sx,sy,sz,rx=0)=>{
  const g=new T.SphereGeometry(1,6,4),values=new Float32Array(g.getAttribute('position').count*3);
  color.set(c);for(let i=0;i<values.length/3;i++)color.toArray(values,i*3);
  g.deleteAttribute('uv');g.setAttribute('color',new T.BufferAttribute(values,3));
  matrix.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,0)),new T.Vector3(sx,sy,sz));g.applyMatrix4(matrix);node.add(new T.Mesh(g,material));
 };
 const [coat,foot,mark]=m.colors,isDuck=species==='duck',isRabbit=species==='rabbit';
 const bodyY=m.h+(isRabbit?.02:isDuck?.025:0),torso=joint(root,'Torso',0,bodyY,0);
 blob(torso,coat,0,0,0,...m.body);
 const head=joint(torso,'Skull',0,m.body[1]*.55,m.body[2]*.77);
 blob(head,isDuck?mark:coat,0,0,m.head[2]*.16,...m.head);
 if(isDuck){blob(head,foot,0,-.018,.08,.052,.023,.093);}
 else{
  blob(head,species==='fox'?mark:foot,0,-.035,m.head[2]*.82,m.head[0]*.68,.05,m.head[2]*.65);
  for(const side of [-1,1]){
   const ear=joint(head,side<0?'EarL':'EarR',side*m.head[0]*.58,m.head[1]*.65,-.01);
   const length=isRabbit?.125:species==='ibex'?.15:.065;
   blob(ear,coat,0,length*.55,0,m.head[0]*.38,length,m.head[0]*.40,-.18);
   if(species==='ibex')blob(ear,mark,0,length*.85,-.055,.032,.21,.038,.48);
  }
  const tail=joint(torso,'Tail',0,.015,-m.body[2]*.84);
  blob(tail,isRabbit?mark:coat,0,0,species==='fox'?-.25:-.035,species==='fox'?.092:.063,species==='fox'?.09:.065,species==='fox'?.30:.075);
  if(species==='fox')blob(tail,mark,0,0,-.44,.063,.07,.09);
 }
 if(isDuck)for(const side of [-1,1]){
  const wing=joint(torso,side<0?'WingL':'WingR',side*.07,.018,-.02);blob(wing,mark,side*.025,0,-.02,.052,.066,.16);
 }
 const keys=isDuck?[['FL',-1,1],['FR',1,1]]:[['FL',-1,1],['FR',1,1],['HL',-1,-1],['HR',1,-1]];
 for(const [key,side,fore] of keys){
  const leg=joint(torso,key,side*m.w,-(bodyY-m.h),isDuck?-.045:fore*m.l*.60);
  const r=isDuck?.018:isRabbit?.043:m.w*.33;
  blob(leg,isDuck?foot:coat,0,-m.h*.26,0,r,m.h*.30,r);
  const knee=joint(leg,key+'K',0,-m.h*.52,0);
  blob(knee,foot,0,-m.h*.24,.012,r*.8,m.h*.24,r*1.25);
  blob(knee,foot,0,-m.h*.40,.03,r*1.02,m.h*.07,r*1.8);
 }
 const groups=[];root.traverse(n=>{if(n.isGroup&&n.children.some(c=>c.isMesh))groups.push(n);});
 for(const n of groups){
  const parts=n.children.filter(c=>c.isMesh);if(parts.length<2)continue;
  const merged=mergeGeometries(parts.map(c=>c.geometry));for(const p of parts){n.remove(p);p.geometry.dispose();}n.add(new T.Mesh(merged,material));
 }
 root.updateMatrixWorld(true);const baked=[];root.traverse(n=>{if(n.isMesh)baked.push(n.geometry.clone().applyMatrix4(n.matrixWorld));});
 const far=new T.Mesh(mergeGeometries(baked),material);for(const b of baked)b.dispose();
 return {root,far};
}
// Authored Blender poses retain species-specific flexion and foot placement.
const mix=(a,b,f)=>(a??0)+((b??0)-(a??0))*f;
function authoredAnimation(model,j,a,time,reduced){
 const p=CITY_ANIMAL_POSES[a.species],phase=a.phase??0,s=Math.sin(phase),speed=reduced?0:Math.min(1,Math.max(0,a.speed||0));
 const moving=speed>0&&!['sleeping','eating','drinking','watching'].includes(a.activity);
 let from=p.idle,to=p.idle,f=0,amount=1,hop=0;
 if(a.activity==='sleeping')to=p.sleep,f=1;
 else if(a.activity==='drinking')to=p.drink,f=1;
 else if(a.activity==='eating'||a.headDown)to=p.forage,f=1;
 else if(moving){
  if(a.species==='rabbit'&&a.activity==='fleeing'){to=p.hop;f=Math.abs(s);hop=.045*f*speed;amount=speed;}
  else{from=p.walkA;to=p.walkB;f=(1-s)*.5;amount=speed;}
 }else if(a.activity==='watching')to=p.alert,f=1;
 for(const k of Object.keys(j)){
  const x=from.rotations[k]??[0,0,0],y=to.rotations[k]??[0,0,0];
  const idle=reduced||a.activity==='sleeping'||moving?0:Math.sin(time*2.1+phase)*.024;
  rotate(j,k,mix(x[0],y[0],f)*amount+(k==='Skull'?idle:0),mix(x[1],y[1],f)*amount,mix(x[2],y[2],f)*amount);
 }
 // Ground contact calculated from actual foot support pivots; no geometry
 // scans or allocations per frame. The rest pose uses artist's root offset.
 let lift=mix(from.rootYOffset,to.rootYOffset,f)*amount+hop;
 if(moving&&hop===0){
  const supports=CITY_ANIMAL_SUPPORTS[a.species],torso=j.Torso?.n;
  if(torso){
   model.updateMatrixWorld(true);let min=Infinity;
   for(const [k,point] of Object.entries(supports)){
    const foot=j[k]?.n;if(!foot)continue;
    // The saved neutral support point is in asset space. Convert into
    // neutral pivot space once, before the first animation (see mounting).
    const q=foot.userData.citySupport;
    if(q){supportVector.fromArray(q);foot.localToWorld(supportVector);model.worldToLocal(supportVector);min=Math.min(min,supportVector.y);}
   }
   if(Number.isFinite(min))lift=-min;
  }
 }
 return {lift,roll:0};
}
const supportVector=new T.Vector3();
function prepareSupports(model,j,sp){
 const values=CITY_ANIMAL_SUPPORTS[sp];model.updateMatrixWorld(true);
 for(const k of ['FLK','FRK','HLK','HRK']){
  const foot=j[k]?.n;if(!foot)continue;
  if(values?.[k]){
   supportVector.fromArray(values[k]);model.localToWorld(supportVector);foot.worldToLocal(supportVector);foot.userData.citySupports=[supportVector.toArray()];continue;
  }
  // Legacy GLBs have no foot metadata. Read only their joint-box sole
  // corners when mounted; reuse points, never scan vertices each frame.
  const points=[];foot.traverse(n=>{
   if(!n.isMesh)return;n.geometry.computeBoundingBox();const b=n.geometry.boundingBox;
   for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z]){
    supportVector.set(x,b.min.y,z);n.localToWorld(supportVector);foot.worldToLocal(supportVector);points.push(supportVector.toArray());
   }
  });
  foot.userData.citySupports=points;
 }
}
function groundSupport(model,j,fallback=0){
 model.updateMatrixWorld(true);let min=Infinity;
 for(const k of ['FLK','FRK','HLK','HRK']){
  const foot=j[k]?.n;if(!foot)continue;
  for(const point of foot.userData.citySupports??[]){
   supportVector.fromArray(point);foot.localToWorld(supportVector);model.worldToLocal(supportVector);min=Math.min(min,supportVector.y);
  }
 }
 return Number.isFinite(min)?-min:fallback;
}
function animation(j,a,time,reduced){
 const sp=a.species,m=models[sp],rest=a.activity==='sleeping',lower=a.activity==='drinking'||a.headDown||a.activity==='eating';
 const moving=!reduced&&a.speed>.001&&!['sleeping','eating','drinking','watching','swimming'].includes(a.activity);
 const speed=moving?Math.min(1,a.speed):0,phase=a.phase??time*7,s=Math.sin(phase);
 for(const [k,sign] of [['FL',1],['FR',-1],['HL',-1],['HR',1]]){
  const direction=sp==='rabbit'?(k.startsWith('F')?1:-1):sign;
  rotate(j,k,rest?(k.startsWith('F')?-.72:.72):s*m.stride*speed*direction);
  rotate(j,k+'K',rest?-.70:-Math.max(0,s*direction)*.34*speed);
 }
 const pitch=rest?.32:lower?(sp==='ibex'?.77:sp==='sheep'?.67:sp==='duck'?.27:sp==='fox'?.57:.26):speed*.06*s;
 const y=rest?0:lower?.02:reduced?0:.13*Math.sin(time*1.1+phase),neck=j.Neck;
 rotate(j,'Neck',neck?pitch*.68:0,y*.55);rotate(j,'Skull',neck?pitch*.32:pitch,neck?y*.45:y);
 rotate(j,'Tail',sp==='rabbit'?-.06:0,reduced?0:Math.sin(time*2.3)*.11);
 for(const [k,side] of [['EarL',-1],['EarR',1]])rotate(j,k,reduced?0:.05*Math.sin(time*1.5),0,rest?side*.23:(reduced?0:side*.045*Math.sin(time*3.4)));
 for(const [k,side] of [['WingL',-1],['WingR',1]])rotate(j,k,0,0,reduced?0:side*.055*Math.sin(time*2.8));
 return {lift:rest?(sp==='duck'||sp==='rabbit'?-.025:-m.h*.18):sp==='rabbit'&&moving?Math.max(0,s)*.055*speed:0,roll:sp==='duck'&&moving?.085*s*speed:0};
}
export class CityAnimals{
 constructor(scene,{load=url=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)}={}){
  this.scene=scene;this.group=new T.Group();this.group.name='Novo Santuário · fauna';scene.add(this.group);
  this.load=load;this.models=new Map();this.entries=new Map();this.alive=true;
  this.shadowGeometry=new T.CircleGeometry(1,16);this.shadowMaterial=new T.MeshBasicMaterial({color:'#263624',opacity:.18,transparent:true,depthWrite:false});
  this.shadow=new T.InstancedMesh(this.shadowGeometry,this.shadowMaterial,18);this.shadow.count=0;this.shadow.frustumCulled=false;
  this.shadow.instanceMatrix.setUsage(T.DynamicDrawUsage);this.group.add(this.shadow);this.dummy=new T.Object3D();this.stats={visible:0,near:0,far:0,fallback:0};
 }
 assets(sp){let a=this.models.get(sp);if(!a){a={...fallback(sp),model:null,loading:false,retry:0};this.models.set(sp,a);}return a;}
 async request(sp,a){
  a.loading=true;try{
   const {scene:model}=await this.load(urls[sp]);if(!this.alive){release(model);return;}
   const j=joints(model);if(!j.Torso||!j.Skull||!j.FL||!j.FR){release(model);throw Error('Incomplete rig: '+sp);}
   model.traverse(n=>{if(n.isMesh){n.castShadow=false;n.receiveShadow=false;}});a.model=model;
  }catch{a.retry=performance.now()+60000;}finally{a.loading=false;}
 }
 visible(id){return this.entries.get(id)?.pivot.visible===true;}
 update(state,viewer,reduced=false){
  const seen=new Set(),time=state?.elapsed??0,stats={visible:0,near:0,far:0,fallback:0};this.shadow.count=0;
  for(const a of state?.animals??[]){
   const {id,species:sp,x,z}=a;if(!Object.hasOwn(models,sp)||!Number.isFinite(x)||!Number.isFinite(z))continue;
   seen.add(id);let e=this.entries.get(id);const d=Math.hypot(x-viewer.x,z-viewer.z);
   if(d>49){if(e)e.pivot.visible=false;continue;}
   const art=this.assets(sp),near=d<(e?.quality==='far'?20:24);
   if(near&&!art.model&&!art.loading&&performance.now()>=art.retry)this.request(sp,art);
   const quality=near?(art.model?'near':'fallback'):'far';
   if(!e){const pivot=new T.Group();pivot.name='Animal · '+id;this.group.add(pivot);e={pivot,species:sp,quality:null};this.entries.set(id,e);}
   if(e.quality!==quality||e.species!==sp){e.pivot.clear();const model=(quality==='near'?art.model:quality==='fallback'?art.root:art.far).clone(true);e.pivot.add(model);e.joints=joints(model);if(quality==='near')prepareSupports(model,e.joints,sp);e.species=sp;e.quality=quality;}
   const scale=a.scale??1,h=Number.isFinite(a.ground)?a.ground:cityGround(x,z)+.055;
   const pose=quality==='far'?{lift:0,roll:0}:quality==='near'&&CITY_ANIMAL_POSES[sp]?authoredAnimation(e.pivot.children[0],e.joints,a,time,reduced):animation(e.joints,a,time,reduced),root=e.pivot;
   if(quality==='near'&&!CITY_ANIMAL_POSES[sp]&&a.speed>0&&a.activity!=='sleeping')pose.lift=groundSupport(root.children[0],e.joints,pose.lift);
   root.visible=true;root.position.set(x,h+pose.lift*scale,z);root.rotation.set(0,a.yaw||0,pose.roll);root.scale.setScalar(scale);stats.visible++;stats[quality]++;
   if(d<24&&this.shadow.count<this.shadow.instanceMatrix.count){
    const m=models[sp];this.dummy.position.set(x,cityGround(x,z)+.025,z);this.dummy.rotation.set(-Math.PI/2,0,-(a.yaw||0));this.dummy.scale.set(m.body[0]*1.2*scale,m.body[2]*.9*scale,1);this.dummy.updateMatrix();this.shadow.setMatrixAt(this.shadow.count++,this.dummy.matrix);
   }
  }
  for(const [id,e] of this.entries)if(!seen.has(id)){e.pivot.removeFromParent();this.entries.delete(id);}
  this.shadow.instanceMatrix.needsUpdate=true;this.stats=stats;
 }
 dispose(){this.alive=false;this.group.removeFromParent();for(const a of this.models.values()){release(a.root);a.far.geometry.dispose();if(a.model)release(a.model);}this.models.clear();this.entries.clear();this.shadow.dispose();this.shadowGeometry.dispose();this.shadowMaterial.dispose();}
}
