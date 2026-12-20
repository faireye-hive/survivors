import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BRIDGE,CAVE_BOUNDS,CAVE_LINKS,WATER_LEVEL,approachWidth,approachX,
  caveBed,caveBoundary,caveContains,caveGround,chamberRatio,islandRatio,lakeRatio,waterBoundary} from '../../../world/Cave.js';

const tau=Math.PI*2;
const earthy=[0x45382c,0x685143,0x503e32,0x775b4a,0x554a40,0x685747,0x715c4d];
const chamber=[0x3a3e35,0x575a47,0x4a5148,0x61574b,0x74705a,0x535347,0x555d53];
const rand=i=>{const n=Math.sin(i*95.233+.471)*43758.5453;return n-Math.floor(n);};
const pick=(colors,i)=>colors[Math.abs(i)%colors.length];
const clamp=v=>Math.min(1,Math.max(0,v));
const base=new T.Color(),mix=new T.Color();
function mesh(geometry,material,name){
  const m=new T.Mesh(geometry,material);m.name=name;
  m.userData.ownMaterial=m.userData.ownGeometry=true;return m;
}
const matte=(more={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:1,...more});
function surface(){
  const xyz=[],rgb=[];
  function tri(a,b,c,color,weather=1){
    xyz.push(...a,...b,...c);base.set(color).multiplyScalar(weather);
    for(let i=0;i<3;i++)rgb.push(base.r,base.g,base.b);
  }
  function quad(a,b,c,d,tone,shade=1){
    tri(a,b,c,tone,shade);tri(a,c,d,tone,shade*.935);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();return g;
  }
  return {tri,quad,geometry};
}
function floor(){
  const b=surface(),d=.63,{left,top,bottom,right}=CAVE_BOUNDS;
  const point=(x,z)=>{
    const i=Math.round((x-left)/d)+127*Math.round((z-top)/d);
    const jx=x+(rand(i*13)-.5)*.32,jz=z+(rand(i*19+7)-.5)*.32;
    return [jx,caveBed(jx,jz),jz];
  };
  for(let z=top;z<bottom;z+=d)for(let x=left;x<right;x+=d){
    if(!caveContains(x+d*.5,z+d*.5,.036))continue;
    const i=Math.round((x-left+(z-top)*137)/d),q=lakeRatio(x+.2,z+.2),isle=islandRatio(x,z)<.95;
    const stain=.5+.25*Math.sin(.42*x+.17*z)+.18*Math.cos(.41*z-.13*x);
    if(z>17)base.set(0x5e4b3d).lerp(mix.set(0x786048),stain);
    else base.set(0x414a3d).lerp(mix.set(0x627064),stain);
    if(q<1.13&&!isle)base.lerp(mix.set(0x5b6355),.26);
    if(isle)base.lerp(mix.set(0x907c58),.43);
    const a=point(x,z),e=point(x+d,z+d),sw=point(x,z+d),ne=point(x+d,z);
    if(rand(i*5)>.5)b.quad(a,sw,e,ne,base.getHex(),.95+rand(i*7)*.13);
    else b.quad(sw,e,ne,a,base.getHex(),.95+rand(i*7)*.13);
  }
  return mesh(b.geometry(),matte(),'Terra irregular e leito do lago');
}

function chamberShell(){
  const walls=surface(),ceiling=surface(),N=76;
  const rings=[{y:-.6,scale:1.008},{y:2.7,scale:1.025},{y:5.85,scale:1.00},{y:9.45,scale:.944},
    {y:11.75,scale:.768},{y:13.3,scale:.50},{y:14.1,scale:.121}];
  const ringPoint=(i,k)=>{
    const seed=(i+N)%N,[x,z]=caveBoundary(i/N*tau),r=rings[k];
    const fuzz=(rand(seed*17+k*37)-.5)*(k===0?.011:.081);
    return [x*(r.scale+fuzz),r.y+(rand(seed*7+k*21)-.5)*(k===0?.14:2.1),(z+5)*(r.scale+fuzz)-5];
  };
  for(let i=0;i<N;i++)for(let k=0;k<rings.length-1;k++){
    const [x,z]=caveBoundary((i+.5)/N*tau);
    if(k<2&&z>16&&Math.abs(x-approachX(z))<2.45)continue;
    const region=k<2?walls:ceiling,seed=i*7+k*31;
    region.quad(ringPoint(i,k),ringPoint(i+1,k),ringPoint(i+1,k+1),ringPoint(i,k+1),
      pick(k<2?chamber:earthy,seed),.68+rand(seed)*.57);
  }
  const dirt=surface(),steps=28;
  const section=(z,i)=>{
    const a=i/13*Math.PI,w=approachWidth(z),height=2.68+.36*Math.cos(z*.205)+.14*Math.sin(z*1.14);
    return [approachX(z)+w*Math.cos(a),caveBed(approachX(z),z)+height*Math.sin(a)+(i===0||i===13?-.36:0),z];
  };
  for(let j=0;j<steps;j++){
    const z=17+(34.33-17)*j/steps,t=17+(34.33-17)*(j+1)/steps;
    for(let i=0;i<13;i++){
      const ring=i<2||i>10?walls:dirt;
      ring.quad(section(z,i),section(t,i),section(t,i+1),section(z,i+1),pick(earthy,i+j*13),.82+rand(j*71+i)*.28);
    }
  }
  const p=[approachX(34.35),.7,34.38];
  for(let i=0;i<13;i++)walls.tri(p,section(34.34,i),section(34.34,i+1),pick(earthy,i));
  return {wall:mesh(walls.geometry(),matte({side:T.DoubleSide}),'Paredões esculpidos'),
    roof:mesh(ceiling.geometry(),matte({side:T.DoubleSide}),'Teto da gruta'),
    dirt:mesh(dirt.geometry(),matte({side:T.DoubleSide}),'Túnel escavado na terra')};
}

function props(){
  const box0=new T.BoxGeometry(1,1,1),chip0=new T.IcosahedronGeometry(1,0),st0=new T.CylinderGeometry(.72,.035,1,6);
  const box=box0.toNonIndexed(),chip=chip0.index?chip0.toNonIndexed():chip0.clone(),st=st0.toNonIndexed();
  for(const g of [box0,chip0,st0])g.dispose();
  const solids=[],hanging=[],emission=[];
  const m=new T.Object3D();
  function put(dest,g,col,x,y,z,w,h,d,yaw=0,tilt=0){
    const geo=g.clone();m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(0,yaw,tilt,'YXZ');m.updateMatrix();
    geo.applyMatrix4(m.matrix);base.set(col);const rgb=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)base.toArray(rgb,i);
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));dest.push(geo);
  }
  const plank=(col,x,y,z,w,h,d,yaw=0,tilt=0)=>put(solids,box,col,x,y,z,w,h,d,yaw,tilt);
  for(let i=0;i<36;i++){
    const z=BRIDGE.from+(i+.5)*(BRIDGE.to-BRIDGE.from)/36,t=rand(511+i);
    plank(pick([0x746044,0x887051,0x9a7c52,0x624e38,0x80644a],i),.05*(t-.5),
      BRIDGE.height-.061+t*.029,z,2.53+.16*t,.126,.34-.013*(i%2),t*.079-.039);
  }
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++){
      const z=BRIDGE.from+.23+j*3.20;
      plank(0x5c4932,sign*1.28,.43,z,.17,.99,.157,.12*(j%2),.07*(j%3-1));
      plank(0x9b8056,sign*1.28,.93,z,.204,.059,.188);
      if(j<4)plank(0x765b3c,sign*1.32,.744,z+1.6,.079,.089,3.20);
    }
    plank(0x483b2d,sign*.85,.12,(BRIDGE.from+BRIDGE.to)*.5,.22,.22,BRIDGE.to-BRIDGE.from);
  }
  // Low-cut stones hug the outer wall and stay outside the navigable bank.
  for(let i=0;i<82;i++){
    const [a,b]=caveBoundary(tau*i/82),r=.87+.10*rand(i+63),x=a*r,z=(b+5)*r-5;
    if(z>16&&Math.abs(x)<3.4)continue;
    const height=.31+rand(i*23)**2*1.39,w=.58+rand(i*7)*1.31;
    put(solids,chip,pick(chamber,3*i+1),x,caveBed(x,z)+height*.23,z,w,height,w*.73,tau*rand(i*8),.23*(rand(i)-.5));
    const span=1.4+3.1*rand(i*17);
    if(i%2===0)put(hanging,st,pick(earthy,i),x,10.9-span*.48,z,.41+rand(i*7),span,.66+rand(i*3),tau*rand(i));
  }
  // The only opening on the island: a framed old trapdoor and a worn standing marker.
  const x=CAVE_LINKS.house.x/50,z=CAVE_LINKS.house.y/50,y=caveGround(x,z);
  plank(0x76634b,x,y+.02,z,2.16,.24,2.02,0);
  for(let j=-3;j<=3;j++)plank(pick([0x534539,0x696046,0x5e4b34],j+3),x+j*.248,y+.17,z,.235,.105,1.56,0);
  for(const side of [-1,1]){
    plank(0x3d4841,x,y+.242,z+side*.58,1.69,.037,.115);
    for(const p of [-1,1])plank(0xa78656,x+p*.73,y+.269,z+side*.58,.078,.038,.079);
  }
  plank(0xd0a777,x,y+.32,z+.25,.23,.106,.075);
  put(solids,chip,0x8b8a67,x-1.66,y+.71,z-.69,.37,1.09,.32,1.3,-.16);
  plank(0x866d4b,x+1.39,y+.38,z+.19,.164,.75,.16,0);
  put(emission,box,0xffc998,x+1.39,y+.85,z+.19,.145,.19,.141);
  plank(0x4c4938,x+1.39,y+.995,z+.19,.238,.059,.222);
  // Lanterns in the dirt passage: enough light to read the floor and bends.
  const lamps=[[x+1.39,y+.86,z+.19,0xffb874,29,10]];
  for(let i=0;i<4;i++){
    const pz=19.3+i*3.84,px=approachX(pz)+(i%2===0?-.97:1.1);
    const py=caveBed(px,pz)+1.32;
    plank(0x564331,px,py-.12,pz,.18,.08,.20);
    put(emission,box,0xf4c386,px,py,pz,.104,.17,.109);
    plank(0x4b4435,px,py+.13,pz,.173,.047,.173);
    lamps.push([px,py,pz,0xffab61,8,6.3]);
  }
  const built=(list,name,mat)=>{const g=mergeGeometries(list);list.forEach(x=>x.dispose());return mesh(g,mat,name);};
  for(const g of [box,chip,st])g.dispose();
  return {lamps,ground:built(solids,'Ponte, rochas e alçapão',matte()),
    top:built(hanging,'Estalactites',matte()),lights:built(emission,'Lampões do abrigo',matte({emissive:'#f0b679',emissiveIntensity:.36}))};
}

function lake(){
  const positions=[],N=112;
  for(let i=0;i<N;i++){
    const [x,z]=waterBoundary(i/N*tau),[xx,zz]=waterBoundary((i+1)/N*tau);
    positions.push(0,WATER_LEVEL,-5,xx*.95,WATER_LEVEL,(zz+5)*.95-5,x*.95,WATER_LEVEL,(z+5)*.95-5);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{clock:{value:0}},
    vertexShader:`varying vec2 p; void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`
      varying vec2 p;uniform float clock;
      void main(){
        vec2 q=p-vec2(-0.65,-5.2);
        float light=exp(-dot(q*vec2(.37,.27),q*vec2(.37,.27))*.60);
        float farbank=exp(-pow((p.y+13.0+.8*sin(p.x*.28))*.31,2.));
        float w=sin(p.y*15.0+sin(p.x*2.1+clock)*1.80+clock*1.42);
        float m=sin(p.x*.7+p.y*.26+clock*.17)*.5+.5;
        float stripe=pow(w*.5+.5,21.)*(.46+.54*m);
        float second=pow(.5+.5*sin(p.y*5.7-p.x*.54+sin(p.x*.53)*2.+clock*.8),16.);
        vec3 c=mix(vec3(.020,.079,.085),vec3(.105,.276,.289),farbank*.41+light*.42);
        c+=vec3(.16,.43,.45)*stripe*(.19+light*.59+farbank*.18);
        c+=vec3(.10,.22,.21)*second*.27;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  return mesh(geo,mat,'Água com ondulações');
}

export function createLakeCave(){
  const scene=new T.Scene();scene.name='Gruta do Lago Silencioso';scene.background=new T.Color('#070e11');
  scene.fog=new T.Fog('#09171d',29,62);
  const room=new T.Group(),shell=chamberShell(),detail=props(),water=lake();
  room.add(floor(),shell.wall,shell.roof,shell.dirt,detail.ground,detail.top,detail.lights,water);
  const cutaway=[shell.roof,shell.dirt,detail.top];
  const light=new T.SpotLight(0xb3e4ff,440,38,.38,.71,2);
  light.position.set(-.9,14.3,-6);light.target.position.set(.3,.05,-4.6);
  // Low-opacity shaft from the open skylight; kept out of the top-down view.
  const beam=mesh(new T.CylinderGeometry(.64,3.0,13.35,26,1,true),
    new T.MeshBasicMaterial({color:0x9ddcff,transparent:true,opacity:.075,side:T.FrontSide,depthWrite:false,blending:T.AdditiveBlending}),'Feixe que ilumina a ilha');
  beam.position.set(-.62,7.25,-5.38);beam.rotation.z=-.058;
  room.add(beam);cutaway.push(beam);
  for(const m of cutaway)m.userData.hideInOverview=true;
  scene.add(room,light,light.target,new T.HemisphereLight('#bedaee','#6d6354',1.34));
  const fill=new T.DirectionalLight('#9cb8ac',1.05);fill.position.set(-13,14,-12);scene.add(fill);
  for(const [x,y,z,tint,strength,range] of detail.lamps){
    const lamp=new T.PointLight(tint,strength,range,2);lamp.position.set(x,y,z);scene.add(lamp);
  }
  return {scene,room,cutaway,cave:true,update(time,first,reduced){
    water.material.uniforms.clock.value=reduced?0:time;
    beam.visible=first;
  }};
}
