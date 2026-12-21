import {compileModel,group,part} from './Models.js';
import {ORC_ANCHORS,ORC_FARM,ORC_PALISADE,ORC_STRUCTURES,ORC_TRAILS} from '../../world/OrcVillage.js';
import {surfaceElevation} from '../../world/Volcano.js';
import * as T from 'three';

const timber=['#594336','#71513a','#835c3d','#644936'];
const stone=['#706967','#847770','#5d5d54','#988975'];
const hides=['#904b3c','#703e36','#865641','#af724d'];
const iron='#45484a',rope='#b89c6f',ember='#fca757',dirt='#806443';
const sample=(array,i)=>array[((i%array.length)+array.length)%array.length];
const noise=(x,z)=>{const h=Math.sin(x*23.793+z*54.71)*4780.412;return h-Math.floor(h);};

function craft(parent,name){
  const root=group(parent);root.name=name;
  function put(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,light=false){
    const mesh=part(root,shape,color,[x,y,z],[w,h,d],light);
    mesh.rotation.set(rx,ry,rz,'YXZ');
  }
  function at(cx,cz,yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw),g=surfaceElevation(cx,cz);
    return (shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,light=false)=>
      put(shape,color,cx+x*c+z*s,g+y,cz-x*s+z*c,w,h,d,rx,ry+yaw,rz,light);
  }
  return {root,put,at,finish(){
    compileModel(root);
    root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=o.material.emissiveIntensity===0;}});
  }};
}
function lamp(p,x,y,z){
  p('box',iron,x,y-.11,z,.22,.047,.19);
  p('box',iron,x,y+.14,z,.20,.059,.20);
  for(const dx of [-.072,.072])for(const dz of [-.066,.066])
    p('box',iron,x+dx,y+.014,z+dz,.024,.245,.026);
  p('box',ember,x,y+.013,z,.112,.19,.104,0,0,0,true);
}
function flags(p,x,y,z){
  p('box','#5f4739',x,y+.04,z,.66,.052,.061);
  p('box','#873d3b',x,y-.213,z-.015,.53,.52,.028,0,0,-.047);
  p('box',rope,x,y-.16,z+.011,.044,.32,.03,0,0,-.52);
  p('box',rope,x,y-.16,z+.011,.044,.32,.03,0,0,.52);
}
function barrel(p,x,z,s=1){
  p('cylinder','#876447',x,.258*s,z,.41*s,.51*s,.41*s);
  for(const y of [.132,.382])p('cylinder',iron,x,y*s,z,.423*s,.048*s,.423*s);
}
function lodge(p,{w,d,kind}){
  const hall=kind==='hall',forge=kind==='forge',h=hall?2.12:1.68,peak=hall?1.18:.92,z=d/2;
  p('box',stone[0],0,.115,0,w,.23,d);
  p('box','#685042',0,h*.53,0,w-.23,h,d-.20);
  // The walls taper into a pronounced timber ridge; overlapping irregular
  // strips on each side are stretched hides, not miniature roof tiles.
  const run=d/2+.13,slope=Math.atan2(peak,run),roofLen=Math.hypot(run,peak);
  for(const s of [-1,1]){
    for(let i=0;i<(hall?9:7);i++){
      const n=hall?9:7,width=(w+.25)/n;
      p('box',sample(hides,i+(forge?2:0)),(i+.5-n/2)*width,h+peak*.5,.5*s*run,
        width+.028,.085,roofLen,s*slope,0,(i%3-1)*.013);
    }
    p('box','#4d3930',0,h-.012,s*run,w+.28,.112,.146);
    for(let i=0;i<4;i++){
      const f=i/4,l=(d-.02)*(1-f);
      p('box',sample(timber,i),s*(w*.5-.08),h+.05+i*peak/4,0,.143,peak*.27,l);
    }
  }
  p('cylinder',timber[0],0,h+peak+.066,0,.145,w+.40,.145,0,0,Math.PI*.5);
  for(const x of [-w*.43,w*.43]){
    p('box',timber[0],x,h*.53,z-.018,.192,h*1.08,.198,0,0,Math.sign(x)*.055);
    p('box',timber[2],x*.47,h*.58,z+.03,.13,h*.91,.125,0,0,-Math.sign(x)*.72);
    p('shard',stone[1],x,.23,z,.23,.16,.24,0,x);
  }
  p('box','#353030',0,.763,z+.027,.78,1.52,.072);
  for(let i=0;i<5;i++)p('box',sample(timber,i),i*.148-.296,.742,z+.074,.135,1.47,.031);
  p('box',timber[0],0,1.51,z+.063,1.06,.135,.193);
  p('box',iron,.24,.78,z+.103,.10,.076,.043);
  p('box',stone[1],0,.051,z+.16,1.03,.093,.39);
  lamp(p,w*.29,1.18,z+.175);
  if(hall){flags(p,-w*.29,1.59,z+.16);flags(p,w*.29,1.59,z+.16);}
  if(forge){
    for(let i=0;i<7;i++)p('box',sample(stone,i),w*.31,.29+i*.43,-.22,.66+(i<2?.10:0),.44,.63,0,i*.026);
    p('box',stone[2],w*.31,3.31,-.22,.76,.15,.72);
    p('box','#4b4440',-w*.29,.40,z+.21,.62,.77,.42);
    p('box',iron,-w*.29,.77,z+.21,.72,.15,.31);
  }
}
function market(p,{w,d}){
  for(const x of [-w*.47,w*.47])for(const z of [-d*.44,d*.44])
    p('cylinder',timber[0],x,.94,z,.12,1.88,.12);
  for(let i=0;i<8;i++){
    const dx=(i-3.5)*w*.132;
    p('box',i%2?'#6d5252':'#b69a64',dx,1.87,.03,w*.135,.048,d+.16,.10);
    p('box',i%2?'#6d5252':'#b69a64',dx,1.78,d*.50,w*.135,.17,.045,.03,0,(i%3-1)*.06);
  }
  p('box',timber[2],0,.67,d*.35,w,.13,.37);
  p('box',timber[0],0,.33,d*.35,w*.88,.62,.26);
  for(const x of [-.97,-.44,.17,.79])for(let i=0;i<3;i++)
    p('shard',sample(['#93734c','#bd9549','#86885d'],i),x+i*.073,.788,d*.33+(i%2*.11),.113,.091,.098);
  barrel(p,-1.09,-.25,.77);
}
function well(p){
  p('cylinder',stone[1],0,.32,0,1.47,.64,1.47);
  p('cylinder','#527174',0,.658,0,1.28,.026,1.28);
  for(let i=0;i<12;i++){
    const a=i*Math.PI*2/12;
    p('box',sample(stone,i),Math.cos(a)*.647,.669,Math.sin(a)*.647,.195,.19,.36,0,-a);
  }
  for(const x of [-.61,.61])p('box',timber[0],x,1.03,0,.15,2.06,.17);
  p('box',timber[1],0,1.99,0,1.41,.155,.18);
  p('box',rope,0,1.39,.035,.041,1.02,.048);
  p('cylinder',timber[2],0,.91,.032,.277,.24,.27);
}
function gate(at,x,z,yaw){
  const p=at(x,z,yaw);
  for(const s of [-1,1]){
    p('box',stone[2],0,.128,s*1.49,.42,.256,.44);
    p('cylinder',timber[0],0,1.54,s*1.49,.31,2.87,.29,0,0,s*.055);
    p('cone',timber[2],0,3.05,s*1.49,.19,.34,.19);
    p('box',rope,0,2.69,s*1.49,.36,.093,.34);
    flags(p,0,2.67,s*1.21);
    lamp(p,-.20,1.52,s*1.48);
  }
  p('box',timber[1],0,2.78,0,.32,.27,3.28);
}
function palisade(kit){
  for(const {x,z,nx,nz} of ORC_PALISADE){
    const dx=nx-x,dz=nz-z,length=Math.hypot(dx,dz),n=Math.round(length/.53);
    const angle=Math.atan2(-dz,dx);
    for(let i=0;i<n;i++){
      const f=(i+.5)/n,cx=x+f*dx,cz=z+f*dz;
      const rnd=noise(cx,cz),h=1.18+rnd*.51,p=kit.at(cx,cz,angle);
      p('box',sample(timber,i),0,h*.5,0,length/n-.054,h,.266,0,(rnd-.5)*.16,(rnd-.5)*.094);
      p('cone',sample(timber,i+1),0,h+.081,0,.259,.29,.188);
      p('box',timber[0],0,.71,-.111,length/n+.013,.107,.109);
    }
  }
  gate(kit.at,64,4.5,0);
  gate(kit.at,77,20,Math.PI/2);
}
function farm(kit){
  const {left,right,top,bottom}=ORC_FARM;
  for(let row=0;row<5;row++){
    const z=top+.46+row*.89,p=kit.at((left+right)*.5,z);
    p('box',row%2?'#705036':'#6a4d3a',0,.034,0,right-left-.38,.065,.58,0,0,0);
    for(let i=0;i<9;i++){
      const x=-2.16+i*.538,r=noise(x,row);
      const c=sample(['#73814b','#87904e','#637748','#a0a960'],i+row);
      if(r<.24)continue;
      p('shard',c,x,.13+r*.036,0,.119+r*.052,.139,.137,0,r);
    }
  }
  const p=kit.at(65.68,17.98);
  barrel(p,0,0,.87);barrel(p,.28,-.63,.72);
}
function dirtTrails(root){
  // Simple terrain-following ribbons with dark earthen shoulders. Keep the
  // underlying ground height and road geometry unchanged.
  const positions=[],colors=[],g=new T.BufferGeometry(),tone=new T.Color(),raw=new T.Color(dirt),dark=new T.Color('#735b41');
  const v=(x,z,c,y)=>{positions.push(x,surfaceElevation(x,z)+y,z);colors.push(c.r,c.g,c.b);};
  for(const {width,points} of ORC_TRAILS){
    const sections=[];
    for(let i=0;i<points.length-1;i++){
      const a=points[i],b=points[i+1],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz),n=Math.ceil(length/.43);
      for(let j=0;j<=n;j++){
        if(i&&j===0)continue;
        const t=j/n,x=a.x+dx*t,z=a.z+dz*t;
        let ax=dx,az=dz;
        if(j===n&&i<points.length-2){
          const next=points[i+2],u=next.x-b.x,w=next.z-b.z,L=Math.hypot(u,w);
          ax+=u/L*length;az+=w/L*length;
        }
        const d=Math.hypot(ax,az),w=width*(.91+noise(x,z)*.13);
        sections.push([-1,-.65,.65,1].map((s,k)=>[x-az/d*w*s,z+ax/d*w*s,
          tone.copy(k===0||k===3?dark:raw).multiplyScalar(.95+noise(x+k,z)*.13).clone()]));
      }
    }
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<3;j++){
      const a=sections[i][j],b=sections[i+1][j],c=sections[i][j+1],d=sections[i+1][j+1];
      for(const p of [a,c,b,b,c,d])v(...p,.021);
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
  mesh.name='Ruas de terra · Vila dos Orcs';
  mesh.receiveShadow=true;mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;root.add(mesh);
}
export function createOrcVillageScenery(){
  const root=group();root.name='Vila dos Orcs';
  dirtTrails(root);
  const fence=craft(root,'Paliçada · Vila dos Orcs');palisade(fence);fence.finish();
  const blocks=[craft(root,'Oficinas · Vila dos Orcs'),craft(root,'Moradia e feira · Vila dos Orcs')];
  for(const s of ORC_STRUCTURES){
    const kit=blocks[Number(s.z>9)],p=kit.at(s.x,s.z,s.turn);
    if(s.kind==='well')well(p);
    else if(s.kind==='market')market(p,s);
    else lodge(p,s);
  }
  farm(blocks[1]);
  const c=ORC_ANCHORS.commons,p=blocks[1].at(c.x+.85,c.z+.40);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    p('shard',sample(stone,i),Math.cos(a)*.314,.08,Math.sin(a)*.29,.137,.126,.151,0,a);
  }
  p('shard','#cc673b',0,.1,0,.22,.15,.19);
  p('crystal',ember,0,.224,0,.138,.24,.132,0,.33,0,true);
  for(const b of blocks)b.finish();
  return root;
}
