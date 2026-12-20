import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {VOLCANO as V,VOLCANO_BRIDGE_YAW,trailDistance,volcanoCraterRadius,volcanoMantleRadius,
  volcanoRock,volcanoTrail} from '../../world/Volcano.js';
import {createVolcanoBridge} from './assets/VolcanoBridge.js';

const TAU=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=v=>Math.min(1,Math.max(0,v));
const random=i=>{const a=Math.sin(i*83.53+.73)*43758.5453;return a-Math.floor(a);};
const col=new T.Color(),scratch=new T.Color();
const bands=[0x474247,0x4f4244,0x3d393b,0x625053,0x5d4a49,0x484144,0x6c564e,0x544140];
function mark(mesh){
  mesh.userData.ownMaterial=true;mesh.userData.ownGeometry=true;return mesh;
}
function volcanoTerrain(){
  const xyz=[],rgb=[],div=132,rings=83;
  function vertex(i,j){
    const a=i/div*TAU,rad=volcanoMantleRadius(a);
    const r=j===0?0:rad*(j/rings)**1.03;
    const x=V.x+r*Math.cos(a),z=V.z+r*Math.sin(a),raw=volcanoRock(x,z);
    // The outer ash apron sinks into the ordinary world floor, not a hard seam.
    return {x,y:raw-.047,z,a,r,raw};
  }
  function tri(a,b,c,k){
    const mid=(a.y+b.y+c.y)/3,d=(a.r+b.r+c.r)/3;
    const phase=mid*.64+.56*Math.sin(a.a*5)+d*.18;
    const band=bands[((Math.floor(phase*1.43)%bands.length)+bands.length)%bands.length];
    for(const p of [a,b,c]){
      xyz.push(p.x,p.y,p.z);
      col.set(band);
      const ash=clamp((p.r-22)/12);
      col.lerp(scratch.set(0x6d5845),ash*.90);
      if(d<10.3)col.lerp(scratch.set(0x9b5746),clamp((V.deck-mid)/3.4)*.56);
      // Weather is continuous across cells, with basalt facets on top.
      const noise=.87+.13*Math.sin(p.a*11+p.r*.29)+.055*Math.cos(p.r*1.26-p.a*10);
      col.multiplyScalar(noise+random(k)*.12);rgb.push(col.r,col.g,col.b);
    }
  }
  for(let i=0;i<div;i++)for(let j=0;j<rings;j++){
    const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1),k=i*127+j;
    if(j>0)tri(a,b,d,k);
    tri(b,c,d,k+441);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const prop=mark(new T.Mesh(g,new T.MeshStandardMaterial({roughness:.98,vertexColors:true})));
  prop.name='Estratos da montanha';prop.receiveShadow=true;return prop;
}
function climb(){
  const xyz=[],rgb=[],steps=262,width=7;
  const point=(t,j)=>{
    const lateral=(j/(width-1)-.5)*2*(V.trailHalf-.09) + .03*Math.sin(t*141+j*.73);
    const {x,z}=volcanoTrail(t,lateral);
    return [x,Math.max(.01,volcanoRock(x,z)+.023),z];
  };
  for(let i=0;i<steps;i++)for(let j=0;j<width-1;j++){
    const a=point(i/steps,j),b=point((i+1)/steps,j),c=point((i+1)/steps,j+1),d=point(i/steps,j+1);
    const edge=Math.abs((j+.5)/(width-1)-.5);
    col.set(0xad8966);
    const weather=.18+.11*Math.sin(i*.059)+.047*Math.sin(i*.21+j*.59);
    col.lerp(scratch.set(0x735643),clamp(weather+Math.max(0,edge-.17)*1.9));
    col.multiplyScalar(.94+random(i*31+j)*.12);
    for(const p of [a,d,b,b,d,c]){xyz.push(...p);rgb.push(col.r,col.g,col.b);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const path=mark(new T.Mesh(g,new T.MeshStandardMaterial({roughness:1,vertexColors:true,side:T.DoubleSide})));
  path.receiveShadow=true;path.name='Estrada de cinza até a cratera';return path;
}
function decorations(){
  const stock=[new T.IcosahedronGeometry(1,0),new T.CylinderGeometry(.28,1,1,5),new T.BoxGeometry(1,1,1)];
  const geometry=stock.map(g=>g.index?g.toNonIndexed():g.clone());
  stock.forEach(g=>g.dispose());
  const solid=[],hot=[],node=new T.Object3D();
  function put(list,kind,c,x,y,z,sx,sy,sz,angle=0,tilt=0){
    const t=geometry[kind].clone();
    node.position.set(x,y,z);node.scale.set(sx,sy,sz);node.rotation.set(0,angle,tilt,'YXZ');node.updateMatrix();t.applyMatrix4(node.matrix);
    const colors=new Float32Array(t.attributes.position.count*3);col.set(c);
    for(let i=0;i<colors.length;i+=3)col.toArray(colors,i);
    t.setAttribute('color',new T.BufferAttribute(colors,3));list.push(t);
  }
  for(let i=0;i<145;i++){
    const a=random(i*79+7)*TAU,r=12.6+random(i*39+41)*18.2,x=V.x+r*Math.cos(a),z=V.z+r*Math.sin(a);
    const h=.20+random(i*7)**2*(r<22?2.45:1.30),w=.33+random(i*13)*1.30;
    if(trailDistance(x,z)<V.trailHalf+w+.15)continue;
    put(solid,i%6===0?1:0,bands[i%bands.length],x,volcanoRock(x,z)+h*.03,z,w,h,w*.76,a,.22*(random(i+4)-.5));
  }
  for(let i=1;i<13;i++){
    const t=i/13,offset=(i%2===0?1:-1)*(V.trailHalf+.40),{x,z}=volcanoTrail(t,offset),y=volcanoRock(x,z);
    put(solid,1,0x574744,x,y+.21,z,.51,.51,.50,random(i)*TAU);
    put(solid,2,0x433236,x,y+.58,z,.118,.70,.113,.3);
    put(hot,2,0xffa155,x,y+.98,z,.149,.167,.143,.3);
    put(solid,2,0x594137,x,y+1.14,z,.24,.05,.23,.3);
  }
  // A pair of basalt cairns marks the start of the route without a menu.
  for(const side of [-1,1]){
    const {x,z}=volcanoTrail(0,side*(V.trailHalf+.72));
    for(let j=0;j<4;j++){
      const scale=.89-.15*j;
      put(solid,0,bands[j],x+.08*Math.cos(j*2.1),volcanoRock(x,z)+j*.33+.18,z,scale,.32,scale*1.06,j*.71,.12*j);
    }
    put(hot,2,0xf1ab61,x,volcanoRock(x,z)+1.42,z,.18,.2,.17,side);
  }
  geometry.forEach(g=>g.dispose());
  function finish(list,name,material){
    const g=mergeGeometries(list);list.forEach(p=>p.dispose());
    const m=mark(new T.Mesh(g,material));m.name=name;return m;
  }
  return [
    finish(solid,'Detritos de basalto e balizas',new T.MeshStandardMaterial({vertexColors:true,roughness:1})),
    finish(hot,'Brasas da subida',new T.MeshBasicMaterial({vertexColors:true}))
  ];
}
function lavaSurface(){
  const xyz=[],N=96;
  for(let i=0;i<N;i++){
    const a=i/N*TAU,b=(i+1)/N*TAU,ra=volcanoCraterRadius(a)+.16,rb=volcanoCraterRadius(b)+.16;
    xyz.push(V.x,V.lava,V.z,V.x+rb*Math.cos(b),V.lava,V.z+rb*Math.sin(b),V.x+ra*Math.cos(a),V.lava,V.z+ra*Math.sin(a));
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const m=new T.ShaderMaterial({
    uniforms:{uTime:{value:0},center:{value:new T.Vector2(V.x,V.z)}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 p;uniform float uTime;uniform vec2 center;
      vec2 h(vec2 n){return fract(sin(vec2(dot(n,vec2(127.1,311.7)),dot(n,vec2(269.5,183.3))))*43758.5453);}
      void main(){
        vec2 q=(p-center)*1.18;
        q+=vec2(sin(q.y*.48+uTime*.34),cos(q.x*.54-uTime*.26))*.53;
        vec2 cell=floor(q),f=fract(q);
        float first=9.,second=9.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 k=vec2(float(i),float(j)),d=k+(h(cell+k)*.68+.16)-f;float dist=dot(d,d);
          if(dist<first){second=first;first=dist;}else if(dist<second)second=dist;
        }
        float edge=sqrt(second)-sqrt(first),core=1.-smoothstep(.015,.155,edge);
        float hot=1.-smoothstep(.018,.065,edge);
        float flow=.76+.24*sin(q.x*.91-q.y*.36+uTime*.67);
        float heat=core*.66+hot*.29;
        vec3 c=mix(vec3(.22,.014,.008),vec3(1.08,.148,.016),clamp(heat+.19*flow,0.,1.));
        c+=vec3(1.1,.52,.026)*pow(hot,.93)*flow;
        c+=vec3(.16,.042,.011)*(1.-clamp(edge,0.,.9))*.8;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const pool=mark(new T.Mesh(g,m));pool.name='Lava animada da caldeira';return pool;
}

export function createVolcanoScenery(){
  const group=new T.Group();group.name='Vulcão da Brasa';
  const bridge=createVolcanoBridge();
  bridge.position.set(V.x,V.deck,V.z);bridge.rotation.y=VOLCANO_BRIDGE_YAW;
  const pool=lavaSurface();
  group.add(volcanoTerrain(),climb(),...decorations(),pool,bridge);
  for(const [dx,dz,f] of [[-4.9,2.4,82],[4.7,-2.3,69]]){
    const light=new T.PointLight('#ff6e22',f,14,2);light.position.set(V.x+dx,V.lava+.9,V.z+dz);group.add(light);
  }
  return {group,update(time,reduced){
    pool.material.uniforms.uTime.value=reduced?0:time;
    bridge.userData.update?.(time,reduced);
  }};
}
