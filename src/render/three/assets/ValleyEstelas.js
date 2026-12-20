import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU=Math.PI*2;
const STONE=[0x6d5646,0x705744,0x88715b,0x594638,0x9a7e60,0x745d4e,0x604b40];
const INK=0x433133;
function own(mesh){mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;return mesh;}
function workshop(parent,name,basic=false){
  const parts=[],color=new T.Color();
  function put(g,x,y,z,c,rx=0,ry=0,rz=0){
    if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const colors=new Float32Array(g.attributes.position.count*3);
    color.setHex(c);
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
    g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);
  }
  const box=(c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>put(new T.BoxGeometry(sx,sy,sz),x,y,z,c,rx,ry,rz);
  const rock=(c,x,y,z,sx,sy,sz,ry=0)=>put(new T.DodecahedronGeometry(.72).scale(sx,sy,sz),x,y,z,c,.11,ry,.14);
  function finish(){
    const geo=mergeGeometries(parts);for(const part of parts)part.dispose();
    const options={vertexColors:true,side:T.DoubleSide};
    const mat=basic?new T.MeshBasicMaterial(options):new T.MeshStandardMaterial({...options,roughness:.92,flatShading:true});
    const mesh=own(new T.Mesh(geo,mat));mesh.name=name;parent.add(mesh);return mesh;
  }
  return {box,rock,put,finish};
}

function labelTexture(text){
  const canvas=globalThis.document?.createElement('canvas');
  if(!canvas)return null;
  canvas.width=1024;canvas.height=320;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  ctx.fillStyle='#40322b';ctx.fillRect(0,0,1024,320);
  ctx.strokeStyle='#b98d58';ctx.lineWidth=7;ctx.strokeRect(20,20,984,280);
  ctx.fillStyle='#f9dfae';ctx.textAlign='center';
  ctx.font='bold 33px Georgia';ctx.fillText('INSCRIÇÃO DAS ESTELAS',512,72);
  ctx.font='44px Georgia';
  text.forEach((t,i)=>ctx.fillText(t,512,132+55*i));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  return tex;
}
function jewel(name){
  const shape=new T.Shape();
  if(name==='lua'){
    shape.moveTo(.09,.29);
    shape.quadraticCurveTo(-.28,.32,-.31,-.05);
    shape.quadraticCurveTo(-.27,-.32,-.04,-.32);
    shape.quadraticCurveTo(.20,-.32,.28,-.13);
    shape.quadraticCurveTo(-.01,-.27,-.101,-.05);
    shape.quadraticCurveTo(-.18,.16,.09,.29);
  }else{
    const spokes=name==='sol'?16:8;
    for(let i=0;i<spokes;i++){
      const a=i*TAU/spokes+Math.PI/2;
      const r=i%2===0?.31:name==='sol'?.21:.119;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      i?shape.lineTo(x,y):shape.moveTo(x,y);
    }
  }
  shape.closePath();
  const inactive=({lua:0xb1cbed,estrela:0xcaa8df,sol:0xe2ab63})[name];
  const active=({lua:0xd6f1ff,estrela:0xfdd5ff,sol:0xffe6a5})[name];
  const mat=new T.MeshBasicMaterial({color:inactive,side:T.DoubleSide,toneMapped:false});
  const mesh=own(new T.Mesh(new T.ShapeGeometry(shape),mat));
  mesh.userData.glow={inactive,active};return mesh;
}

export function createEstelas(){
  const scene=new T.Scene();scene.name='Túnel das Estelas';
  scene.background=new T.Color('#251b21');scene.fog=new T.Fog('#251b21',18,44);
  const room=new T.Group(),gate=new T.Group(),cutaway=[];
  room.name='Ravine sanctum';gate.name='Secret slab';room.add(gate);scene.add(room);
  const floor=workshop(room,'Packed canyon sandstone');
  const masonry=workshop(room,'Terraced cliffs and hand-cut masonry');
  const roof=workshop(room,'Vault and cutaway ceiling');
  const props=workshop(room,'Reliquaries and standing stones');
  const door=workshop(gate,'Rune slab');
  const embers=workshop(room,'Amber guide lamps',true);
  let seed=4619;
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const stone=()=>STONE[~~(rand()*STONE.length)];

  floor.box(0x665044,0,-.145,-2.5,16.4,.28,25.45);
  for(let row=0;row<35;row++){
    for(let col=0;col<12;col++){
      const z=-14.7+row*.71,x=(col-5.5)*1.30;
      const tint=Math.abs(x)<2.1?STONE[(row+col)%3]:stone();
      floor.box(tint,x+(rand()-.5)*.035,-.063-rand()*.015,z,1.282,.118,.693,0,(rand()-.5)*.015);
    }
  }
  for(const sign of [-1,1]) for(let i=0;i<31;i++){
    const z=-14.7+i*.78;
    floor.box(0x493733,sign*(1.95+.045*Math.sin(i)),.001,z,.055,.018,.64,0,.025*Math.cos(i));
  }

  for(const side of [-1,1]){
    masonry.box(0x58463f,side*8.24,2.2,-2.5,.72,4.4,26.4);
    for(let i=0;i<20;i++){
      const z=-15.4+i*1.32;
      for(let j=0;j<4;j++){
        const h=.92+rand()*.23,w=.65+rand()*.4;
        masonry.box(stone(),side*(8.10+rand()*.12),.45+j*1.01,z+(j%2)*.25,w,h,1.31,0,(rand()-.5)*.17,(rand()-.5)*.135);
      }
      if(i%3!==0){
        masonry.rock(stone(),side*(7.8+rand()*.44),3.63,z,.66,.99,1.25,rand()*TAU);
      }
    }
    for(const z of [-13.4,-7.8,-2.0,3.8,8.6]){
      masonry.box(0x5c463c,side*7.57,.19,z,.60,.38,.84);
      masonry.box(0x9a7755,side*7.59,1.68,z,.39,2.74,.59,0,side*.04);
      masonry.box(0x6d523f,side*7.59,3.18,z,.66,.28,.77);
      props.box(INK,side*7.20,1.66,z,.52,.32,.44,0,.13*side);
      embers.rock(0xffaf5c,side*7.09,1.94,z,.18,.31,.20,0);
      embers.rock(0xffe0ad,side*7.05,2.01,z,.10,.20,.11,1.1);
    }
  }
  masonry.box(0x624b3e,0,2.12,-15.23,16.4,4.24,.59);
  masonry.box(0x49373b,0,2.12,10.28,16.4,4.24,.59);
  roof.box(0x534039,0,4.75,-2.5,16.65,.48,26.4);
  for(let i=0;i<6;i++){
    const z=-14.4+i*4.5;
    for(let j=0;j<9;j++){
      const x=(j-4)*1.76,y=4.47-.018*x*x;
      roof.box(STONE[(i+j)%STONE.length],x,y,z,1.82,.39,.51,0,0,-.034*x);
    }
  }

  // The room divider and moving slab share the exact same width as the gameplay gap.
  for(const side of [-1,1]){
    masonry.box(0x635045,side*4.78,1.87,-5,6.36,3.74,.63);
    for(let i=0;i<5;i++){
      const x=side*(2.28+i*1.26);
      for(let j=0;j<4;j++)masonry.box(stone(),x,.43+j*.83,-4.665,1.22,.785,.15,0,.018*side);
    }
    masonry.box(0x9b784f,side*1.735,1.28,-5,.262,2.56,.87);
    masonry.box(0xc09c6f,side*1.78,.113,-5,.36,.226,.97);
  }
  masonry.box(0x8e6a50,0,3.08,-5,3.71,.74,.91);
  masonry.box(0x674a3e,0,3.72,-5,16.3,.90,.68);
  door.box(0x59423e,0,1.39,-5,3.12,2.78,.48);
  door.box(0x916c4e,0,2.68,-4.737,3.01,.085,.07);
  door.box(0x916c4e,0,.11,-4.737,3.01,.085,.07);
  for(const side of [-1,1])door.box(0x745448,side*1.44,1.4,-4.74,.20,2.51,.064);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;door.box(0xa77852,Math.cos(a)*.50,1.37+Math.sin(a)*.50,-4.736,.44,.035,.056,0,0,a+Math.PI/2);
  }

  const runes={};
  for(const [name,x,z,tone] of [
    ['lua',-4.8,0,0x8ba4be],['estrela',0,-3,0xae84b0],['sol',4.8,0,0xd59958],
  ]){
    const p=z-.7;
    props.box(0x9b795e,x,.115,p,1.19,.23,.73);
    props.box(0x806459,x,.84,p,1.01,1.43,.38,0,0,.017*x);
    props.box(0x362b32,x,1.105,p+.201,.87,1.03,.047,0,0,.017*x);
    props.box(tone,x,.63,p+.227,.674,.036,.022,0,0,.017*x);
    props.box(tone,x,1.591,p+.223,.674,.038,.025,0,0,.017*x);
    const rune=jewel(name);rune.position.set(x,1.10,p+.241);room.add(rune);runes[name]=rune;
    const ring=new T.RingGeometry(.35,.375,48);
    const halo=own(new T.Mesh(ring,new T.MeshBasicMaterial({color:tone,side:T.DoubleSide,transparent:true,opacity:.55,depthWrite:false,toneMapped:false})));
    halo.position.set(x,1.102,p+.24);room.add(halo);rune.userData.halo=halo;
    for(const sign of [-1,1]){
      props.box(INK,x+sign*.71,.123,p,.21,.245,.23);
      embers.rock(0xffa352,x+sign*.71,.31,p,.10,.16,.10,1.25);
    }
  }

  // Clue stone is behind its reading point (x=0,z=4), preserving the approach.
  props.box(0x695048,0,.345,3.38,1.45,.69,.49);
  props.box(0x835e48,0,.737,3.47,1.84,.135,.65,.42);
  const clue=labelTexture(['Quando o sol se põe,','a estrela guia,','e a lua vigia.']);
  if(clue){
    const mat=new T.MeshBasicMaterial({map:clue,side:T.DoubleSide,toneMapped:false});
    const panel=own(new T.Mesh(new T.PlaneGeometry(1.79,.56),mat));
    panel.position.set(0,.820,3.51);panel.rotation.x=-Math.PI/2+.42;
    panel.userData.ownTexture=true;room.add(panel);
  }
  const portalRim=new T.TorusGeometry(1.08,.13,7,42);
  props.put(portalRim,0,1.53,-12.77,0x83745c);
  props.box(0x51414a,0,.139,-12.62,2.86,.276,1.09);
  const portalHalo=own(new T.Mesh(new T.RingGeometry(.83,1.04,48),
    new T.MeshBasicMaterial({color:0x99d9cd,side:T.DoubleSide,transparent:true,opacity:.88,toneMapped:false})));
  portalHalo.position.set(0,1.53,-12.61);room.add(portalHalo);
  embers.rock(0xbaf5d6,-1.33,1.47,-12.69,.24,.43,.23,1.33);
  embers.rock(0xbaf5d6,1.33,1.47,-12.69,.24,.43,.23,1.47);
  props.box(0x47343b,0,1.6,9.94,2.96,3.20,.29);
  props.box(0x927251,0,.14,9.68,3.32,.28,.61);
  embers.box(0xe6a76c,-1.27,1.87,9.68,.074,.65,.12);
  embers.box(0xe6a76c,1.27,1.87,9.68,.074,.65,.12);

  floor.finish();masonry.finish();props.finish();door.finish();embers.finish();cutaway.push(roof.finish());
  scene.add(new T.HemisphereLight('#fff1cc','#895a48',1.72));
  const key=new T.DirectionalLight('#ecc2a2',1.75);key.position.set(-4,8,4);scene.add(key);
  const rear=new T.DirectionalLight('#a7d9d5',.75);rear.position.set(6,5,-12);scene.add(rear);
  function point(color,intensity,x,y,z,distance){const light=new T.PointLight(color,intensity,distance,2);light.position.set(x,y,z);scene.add(light);}
  point('#ffb466',32,0,2.9,3.8,12);point('#ffad61',26,3.7,2.2,0,9);
  point('#a8bbff',22,-4.1,2.25,-.6,9);point('#8cdacd',38,0,2.25,-11.65,12);

  room.userData.update=(time,reduced,state={})=>{
    const open=Boolean(state.estelas);gate.visible=!open;
    const chosen=Array.isArray(state.sequence)?state.sequence:[];
    const aliases={lua:'moon',estrela:'star',sol:'sun'};
    for(const [name,rune] of Object.entries(runes)){
      const active=open||chosen.includes(name)||chosen.includes(aliases[name]);
      rune.material.color.setHex(active?rune.userData.glow.active:rune.userData.glow.inactive);
      rune.userData.halo.material.opacity=active?.93:.28;
    }
    portalHalo.material.opacity=reduced?.84:.81+Math.sin((Number.isFinite(time)?time:0)*2)*.10;
  };
  return {scene,room,cutaway,valley:true};
}
