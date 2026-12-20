import * as T from 'three';

const art={
  abbey:{name:'Cripta da Abadia do Sino',wall:0x5d6054,stone:0x79796a,mortar:0x383c34,
    floor:0x45483e,trim:0x87826d,gloom:0x232726,light:0xffd09a,shadow:0x24342d},
  cistern:{name:'Cisternas da Cidade Afundada',wall:0x435b57,stone:0x647469,mortar:0x2a3a3a,
    floor:0x394f4e,trim:0x748478,gloom:0x172c32,light:0xa1d7cc,shadow:0x202d32},
};
const own=o=>{
  o.userData.ownGeometry=o.userData.ownMaterial=true;
  return o;
};
const randomSeed=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

export function createAbbeyCistern(id){
  if(!Object.hasOwn(art,id))return null;
  const abbey=id==='abbey',a=art[id],scene=new T.Scene(),room=new T.Group();
  const aperture=new T.Group(),roof=new T.Group(),permanent=new T.Group(),batches=new Map();
  scene.name=room.name=a.name;
  aperture.name='Passagem fechada';roof.name='Abóbada';roof.userData.hideInOverview=true;
  room.add(aperture,roof,permanent);
  scene.background=new T.Color(a.gloom);
  scene.fog=new T.Fog(a.gloom,11,35);
  scene.add(room,new T.HemisphereLight(a.light,a.shadow,1.3));
  const rays=new T.DirectionalLight(abbey?0xf3c28b:0xbceadd,.85);
  rays.position.set(-5,9,12);scene.add(rays);
  const rng=randomSeed(abbey?222:321);
  const std=(color,roughness=.85,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra});
  const defs={
    mortar:a.mortar, wall:a.wall, stone:a.stone, worn:a.trim,
    floor:a.floor, tile:abbey?0x68695a:0x4f605d, dark:abbey?0x292e27:0x25383b,
    brass:abbey?0x8e6745:0x8c714f, copper:0x6d8875,
    moss:abbey?0x3c5041:0x52796a, wax:0xd5bd91,
    ash:0x252520, amber:0xedac63, teal:0x69c6b6, blue:0x719dba,
    purple:0xab92c8
  };
  const geom={
    box:()=>new T.BoxGeometry(),column:()=>new T.CylinderGeometry(.46,.52,1,10),
    rock:()=>new T.DodecahedronGeometry(.5),gem:()=>new T.OctahedronGeometry(.5),
    cone:()=>new T.ConeGeometry(.5,1,11)
  };
  const matrix=new T.Object3D();
  function mesh(parent,kind,t,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const k=parent.uuid+':'+kind+':'+t;
    if(!batches.has(k))batches.set(k,{parent,kind,t,transforms:[]});
    matrix.position.set(x,y,z);matrix.rotation.set(rx,ry,rz);matrix.scale.set(sx,sy,sz);matrix.updateMatrix();
    batches.get(k).transforms.push(matrix.matrix.clone());
  }
  const b=(t,x,y,z,w,h,d,roll=0,parent=permanent)=>mesh(parent,'box',t,x,y,z,w,h,d,0,0,roll);
  const cy=(t,x,y,z,w,h,d=w,parent=permanent)=>mesh(parent,'column',t,x,y,z,w,h,d);
  function wall(x0,z0,x1,z1,height,parent=permanent){
    const len=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/len,uz=(z1-z0)/len;
    const theta=-Math.atan2(uz,ux),stride=1.36;
    mesh(parent,'box','mortar',(x0+x1)/2,height/2,(z0+z1)/2,len,height,.43,0,theta);
    for(let j=0;j<Math.floor(height/.51);j++){
      for(let i=-(j%2?.5:0);i*stride<len;i++){
        const a0=Math.max(0,i*stride)+.018,a1=Math.min(len,(i+1)*stride)-.018;
        if(a1-a0<.09)continue;
        const d=(a0+a1)/2;
        mesh(parent,'box',rng()<.59?'wall':rng()<.78?'stone':'worn',x0+ux*d,j*.51+.25,z0+uz*d,
          a1-a0,.47,.465+rng()*.06,0,theta);
      }
    }
  }
  b('mortar',0,-.28,-2.5,16.5,.55,25.5);
  for(let row=0;row<25;row++)for(let col=0;col<12;col++){
    const w=16/12,x=-8+w*(col+.5),z=9.5-row;
    b(rng()<.66?'floor':'tile',x,-.032,z,w-.022,.058,.977);
  }
  const arch=(cx,z,rise,span,side,t='stone')=>{
    const n=13;
    // Voussoirs follow a semi-elliptical curve; the central span remains open.
    for(let i=0;i<n;i++){
      const theta=Math.PI*(i+.5)/n;
      const x=cx+span*Math.cos(theta),y=rise+span*.67*Math.sin(theta);
      const turn=Math.atan2(span*.67*Math.cos(theta),-span*Math.sin(theta));
      b(i===6?'worn':t,x,y,z,span*.25+.16,.35,side,turn);
    }
  };
  const pillar=(x,z,h)=>{
    for(const [y,w,hh,t] of [[.12,.95,.24,'worn'],[.33,.81,.18,'stone'],
      [h/2,.61,h-.67,'wall'],[h-.23,.81,.24,'stone'],[h-.07,1.05,.14,'worn']])
      b(t,x,y,z,w,hh,w);
  };
  wall(-8,-15,-8,10,5.6);wall(8,-15,8,10,5.6);
  wall(-8,-15,8,-15,5.6);wall(-8,10,8,10,5.6);
  wall(-8,-5,-1.6,-5,5.6);wall(1.6,-5,8,-5,5.6);
  // The stonework is continuous when locked, with a faint seam under the arch.
  wall(-1.6,-5,1.6,-5,abbey?4.4:3.25,aperture);
  b('stone',0,4.89,-5,3.25,1.42,.46);
  pillar(-1.85,-5,3.4);pillar(1.85,-5,3.4);
  arch(0,-5,3.38,1.74,.78,'worn');
  for(const z of [7,2,-2,-8,-13]){
    for(const s of [-1,1])pillar(s*7.18,z,4.92);
    arch(0,z,4.78,7.3,.39,'stone');
  }
  for(let i=0;i<15;i++){
    const angle=Math.PI*(i+.5)/15;
    const x=8.14*Math.cos(angle),y=4.78+4.91*Math.sin(angle);
    const roll=Math.atan2(4.91*Math.cos(angle),-8.14*Math.sin(angle));
    b(i%3?'dark':'mortar',x,y,-2.5,1.8,.24,25.7,roll,roof);
  }
  function lamp(x,y,z,color,power=12){
    const light=new T.PointLight(color,power,9,2);light.position.set(x,y,z);room.add(light);
    return light;
  }
  function torch(x,z,color=a.light){
    b('brass',x,2.75,z,.19,.34,.28);
    mesh(permanent,'cone','brass',x,3.01,z,.45,.39,.45,Math.PI,0,0);
    mesh(permanent,'gem',abbey?'amber':'teal',x,3.25,z,.22,.48,.22);
    lamp(x*.89,3.30,z,color,19);
  }
  function beacon(x,z,tone,xw=.94){
    b('worn',x,.06,z,xw,.12,1.55);
    b('brass',x,.124,z,.12,.034,1.37);
    for(const s of [-1,1]){
      const px=x+s*(xw*.62);
      b('brass',px,.58,z,.15,1.16,.15);
      mesh(permanent,'gem',tone,px,1.27,z,.26,.4,.26,0,Math.PI/4,0);
    }
  }
  for(const z of [6,1,-9])torch(z===1?6.32:-6.32,z);
  torch(6.4,-12,abbey?0xe8cc9e:0xadbded);
  beacon(0,8.8,'amber');
  const movable=[];
  let water=null,overflow=null;
  if(abbey){
    for(const x of [-5.55,5.55])for(const z of [5,1,-8.4,-11.3]){
      b('moss',x,.075,z,1.92,.15,2.37);
      b('stone',x,.15,z,1.55,.23,2.03);
      b('worn',x,.275,z,1.64,.08,2.14);
      b('brass',x,.317,z,.072,.025,.68);
      b('brass',x,.319,z,.38,.024,.069);
    }
    // A trail of extinguished candles runs toward the draft. Living ones on
    // the outer sills give the dark wicks a useful visual contrast.
    for(const s of [-1,1])for(let n=0;n<4;n++){
      const x=s*(.47+n*.51),z=-4.06+.105*n,h=.20+.09*rng();
      cy('wax',x,h*.5,z,.13,h);
      cy('ash',x,h+.033,z,.021,.086);
      if(n>=2){
        mesh(permanent,'gem','amber',x,h+.115,z,.076,.18,.081);
        const light=lamp(x,h+.20,z,0xffb972,.55);
        movable.push(light);
      }
    }
    lamp(0,1.0,-3.55,0xf7b06a,5);
    // A suspended cracked bell is the room's silhouette above the passage.
    const bellGeo=new T.LatheGeometry([
      new T.Vector2(0,.70),new T.Vector2(.27,.68),new T.Vector2(.42,.44),
      new T.Vector2(.56,-.12),new T.Vector2(.73,-.38),new T.Vector2(.79,-.45),
      new T.Vector2(.68,-.50),new T.Vector2(.57,-.33),new T.Vector2(.44,-.13)
    ],22);
    const bell=own(new T.Mesh(bellGeo,std(0x948566,.5,{metalness:.5,side:T.DoubleSide})));
    bell.scale.setScalar(1.47);bell.position.set(0,4.3,-12.65);bell.rotation.z=-.14;
    permanent.add(bell);
    b('brass',0,5.82,-12.65,.16,1.22,.18);
    cy('brass',0,3.73,-12.65,.17,.73);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      b('worn',s*(2.7+i*.48),.044,-12.3-i*.12,.45,.09,.61);
    }
    beacon(0,-12,'teal',1.28);
    lamp(0,2.06,-12,0x76cab0,13);
    arch(0,-14.7,2.85,3.75,.68,'worn');
  }else{
    for(const x of [-5.7,5.7]){
      const pipeMat=std(0x6c9283,.4,{metalness:.35});
      const bend=own(new T.Mesh(new T.TorusGeometry(1.06,.17,8,22,Math.PI/2),pipeMat));
      bend.position.set(x,2.1,-6.5);bend.rotation.y=Math.PI/2;permanent.add(bend);
      for(const z of [-13,-10.5,-8,-3.2,-.5,2.4,5.4]){
        cy('copper',x,2.18,z,.31,4.36,.31);
        cy('brass',x,1.68,z,.42,.16,.42);
      }
      for(let z=-13.75;z<-6;z+=.62){
        b('worn',x,.064,z,1.65,.128,.49);
        b('dark',x,.136,z,1.52,.026,.07);
      }
    }
    const valve=own(new T.Mesh(new T.TorusGeometry(.41,.064,9,24),std(0xb89652,.43,{metalness:.52})));
    valve.position.set(2.7,1.2,-3);permanent.add(valve);
    b('copper',2.7,.45,-3.04,.2,.9,.256);b('brass',2.7,1.2,-3,.73,.074,.08);
    b('brass',2.7,1.2,-3,.074,.73,.08);
    lamp(2.7,1.92,-2.71,0x9aedbe,10);
    beacon(-3.8,-12,'amber');beacon(3.8,-12,'purple');
    lamp(-3.8,2.1,-12,0xe9ac61,12);lamp(3.8,2.1,-12,0xbda8e6,12);
    const surface=own(new T.Mesh(new T.PlaneGeometry(15.55,9.55),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{phase:{value:0}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform float phase;
        void main(){float lines=pow(.5+.5*sin(v.y*130.+sin(v.x*51.-phase)*.54+phase*1.37),12.);
          float wave=.36+.36*sin(v.x*41.+v.y*19.+phase)+.23*sin(v.x*19.-v.y*53.-phase*1.3);
          vec3 base=mix(vec3(.045,.19,.18),vec3(.083,.42,.44),wave*.82+.12);
          gl_FragColor=vec4(base+vec3(.17,.32,.31)*lines,.77);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })));
    surface.position.set(0,.89,-9.99);surface.rotation.x=-Math.PI*.5;permanent.add(surface);
    water=surface;
    // The overflow can be seen beside the wheel, even before the gate opens.
    overflow=own(new T.Mesh(new T.PlaneGeometry(2.65,3.9),surface.material.clone()));
    overflow.rotation.x=-Math.PI*.5;overflow.position.set(-4.8,.016,-2.8);
    permanent.add(overflow);
  }
  for(let n=0;n<135;n++){
    const x=(rng() < .5?-1:1)*(5.95+rng()*1.56),z=-14.39+rng()*23.5,s=.05+rng()*.25;
    mesh(permanent,'rock',rng()<.52?'moss':'tile',x,.004+s*.18,z,s*1.85,s*.52,s,0,rng()*6.28);
  }
  const palette=new Set(['teal','blue','amber','purple']);
  for(const {parent,kind,t,transforms} of batches.values()){
    const mat=std(defs[t],t==='brass'?.43:.87,t==='brass'?{metalness:.47}:
      palette.has(t)?{emissive:defs[t],emissiveIntensity:.73}:{});
    const m=own(new T.InstancedMesh(geom[kind](),mat,transforms.length));
    transforms.forEach((transform,i)=>m.setMatrixAt(i,transform));
    m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();
    parent.add(m);
  }
  let drainedAt=null,initialized=false;
  room.userData.update=(time,reduced,state={})=>{
    const open=Boolean(state[id]);
    aperture.visible=!open;
    if(water){
      if(open&&drainedAt===null)drainedAt=initialized&&!reduced?time:time-1.5;
      if(!open)drainedAt=null;
      const progress=drainedAt===null?0:reduced?1:Math.max(0,Math.min(1,(time-drainedAt)/1.5));
      water.position.y=.89-progress*1.10;
      water.visible=progress<1;water.material.uniforms.phase.value=reduced?0:time;
      overflow.visible=progress<.15;overflow.material.uniforms.phase.value=reduced?0:time;
    }
    for(let n=0;n<movable.length;n++)movable[n].intensity=(reduced?1:.85+.2*Math.sin(time*8+n*2))*1.2;
    initialized=true;
  };
  return {scene,room,cutaway:[roof],valley:true};
}
