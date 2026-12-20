import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Geometry is baked into one vertex-colored mesh per bed, shared by all beds
// in the same state. Crop growth only changes stages, not per-frame transforms.
const METRE=50;
const WIDTH=2.75,DEPTH=1.62;
const UP=new THREE.Vector3(0,1,0);
const dummy=new THREE.Object3D();
const tint=new THREE.Color();
const from=new THREE.Vector3(),to=new THREE.Vector3();
const unitBox=new THREE.BoxGeometry(1,1,1);
const shaft=new THREE.CylinderGeometry(.5,.5,1,5);
const taper=new THREE.CylinderGeometry(.2,.56,1,5);
const leaf=new THREE.OctahedronGeometry(1,0);

function meshGeometry(stage,irrigated){
  const list=[];
  function shape(template,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const g=template.index ? template.toNonIndexed() : template.clone();
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    g.applyMatrix4(dummy.matrix);
    const n=g.attributes.position.count,colors=new Float32Array(n*3);
    tint.set(color);
    for(let j=0;j<colors.length;j+=3)tint.toArray(colors,j);
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    list.push(g);
  }
  const box=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>shape(unitBox,color,x,y,z,w,h,d,rx,ry,rz);
  function rope(x0,z0,x1,z1,y){
    from.set(x0,y,z0);to.set(x1,y,z1).sub(from);
    const length=to.length(),rot=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,to.normalize()));
    shape(shaft,0xcfab71,(x0+x1)/2,y,(z0+z1)/2,.023,length,.023,rot.x,rot.y,rot.z);
  }
  if(stage.startsWith('blocked-')){
    // Keep exposed soil/wood out of uncleared land; only the debris is drawn.
    const type=stage.slice(8);
    const random=i=>((Math.sin(i*91.7+2.7)*43758.5463)%1+1)%1;
    for(let i=0;i<19;i++){
      const x=(random(i*7)-.5)*2.39,z=(random(i*7+1)-.5)*1.37;
      const h=.16+random(i*7+2)*.28;
      if(type==='brush'||i<8){
        for(let j=0;j<4;j++)shape(leaf,[0x56763a,0x7b8c45,0x9c9f55][(i+j)%3],
          x+(j-1.5)*.037,h*.47,z,.034,h,.046,.26,j*.8,(j-1.5)*.31);
      }
    }
    if(type==='stump'){
      shape(taper,0x74503b,-.09,.32,.01,1.04,.64,.92,0,.41,-.09);
      shape(shaft,0xc39b65,-.06,.645,.01,.39,.033,.37,0,.41,-.09);
      shape(shaft,0x98724b,-.057,.664,.01,.22,.014,.22,0,.41,-.09);
      for(let j=0;j<5;j++){
        const a=j*1.25;
        shape(leaf,0x6b5138,-.1+Math.sin(a)*.33,.11,.02+Math.cos(a)*.3,.13,.14,.42,0,a);
      }
    }else if(type==='rocks'){
      for(let j=0;j<5;j++){
        const a=j*2.39,s=j===0?.59:.22+random(j+20)*.22;
        shape(leaf,[0x8b8b73,0x777f71,0x9a9680][j%3],
          Math.sin(a)*j*.226,s*.37,Math.cos(a)*j*.127,s,s*.85,s*.79,.32,a,.24);
      }
    }
  }else if(stage==='locked'){
    const x=WIDTH/2,z=DEPTH/2;
    for(const [px,pz] of [[-x,-z],[x,-z],[x,z],[-x,z]]){
      box(0x755636,px,.19,pz,.09,.38,.09,0,.09);
      shape(taper,0xc29964,px,.41,pz,.11,.11,.11);
    }
    for(const [a,b] of [[[-x,-z],[x,-z]],[[x,-z],[x,z]],[[x,z],[-x,z]],[[-x,z],[-x,-z]]]){
      const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      rope(...a,mx,mz,.24);rope(mx,mz,...b,.24);
    }
    for(const [px,pz] of [[x,-z],[-x,z]]){
      box(0x8b6139,px,.44,pz,.038,.59,.038);
      box(0xcd7e2b,px+.115,.67,pz,.25,.15,.024,0,.12,-.14);
      box(0xe7a54b,px+.07,.65,pz+.014,.062,.13,.012,0,.12,-.14);
    }
  }else{
    const x=WIDTH/2,z=DEPTH/2;
    box(0x594234,0,.025,0,WIDTH-.12,.047,DEPTH-.12);
    const planks=[0x987149,0xb08254,0x936745];
    for(const sign of [-1,1]){
      for(let j=0;j<3;j++)box(planks[j],(j-1)*WIDTH/3,.071,sign*z,WIDTH/3-.014,.138,.113);
      for(let j=0;j<2;j++)box(planks[(j+1)%3],sign*x,.073,(j-.5)*DEPTH/2,.106,.138,DEPTH/2-.014);
    }
    for(const px of [-x,x])for(const pz of [-z,z]){
      box(0x6b5038,px,.107,pz,.14,.211,.14);
      box(0xc49c6b,px,.217,pz,.149,.024,.149);
    }
    if(irrigated){
      box(0x48533f,0,.019,-z-.145,WIDTH+.07,.032,.16);
      box(0x719c9e,0,.043,-z-.145,WIDTH-.06,.013,.099);
      for(let j=0;j<4;j++)box(0xbfd8c3,(j-1.5)*.59,.053,-z-.142,.22,.006,.012);
    }
    for(let row=0;row<5;row++){
      const rowZ=(row-2)*.265;
      const earth=[0x816049,0x74513c,0x8a6247,0x785139,0x916951][row];
      for(let j=0;j<6;j++){
        const px=(j-2.5)*.414;
        box(earth,px,.064,rowZ,.43,.077,.184,0,((j+row)%3-1)*.045);
        box(0x674936,px+.077,.046,rowZ+.105,.25,.038,.058,0,((j+row)%2-.5)*.1);
      }
      for(let column=0;column<8;column++){
        const code=(row*31+column*13)%23;
        const px=(column-3.5)*.288+(code%5-2)*.012;
        const pz=rowZ+(code%7-3)*.008;
        if(stage==='empty'){
          if(code%7===0)shape(leaf,0xad8966,px,.112,pz,.045,.029,.038);
          continue;
        }
        if(stage==='sprout'){
          box(0x7d9b42,px,.143,pz,.017,.098,.017);
          shape(leaf,0x8fba42,px+.025,.176,pz,.041,.014,.021,0,.2,-.37);
          shape(leaf,0xb4cc63,px-.026,.17,pz,.036,.013,.018,0,-.28,.43);
          continue;
        }
        const ripe=stage.endsWith('-ripe');
        if(stage.startsWith('wheat')){
          for(const shift of [-1,0,1]){
            const h=(ripe?.43:.26)+(code%6)*.023;
            const bx=px+shift*.067,bz=pz+(shift===0?-.048:.025);
            const green=[0x9fa84e,0xa9b658,0xb2bd6a][code%3];
            const gold=[0xe2b652,0xf4cc6b,0xd9a448][code%3];
            box(ripe?0xa77d36:green,bx,.105+h*.36,bz,.014,h*.72,.014,0,0,shift*.06);
            shape(leaf,ripe?gold:green,bx,.105+h*.9,bz,.027,h*.22,.024,0,.22,shift*.06);
            if(ripe&&column%3===0){
              shape(leaf,0xf9d87d,bx-.017,.105+h*.89,bz+.007,.014,.054,.016,0,.22,.34);
              shape(leaf,0xe2a83d,bx+.017,.105+h*.96,bz-.007,.014,.059,.016,0,.22,-.41);
            }
          }
        }else{
          if(ripe){
            shape(taper,code%2?0xe88635:0xe76a29,px,.124,pz,.098,.126,.098,Math.PI);
            shape(leaf,0xf59c42,px,.169,pz,.052,.024,.05);
          }
          const green=[0x4e8135,0x689843,0x7cab4e][code%3],h=(ripe?.162:.104)+(code%4)*.009;
          for(const angle of [0,2.13,4.24]){
            const dx=Math.cos(angle),dz=Math.sin(angle);
            shape(leaf,green,px+dx*h*.29,.153+h*.56,pz+dz*h*.29,.034,h,.04,dz*.51,angle,-dx*.52);
            shape(leaf,0x90b357,px+dx*h*.6,.161+h*.72,pz+dz*h*.6,.025,h*.41,.032,dz*.79,angle,-dx*.79);
          }
        }
      }
    }
  }
  const result=mergeGeometries(list,false);
  for(const g of list)g.dispose();
  return result;
}

export function villageCropStage(plot,now){
  if(plot.blocked)return 'blocked-'+plot.obstacle;
  if(plot.locked)return 'locked';
  if(!plot.cropId||!Number.isFinite(plot.readyAt))return 'empty';
  if(plot.ready||now>=plot.readyAt)return plot.cropId==='carrot'?'carrot-ripe':'wheat-ripe';
  return (plot.readyAt-now)>Math.max(1,plot.durationMs||18000)*.65
    ? 'sprout' : plot.cropId==='carrot'?'carrot-growing':'wheat-growing';
}

export function createVillageFarms(){
  const group=new THREE.Group(),beds=new Map(),geometry=new Map();
  group.name='Lavouras da Zona Segura';
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
  function update(farm,anchors){
    const seen=new Set();
    const irrigated=farm?.upgrades?.some(u=>u.id==='irrigation'&&u.owned)===true;
    const now=Number.isFinite(farm?.now)?farm.now:Date.now();
    for(const plot of farm?.plots||[]){
      const anchor=anchors instanceof Map?anchors.get(plot.id):anchors?.[plot.id];
      if(!anchor||!Number.isFinite(anchor.x)||!Number.isFinite(anchor.y))continue;
      seen.add(plot.id);
      const stage=villageCropStage(plot,now),key=(irrigated&&!plot.locked?'water:':'')+stage;
      if(!geometry.has(key))geometry.set(key,meshGeometry(stage,irrigated));
      const g=geometry.get(key);
      let mesh=beds.get(plot.id);
      if(!mesh){
        mesh=new THREE.Mesh(g,material);mesh.name=plot.id;mesh.castShadow=true;mesh.receiveShadow=true;
        beds.set(plot.id,mesh);group.add(mesh);
      }else if(mesh.geometry!==g){mesh.geometry=g;}
      mesh.userData.stage=stage;
      mesh.position.set(anchor.x/METRE,anchor.elevation??.008,anchor.y/METRE);
      mesh.scale.set((anchor.width>0?anchor.width:WIDTH)/WIDTH,1,(anchor.depth>0?anchor.depth:DEPTH)/DEPTH);
    }
    for(const [id,mesh] of beds)if(!seen.has(id)){group.remove(mesh);beds.delete(id);}
  }
  function dispose(){
    group.clear();beds.clear();
    for(const g of geometry.values())g.dispose();
    geometry.clear();material.dispose();
  }
  return {group,update,dispose};
}
