import * as T from 'three';
import {planetHeight} from '../../../world/PlanetExpeditions.js';
import {addSeleneScenery} from './SeleneScenery.js';
import {addExpeditionArt} from './PlanetExpeditionsArt.js';

const TAU = Math.PI * 2;
const themes = {
  selene: {
    name: 'Selene · Planície das Crateras', sky: 0x100f27, horizon: 0x716a93,
    light: 0xdce9ff, ground: 0x657385, sun: 0xf0f0ff, bounce: 0xacb5ec,
    shades: [0x888c9f, 0x969baa, 0x777d90],
    rim: 0x626581, dark: 0x31354e, stone: 0x9599ad, crown: 0xc9cde0,
    trace: 0x98baff, glow: 0x789cdc, star: 0xf0edf9,
    globe: 0x7fbce7, globeDark: 0x294473, farGlobe: 0xf5c99a, seed: 91,
  },
  nimbo: {
    name: 'Nimbo · Vale dos Cristais', sky: 0x081e36, horizon: 0x497b93,
    light: 0xc5ebff, ground: 0x527582, sun: 0xd1e9f6, bounce: 0x83d8ed,
    shades: [0x76a9ba, 0x9ac4d2, 0x6898aa],
    rim: 0x527e95, dark: 0x24455b, stone: 0x6798b4, crown: 0xbfe9ed,
    trace: 0x8ffbf4, glow: 0x40d2e5, star: 0xe3f7ff,
    globe: 0xd6adca, globeDark: 0x655678, farGlobe: 0x84cbdd, seed: 316,
  },
  ambar: {
    name: 'Âmbar · Bacia de Basalto', sky: 0x1d1027, horizon: 0x9c4b43,
    light: 0xffd8aa, ground: 0x73515b, sun: 0xffce98, bounce: 0xe09061,
    shades: [0x7e5248, 0x915d4b, 0x674448],
    rim: 0x61383b, dark: 0x39232a, stone: 0x633138, crown: 0xb87053,
    trace: 0xffc57a, glow: 0xea6935, star: 0xffe9bd,
    globe: 0xd99a6c, globeDark: 0x704765, farGlobe: 0x98c8cf, seed: 777,
  },
};
const chunks = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
const shaderNoise = `
float hash(vec3 p){p=fract(p*.3183099+vec3(.13,.27,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){
 vec3 i=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),b.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),b.x),b.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),b.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),b.x),b.y),b.z);
}
`;

function own(mesh) {
  mesh.userData.ownGeometry = mesh.userData.ownMaterial = true;
  return mesh;
}
function prng(token) {
  return () => {
    token = (Math.imul(token, 1664525) + 1013904223) >>> 0;
    return token / 4294967296;
  };
}

function addSky(room, theme, id, random, clock) {
  const sky = own(new T.Mesh(new T.SphereGeometry(330, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {
      night: { value: new T.Color(theme.sky) }, glow: { value: new T.Color(theme.horizon) },
      northern: { value: id === 'nimbo' ? 1 : 0 }, time: clock,
    },
    vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 v;uniform vec3 night,glow;uniform float northern,time;
      ${shaderNoise}
      void main(){
        vec3 p=normalize(v);
        float horizon=1.-smoothstep(-.08,.38,p.y);
        float galactic=exp(-11.*abs(dot(p,normalize(vec3(.37,.9,.19)))))*(0.36+.64*noise3(p*11.));
        vec3 c=mix(night,glow,horizon*.64)+galactic*vec3(.066,.064,.084);
        if(northern>.5){
          float longitude=atan(p.x,-p.z);
          float curtain=.295+.06*sin(longitude*7.+time*.12)+.025*sin(longitude*23.);
          float pleat=.36+.64*noise3(vec3(longitude*43.,p.y*1.4,time*.11));
          float opacity=exp(-13.*abs(p.y-curtain))*pleat*smoothstep(-.04,.52,-p.z)*smoothstep(.05,.29,p.y);
          c+=opacity*mix(vec3(.08,.68,.45),vec3(.34,.22,.55),smoothstep(.25,.43,p.y))*.72;
        }
        gl_FragColor=vec4(c,1.);${chunks}
      }`,
  })));
  sky.name = 'Planet sky dome'; sky.renderOrder = -20;
  room.add(sky);

  const position = [], size = [], colors = [];
  const star = new T.Color(theme.star);
  for (let i = 0; i < 850; i++) {
    const y = .055 + .94 * random(), angle = TAU * random(), r = Math.sqrt(1 - y * y);
    position.push(302 * r * Math.sin(angle), 302 * y, 302 * r * Math.cos(angle));
    const a = .56 + random() * .44;
    colors.push(star.r * a, star.g * a, star.b * a);
    size.push(i % 29 === 0 ? 4 : .95 + random() * 1.65);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geo.setAttribute('starSize', new T.Float32BufferAttribute(size, 1));
  geo.setAttribute('starColor', new T.Float32BufferAttribute(colors, 3));
  const stars = own(new T.Points(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec3 starColor;attribute float starSize;varying vec3 c;void main(){c=starColor;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=starSize;}',
    fragmentShader: `varying vec3 c;void main(){vec2 p=abs(gl_PointCoord-.5);float r=length(p);float sparkle=exp(-18.*min(p.x,p.y))*exp(-6.*r);gl_FragColor=vec4(c,.67*(1.-smoothstep(.045,.5,r))+.28*sparkle);${chunks}}`,
  })));
  stars.name = 'Distant stars';
  room.add(stars);

  const globes = [
    { x: id === 'selene' ? -18 : 24, y: id === 'nimbo' ? 33 : 45, z: -111, r: id === 'selene' ? 16 : 13, color: theme.globe, ring: id !== 'selene' },
    { x: id === 'selene' ? 47 : -50, y: 39, z: -118, r: 6.15, color: theme.farGlobe, ring: id === 'selene' },
  ];
  for (const g of globes) {
    const planet = own(new T.Mesh(new T.SphereGeometry(g.r, 44, 28), new T.ShaderMaterial({
      uniforms: {
        daylight: { value: new T.Color(g.color) },
        twilight: { value: new T.Color(theme.globeDark) },
        banded: { value: g.ring ? 1 : 0 },
      },
      vertexShader: 'varying vec3 n;varying vec3 vn;varying vec3 vv;void main(){n=normal;vn=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vv=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec3 n,vn,vv;uniform vec3 daylight,twilight;uniform float banded;
        ${shaderNoise}
        void main(){
          vec3 p=normalize(n);float light=max(0.,dot(p,normalize(vec3(-.44,.63,.81))));
          float continents=.66*noise3(p*4.)+.25*noise3(p*12.)+.09*noise3(p*37.);
          float band=.52+.48*sin((p.y+continents*.21)*31.);
          float textureMix=mix(continents,mix(continents,band,.64),banded);
          float rim=pow(1.-max(0.,dot(normalize(vn),normalize(vv))),2.3);
          vec3 c=mix(twilight,daylight,.24+textureMix*.69)*(.43+.63*light)+daylight*rim*.17;
          gl_FragColor=vec4(c,1.);${chunks}
        }`,
    })));
    planet.position.set(g.x, g.y, g.z);
    room.add(planet);
    if (g.ring) {
      const ring = own(new T.Mesh(new T.RingGeometry(g.r * 1.25, g.r * 1.94, 80, 3), new T.ShaderMaterial({
        side: T.DoubleSide, transparent: true, depthWrite: false,
        uniforms: { radius: { value: g.r }, color: { value: new T.Color(g.color).lerp(new T.Color(0xeddccc), .56) } },
        vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform float radius;uniform vec3 color;varying vec2 p;void main(){
          float a=(length(p)/radius-1.25)/.69;float antiAlias=1.-smoothstep(.018,.091,length(vec2(dFdx(a),dFdy(a))));
          float strata=.49+antiAlias*(.27*sin(32.*a)+.12*sin(58.*a));
          float edge=smoothstep(.0,.11,a)*(1.-smoothstep(.83,1.,a));
          gl_FragColor=vec4(color*(.68+.32*strata),edge*strata*.79);${chunks}}`,
      })));
      ring.position.copy(planet.position);
      ring.rotation.set(1.08, .16, -.35);
      room.add(ring);
    }
  }
}

function addFloor(room, theme, id) {
  const floor = new T.PlaneGeometry(48, 48, 96, 96);
  floor.rotateX(-Math.PI / 2);
  const color = new Float32Array(floor.attributes.position.count * 3);
  const pos = floor.attributes.position;
  const dark = new T.Color(theme.shades[2]).multiplyScalar(.92);
  const mid = new T.Color(theme.shades[0]).multiplyScalar(.99);
  const light = new T.Color(theme.shades[1]);
  const v = new T.Color();
  const craters = [[-13,-5,6],[12,10,5.4],[9,-15,4.6],[-18,13,4.1],[-8,-19,3.6],[17,-3,3.4]];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i,planetHeight(id,x,z));
    const swirls = .54 + .19 * Math.sin(.53*x + Math.sin(.33*z)) +
      .14 * Math.sin(.44*z + Math.cos(.26*x+z*.07)) + .13 * Math.cos(x*.94-z*1.59);
    v.copy(mid).lerp(swirls < .56 ? dark : light, Math.abs(swirls - .56) * 1.64);
    if (id === 'selene') for (const [cx, cz, radius] of craters) {
      const r = Math.hypot(x-cx, z-cz) / radius;
      if (r < 1.25) {
        const rim = Math.exp(-Math.pow((r-.92)*8,2));
        const basin = Math.max(0,1-r*r);
        v.lerp(light, .63*rim);
        v.lerp(dark, .74*basin);
      }
    }
    if (id === 'nimbo') {
      const seam = Math.abs(Math.sin(x*.24+z*.056 + .36*Math.sin(z*.19))*Math.sin(z*.19-x*.077));
      v.lerp(dark, Math.exp(-35*seam)*.43);
    }
    if (id === 'ambar') {
      const seam = Math.abs(Math.sin(.27*x+.12*z+.55*Math.sin(z*.26)) + .27*Math.sin(.34*z));
      v.lerp(dark, Math.exp(-14*seam)*.65);
    }
    const aisle = 1-Math.min(1,Math.abs(x)/4);
    v.lerp(light, aisle * .36);
    color.set([v.r,v.g,v.b], i*3);
  }
  floor.computeVertexNormals();
  floor.setAttribute('color', new T.BufferAttribute(color,3));
  const material = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: id === 'nimbo' ? .61 : .93,
  });
  material.customProgramCacheKey=()=>`planet-floor-${id}`;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 surfaceCoord;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nsurfaceCoord=position.xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 surfaceCoord;
      ${shaderNoise}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 coord=surfaceCoord;
        float grain= .65*noise3(vec3(coord*${id==='nimbo'?'7.6':'5.5'},1.3))
                   + .35*noise3(vec3(coord*19.6,5.1));
        float grainscale=1.-smoothstep(.045,.15,length(fwidth(coord)));
        diffuseColor.rgb *= 1. + (grain-.5)*grainscale*.49;
        ${id==='selene'?`
          float dust=pow(noise3(vec3(coord*1.67,7.13)),2.6);
          diffuseColor.rgb *= .92+.32*dust;
        `:id==='nimbo'?`
          float veins=abs(sin(coord.x*.75+coord.y*.59+noise3(vec3(coord*.28,2.7))*4.));
          diffuseColor.rgb*= .93+.15*smoothstep(.01,.12,veins);
        `:`
          float seam=abs(sin(coord.x*.23+coord.y*.15+noise3(vec3(coord*.16,4.8))*5.));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.37,.41,.47),
              (1.-smoothstep(.013,.077,seam))*.71);
        `}
      `);
  };
  const mesh = own(new T.Mesh(floor, material));
  mesh.name = 'Walkable 48m level platform'; mesh.receiveShadow = true;
  room.add(mesh);
}

function sculpture(room, theme, id, random) {
  const geo = {
    box: () => new T.BoxGeometry(1,1,1),
    slab: () => new T.CylinderGeometry(.43,.50,1,6),
    round: () => new T.CylinderGeometry(.5,.5,1,28),
    rock: () => new T.DodecahedronGeometry(.5,0),
    crystal: () => new T.OctahedronGeometry(.5,0),
    ring: () => new T.TorusGeometry(.5,.04,7,42),
  };
  const materials = {
    rim: theme.rim, dark: theme.dark, stone: theme.stone, crown: theme.crown,
    grit: theme.shades[1], glaze: theme.shades[2], trace: theme.trace, glow: theme.glow,
  };
  const batches = new Map(), tmp = new T.Object3D();
  const add = (shape, style, x,y,z,w,h,d,rx=0,ry=0,rz=0) => {
    const key=shape+':'+style;
    if(!batches.has(key)) batches.set(key,{shape,style,matrices:[]});
    if(y>=0&&y<.1&&Math.abs(x)<24&&Math.abs(z)<24)y+=planetHeight(id,x,z);
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
    batches.get(key).matrices.push(tmp.matrix.clone());
  };
  // Walkable region is exactly square; skirt and ledge indicate where it ends.
  // The relief dips below y=0. A solid block would hide the crater floors.
  for(const side of [-1,1]){
    add('box','rim',side*23.98,-.43,0,.04,.84,48);
    add('box','rim',0,-.43,side*23.98,48,.84,.04);
  }
  add('box','dark',0,-.975,0,47.8,.36,47.8);
  add('box','stone',0,-1.31,0,45.6,.45,45.6);
  for (const side of [-1,1]) {
    for (const [x,z,w,d] of [[side*23.8,0,.08,47.5],[0,side*23.8,47.5,.08]]) {
      add('box','stone',x,.008,z,w,.017,d);
    }
    for (let j=0;j<8;j++) {
      const s=-21+j*6;
      for(const [x,z,w,d] of [[side*23.75,s,.24,.62],[s,side*23.75,.62,.24]]) {
        add('box','trace',x,.016,z,w,.038,d);
      }
    }
  }
  for(let j=0;j<11;j++) {
    const z=3-j*2.35;
    for(const side of [-1,1]) {
      add('box','grit',side*2.22,.004,z,.2,.02,1.18,0,side*.22);
      if(j%3===1)add('box','trace',side*2.18,.016,z,.085,.021,.27,0,side*.22);
    }
  }

  // Visual attractions are behind the platform, and the random terrain is below
  // it or beyond the walkable boundary. Gameplay requires no prop colliders.
  for(let i=0;i<82;i++){
    const a=TAU*random(),r=34+random()*51,x=Math.sin(a)*r,z=Math.cos(a)*r;
    const height=z<-18?2.9+random()*6:1.4+random()*5;
    add('rock',i%3===0?'dark':i%3===1?'rim':'stone',x,-4.4-height*.18,z,
      6+random()*12,height,5+random()*10,(random()-.5)*.41,random()*TAU,(random()-.5)*.39);
  }
  if(id==='selene'){
    for(const [cx,cz,r] of [[-18,-33,9],[20,-37,7],[-34,-11,7],[38,-14,8],[0,-51,12]]){
      add('round','dark',cx,-4.24,cz,r*1.86,.4,r*1.86);
      for(let i=0;i<13;i++){
        const a=i*TAU/13;
        add('rock',i%3?'stone':'grit',cx+Math.cos(a)*r,-3.6+random()*.42,cz+Math.sin(a)*r,
          4.4+random()*1.8,1.4+random()*1.8,2.6+random()*.72,.17,-a+Math.PI/2,.12);
      }
    }
    for(let j=0;j<18;j++){
      const side=j%2?-1:1,r=j/18;
      const x=side*(8.5+13*r+random()*1.2), z=-37-random()*3.8;
      const height=3.9+random()*4.7;
      add('rock',j%3?'rim':'stone',x,-4.5+height*.39,z,
        3.75+random()*4.7,height,3.35+random()*2.56,(random()-.5)*.77,random()*TAU,(random()-.5)*.43);
    }
    add('round','rim',0,-3.1,-31,9,3.2,9);
    add('round','crown',0,-1.38,-31,9.4,.26,9.4);
    for(const side of [-1,1]){
      add('slab','stone',side*3.4,.57,-31,1.3,4.1,1.3,.02,.53,-side*.14);
      add('slab','grit',side*2.65,3.42,-31,1.46,3.2,1.46,.015,.53,-side*.44);
      add('slab','crown',side*1.53,5.73,-31,1.51,2.8,1.51,.01,.53,-side*.65);
      add('ring','trace',side*2.67,4.45,-30.34,1.12,1.12,.27,0,0,0);
    }
    add('ring','stone',0,3.87,-30.7,5.07,5.07,3.12,0,-.23,-.16);
    add('ring','trace',0,3.87,-30.34,4.57,4.57,.34,0,-.23,-.16);
    add('crystal','glow',0,3.76,-30.8,.69,1.32,.72,0,.35,.23);
    for (const x of [-13.5,11.7]) {
      for(let j=0;j<17;j++){
        const a=j*TAU/17;
        add('box','grit',x+Math.cos(a)*4.4,.009,-12.9+Math.sin(a)*4.4,.71,.018,.064,0,-a+Math.PI/2);
      }
    }
  } else if(id==='nimbo'){
    // Split crown of crystalline spires, with smaller shard fans to the sides.
    const clusters = [[0,-32,5],[-13,-33,3],[16,-38,3],[-29,-13,2],[28,-16,2]];
    for (const [cx,cz,scale] of clusters) {
      add('rock','stone',cx,-3.24,cz,scale*2.8,4.7,scale*2.5,.02,.6);
      for(let i=0;i<10;i++){
        const a=i*TAU/10, f=i===0?0:.32+random()*.58;
        const tall=(i===0?2.24:.94+random()*1.12)*scale;
        const x=cx+Math.cos(a)*scale*f,z=cz+Math.sin(a)*scale*f;
        const width=Math.max(.68,tall*(.135+random()*.135));
        add('crystal',i%4===0?'crown':i%3===0?'glaze':'stone',x,-1.89+tall*.42,z,width,tall,width*.83,
          Math.sin(a)*f*.43,a*.83,-Math.cos(a)*f*.44);
        if(i%3===0)add('crystal','trace',x+.09,-1.94+tall*.53,z+.42,width*.22,tall*.70,width*.23,.04,a*.83,-Math.cos(a)*f*.40);
      }
    }
    for (let i=0;i<38;i++) {
      const x=i%2?-7.0-random()*12:7+random()*12,z=-21+random()*37;
      add('box',i%4===0?'trace':'grit',x,.011,z,.065,.016,.28+random()*.72,0,random()*TAU);
    }
  } else {
    // Eroded basalt colonnade and a high copper arch over the rift.
    for (let j=0;j<52;j++) {
      const dunes=Math.sin(j*2.33), x=(j%2?-1:1)*(6+random()*26),z=-28-random()*14;
      const h=3.2+random()*4.8+Math.pow(Math.max(0,dunes),2)*3;
      add('slab',j%5===0?'crown':j%2?'stone':'rim',x,-4+h*.43,z,.92+random()*2.8,h,.92+random()*2.8,
        (random()-.5)*.17,random()*2.1,(random()-.5)*.32);
    }
    for (let i=0;i<15;i++) {
      const a=Math.PI*i/14,x=Math.cos(a)*7.6,y=-.65+Math.sin(a)*9.8;
      add('slab',i%2?'stone':'rim',x,y,-32.3,2.72,2.7,3.13,0,.15,a-Math.PI*.5);
      add('box','crown',x,y,-30.92,1.91,.25,.39,0,.1,a);
      if(i%3===1)add('box','trace',x,y+.19,-30.71,1.31,.10,.17,0,0,a);
    }
    for(let i=0;i<18;i++) {
      const s=i%2?1:-1,z=-29-.58*i,x=s*(3.5+Math.sin(i*.98)*1.85);
      add('box', i%4===0?'trace':'glow',x,-2.13,z,2.4+random()*2.6,.085,1.2,0,(random()-.5)*.49);
    }
    for(let i=0;i<32;i++){
      const side=i%2?-1:1,x=side*(6.4+random()*13.8),z=23-random()*45;
      add('box',i%5===0?'glow':'rim',x,.009,z,.31+random()*1.1,.019,.035,0,(random()-.5)*2.3);
    }
  }

  for(const {shape,style,matrices} of batches.values()){
    const glowing=style==='trace'||style==='glow';
    const mat=new T.MeshStandardMaterial({
      color:materials[style],roughness:glowing?.47:id==='nimbo'?.65:.89,
      metalness:id==='ambar'&&style==='crown'?.33:.08,
      ...(glowing?{emissive:materials[style],emissiveIntensity:style==='trace'?.83:1.24}:{}),
    });
    const mesh=own(new T.InstancedMesh(geo[shape](),mat,matrices.length));
    mesh.name=`${id} ${style} ${shape}`;
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    room.add(mesh);
  }
}

export function createPlanetScenery(id) {
  if (!Object.hasOwn(themes,id)) return null;
  const theme=themes[id];
  const scene=new T.Scene();
  scene.name=theme.name;
  scene.background=new T.Color(theme.sky);
  const room=new T.Group();
  room.name=theme.name;
  const random=prng(theme.seed);
  const clock={value:0};
  addSky(room,theme,id,random,clock);
  addFloor(room,theme,id);
  sculpture(room,theme,id,random);
  if(id==='selene')addSeleneScenery(room);
  const updateExpedition=addExpeditionArt(room,id,theme);
  const diffuse=new T.HemisphereLight(theme.light,theme.ground,1.87);
  const primary=new T.DirectionalLight(theme.sun,2.35);
  const bounced=new T.DirectionalLight(theme.bounce,.65);
  primary.position.set(-24,35,-14);
  bounced.position.set(22,8,28);
  scene.add(room,diffuse,primary,bounced);
  room.userData.update=(seconds,reducedMotion=false,actor={})=>{
    updateExpedition(seconds,actor.expedition);
    clock.value=reducedMotion||!Number.isFinite(seconds)?0:seconds;
  };
  return {scene,room,cutaway:[],celestial:true};
}
