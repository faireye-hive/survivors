import * as T from 'three';
import {FERRY,ISLES,pierEnd,shoreRadius,notePoint} from '../../../world/Archipelago.js';
import {hull} from './MarolaHull.js';

const TAU=Math.PI*2,axes=new T.Vector3(0,1,0),colour=new T.Color();
const lit=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide,flatShading:true});
const own=o=>{o.userData.ownMaterial=o.userData.ownGeometry=true;return o;};
function triangulated(positions,colors){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();
  return own(new T.Mesh(g,lit()));
}
function boat(){
  const [v,index,swatches,palette]=hull,points=[],colors=[];
  for(let j=0;j<index.length;j++){const n=3*index[j];points.push(v[n],v[n+1],v[n+2]);
    colour.set(palette[swatches[Math.floor(j/3)]]);colors.push(colour.r,colour.g,colour.b);}
  const b=triangulated(points,colors);b.name='Marola · bote de vela';return b;
}
// Group identical primitive geometry into one draw per kind, not per plank or leaf.
function atelier(parent){
  const bins=new Map(),dummy=new T.Object3D(),axis=new T.Vector3();
  function put(kind,x,y,z,a,b,c,color,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    if(!bins.has(kind))bins.set(kind,[]);bins.get(kind).push([dummy.matrix.clone(),color]);
  }
  function rod(x,y,z,u,v,w,r,color){
    axis.set(u-x,v-y,w-z);const size=axis.length();
    dummy.position.set((x+u)/2,(y+v)/2,(z+w)/2);dummy.scale.set(r,size,r);
    dummy.quaternion.setFromUnitVectors(axes,axis.normalize());dummy.updateMatrix();
    if(!bins.has('post'))bins.set('post',[]);bins.get('post').push([dummy.matrix.clone(),color]);
  }
  function finish(){
    for(const [kind,items] of bins){
      const geo=kind==='box'?new T.BoxGeometry(1,1,1):kind==='post'?new T.CylinderGeometry(1,1,1,8):
        kind==='roof'?new T.ConeGeometry(1,1,6):kind==='leaf'?new T.SphereGeometry(1,7,4):
          kind==='rock'?new T.IcosahedronGeometry(1,0):new T.OctahedronGeometry(1);
      const mesh=own(new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.85,flatShading:true}),items.length));
      items.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,colour.set(c));});
      mesh.computeBoundingSphere();parent.add(mesh);
    }
  }
  return {put,rod,finish};
}
function terrain(i){
  const p=[],c=[],angles=40,rings=[[0,.67],[.65,.67],[.83,.32],[1,.01],[1.08,-.32]];
  const grass=i.id==='farol'?'#839274':i.id==='coral'?'#85a969':'#a5b16c';
  function vert(j,k){const a=j*TAU/angles,[d,y]=rings[k],r=shoreRadius(i,a)*d;
    return [i.x+Math.cos(a)*r,y,i.z+Math.sin(a)*r];}
  for(let k=1;k<rings.length;k++)for(let j=0;j<angles;j++){
    const n=(j+1)%angles,base=[grass,grass,'#d6c58e','#f6dfa9','#89bda9'][k];
    for(const corners of [[[j,k-1],[n,k],[j,k]],[[j,k-1],[n,k-1],[n,k]]]){
      if(k===1&&corners[1][1]===0)continue;
      const shade=.955+.065*Math.sin(j*8+k*2);colour.set(base).multiplyScalar(shade);
      for(const q of corners){p.push(...vert(...q));c.push(colour.r,colour.g,colour.b);}
    }
  }
  return triangulated(p,c);
}
function dock(a,i){
  const {x,z,r,side:s}=i;
  for(let k=0;k<16;k++){
    const d=r*.62+k*.37;
    if(d>r+2.4)break;
    a.put('box',x,.41,z+s*d,1.75,.14,.33,k%3?'#ad8459':'#967452');
    if(k%4===0)for(const e of [-1,1])a.put('post',x+e*.78,.21,z+s*d,.095,1.04,.095,'#665343');
  }
  const end=pierEnd(i);a.put('post',x+.73,.93,end.z,.073,1.75,.073,'#5a5847');
  a.put('box',x+.73,1.92,end.z,.29,.34,.29,'#ffe7a4');a.put('roof',x+.73,2.16,end.z,.25,.25,.25,'#41646a');
}
function palm(a,x,z,h,t){
  const ex=x+.43*Math.cos(t),ez=z+.43*Math.sin(t);
  a.rod(x,.53,z,ex,h,ez,.15,'#9d7753');
  for(let j=0;j<7;j++){
    const d=t+j*TAU/7,dx=Math.cos(d),dz=Math.sin(d),l=1.4+.23*Math.sin(j*3);
    a.rod(ex,h,ez,ex+dx*l*.55,h+.33,ez+dz*l*.55,.078,'#537a55');
    a.put('leaf',ex+dx*l*.72,h+.12,ez+dz*l*.72,l*.74,.115,.28,j%2?'#5c936b':'#77a96e',0,-d,-.14);
  }
}
function addIslandDecor(a,i){
  const {x,z,id}=i;dock(a,i);
  const n=notePoint(i);a.put('box',n.x+.56,.91,n.z,.43,.71,.33,'#9e8258');a.put('box',n.x+.56,1.3,n.z,.55,.08,.45,'#e8d7a4',.19);
  if(id==='porto'){
    a.put('box',x+.5,1.35,z+1,3.5,1.46,2.3,'#a88160');a.put('box',x+.5,2.24,z+.38,4.15,.15,1.55,'#497c7a',-.35);a.put('box',x+.5,2.24,z+1.65,4.15,.15,1.55,'#416968',.35);
    a.put('box',x+.16,1.18,z-.17,.72,1.09,.065,'#334b4a');a.put('box',x+1.36,1.5,z-.18,.64,.52,.07,'#637d7d');
    for(let k=0;k<3;k++)a.put('post',x+2.65+k*.34,.93,z+.7,.23,.64,.23,'#ae805d');
    a.put('post',x+3.1,1.54,z-2,.09,1.83,.09,'#6e5744');a.put('box',x+3.1,2.13,z-2,.92,.29,.1,'#406f73');
    palm(a,x-3.8,z+2.6,3.8,1);palm(a,x+3.1,z+3.9,3.2,2);
  }else if(id==='coral'){
    for(const [dx,dz,h,t] of [[1.9,1.7,4.4,1],[-2.3,-2.9,3.7,4],[3.6,-2.1,3.4,2],[-.2,-3.7,4.1,1]])palm(a,x+dx,z+dz,h,t);
    for(let k=0;k<18;k++){const t=k*2.39,rad=4.3+k%3*.62;
      a.put('rock',x+Math.cos(t)*rad,.62,z+Math.sin(t)*rad,.22+k%2*.12,.13,.19,k%3?'#f3d7ae':'#d89079');}
  }else{
    const fx=x+.65,fz=z-1;
    for(let j=0;j<5;j++)a.put('post',fx,1.06+j*.73,fz,1.29-j*.13,.75,1.29-j*.13,j%2?'#ba7562':'#ded2b3');
    a.put('post',fx,4.72,fz,.89,.18,.89,'#535e5a');
    for(const s of [-1,1])a.put('post',fx+s*.48,5.05,fz,.065,.65,.065,'#4f5b59');
    a.put('roof',fx+.11,5.57,fz,.8,.48,.8,'#637b79',.16);
    for(let j=0;j<10;j++){const t=j*2.2;a.put('rock',x+3*Math.cos(t),.67,z+3.4*Math.sin(t),.7,.53,.58,j%2?'#72817c':'#8b9587',.1,t);}
  }
}
function water(room){
  const g=new T.PlaneGeometry(238,238);g.rotateX(-Math.PI/2);
  const m=new T.ShaderMaterial({
    uniforms:{t:{value:0}},
    vertexShader:'varying vec2 v; void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float t;
      void main(){vec2 a=v*.255;float l=sin(a.x*1.62+a.y+sin(a.y*2.2+t*.36)*.56+t*.39);
      float s=sin(a.x*.52-a.y*1.8+t*.29);float band=smoothstep(.96,.995,l)*smoothstep(.48,.88,s);
      float fine=sin(3.8*v.x+1.7*v.y+2.*sin(2.1*v.y+t*.7)+t);
      float glint=smoothstep(.89,1.,fine)*smoothstep(.67,.93,sin(v.y*2.1-v.x*.63+t*.55))*smoothstep(-.3,.6,l);
      float coast=1.-smoothstep(8.,14.,min(length(v-vec2(0.,23.)),min(length(v-vec2(-22.,-10.)),length(v-vec2(20.,-22.)))));
      vec3 col=mix(vec3(.026,.195,.246),vec3(.092,.49,.47),coast+.16*(1.+s));
      float beach=min(abs(length(v-vec2(0.,23.))-8.35),min(abs(length(v-vec2(-22.,-10.))-7.38),abs(length(v-vec2(20.,-22.))-8.18)));
      float foam=(1.-smoothstep(.02,.35,abs(beach-.22*sin(v.x*2.+t*.8))))*.33;
      gl_FragColor=vec4(mix(col,vec3(.73,.84,.72),.20*band+.18*glint+foam),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  const mesh=own(new T.Mesh(g,m));mesh.position.y=-.025;room.add(mesh);return m;
}
function makeAnimals(room){
  const gull=new T.Group(),crab=new T.Group(),seal=new T.Group();
  let b=atelier(gull);b.put('leaf',0,0,0,.11,.1,.23,'#f1efdf');
  for(const s of [-1,1]){b.rod(0,.025,0,s*.36,.14,.06,.055,'#eeeee3');b.rod(s*.36,.14,.06,s*.62,.07,.1,.037,'#4a626a');}
  b.put('rock',0,0,-.23,.042,.04,.1,'#dba055');b.finish();
  b=atelier(crab);b.put('leaf',0,0,0,.33,.17,.22,'#d8795e');
  for(const s of [-1,1]){for(let j=0;j<3;j++)b.rod(s*.15,0,j*.12-.08,s*(.40+j*.027),-.09,j*.11-.10,.024,'#ad5747');
    b.put('rock',s*.31,.08,-.20,.135,.105,.13,'#ec936f');b.put('rock',s*.12,.14,-.14,.04,.045,.04,'#39494a');}b.finish();
  b=atelier(seal);b.put('leaf',0,0,0,.34,.29,.66,'#869696');b.put('leaf',0,.17,-.52,.24,.24,.22,'#a2aca3');
  for(const s of [-1,1]){b.put('leaf',s*.27,-.1,.02,.22,.065,.15,'#5d7477',0,s*.34);b.put('leaf',s*.12,-.1,.57,.16,.065,.22,'#60777a',0,s*.2);
    b.put('rock',s*.104,.23,-.71,.03,.031,.027,'#2e4347');}b.put('rock',0,.13,-.75,.057,.04,.042,'#35474c');b.finish();
  room.add(gull,crab,seal);return {gull,crab,seal};
}
export function buildArchipelago(){
  const scene=new T.Scene(),room=new T.Group();scene.name='Carta das Três Marés';scene.background=new T.Color('#a5c8ca');scene.fog=new T.Fog('#a5c8ca',49,108);
  scene.add(room,new T.HemisphereLight('#fff1d7','#83a6a0',2.14));
  const sun=new T.DirectionalLight('#ffdfa6',2.12);sun.position.set(-21,33,-12);scene.add(sun);
  const sky=own(new T.Mesh(new T.SphereGeometry(89,26,12),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir;void main(){dir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;void main(){vec3 d=normalize(dir);float h=smoothstep(-.08,.67,d.y);
      vec3 col=mix(vec3(.83,.78,.64),vec3(.22,.54,.67),h);
      float sun=dot(d,normalize(vec3(-.38,.23,-.91)));col+=vec3(.32,.22,.10)*pow(max(0.,sun),35.);
      col=mix(col,vec3(1.4,1.22,.78),smoothstep(.998,.999,sun));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  })));sky.renderOrder=-2;room.add(sky);
  const w=water(room),a=atelier(room);
  ISLES.forEach(i=>{room.add(terrain(i));addIslandDecor(a,i);});
  for(const [d,x,z,y] of [[.42,4.2,4,2.6],[1.9,11,6,6],[2.9,7,6,3.4],[4.3,9,5,4],[5.4,8,5,6.1]]){
    for(let j=-2;j<=2;j++){const t=d+j*.065,r=65+3*Math.sin(j*7);
      a.put('rock',r*Math.cos(t),-.8,r*Math.sin(t),x+2-Math.abs(j),y*(1.1-Math.abs(j)*.22),z,'#809ca0',.04,t);}
  }
  for(let j=0;j<7;j++){const t=.61+j*.88;for(let k=0;k<4;k++){
    a.put('leaf',55*Math.cos(t)+k*1.8,7.3+j%3*.85+Math.sin(k*1.93)*.45,55*Math.sin(t),2.7,.9+.3*Math.sin(k),1.55,'#eaddc4',0,t);}}

  a.finish();const animals=makeAnimals(room),ship=boat();room.add(ship);
  const mark=new T.Group(),mb=atelier(mark);mb.put('post',0,.09,0,.09,.19,.09,'#edb894');mb.put('post',0,.23,0,.048,.14,.048,'#c85441');mb.finish();room.add(mark);
  return {scene,room,cutaway:[],sea:true,update(r,reduced){
    const time=reduced?0:r.time;w.uniforms.t.value=time;const b=r.boat;sky.position.set(r.actor.x/50,0,r.actor.y/50);
    ship.position.set(b.x,.035+.039*Math.sin(time*1.3),b.z);ship.rotation.set(.016*Math.sin(time*1.52),-b.yaw,.026*Math.sin(time*1.19));
    mark.visible=Boolean(r.cast);if(r.cast){const bite=r.cast.age>=r.cast.start&&r.cast.age<=r.cast.end;
      mark.position.set(b.x+Math.sin(b.yaw+.32)*3,bite?-.16:.04,b.z-Math.cos(b.yaw+.32)*3);}
    const {gull,crab,seal}=animals;gull.position.set(-2.6+Math.cos(time*.54)*.75,2.35+.14*Math.sin(time*2.8),22.4+Math.sin(time*.54)*.55);gull.rotation.y=-time*.54;
    crab.position.set(-24.65+.30*Math.sin(time*.72),.82,-9.3);seal.position.set(17.34,.94,-21.5);seal.rotation.z=.025*Math.sin(time*1.2);
  }};
}
export function createFerryMarker(){
  const root=new T.Group(),a=atelier(root);
  a.put('post',0,.89,0,.11,1.78,.11,'#685841');a.put('box',0,1.82,0,1.29,.57,.11,'#37666c');a.put('box',0,1.83,.07,.78,.085,.04,'#e9d69c');
  a.put('roof',.11,2.03,.06,.21,.29,.12,'#fff0c7');a.put('post',-.67,.30,.18,.19,.61,.19,'#937753');a.finish();
  root.position.set(FERRY.x/50,0,FERRY.y/50);return root;
}
