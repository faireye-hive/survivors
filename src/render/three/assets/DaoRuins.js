import {makeRainArchive} from './RainArchive.js';
import * as T from 'three';
import {compileModel,group,part} from '../Models.js';
import {DAO_COLUMNS,DAO_PANELS,DAO_STATUES,DAO_WALLS} from '../../../world/DaoRuins.js';
import {addDaoStatue} from './DaoStatues.js';

const ash=['#6c736c','#818374','#797c72','#91917e','#585f56','#8c8977'];
const moss=['#555f48','#4a563f','#6d7350','#435747'];
const r=n=>{const v=Math.sin(n*46.219+3.91)*43758.5453;return v-Math.floor(v);};
const stone=(n)=>ash[Math.floor(r(n)*ash.length)];
const silhouettes=[
  [[12,13],[838,13],[850,47],[836,82],[895,108],[875,161],[922,215],[925,400],[869,424],[823,482],[25,486],[8,418]],
  [[16,16],[763,15],[770,111],[835,143],[806,205],[914,230],[906,275],[943,327],[921,431],[904,486],[18,488]],
  [[23,12],[916,18],[939,89],[919,151],[951,195],[936,417],[880,433],[847,483],[101,486],[76,451],[35,442],[41,385],[13,349]]
];

function slabPath(ctx,points){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
}
function drawSigil(ctx,id){
  function ink(points,w=3){
    ctx.lineWidth=w;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  }
  ctx.strokeStyle='#b1a78c';ctx.lineJoin='round';ctx.lineCap='round';
  ctx.save();ctx.translate(150,116);
  if(id==='peak'){
    ink([[0,132],[94,52],[121,74],[232,-33],[295,43],[326,11],[475,138]]);
    ink([[130,127],[168,95],[213,103],[224,75],[266,69],[276,49],[317,51]]);
    ink([[198,0],[230,14],[256,-2],[280,32]]);ink([[34,145],[479,146]],1);
  }else if(id==='bowl'){
    ink([[112,76],[147,79],[323,79],[358,76],[336,116],[296,139],[177,140],[142,117],[112,76]]);
    ink([[273,79],[254,95],[269,112],[247,140]],4);
    for(let n=0;n<3;n++)ink([[185+n*63,59],[203+n*46,29],[186+n*62,6],[205+n*49,-10]],2.5);
  }else{
    ctx.beginPath();ctx.lineWidth=3;ctx.arc(247,72,62,.39,5.6);ctx.stroke();
    ink([[37,145],[112,145],[175,121],[231,101],[260,76],[238,61],[256,36]],4);
    ink([[296,113],[346,130],[460,131]],2);
  }
  ctx.restore();
}

function engraving(panel,index){
  const c=typeof document==='undefined'?null:document.createElement('canvas');
  if(!c)return null;
  c.width=960;c.height=500;
  const ctx=c.getContext('2d');
  if(!ctx)return null;
  const points=silhouettes[index];
  ctx.save();slabPath(ctx,points);ctx.clip();
  const grad=ctx.createLinearGradient(0,0,940,510);
  grad.addColorStop(0,'#645f52');grad.addColorStop(.46,'#484940');grad.addColorStop(1,'#3b4039');
  ctx.fillStyle=grad;ctx.fillRect(0,0,960,500);
  for(let i=0;i<4900;i++){
    ctx.fillStyle=i%3===0?'rgba(0,0,0,.14)':'rgba(224,212,166,.10)';
    ctx.fillRect(r(i*13+3)*960,r(i*19+15)*500,1+8*r(i+69),1+r(i+14)*3);
  }
  ctx.strokeStyle='#a09479';ctx.lineWidth=9;slabPath(ctx,points);ctx.stroke();
  ctx.strokeStyle='#35372d';ctx.lineWidth=3;ctx.strokeRect(37,37,870,421);
  drawSigil(ctx,panel.sigil);
  ctx.font='600 43px Georgia, serif';
  panel.lines.forEach((line,n)=>{
    const y=307+n*(panel.lines.length===4?42:49),x=59;
    ctx.fillStyle='#22241e';ctx.fillText(line,x,y+2);
    ctx.fillStyle='#dfd1ad';ctx.fillText(line,x,y);
  });
  const cracks=[
    [[834,12],[782,62],[809,118],[720,167],[754,201],[674,257]],
    [[752,0],[704,73],[727,106],[677,154],[722,211],[672,253],[714,310],[678,362],[702,425],[670,497]],
    [[24,348],[127,350],[135,391],[183,402],[197,452],[245,462],[267,500]]
  ][index];
  for(const [color,offset,w] of [['#98917a',2,3],['#282d27',0,4]]){
    ctx.beginPath();cracks.forEach(([x,y],i)=>i?ctx.lineTo(x+offset,y):ctx.moveTo(x+offset,y));
    ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
  }
  ctx.restore();
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

export function createDaoRuins({weathered=false}={}){
  const root=group();root.name='Ruínas · Pico Sem Nome';
  const stonework=group(root);
  const b=(c,x,y,z,w,h,d,ry=0,rz=0)=>{const m=part(stonework,'box',c,[x,y,z],[w,h,d]);m.rotation.set(0,ry,rz,'YXZ');return m;};
  for(let row=0;row<12;row++)for(let col=0;col<13;col++){
    const i=row*13+col;
    const x=(col-6)*.965+(r(i+661)-.5)*.1+(row%2===0?.11:-.08),z=3.49-row*.9+(r(i+85)-.5)*.14;
    const edge=col===0||col===12||row===0;
    if(r(i+7)<(edge?.54:.15)||Math.abs(x)<.75&&row===0)continue;
    b(r(i+5)<.16?moss[i%4]:stone(i+24),x,.005+r(i+55)*.022,z,.91-r(i+5)*.19,.059,.84-r(i+10)*.16,(r(i+61)-.5)*.16);
  }
  for(const [n,o] of DAO_WALLS.entries()){
    for(let row=0;row<7;row++){
      const count=row===6?3:row===5?4:5;
      const h=o.h/7,margin=row>=5?.22:0;
      for(let j=0;j<count;j++){
        if(row===6&&j===(n+1)%3)continue;
        const w=(o.w-margin*2)/count,x=o.x+margin-o.w/2+(j+.5)*w;
        b(stone(n*71+row*11+j),x,(row+.5)*h-.045,o.z,w-.037,h-.033,o.d-.026*(j%2),.015*Math.sin(row+j),.028*(r(row*12+j+44)-.5));
      }
    }
    b('#777966',o.x,.16,o.z,o.w,.34,o.d);
    const data=DAO_PANELS[n===0?1:n===1?0:2],index=DAO_PANELS.indexOf(data);
    const texture=engraving(data,index);
    if(texture){
      const m=new T.Mesh(new T.PlaneGeometry(o.w-.23,(o.w-.23)*.52),
        new T.MeshStandardMaterial({map:texture,alphaTest:.5,roughness:.94,emissive:'#71664a',emissiveIntensity:.61,emissiveMap:texture}));
      m.position.set(data.x,1.64,data.z+.046);
      m.userData.ownGeometry=true;m.userData.ownMaterial=true;m.userData.ownTexture=true;m.name='Inscrição · '+data.title;
      root.add(m);
    }
  }
  DAO_COLUMNS.forEach(({x,z,w,d,h},n)=>{
    b('#85816e',x,.13,z,w,.26,d);
    b('#a19781',x,.31,z,w*.90,.17,d*.90);
    const steps=Math.ceil((h-.39)/.48),step=(h-.39)/steps;
    for(let i=0;i<steps;i++){
      const sy=.39+(i+.5)*step,rot=i===steps-1?.12*(n%2?1:-1):.022*Math.sin(i*4.1);
      const width=w*(i===steps-1?.62:.74);
      b(stone(n*24+i+7),x+.015*Math.sin(i),sy,z,width,step-.029,d*.80,rot,i===steps-1?.08:0);
      for(const a of [-.25,0,.25])
        b('#615f52',x+a*w,sy,z+d*.404,.023,step-.054,.012,0,i===steps-1?.08:0);
    }
  });
  // Only the springing of the entry arch survives, not a complete modern lintel.
  for(let i=0;i<5;i++){
    const a=i*.148+.01;
    b(stone(i+886),-1.91-1.23*Math.cos(a),3.57+1.23*Math.sin(a),3.05,
      .72-i*.043,.225,.72-i*.024,0,-a);
  }
  for(let i=0;i<35;i++){
    const {x,z,w,d}=DAO_WALLS[i%3],a=(r(i+117)-.5)*w;
    if(Math.abs(a)<w*.41&&i%3!==1)continue;
    const m=part(stonework,'shard',moss[i%4],[x+a,.12+r(i+88)*.17,z+d*.67],
      [.12+r(i+54)*.24,.04+r(i+711)*.12,.06+r(i+214)*.13]);
    m.rotation.set(-.28,r(i+281)*Math.PI,.25);
  }
  for(let i=0;i<73;i++){
    const side=i%2===0?-1:1,x=side*(5.3+r(i+81)*1.45),z=-6.75+r(i*2+66)*10.2;
    const m=part(stonework,'shard',i%6===0?moss[i%4]:stone(i+631),[x,.05+r(i+39)*.12,z],
      [.11+r(i+5)*.32,.07+r(i+14)*.18,.12+r(i+62)*.33]);
    m.rotation.set(.37*r(i+28),r(i+22)*Math.PI,.55*r(i+104));
  }
  for(const side of [-1,1]){
    b('#898170',side*6.35,.32,1.3,.68,.54,2.1,.23*side,.08);
    b('#726f5f',side*5.8,.14,2.62,1.28,.24,.46,.69*side,-.14);
  }
  const relief=group(stonework,[0,.012,-2.63]);relief.rotation.x=-Math.PI/2;
  const ring=part(relief,'ring','#b1a281',[0,0,0],[.89,.89,.11]);ring.scale.z=.15;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const mark=part(relief,'box','#8f907c',[Math.cos(a)*.72,Math.sin(a)*.72,.018],[.084,.23,.019]);
    mark.rotation.z=a-Math.PI/2;
  }
  for(const statue of DAO_STATUES)addDaoStatue(group(root,[statue.x,0,statue.z]),statue.kind);
  const archive=makeRainArchive();root.add(archive);root.userData.rain=archive.userData.sync;
  compileModel(stonework);
  if(weathered){
    // Only the city's copy receives this lighter stone patina; the historic
    // Vale retains its original palette. No shared material is mutated.
    stonework.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.userData.ownGeometry)return;
      const colors=mesh.geometry.getAttribute('color');
      if(!colors)return;
      for(let i=0;i<colors.count;i++){
        const r=colors.getX(i),g=colors.getY(i),b=colors.getZ(i);
        colors.setXYZ(i,r*1.13+.040,g*1.11+.035,b*1.10+.022);
      }
      colors.needsUpdate=true;
    });
  }
  return root;
}
