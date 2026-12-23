import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ORCHARD_TREES,ORCHARD_STALL} from '../../world/Orchard.js';
import {villageElevation} from '../../world/VillageElevation.js';

const bark=0x795438,wood=0xb58a60,pale=0xe8ce9a;
const themes={
  pear:{leaf:[0x527738,0x658c3d,0x83a64d],bloom:0xffeed1,fruit:0xf5bc48},
  plum:{leaf:[0x49664c,0x547650,0x739057],bloom:0xefc0dd,fruit:0x9155a5},
  apple:{leaf:[0x526d35,0x678145,0x8c9e49],bloom:0xffc6b3,fruit:0xd95540}
};
// Bake each tree/stand to one mesh. Geometry changes only at growth boundaries;
// no lights, billboards, texture fetches or one-object-per-fruit updates.
function kit(){
  const primitive={box:new T.BoxGeometry(1,1,1),pole:new T.CylinderGeometry(.37,.5,1,7),
    petal:new T.OctahedronGeometry(1,0),fruit:new T.IcosahedronGeometry(1,0),crown:new T.IcosahedronGeometry(1,1),disc:new T.CylinderGeometry(.49,.5,1,10)};
  const original=Object.values(primitive),pieces=[],node=new T.Object3D(),shade=new T.Color();
  function add(k,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const src=primitive[k],g=src.index?src.toNonIndexed():src.clone();
    node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.set(rx,ry,rz);node.updateMatrix();
    g.applyMatrix4(node.matrix);
    const colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=9){
      const fac=k==='crown'?.9+.13*(.5+.5*Math.sin(i*.82+x*3)):1;
      shade.set(c).multiplyScalar(fac);
      for(let j=0;j<3;j++)shade.toArray(colors,i+3*j);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g);
  }
  function branch(a,b,r,c=bark){
    const va=new T.Vector3(...a),vb=new T.Vector3(...b),dir=vb.clone().sub(va);
    const mid=va.lerp(vb,.5),len=dir.length(),
      rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    add('pole',c,mid.x,mid.y,mid.z,r,len,r,rot.x,rot.y,rot.z);
  }
  function finish(){
    const g=mergeGeometries(pieces,false);for(const p of pieces)p.dispose();pieces.length=0;return g;
  }
  return {add,branch,finish,dispose:()=>original.forEach(g=>g.dispose())};
}
function treeGeometry(k,id,stage){
  const {add,branch}=k,t=themes[id],idx=ORCHARD_TREES.findIndex(x=>x.id===id),phase=.43+idx*.87;
  add('disc',0x896847,0,.015,0,1.37,.048,1.08,0,phase);
  add('disc',0x78553e,-.05,.037,.01,1.03,.026,.84,0,.1);
  for(let i=0;i<5;i++){
    const a=i*1.27+.44;
    branch([.01,.24,0],[.36*Math.sin(a),.055,.3*Math.cos(a)],.10,i%3===0?wood:bark);
  }
  branch([0,.03,.01],[.14,.92,0],.34);
  branch([.14,.87,0],[-.04,1.53,-.11],.24);
  branch([-.04,1.5,-.11],[.13,2.12,-.06],.13);
  add('pole',pale,.13,2.12,-.06,.11,.04,.1);
  // Small numbered ribbon in the shared species palette, visible even on the dormant stock.
  branch([.5,.02,.18],[.5,.99,.18],.063,wood);
  add('box',stage==='bare'?0xc4a57a:t.fruit,.49,.77,.2,.29,.19,.034,0,phase*.2,-.11);
  if(stage!=='bare'){
    add('pole',0xd1b477,.057,1.22,-.048,.25,.11,.245,0,0,.19);
  }
  for(let i=0;i<6;i++){
    const a=phase+i*2.4,h=1.10+i*.139,spread=.76+(i%3)*.095;
    const x=Math.sin(a),z=Math.cos(a),ex=x*spread,ez=z*spread*.89,ey=h+.34+(i%2)*.20;
    branch([.07,h-0.06,-.03],[ex*.57,h+.14,ez*.57],.125);
    branch([ex*.56,h+.14,ez*.56],[ex,ey,ez],.092);
    branch([ex*.73,h+.22,ez*.73],[ex*.79+.18*z,ey+.14,ez*.79-.18*x],.065);
    if(stage==='bare'){add('fruit',wood,ex,ey,ez,.042,.037,.04);continue;}
    const w=.5+.06*((i+idx)%3);
    add('crown',t.leaf[i%3],ex*.88,ey+.22,ez*.88,w,.32+((i+1)%3)*.04,w*.86,.21,a,.12);
    add('fruit',t.leaf[(i+2)%3],ex+.18*z,ey+.32,ez-.18*x,.34,.28,.31,0,a);
    for(let j=0;j<3;j++){
      const aa=a+(j-1)*.68,px=ex*.87+.31*Math.sin(aa),pz=ez*.87+.29*Math.cos(aa);
      if(stage==='bloom'){
        for(let b=0;b<4;b++){
          const r=b*Math.PI*.5;
          add('petal',t.bloom,px+.041*Math.sin(r),ey+.20+.041*Math.cos(r),pz,.052,.057,.04);
        }
        add('petal',0xdfba66,px,ey+.2,pz+.023,.028,.028,.028);
      }else if(stage==='ripe'){
        const fy=ey-.025+(j%2)*.055;
        branch([px,fy,pz],[px+.01,fy+.14,pz],.028,wood);
        add('fruit',t.fruit,px,fy-.042,pz,id==='plum'?.082:.095,id==='pear'?.127:.094,.089,.03,a,.1);
        if(id==='pear')add('fruit',t.fruit,px,fy+.032,pz,.058,.077,.053);
      }
    }
  }
  if(stage!=='bare')add('crown',t.leaf[2],.07,2.40,-.04,.54,.44,.48,0,phase);
  return k.finish();
}
function stationGeometry(k){
  const {add,branch}=k;
  for(const v of [-1,1]){
    branch([v*.70,0,.21],[v*.70,1.82,.21],.102);
    branch([v*.70,.03,-.39],[v*.70,.8,-.39],.09);
  }
  add('box',0x654835,0,.62,0,1.65,.16,.74);
  for(let i=0;i<5;i++)add('box',i%2?0xb18a5f:0xc49c68,0,.729,(i-2)*.146,1.66,.085,.138);
  // Cream-and-sage awning, warm valance facing the fields.
  for(let i=0;i<7;i++){
    const x=(i-3)*.26,c=i%2?0xf2dfa8:0x558779;
    add('box',c,x,1.72,-.18,.262,.06,1.04,-.22);
    add('box',c,x,1.55,-.67,.25,.17,.036);
  }
  branch([-.77,1.77,.21],[.77,1.77,.21],.09,wood);
  for(let b=0;b<3;b++){
    const x=(b-1)*.50;add('box',bark,x,.80,0,.45,.058,.44);
    for(const sign of [-1,1]){
      add('box',wood,x,.86,sign*.207,.45,.15,.035);
      add('box',wood,x+sign*.21,.86,0,.036,.15,.4);
    }
    for(let n=0;n<4;n++)add('fruit',[0xd3a45a,0x95608a,0xc36a50][b],
      x+(n%2-.5)*.15,.94,(Math.floor(n/2)-.5)*.13,.09,.083,.09);
  }
  return k.finish();
}
export function createOrchardScenery(){
  const root=new T.Group(),k=kit(),cache=new Map(),trees=new Map(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  root.name='Pomar da Cooperativa';
  function place(geometry,spot){
    const mesh=new T.Mesh(geometry,mat);mesh.name=spot.name;mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.position.set(spot.x/50,villageElevation(spot.x/50,spot.y/50),spot.y/50);root.add(mesh);return mesh;
  }
  const stall=stationGeometry(k);place(stall,ORCHARD_STALL);
  function update(view){
    for(const t of view?.trees??[]){
      const key=t.id+':'+t.stage;
      if(!cache.has(key))cache.set(key,treeGeometry(k,t.id,t.stage));
      const mesh=trees.get(t.id)??place(cache.get(key),t);
      trees.set(t.id,mesh);mesh.geometry=cache.get(key);mesh.userData.orchardStage=t.stage;
    }
  }
  function dispose(){
    root.clear();trees.clear();for(const g of cache.values())g.dispose();cache.clear();stall.dispose();mat.dispose();k.dispose();
  }
  return {root,update,dispose};
}
