import * as T from 'three';
import {FERRY,ISLES,pierEnd,shoreRadius,notePoint,groundAt} from '../../../world/Archipelago.js';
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
// Folded palm frond, shared across islands. The centre rib rises then
// drops towards a tapered tip, without sphere-shaped leaf blobs.
function frondGeometry(){
  const p=[],idx=[],sections=[[0,0,.027],[.19,.22,.17],[.43,.28,.22],[.69,.14,.16],[.87,-.11,.085],[1,-.39,0]];
  for(const [x,y,w] of sections)p.push(x,y-.06,-w,x,y+.045,0,x,y-.06,w);
  for(let k=0;k<sections.length-1;k++){const a=k*3,b=a+3;idx.push(a,b,a+1,a+1,b,b+1,a+1,b+1,a+2,a+2,b+1,b+2);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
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
          kind==='rock'?new T.IcosahedronGeometry(1,0):kind==='frond'?frondGeometry():kind==='rope'?new T.TorusGeometry(1,.16,5,10):new T.OctahedronGeometry(1);
      const mesh=own(new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.85,flatShading:true,side:kind==='frond'?T.DoubleSide:T.FrontSide}),items.length));
      items.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,colour.set(c));});
      mesh.computeBoundingSphere();parent.add(mesh);
    }
  }
  return {put,rod,finish};
}
function terrain(i){
  const p=[],c=[],angles=64,rings=[[0,.67],[.24,.67],[.46,.67],[.65,.67],[.83,.32],[1,.01],[1.08,-.32]];
  const grass=i.id==='farol'?'#839274':i.id==='coral'?'#85a969':'#a5b16c';
  function vert(j,k){const a=j*TAU/angles,[d,y]=rings[k],r=shoreRadius(i,a)*d;
    return [i.x+Math.cos(a)*r,y,i.z+Math.sin(a)*r];}
  for(let k=1;k<rings.length;k++)for(let j=0;j<angles;j++){
    const n=(j+1)%angles,base=k<=3?grass:k===4?'#d6c58e':k===5?'#f6dfa9':'#89bda9';
    for(const corners of [[[j,k-1],[n,k],[j,k]],[[j,k-1],[n,k-1],[n,k]]]){
      if(k===1&&corners[1][1]===0)continue;
      for(const q of corners){const [u,v]=q;const shade=v===0?1:.98+(v<=3?.075:.025)*Math.sin(u*2.17+v*4.29);
        colour.set(base).multiplyScalar(shade);p.push(...vert(...q));c.push(colour.r,colour.g,colour.b);}
    }
  }
  if(i.id==='porto'){
    // The beach trail and small meadow grasses are baked into the same static
    // mesh as the island. No new scene node or per-frame work.
    const triangle=(points,col)=>{colour.set(col);for(const q of points){p.push(...q);c.push(colour.r,colour.g,colour.b);}};
    const edge=(j,side)=>[i.x+.055*Math.sin(j*.82)+side*(.66+.045*Math.sin(j*1.27)),.678,i.z-4.72+j*.245];
    for(let j=0;j<18;j++){
      const col=j%4===0?'#cbbd98':'#c8b992';
      triangle([edge(j,-1),edge(j+1,-1),edge(j,1)],col);
      triangle([edge(j,1),edge(j+1,-1),edge(j+1,1)],col);
    }
    for(let j=0;j<132;j++){
      const t=j*2.399963,rad=1.65+2.92*((j*.61803398875)%1),x=i.x+rad*Math.cos(t),z=i.z+rad*Math.sin(t);
      if(Math.abs(x-i.x)<1.12||Math.abs(x-i.x-.5)<2.1&&Math.abs(z-i.z-1)<1.6||Math.hypot(x-i.x-3.1,z-i.z+2)<.8||Math.hypot(x-i.x+2.6,z-i.z+.6)<.8)continue;
      const y=groundAt(i,x,z);if(y<.64)continue;
      for(let k=0;k<3;k++){
        const a=t+k*2.094,dx=Math.cos(a),dz=Math.sin(a),h=.10+.035*Math.sin(j*2+k);
        triangle([[x-.035*dz,y+.005,z+.035*dx],[x+.035*dz,y+.005,z-.035*dx],[x+.09*dx,y+h,z+.09*dz]],k%2?'#829b53':'#9dad58');
      }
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
    if(k%4===0)for(const e of [-1,1]){
      // Bollards stay outside the collision-valid centre lane, with ropes
      // only on the taller end posts; no rail bisects the pier.
      a.put('post',x+e*.80,.20,z+s*d,.085,1.1,.085,'#665343');
      {a.put('post',x+e*.80,.73,z+s*d,.10,.31,.10,'#8b6848');
        for(let j=0;j<2;j++)a.put('rope',x+e*.80,.75+j*.043,z+s*d,.105,.105,.105,'#dcb97b',Math.PI/2);}
    }
    for(const e of [-1,1])a.put('post',x+e*.64,.492,z+s*d,.019,.018,.019,'#67675c');
  }
  const end=pierEnd(i);a.put('post',x+.73,.93,end.z,.073,1.75,.073,'#5a5847');
  a.put('box',x+.73,1.92,end.z,.29,.34,.29,'#ffe7a4');a.put('roof',x+.73,2.16,end.z,.25,.25,.25,'#41646a');
}
function palm(a,x,z,h,t){
  const ex=x+.48*Math.cos(t),ez=z+.48*Math.sin(t),height=h-.53;
  for(let j=0;j<10;j++){
    const f=j/10,g=(j+1)/10,r=.17-.045*f;
    const xx=x+(ex-x)*f*f,zz=z+(ez-z)*f*f,xx2=x+(ex-x)*g*g,zz2=z+(ez-z)*g*g;
    a.rod(xx,.53+height*f,zz,xx2,.53+height*g,zz2,r,j%2?'#ad8655':'#a67c4e');
    a.rod(xx2,.53+height*g-.055,zz2,xx2,.53+height*g+.025,zz2,r*1.035,'#765536');
  }
  for(let j=0;j<10;j++){
    const d=t+j*TAU/10,l=1.7+.24*Math.sin(j*3);
    a.put('frond',ex,h+.02,ez,l,1.15,1.17,j%2?'#568a48':'#3d7850',0,-d,-.10);
    if(j%2===0)a.put('frond',ex,h+.09,ez,l*.75,.89,.9,'#83a74e',0,-d-.23,.19);
  }
  for(let k=0;k<3;k++)a.put('rock',ex+.12*Math.cos(k*TAU/3),h-.12,ez+.14*Math.sin(k*TAU/3),.17,.17,.16,'#80542c');
}
function portStation(a,i){
  const {x,z}=i,wall='#e5c78d',beam='#694b36',roof='#447c76';
  // The original collision envelope is unchanged. This is a closed port
  // office, not a new enterable house.
  a.put('box',x+.5,1.82,z+1,3.5,2.3,2.3,wall);
  for(const side of [-1,1]){
    const fx=x+.5+side*1.69;
    for(const dz of [-.11,2.1])a.put('box',fx,1.83,z+dz,.14,2.34,.15,beam);
    a.put('box',fx,1.02,z+1,.12,.27,2.29,'#8a8069');
    a.put('box',fx,2.86,z+1,.13,.15,2.29,beam);
  }
  const face=z-.165;
  for(const f of [-1.18,.60,2.18])a.put('box',x+f,1.83,face,.14,2.32,.11,beam);
  for(const y of [.81,2.87])a.put('box',x+.5,y,face,3.5,.15,.15,beam);
  for(const f of [-1.18,2.18])a.put('box',x+f*.85+.075,2.72,face,.105,.55,.12,beam,0,0,f<0?-.72:.72);
  for(let j=0;j<6;j++)a.put('box',x-.04+j*.12,1.70,face-.062,.116,2.05,.085,j%2?'#355e50':'#416b57');
  a.put('box',x+.26,2.74,face-.10,.84,.12,.13,beam);
  for(const f of [-.11,.64])a.put('box',x+f,1.74,face-.10,.09,2.01,.12,beam);
  a.put('post',x+.52,1.63,face-.13,.034,.1,.034,'#d9b16b',Math.PI/2);
  a.put('box',x+1.48,2.07,face-.055,.69,.76,.10,'#263c40');
  for(const y of [1.73,2.07,2.43])a.put('box',x+1.48,y,face-.12,.78,.075,.1,beam);
  for(const f of [1.08,1.48,1.87])a.put('box',x+f,2.08,face-.115,.07,.76,.10,beam);
  for(const f of [.91,2.05]){
    a.put('box',x+f,2.08,face-.07,.23,.77,.08,'#507a59',0,f<1?-.30:.30);
    for(let k=0;k<5;k++)a.put('box',x+f,1.81+.128*k,face-.126,.22,.028,.035,'#8aa77b');
  }
  // Each roof board has independently varied colour and a small fascia.
  for(let j=0;j<13;j++)for(const side of [-1,1]){
    const fx=x-1.48+j*.329;
    a.put('box',fx,3.24,z+1.03+side*.71,.318,.12,1.61,j%4===0?'#3e706b':j%3===0?'#50877f':roof,side<0?-.36:.36);
    a.put('box',fx,2.96,z+1.03+side*1.43,.318,.09,.13,'#614f3c');
  }
  a.put('box',x+.5,3.53,z+1.03,4.35,.13,.18,'#38615b');
  for(let j=0;j<7;j++)a.put('box',x-.86+j*.24,2.71,z-.49,.239,.055,.84,j%2?'#e8d6a1':'#4c8274',-.22);
  for(const f of [-.86,.58])a.rod(x+f,2.36,face-.08,x+f,2.66,z-.84,.055,beam);
  // Recessed lantern and coiled rope on the wall, safely out of the walk path.
  a.put('box',x-.78,2.35,face-.10,.19,.24,.17,'#edcb85');
  a.put('roof',x-.78,2.52,face-.10,.15,.13,.15,'#3d5650');
  a.put('rope',x-.63,1.70,face-.10,.16,.24,.13,'#c9a16b');
  // Low pavers rise with the existing surface and keep a clear walking lane.
  for(let j=0;j<11;j++){
    const zz=z-4.9+j*.43,xx=x+.09*Math.sin(j*2.2);
    a.put('post',xx,groundAt(i,xx,zz)+.012,zz,.43+.055*Math.sin(j),.021,.216,j%3?'#b5a68b':'#cbbba1',0,j*.29);
  }
  // Coastal clumps, each a few folded leaves. Sparse, below ankle/knee level.
  for(let j=0;j<40;j++){
    const t=j*2.399,rad=2.7+(j%7)*.43,gx=x+Math.cos(t)*rad,gz=z+Math.sin(t)*rad;
    if(Math.abs(gx-x)<1.7||Math.hypot(gx-(x+3.1),gz-(z-2))<1.6||Math.hypot(gx-(x-2.6),gz-(z-.6))<1.4||Math.abs(gx-(x+.5))<2.1&&Math.abs(gz-(z+1))<1.65)continue;
    const gy=groundAt(i,gx,gz);
    for(let k=0;k<7;k++){const d=t+k*TAU/7;
      a.put('frond',gx,gy+.03,gz,.27+(k%3)*.09,.46,.34,k%2?'#9aaa59':'#648944',0,-d,.68);}
    if(j%4===0)a.put('rock',gx+.21,gy+.057,gz-.12,.16,.075,.12,'#d9c4a2');
  }
  for(const [xx,zz] of [[x-1.08,z+.16],[x+2.03,z+.34]]){
    a.put('post',xx,1.01,zz,.25,.69,.25,'#a46d42');
    for(const h of [.79,1.24])a.put('post',xx,h,zz,.263,.048,.263,'#5a6a62');
  }
  // Crossbar and fish emblem on the existing return sign.
  a.put('post',x+3.1,1.54,z-2,.09,1.83,.09,'#6e5744');
  a.put('box',x+3.1,2.20,z-2,.98,.37,.105,'#3c7676');
  a.put('leaf',x+3.05,2.20,z-2.069,.24,.082,.02,'#ecce8d');
  a.put('rock',x+3.28,2.20,z-2.069,.09,.08,.019,'#ecce8d',0,0,Math.PI/4);
  palm(a,x-3.8,z+2.6,4.7,1);palm(a,x+3.1,z+3.9,4.3,2);
}
function addIslandDecor(a,i){
  const {x,z,id}=i;dock(a,i);
  const n=notePoint(i);a.put('box',n.x+.56,.91,n.z,.43,.71,.33,'#9e8258');a.put('box',n.x+.56,1.3,n.z,.55,.08,.45,'#e8d7a4',.19);
  if(id==='porto'){
    portStation(a,i);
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
