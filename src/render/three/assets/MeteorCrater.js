import * as T from 'three';
import {METEOR,meteorTerrain} from '../../../world/Meteor.js';
const TAU=2*Math.PI;
const hash=n=>{const v=Math.sin(n*73.169+19.41)*43758.5453;return v-Math.floor(v);};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const own=m=>{m.userData.ownGeometry=m.userData.ownMaterial=true;return m;};
function basin(){
  const {x:ox,z:oz,outer}=METEOR,R=47,N=112,xyz=[],rgb=[],idx=[];
  const ash=new T.Color('#382d35'),cinder=new T.Color('#5c4039'),rim=new T.Color('#887056');
  const melt=new T.Color('#352635'),fracture=new T.Color('#632e37'),color=new T.Color();
  const put=(r,a)=>{
    const x=ox+Math.cos(a)*r,z=oz+Math.sin(a)*r,y=meteorTerrain(x,z),t=r/outer;
    // Match the general terrain base offset at the seam.
    xyz.push(x,y-.029,z);
    const split=.43+.22*Math.sin(13*a+25*t)+.15*Math.sin(27*a-39*t)+.11*Math.cos(62*t-4*a);
    const flow=.67+.18*Math.sin(43*t+.5*Math.sin(11*a))+.15*Math.cos(19*t+4*a);
    const south=smooth(.78,.997,Math.sin(a));
    color.copy(ash).lerp(cinder,clamp(split)*.68)
      .lerp(rim,smooth(.55,1,t)*(.53+.35*flow))
      .lerp(melt,(1-smooth(.05,.43,t))*.77)
      .lerp(fracture,Math.pow(.5+.5*Math.cos(35*a-29*t),11)*.23*smooth(.12,.42,t)*(1-smooth(.64,.90,t)))
      .lerp(rim,south*.38*smooth(.12,.28,t)*flow)
      .multiplyScalar(.89+.17*flow+.09*Math.cos(17*a+51*t));
    color.toArray(rgb,rgb.length);
  };
  put(0,0);
  for(let j=1;j<=R;j++)for(let i=0;i<N;i++){
    const a=i/N*TAU,r=j===R?outer+.12:outer*j/(R-1);
    put(r,a);
    const u=1+(j-1)*N+i,v=1+(j-1)*N+(i+1)%N;
    if(j===1)idx.push(0,v,u);else idx.push(u-N,v-N,u,v-N,v,u);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=own(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:.05})));
  mesh.name='Cratera · camadas do impacto';mesh.receiveShadow=true;return mesh;
}
function debris(){
  const colors=['#564047','#394047','#694947','#764f43','#a2825e'].map(c=>new T.Color(c));
  const mesh=own(new T.InstancedMesh(new T.DodecahedronGeometry(.58,0),new T.MeshStandardMaterial({roughness:.88}),176));
  const o=new T.Object3D(),{x,z,outer}=METEOR;let cursor=0;
  for(let i=0;i<176;i++){
    const a=hash(i*13+2)*TAU,r=outer*(.22+.78*hash(i*19+8)),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
    if(pz>z&&Math.abs(px-x)<1.6+.12*(pz-z))continue;
    const h=.08+Math.pow(hash(i*7+4),3)*(.68+.22*r/outer),w=.12+hash(i*17+9)*h;
    o.position.set(px,meteorTerrain(px,pz)+h*.2,pz);o.scale.set(w,h,w*(.59+.41*hash(i*9+4)));
    o.rotation.set(.32*Math.cos(a),a,.46*Math.sin(a));o.updateMatrix();
    mesh.setMatrixAt(cursor,o.matrix);mesh.setColorAt(cursor,colors[i%colors.length]);cursor++;
  }
  mesh.count=cursor;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
  mesh.name='Cratera · fragmentos de basalto';return mesh;
}
export function createMeteorCore(x=METEOR.x,y=-METEOR.depth,z=METEOR.z){
  const root=new T.Group();root.position.set(x,y,z);
  const clock={value:0};
  const mat=new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float clock;varying vec2 p;void main(){
      float r=length(p),a=atan(p.y,p.x),s=sin(a*7.+clock*.77)*.032+sin(a*17.-clock)*.014;
      float core=exp(-r*r*14.),lip=1.-smoothstep(.018,.095,abs(r+s-.57));
      float rays=pow(.5+.5*sin(12.*a+8.*r+clock*.65),7.)*smoothstep(.18,.4,r);
      vec3 c=mix(vec3(.36,.16,1.),vec3(.64,1.,1.),clamp(core+lip*.64,0.,1.));
      gl_FragColor=vec4(c,core*.81+lip*.73+(1.-smoothstep(.57,1.,r))*(.14+.19*rays));}`});
  const aura=own(new T.Mesh(new T.PlaneGeometry(4.2,4.2),mat));
  aura.rotation.x=-Math.PI/2;aura.position.y=.105;aura.renderOrder=2;root.add(aura);
  const seam=own(new T.Mesh(new T.TorusGeometry(1.19,.024,5,74),new T.MeshBasicMaterial({color:'#a8deff'})));
  seam.rotation.x=-Math.PI/2;seam.position.y=.117;root.add(seam);
  const gem=own(new T.Mesh(new T.OctahedronGeometry(.31),new T.MeshBasicMaterial({color:'#ccf9ff'})));
  gem.scale.y=1.85;gem.position.y=.51;gem.rotation.z=.18;root.add(gem);
  const pos=[];for(let i=0;i<40;i++){const a=hash(i+87)*TAU,r=.88*Math.sqrt(hash(i+7));pos.push(Math.cos(a)*r,.09+hash(i+118)*1.16,Math.sin(a)*r);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const sparks=own(new T.Points(g,new T.PointsMaterial({color:'#ac96ef',size:.046,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending})));
  root.add(sparks);
  root.userData.update=(time,reduced)=>{const v=reduced?0:time;clock.value=v;gem.rotation.y=v*.33;
    gem.position.y=.51+Math.sin(v*1.7)*.09;sparks.rotation.y=v*.13;};
  return root;
}
export function createMeteorCrater(){
  const root=new T.Group(),core=createMeteorCore();root.name='Cratera da Estrela Caída';
  root.add(basin(),debris(),core);root.userData.update=core.userData.update;return root;
}
