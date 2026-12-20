import {TRAIL_ROUTES,TRAIL_FEATURES} from '../../../world/ValleyTrails.js';
import {surfaceElevation} from '../../../world/Volcano.js';
import {createTrailLandmarks} from './TrailLandmarks.js';
import {createTrailCuts} from './TrailCuts.js';
import * as T from 'three';
import {riverX,VALLEY_SITES,VALLEY_UNIT} from '../../../world/Valley.js';

// Metres in the exterior scene. Structural ruins are kept off the centre of
// each approach so the logical entrances match the visible openings.
const pal={
  mortar:0xa9997c, ash:0x797965, stone:0xaaa28b, light:0xd4c7a5, dark:0x5c6050,
  moss:0x647447, brick:0xad8465, copper:0xb89047, earth:0xa47755, soil:0xb79368,
  slate:0x555752, fern:0x708a58, blue:0x72aec5, crater:0xc6a67e, marker:0xb25c48,
};
const landmark=id=>[VALLEY_SITES[id].x/VALLEY_UNIT,VALLEY_SITES[id].y/VALLEY_UNIT];
const docks=[0,34];
export function createValleySurface(){
  const root=new T.Group(), batches=new Map(), dummy=new T.Object3D();
  root.name='Vale das Ruínas';
  const add=(shape,style,x,y,z,sx,sy,sz,ry=0,rz=0)=>{
    const key=shape+':'+style;
    if(!batches.has(key))batches.set(key,{shape,style,matrices:[]});
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,ry,rz);
    dummy.updateMatrix();batches.get(key).matrices.push(dummy.matrix.clone());
  };
  const box=(style,...args)=>add('box',style,...args);
  const stone=(style,...args)=>add('rock',style,...args);
  const tube=(style,...args)=>add('tube',style,...args);
  let seed=91311;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const masonry=['mortar','ash','stone','light','stone','dark'];
  const mat=()=>masonry[Math.floor(rand()*masonry.length)];
  const footprint=(x,z,width,depth,style='earth')=>box(style,x,.014,z,width,.018,depth);
  const own=m=>{m.userData.ownGeometry=m.userData.ownMaterial=true;return m;};
  function ribbon(samples,width,layer,shader,alongX=false,drape=false){
    const pos=[],uv=[],idx=[];
    samples.forEach(([x,z],i)=>{
      const a=samples[Math.max(i-1,0)],b=samples[Math.min(i+1,samples.length-1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
      for(const side of [-1,1]){
        const u=x+side*(alongX?1:dz/len)*width,v=z-side*(alongX?0:dx/len)*width;
        pos.push(u,layer+(drape?surfaceElevation(u,v):0),v);
        uv.push((side+1)/2,i/(samples.length-1));
      }
      if(i>0){const j=i*2;idx.push(j-2,j,j-1,j-1,j,j+1);}
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const mesh=own(new T.Mesh(geo,shader));root.add(mesh);
    return mesh;
  }
  function trail(coords,width,color){
    // Arc samples follow each authored bend and drape over the rolling ground.
    const curve=new T.CatmullRomCurve3(coords.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
    const samples=curve.getSpacedPoints(Math.ceil(curve.getLength()*4)).map(v=>[v.x,v.z]);
    ribbon(samples,width,.01,new T.MeshLambertMaterial({color,side:T.DoubleSide}),false,true);
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1;
      for(let j=0;j<62;j++){
        const k=Math.max(1,Math.min(samples.length-2,Math.floor(rand()*samples.length)));
        const [x,z]=samples[k],a=samples[k-1],b=samples[k+1];
        const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
        const offset=sign*width*(.84+rand()*.46),px=x+dz/len*offset,pz=z-dx/len*offset;
        box(rand()<.5?'soil':'crater',px,surfaceElevation(px,pz)+.022,pz,.07+rand()*.16,.012,.10+rand()*.32,rand()*3);
      }
    }
  }
  trail(TRAIL_ROUTES.west,.88,'#9e8d63');
  trail(TRAIL_ROUTES.east,1.08,'#ab9273');
  trail(TRAIL_ROUTES.southeast,.79,'#bf946a');
  const samples=Array.from({length:130},(_,i)=>{const z=-45+105*i/129;return [riverX(z),z];});
  // Water uses a single strip, always y ~= 0 to share the playable crossing level.
  // At bridges and at the ford nothing protrudes through the walking path.
  const banks=samples.map(([x,z])=>[x,z]);
  ribbon(banks,2.84,.032,new T.MeshLambertMaterial({color:'#9a8865',side:T.DoubleSide}),true);
  const waterMaterial=new T.ShaderMaterial({
    side:T.DoubleSide,fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{time:{value:0}}]),
    vertexShader:`varying vec2 flowUV;
      #include <fog_pars_vertex>
      void main(){
        flowUV=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`varying vec2 flowUV;uniform float time;
      #include <fog_pars_fragment>
      void main(){
        vec2 v=flowUV;
        float a=sin(115.*v.y-time*1.9+5.*sin(v.x*6.6));
        float b=sin(234.*v.y-time*1.3+v.x*14.0);
        float buzz=pow(max(0.,a*.64+b*.36),4.);
        float edge=pow(abs(v.x*2.-1.),5.);
        vec3 c=mix(vec3(.049,.211,.195),vec3(.21,.34,.262),edge);
        c+=buzz*vec3(.074,.104,.085)+vec3(.018,.035,.032)*b;
        if((v.y<.009||v.y>.992)&&edge>.65) c*=.94;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  ribbon(samples,2.3,.038,waterMaterial,true);
  root.userData.update=(time,reducedMotion=false)=>{waterMaterial.uniforms.time.value=reducedMotion?0:time;};
  for(let i=0;i<67;i++){
    const z=-43+i*1.52;
    if(docks.some(k=>Math.abs(z-k)<3.0))continue;
    for(const side of [-1,1]){
      const x=riverX(z)+side*(2.6+rand()*.5);
      if(i%3===0)stone(i%2?'ash':'light',x,.05,z,.30+rand()*.32,.13+rand()*.18,.40+rand()*.58,rand()*6);
      if(i%4===0)for(let j=0;j<3;j++)
        box('fern',x+(rand()-.5)*.17,.15+rand()*.13,z+(rand()-.5)*.22,.034,.20+rand()*.23,.038,rand()*6,(rand()-.5)*.55);
    }
  }
  const bridgeX=riverX(0);
  footprint(bridgeX,0,5.85,3.12,'stone');
  for(let ix=0;ix<13;ix++){
    const x=bridgeX-2.8+ix*.46;
    for(let iz=0;iz<4;iz++)
      box(ix%5===0?'light':mat(),x,.059,-1.13+iz*.75,.453,.08,.742);
    for(const side of [-1,1]){
      box('stone',x,.31,side*1.78,.45,.54,.35);
      box('light',x,.61,side*1.78,.453,.12,.46);
      if(ix%4===0){
        box('mortar',x,.54,side*1.78,.5,1.08,.50);
        box('light',x,1.10,side*1.78,.56,.14,.59);
      }
    }
  }
  const fordX=riverX(34);
  for(let i=0;i<9;i++){
    const x=fordX-2.63+i*.64;
    for(let j=0;j<3;j++){
      const z=34+(j-1)*.79+(i%2?.10:-.10);
      stone(i%3?'light':'stone',x,.05,z,.55+rand()*.15,.16,.54+rand()*.16,rand()*6);
    }
  }
  function wall(x,z,rows,cols,dir=0,style=mat){
    const side=Math.sin(dir),fwd=Math.cos(dir);
    for(let y=0;y<rows;y++)for(let i=0;i<cols;i++){
      if(y>2&&rand()<.11*(y-2))continue;
      const off=(i-(cols-1)/2)*.63+(y%2?.27:0);
      box(style(),x+off*fwd,.28+y*.53,z+off*side,.62,.52,.70,-dir);
    }
  }
  function arch(x,z,w,h,style='stone',angle=0){
    const radius=w*.5, spring=h*.48, blocks=12,dirx=Math.cos(angle),dirz=Math.sin(angle);
    for(const side of [-1,1]){
      const bx=x+dirx*side*radius,bz=z+dirz*side*radius;
      box('dark',bx,.14,bz,1.10,.28,1.26,-angle);
      for(let i=0;i<4;i++)
        box(i===3?'light':style,bx,(i+.5)*spring/4+.23,bz,.80,spring/4-.018,.80,-angle);
      box('light',bx,spring+.20,bz,1.02,.23,1.05,-angle);
    }
    dummy.rotation.order='YXZ';
    for(let i=0;i<blocks;i++){
      const a=Math.PI*(i+.5)/blocks, xm=Math.cos(a)*radius, ym=Math.sin(a)*radius;
      box(i===5||i===6?'light':style,x+xm*dirx,spring+.22+ym,z+xm*dirz,.62,Math.PI*radius/blocks+.012,.92,-angle,a);
    }
    dummy.rotation.order='XYZ';
  }
  function rubble(x,z,d,count,style='ash'){
    for(let i=0;i<count;i++){
      const a=rand()*Math.PI*2,r=d*(.43+rand()*.57);
      const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      if(Math.abs(dx)<1.4&&dz>-d*.22)continue;
      const k=.38+rand()*.8;
      stone(i%3?style:'moss',x+dx,k*.16,z+dz,k,k*.61,k*(.65+rand()*.68),rand()*6,(rand()-.5)*.26);
    }
  }
  function lamp(x,z,style='copper'){
    tube('dark',x,.57,z,.105,1.13,.105);
    box('slate',x,1.17,z,.26,.07,.26);
    box(style,x,1.29,z,.14,.22,.14,.4);
    tube('dark',x,1.44,z,.28,.12,.28,.4);
  }
  // West: roofless abbey, broken cloister and disused bell tower.
  {
    const [x,z]=landmark('abbey');
    footprint(x,z-2.1,9.4,8.0,'stone');
    for(let i=-4;i<=4;i++)for(let j=0;j<8;j++)
      box(i%3?'mortar':'light',x+i*.99,.031,z+2.4-j*.86,.967,.025,.835);
    arch(x,z,2.52,3.9,'light');
    wall(x-3.46,z,5,4);wall(x+3.43,z,7,4);
    wall(x-4.42,z-2.4,4,7,Math.PI/2);wall(x+4.42,z-2.65,6,7,Math.PI/2);
    wall(x,z-5.35,6,13);
    arch(x-2,z-3.7,1.45,2.9,'mortar',Math.PI/2);
    // High tower on the back corner, dark aperture and broken upper parapet.
    const tx=x+3.67,tz=z-4.23;
    box('dark',tx,2.25,tz,2.4,4.5,2.4);
    box('stone',tx-1.02,3.05,tz, .40,6.1,2.45);
    box('stone',tx+1.00,3.23,tz, .44,6.45,2.45);
    box('mortar',tx,5.6,tz,2.34,.46,2.4);
    add('bell','copper',tx,4.82,tz+.78,.65,.72,.65);
    stone('dark',tx,4.42,tz+.78,.17,.25,.17);
    box('dark',tx,5.17,tz+.78,.11,.34,.11);
    box('light',tx,6.18,tz,2.62,.24,2.6);
    for(const dx of [-.92,.91])for(const dz of [-.92,.91])
      box('stone',tx+dx,6.55,tz+dz,.63,.58+rand()*.38,.64);
    for(let j=0;j<20;j++){
      const px=x-4.7+rand()*.36,pz=z+1-rand()*7.4;
      box('moss',px,.45+rand()*1.9,pz,.19,.22+rand()*.38,.19,rand());
    }
    rubble(x,z,6.3,30);
    lamp(x-1.85,z+1.23);lamp(x+1.85,z+1.23);
  }
  // East: roofless cistern entry and an unmistakable chain of aqueduct arches.
  {
    const [x,z]=landmark('cistern');
    footprint(x,z-1.8,8.8,6.4,'mortar');
    arch(x,z,2.55,4.1,'stone');wall(x-3.34,z,4,4);wall(x+3.36,z,5,4);
    wall(x-4.08,z-2.5,6,7,Math.PI/2);wall(x+4.08,z-2.38,4,7,Math.PI/2);
    wall(x-1,z-5,5,9);
    for(let i=0;i<4;i++){
      const ax=x-3+i*4.18,az=z-9.8-i*1.38;
      arch(ax,az,3.27,5.4,i%2?'mortar':'stone',-.317);
      for(let k=-5;k<=5;k++){
        const off=k*.38;
        const inner=2.815+Math.sqrt(Math.max(0,1.66**2-Math.min(1.66,Math.max(0,Math.abs(off)-.19))**2));
        const bottom=Math.min(5.045,inner+.16);
        box(k%3===0?'ash':'stone',ax+off*Math.cos(.317),(bottom+5.30)*.5,az-off*Math.sin(.317),.379,5.30-bottom,.76,.317);
      }
      box('light',ax,5.40,az,4.44,.25,.95,.317);
      box('ash',ax+(i%2-.5)*.38,5.65,az,4.28,.26,.74,.317);
      if(i%2)box('moss',ax,5.84,az,3.63,.14,.53,.317);
    }
    for(const [cx,cz,d] of [[x+6.4,z-5,1],[x-6,z-5,-1],[x+8,z+1.2,1]]){
      footprint(cx,cz,3.2,2.75,'earth');
      wall(cx,cz-1.04,4,5);wall(cx+d*1.31,cz-.25,3,4,Math.PI/2);
    }
    rubble(x,z,7.2,40,'mortar');
    lamp(x-1.84,z+.8,'blue');lamp(x+1.84,z+.8,'blue');
  }
  // South-east: eroded flanking terraces, scattered stelae, portal between
  // the two final upright shafts. North-south walk corridor is level.
  {
    const [x,z]=landmark('estelas');
    footprint(x,z-2.5,7.2,9.8,'soil');
    for(const s of [-1,1]){
      for(let i=0;i<7;i++){
        const dx=s*(4.7+i*.41),dz=z-3.0+i*1.54;
        const h=2.5+rand()*2.1,w=3.75+rand()*2.15;
        stone('earth',x+dx,h*.25,dz,w,h,4.07,rand()*1.7,.10*s);
        stone('brick',x+dx+s*.58,h*.51,dz+.07,w*.82,h*.26,3.43,rand(),.04*s);
        stone('soil',x+dx+s*.58,h*.68,dz+.11,w*.73,h*.19,3.09,rand(),.06*s);
      }
      for(let i=0;i<3;i++){
        const h=1.6+i*.37,px=x+s*(2.84-.37*i),pz=z+3.4-i*2.12;
        box('dark',px,.11,pz,.78,.22,.73);
        box('stone',px,h*.5,pz,.51,h,.34,(i%2?.13:-.11)*s,.06*s);
        stone('light',px,h,pz,.50,.43,.35,.2);
        for(let j=0;j<3;j++)
          box(j===0?'copper':'soil',px,.72+j*.18,pz+.192,.24-j*.036,.048,.032,0,(j%2?.4:-.4)*s);
      }
    }
    arch(x,z,2.39,3.48,'mortar');
    rubble(x,z,7.2,23,'earth');
    lamp(x-1.79,z+1.20);lamp(x+1.79,z+1.20);
  }
  // Worn guide posts mark the safer side of each bend without blocking it.
  for(const [x,z,color,yaw] of [
    [-15.1,9.1,'fern',.76],[-22.9,1.1,'fern',.08],[-32.65,5.36,'fern',.39],
    [21.7,1.0,'blue',0],[26.7,-1.38,'blue',.11],[39.17,-10.65,'blue',-.19],
    [16.39,29.32,'marker',1.35],[19.30,35.55,'marker',.35],
    [38.6,36.0,'marker',.26],[44.65,41.42,'marker',1.38]
  ]){
    const h=surfaceElevation(x,z);
    box('dark',x,h+.63,z,.13,1.26,.15,yaw);
    const q=.17,dx=Math.cos(yaw)*q,dz=-Math.sin(yaw)*q;
    box(color,x+dx,h+1.15,z+dz,.52,.21,.075,yaw,-.08);
    box('light',x+dx,h+1.15,z+dz,.11,.06,.092,yaw,-.08);
    stone('moss',x,h+.08,z,.29,.18,.31,yaw);
  }
  const geometries={box:()=>new T.BoxGeometry(1,1,1),
    rock:()=>new T.DodecahedronGeometry(.59,0),tube:()=>new T.CylinderGeometry(.46,.5,1,7),
    bell:()=>new T.LatheGeometry([[.45,-.46],[.46,-.41],[.36,-.31],[.29,-.1],[.23,.25],[.12,.38],[.05,.40]].map(([r,y])=>new T.Vector2(r,y)),12)};
  for(const {shape,style,matrices} of batches.values()){
    const color=pal[style], emissive=style==='blue'||style==='copper';
    const material=new T.MeshStandardMaterial({color,roughness:.91,
      ...(emissive?{emissive:color,emissiveIntensity:.20}:{}),
    });
    const mesh=own(new T.InstancedMesh(geometries[shape](),material,matrices.length));
    mesh.name='Vale · '+shape+' '+style;
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
    mesh.receiveShadow=true;
    root.add(mesh);
  }
  const cuts=createTrailCuts();
  root.add(cuts,createTrailLandmarks(TRAIL_FEATURES,surfaceElevation));
  const flow=root.userData.update;
  root.userData.update=(time,reduced)=>{flow?.(time,reduced);cuts.userData.update?.(time,reduced);};
  return root;
}
