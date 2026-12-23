// Small static instanced batches. Only hazard tint and a handful of lights
// change per frame; no texture fetches, per-prop lights or particle emitters.
import * as T from 'three';
import {EXPEDITIONS,initialState,planetHeight,riftPhase,solved} from '../../../world/PlanetExpeditions.js';

const TAU=2*Math.PI;
export function addExpeditionArt(room,id,theme){
  const data=EXPEDITIONS[id],m=new T.Object3D(),batches=new Map(),signals=[];
  const geom={
    block:()=>new T.BoxGeometry(1,1,1), column:()=>new T.CylinderGeometry(.45,.5,1,8),
    spire:()=>new T.OctahedronGeometry(.5), globe:()=>new T.IcosahedronGeometry(.5,1),
    hoop:()=>new T.TorusGeometry(.5,.048,6,32), disk:()=>new T.CylinderGeometry(.5,.5,1,30)
  };
  const color={rock:theme.dark,stone:theme.stone,light:theme.crown,metal:id==='ambar'?0xba7850:id==='nimbo'?0x638c9c:0xba9d78,glow:theme.trace};
  const inst=(shape,style,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
    const key=shape+':'+style;if(!batches.has(key))batches.set(key,{shape,style,poses:[]});
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);m.updateMatrix();
    batches.get(key).poses.push(m.matrix.clone());
  };
  function owned(g,mat){
    const obj=new T.Mesh(g,mat);obj.userData.ownGeometry=obj.userData.ownMaterial=true;room.add(obj);return obj;
  }
  const glow=color.glow;
  // Paired guide stones and inlaid luminous seams lead from the portal to
  // the work sites. The optional secret is deliberately off the marked trail.
  const route=[[0,8],...data.sites.filter(q=>q.id!=='secret').map(q=>[q.x,q.z])];
  for(let n=1;n<route.length;n++){
    const [ax,az]=route[n-1],[bx,bz]=route[n],len=Math.hypot(bx-ax,bz-az),count=Math.floor(len/1.3);
    for(let i=2;i<count-1;i++){
      const t=i/count,x=ax+(bx-ax)*t,z=az+(bz-az)*t,side=i%2?1:-1;
      const sx=x+side*(bz-az)/len*.85,sz=z-side*(bx-ax)/len*.85;
      inst('block',i%5===0?'glow':'metal',sx,planetHeight(id,sx,sz)+.038,sz,.12,.07,.43,0,Math.atan2(bx-ax,bz-az));
    }
  }
  for(const [i,q] of data.sites.entries()){
    const {x,z,shape}=q,y=planetHeight(id,x,z);
    const make=(kind,ink,dx,dy,dz,...args)=>inst(kind,ink,x+dx,y+dy,z+dz,...args);
    const base=q.id==='altar'?3.4:q.id==='secret'?1.2:1.95;
    make('column','rock',0,.15,0,base,.34,base);
    make('column','metal',0,.38,0,base*.86,.15,base*.86);
    if(shape==='mirror'||shape==='orrery'){
      if(shape==='mirror'){
        make('column','stone',0,1.02,0,.52,1.45,.55);
        make('hoop','metal',0,2.02,0,2.22,2.22,1.4,-.22,.25,-.18);
        make('disk','light',0,2.03,0,1.96,.11,1.96,1.32,.18,-.18);
        make('block','glow',0,2.04,.17,.07,1.34,.08,-.22);
      }else{
        make('column','stone',0,1.25,0,1.36,1.7,1.36);
        make('globe','light',0,2.74,0,1.33,1.33,1.33);
        for(let k=0;k<3;k++)make('hoop',k===1?'glow':'metal',0,2.74,0,3.7-k*.25,3.7-k*.25,1,.24+k*.52,.5*k,k*.58);
      }
    }else if(shape==='helmet'||shape==='shell'||shape==='mask'){
      make('globe','light',0,.76,0,.87,.9,.78,.23,.3);
      make('block','rock',0,.82,.32,.65,.22,.16,.12,.12,.14);
      if(shape==='shell')for(let j=0;j<5;j++)make('spire','glow',(j-2)*.14,.77,-.14,.15,.98,.25,0,0,(2-j)*.24);
      if(shape==='mask')make('hoop','metal',0,.84,.41,.55,.6,.4);
    }else if(shape==='chime'||shape==='harp'){
      if(shape==='chime'){
        for(let j=0;j<=i;j++){
          const dx=(j-i*.5)*.55,h=2.8+i*.38-j*.3;
          make('spire',j%2?'light':'glow',dx,.53+h*.46,0,.65,h,.73,.05,0,-dx*.28);
          make('column','metal',dx,.62,0,.58,.25,.6);
        }
      }else{
        for(let j=0;j<7;j++){
          const a=-1.19+j*.395,x=1.62*Math.sin(a),h=1.1+Math.abs(x)*1.62;
          make('spire',j%2?'light':'stone',x,.48+h*.5,-.9*Math.cos(a),.7,h,.7,0,0,-x*.18);
          make('column','glow',x,.4+h*.4,.3-.85*Math.cos(a),.055,h*.71,.055);
        }
        make('hoop','metal',0,1.9,.32,2.6,2.6,1,-.28,.1);
      }
    }else if(shape==='valve'){
      make('column','rock',0,1.11,0,1.04,1.56,.91);
      make('hoop','metal',0,1.84,.18,1.65,1.65,1,-.28);
      for(let j=0;j<4;j++)make('block','metal',0,1.84,.18,.09,1.41,.12,-.28,0,j*Math.PI/4);
      for(let j=0;j<=i;j++)make('block','glow',(j-i*.5)*.2,1.01,.47,.087,.44,.11);
    }else{
      for(let j=0;j<6;j++){
        const a=j*TAU/6;make('column','rock',Math.cos(a)*1.1,1.56,Math.sin(a)*1.1,1,2.5,1,0,a);
      }
      make('hoop','metal',0,2.83,0,3.45,3.45,2,Math.PI/2);
      make('hoop','glow',0,3.78,0,2.7,2.7,1,0,.25,-.22);
      make('globe','rock',0,3.78,0,2.15,2.15,2.15);
    }
    if(q.id!=='secret'){
      const lamp=owned(new T.OctahedronGeometry(.14),new T.MeshBasicMaterial({color:0xffffff}));
      lamp.name='Indicador: '+q.name;lamp.position.set(x,y+.67,z+(q.id==='altar'?1.38:.7));signals.push({lamp,q,i});
    }
  }
  for(const {shape,style,poses} of batches.values()){
    const mat=new T.MeshStandardMaterial({color:color[style],roughness:style==='metal'?.42:.74,metalness:style==='metal'?.48:.12,...(style==='glow'?{emissive:glow,emissiveIntensity:.65}:{})});
    const mesh=new T.InstancedMesh(geom[shape](),mat,poses.length);
    mesh.name='Expedição '+id+' '+shape+' '+style;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;
    poses.forEach((p,i)=>mesh.setMatrixAt(i,p));mesh.computeBoundingSphere();room.add(mesh);
  }
  const zones=data.rifts.map(q=>{
    // Drape the entire ring over the relief, so rings neither float nor sink.
    const g=new T.RingGeometry(q.r*.87,q.r,40,2);
    g.rotateX(-Math.PI/2);const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,planetHeight(id,q.x+p.getX(i),q.z+p.getZ(i))+.065);
    const ring=owned(g,new T.MeshBasicMaterial({color:glow,transparent:true,opacity:.75,depthWrite:false}));
    ring.position.set(q.x,0,q.z);ring.name=data.risk;
    return {q,ring};
  });
  const initial=initialState(id);
  return (seconds,s=initial)=>{
    for(const {q,ring} of zones){
      const phase=s.relic?'quiet':riftPhase(data,q,seconds);
      ring.material.color.setHex(phase==='active'?0xff572b:phase==='warning'?0xffe090:glow);
      ring.material.opacity=s.relic?.16:phase==='quiet'?.4:phase==='warning'?.8:1;
    }
    for(const {lamp,q,i} of signals){
      const lit=s.relic|| (q.id==='altar'?solved(id,s):id==='nimbo'?s.signal>i:Boolean(s.signal&(1<<i)));
      lamp.material.color.setHex(lit?(id==='ambar'&&q.id!=='altar'&&!s.relic?0xff7432:0xa9ffe4):0x51506b);
    }
  };
}
