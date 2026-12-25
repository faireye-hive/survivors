// Selene: paving follows the actual lunar relief and forks around the
// dangerous dust ring. Landmark geometry shares the collision table.
import * as T from 'three';
import {planetHeight,EXPEDITIONS} from '../../../world/PlanetExpeditions.js';
import {SELENE_LANDMARKS} from '../../../world/SeleneLandmarks.js';

const h=(x,z)=>planetHeight('selene',x,z);
const OWN={ownGeometry:true,ownMaterial:true};
const rng=(()=>{let seed=91;return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};});
const PALETTE=[0x7c839c,0x9399ac,0xa1a9bd,0x8c91a6,0x6b738e];
export function addSeleneScenery(room){
  const random=rng(),positions=[],colors=[],inlays=[],gold=[];
  const v=(x,z,y=.036)=>[x,h(x,z)+y,z];
  const flat=(out,a,b,c)=>out.push(...a,...b,...c);
  function tile(x,z,w,d,tint){
    const cut=.05+random()*.07,offset=.015+random()*.035;
    const points=[[x-w/2+cut,z-d/2],[x+w/2-cut,z-d/2],[x+w/2,z-d/2+cut],[x+w/2,z+d/2-cut],[x+w/2-cut,z+d/2],[x-w/2+cut,z+d/2],[x-w/2,z+d/2-cut],[x-w/2,z-d/2+cut]];
    const col=new T.Color(tint).multiplyScalar(.94+random()*.12);
    const center=v(x,z,offset+.031);
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      // Orient normals upwards; the tile sits less than 7cm above ground.
      flat(positions,center,v(...b,offset+.025),v(...a,offset+.025));
      for(let k=0;k<3;k++)colors.push(col.r,col.g,col.b);
    }
  }
  function strip(out,xa,za,xb,zb,width,y=.09){
    const dx=xb-xa,dz=zb-za,l=Math.hypot(dx,dz);if(l<1e-6)return;
    const ox=-dz/l*width/2,oz=dx/l*width/2;
    const a=v(xa+ox,za+oz,y),b=v(xa-ox,za-oz,y),c=v(xb-ox,zb-oz,y),d=v(xb+ox,zb+oz,y);
    flat(out,a,c,b);flat(out,a,d,c);
  }
  // Dust ring centre (0,-6), r 2.65. No decorative slabs cover warnings.
  const rift=EXPEDITIONS.selene.rifts[0];
  const safe=(x,z,r=.55)=>Math.hypot(x-rift.x,z-rift.z)>rift.r+r+.16;
  for(let row=0;row<26;row++){
    const z=11-row*1.05;
    const fork=Math.max(0,Math.min(1,(4.7-Math.abs(z+6))/2.4));
    const lanes=fork>.04?[[-(1.03+3.2*fork),1.34],[(1.03+3.2*fork),1.34]]:[[0,4.35]];
    for(const [cx,width] of lanes){
      const count=width>2?4:2,cell=width/count;
      for(let k=0;k<count;k++){
        const x=cx+(k-(count-1)/2)*cell;
        if(safe(x,z,Math.hypot(cell,1.05)/2))tile(x,z,cell-.095,.95,PALETTE[(row+k+(random()>.7?1:0))%PALETTE.length]);
      }
      for(const side of [-1,1]){
        const e=cx+side*(width/2+.075);
        if(safe(e,z,.54))strip(inlays,e,z-.43,e,z+.43,.095);
      }
      if(width>2&&safe(cx,z,.55)){
        strip(gold,cx,z-.44,cx,z+.44,.072);
        if(row%4===0){
          strip(gold,cx-.48,z,cx,z-.26,.055);strip(gold,cx,z-.26,cx+.48,z,.055);
          strip(gold,cx+.48,z,cx,z+.26,.055);strip(gold,cx,z+.26,cx-.48,z,.055);
        }
      }
    }
  }
  // Geometric disk around the observatory, not over its collision core.
  for(let ring=0;ring<2;ring++){
    const radius=2.35+ring*.48;
    for(let i=0;i<64;i++){
      const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
      strip(ring?gold:inlays,Math.sin(a)*radius,-17+Math.cos(a)*radius,
        Math.sin(b)*radius,-17+Math.cos(b)*radius,ring?.055:.085);
    }
  }
  const make=(name,verts,mat,vertexColors=null)=>{
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    if(vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(vertexColors,3));
    g.computeVertexNormals();const mesh=new T.Mesh(g,mat);mesh.name=name;Object.assign(mesh.userData,OWN);room.add(mesh);return mesh;
  };
  const tileMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
  make('Selene · lajes desgastadas',positions,tileMat,colors);
  make('Selene · veios turquesa',inlays,new T.MeshStandardMaterial({color:0x79dbe9,emissive:0x3bbacb,emissiveIntensity:.62,roughness:.6,side:T.DoubleSide}));
  make('Selene · marcações astronômicas',gold,new T.MeshStandardMaterial({color:0xd4bc87,metalness:.18,roughness:.8,side:T.DoubleSide}));

  // Batched structural parts with matching gameplay collision radii.
  const geom={rock:()=>new T.DodecahedronGeometry(.5,0),crystal:()=>new T.CylinderGeometry(0,.5,1,5,1),block:()=>new T.BoxGeometry(1,1,1),column:()=>new T.CylinderGeometry(.5,.55,1,8)};
  const style={rock:0x666e89,light:0xabb3c9,dark:0x414d6c,trim:0xcab382,ice:0x7fc9df,glow:0x80e1f6};
  const batches=new Map(),tmp=new T.Object3D();
  function part(shape,ink,x,y,z,w,height,d,rx=0,ry=0,rz=0){
    const key=shape+':'+ink;if(!batches.has(key))batches.set(key,{shape,ink,poses:[]});
    tmp.position.set(x,y,z);tmp.scale.set(w,height,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
    batches.get(key).poses.push(tmp.matrix.clone());
  }
  for(const p of SELENE_LANDMARKS){
    const {x,z,r,kind}=p,base=h(x,z);
    if(kind==='arch'||kind==='pillar'){
      const w=r*.68;part('block','dark',x,base+.13,z,r*1.45,.27,r*1.45);
      part('block','light',x,base+.35,z,r*1.22,.19,r*1.22);
      const tall=kind==='arch'?2.7:3.0;
      part('column','rock',x,base+.45+tall/2,z,w,tall,w,0,.2);
      part('column','trim',x,base+.58,z,w*1.08,.055,w*1.08,0,.2);
      part('column','trim',x,base+.45+tall-.13,z,w*1.08,.06,w*1.08,0,.2);
      part('block','light',x,base+.5+tall,z,w*1.32,.25,w*1.32,0,.16);
      if(kind==='arch'){
        for(let i=0;i<3;i++)part('block',i===1?'trim':'rock',x+.12+i*.24,base+3.42+i*.33,z,.73,.47,.73,0,.15,-.25-i*.19);
      }
      for(let k=0;k<3;k++)part('block','trim',x,base+1+k*.45,z+w*.47,.14,.035,.015,0,0,k*.65);
    }else{
      part('rock','dark',x,base+.32,z,r*1.85,.84,r*1.5,.1,random()*Math.PI);
      part('rock','rock',x-.23,base+.59,z+.12,r*1.25,.85,r*1.12,-.12,random()*Math.PI,.13);
      if(kind==='crystal'){
        for(let i=0;i<5;i++){
          const a=i*Math.PI*2/5,f=i===0?0:.35+random()*.15,ht=i===0?1.55:.55+random()*.65;
          const px=x+Math.cos(a)*r*f,pz=z+Math.sin(a)*r*f,pw=ht*.43;
          part('column',i===0?'ice':'glow',px,base+.64+ht*.32,pz,pw,ht*.64,pw,.06,a,Math.sin(a)*.13);
          part('crystal','glow',px,base+.64+ht*.82,pz,pw*.92,ht*.4,pw*.92,.06,a,Math.sin(a)*.13);
        }
      }
    }
  }
  // Distant stratified outcrops beyond the walkable platform.
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const x=side*(25+i*.8),z=-19-i*3.25,wide=4+random()*2;
    for(let k=0;k<3;k++)part('rock',k===0?'dark':k===1?'rock':'light',x+side*k*.24,-1.8+k*.77,z,wide*(1-k*.15),1.7-k*.2,4.8-k*.56,.08,random()*2,.05);
  }
  for(const [key,{shape,ink,poses}] of batches){
    const material=new T.MeshStandardMaterial({color:style[ink],roughness:ink==='ice'||ink==='glow'?.4:.88,
      ...(ink==='glow'?{emissive:0x3689a3,emissiveIntensity:.37}:{})});
    const mesh=new T.InstancedMesh(geom[shape](),material,poses.length);mesh.name='Selene · '+key;Object.assign(mesh.userData,OWN);
    poses.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();room.add(mesh);
  }
}
