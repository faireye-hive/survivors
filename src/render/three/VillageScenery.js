import * as T from 'three';

const BROWN='#533226', FRAME='#70452d', WOOD='#9d6741', OAK='#b68151';
const MORTAR='#988376', LIGHT='#efaa55', DARK='#403029';
const SLATE=['#4d5365','#616878','#556075','#727b87','#46515f'];
const STONE=['#b7a28c','#a89381','#c1ad97','#a28b79','#c7b39c'];
const EARTH=['#ac8d66','#b49a75','#a38664','#bfab84','#ad9679','#c4ad90'];
const GREEN=['#839653','#6c8546','#98a35c','#637948'];
const rnd=(n,s=0)=>{const t=Math.sin(n*129.81+s*83.31+71.4)*43758.5453;return t-Math.floor(t);};
const pick=(array,n,s)=>array[Math.floor(rnd(n,s)*array.length)];

// A small static catalogue is baked into three vertex-coloured meshes. A village
// doesn't cost one draw/shadow call per roof tile, cobble or basket vegetable.
function painter(){
  const source={
    box:new T.BoxGeometry(1,1,1), prism:new T.CylinderGeometry(.5,.5,1,8),
    disk:new T.CylinderGeometry(.5,.5,1,16), taper:new T.CylinderGeometry(.42,.5,1,8),
    rock:new T.IcosahedronGeometry(.5,0), crop:new T.IcosahedronGeometry(.5,1),
    wedge:new T.CylinderGeometry(.5,.5,1,3)
  };
  const parts={ground:[[],[],[]],structure:[[],[],[]],glow:[[],[],[]]};
  const v=new T.Vector3(),n=new T.Vector3(),c=new T.Color(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),m=new T.Matrix4(),nm=new T.Matrix3();
  function stamp(kind,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,layer='structure'){
    const [positions,normals,colours]=parts[layer],geo=source[kind],pa=geo.getAttribute('position'),no=geo.getAttribute('normal'),ids=geo.index;
    p.set(x,y,z);s.set(w,h,d);q.setFromEuler(e.set(rx,ry,rz));m.compose(p,q,s);nm.getNormalMatrix(m);c.set(color);
    for(let i=0;i<(ids?.count??pa.count);i++){
      const k=ids?ids.getX(i):i;
      v.fromBufferAttribute(pa,k).applyMatrix4(m);n.fromBufferAttribute(no,k).applyNormalMatrix(nm);
      positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colours.push(c.r,c.g,c.b);
    }
  }
  function compile(parent){
    for(const [key,[positions,normals,colours]] of Object.entries(parts)){
      if(!positions.length)continue;
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
      geometry.computeBoundingBox();geometry.computeBoundingSphere();
      const material=key==='glow'?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
      const mesh=new T.Mesh(geometry,material);mesh.name='Village '+key;
      mesh.castShadow=key==='structure';mesh.receiveShadow=key!=='glow';
      mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=true;
      parent.add(mesh);
    }
    for(const g of Object.values(source))g.dispose();
  }
  return {stamp,compile};
}
function beam(stamp,a,b,size,color,depth=size){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  // All bracing struts here lie on one of the house's orthogonal sides.
  stamp('box',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,size,Math.hypot(dx,dy,dz),depth,color,
    dx?0:Math.atan2(dz,dy),0,dx?-Math.atan2(dx,dy):0);
}
function lamp(stamp,x,y,z){
  stamp('box',x,y+.15,z,.20,.055,.18,DARK);
  stamp('box',x,y-.12,z,.19,.05,.17,DARK);
  stamp('box',x,y+.013,z,.125,.22,.105,LIGHT,0,0,0,'glow');
  for(const xx of [-.072,.072])for(const zz of [-.061,.061])stamp('box',x+xx,y+.017,z+zz,.028,.244,.027,FRAME);
  stamp('prism',x,y+.195,z,.078,.06,.078,DARK);
}
function crate(stamp,x,z,w=.43,y=0,kind){
  stamp('box',x,y+w*.31,z,w,w*.62,w*.79,BROWN);
  for(const zz of [-.407,.407])for(let k=0;k<3;k++)stamp('box',x,y+w*(.10+k*.20),z+zz*w,w*.985,.17*w,.03*w,k%2?OAK:WOOD);
  for(const xx of [-.46,.46])for(const zz of [-.37,.37])stamp('box',x+w*xx,y+w*.36,z+w*zz,w*.105,w*.72,w*.108,OAK);
  if(kind) for(let k=0;k<7;k++){
    const color=kind==='carrot'?pick(['#dd763c','#ef9540','#c75c31'],k,6):pick(['#798b42','#a9ad52','#d3ae55'],k,6);
    stamp('crop',x+w*(rnd(k,4)-.5)*.60,y+w*.66,z+w*(rnd(k,8)-.5)*.54,w*.24,w*.21,w*.25,color);
  }
}
function barrel(stamp,x,z,y=0){
  stamp('prism',x,y+.23,z,.40,.46,.40,WOOD);
  stamp('prism',x,y+.458,z,.35,.028,.35,OAK);
  for(const dy of [.11,.35])stamp('prism',x,y+dy,z,.415,.044,.415,'#555553');
}
function door(stamp,x,y,z,w,h){
  stamp('box',x,y+h/2,z,w,h,.09,DARK);
  for(let k=0;k<5;k++) stamp('box',x+(k-2)*w*.18,y+h*.49,z+.063,w*.164,h*.89,.032,k%2?WOOD:'#926140');
  for(const dy of [.21,h*.73])stamp('box',x,y+dy,z+.083,w*.9,.07,.07,FRAME);
  stamp('box',x-w*.43,y+h/2,z+.095,.095,h,.10,FRAME);
  stamp('box',x+w*.43,y+h/2,z+.095,.095,h,.10,FRAME);
  stamp('box',x,y+h-.021,z+.1,w,.12,.08,FRAME);
  stamp('rock',x+w*.24,y+h*.52,z+.135,.087,.085,.085,'#b99252');
}
function windowFront(stamp,x,y,z,w=.63,h=.68){
  stamp('box',x,y,z,w+.12,h+.12,.081,FRAME);
  stamp('box',x,y,z+.047,w,h,.055,'#e1a35d',0,0,0,'glow');
  stamp('box',x,y,z+.083,.048,h,.049,FRAME);
  stamp('box',x,y,z+.083,w,.047,.049,FRAME);
  stamp('box',x,y-h*.52,z+.10,w+.17,.085,.24,OAK);
  for(let i=0;i<3;i++)stamp('rock',x+(i-1)*w*.25,y-h*.46,z+.21,.13,.11,.13,pick(GREEN,i,6));
}
function roof(stamp,x,z,wide,deep,eave,rise){
  const side=deep/2+.21, pitch=Math.atan2(rise,side), slope=Math.hypot(side,rise);
  for(const sign of [-1,1]){
    const xx=wide+.43,rows=Math.ceil(slope/.31),cols=Math.ceil(xx/.46);
    stamp('box',x,eave+rise/2,z+sign*side/2,xx,.14,slope,'#363e4d',sign*pitch);
    for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
      const t=(r+.53)/rows,shift=(r%2-.5)*.10;
      stamp('box',x+(k+.5-cols/2)*xx/cols+shift,eave+rise*(1-t)+.09,z+sign*side*t,
        xx/cols-.012,.075,slope/rows+.015,pick(SLATE,r*57+k,sign),sign*pitch);
    }
    stamp('box',x,eave-.015,z+sign*(side-.01),xx+.05,.12,.12,FRAME);
    for(const gx of [x-wide/2-.21,x+wide/2+.21])stamp('box',gx,eave+rise/2+.06,z+sign*side/2,.135,.14,slope+.08,FRAME,sign*pitch);
  }
  stamp('prism',x,eave+rise+.08,z,.16,wide+.53,.16,'#554248',0,0,Math.PI/2);
}
function lodge(stamp,x,z,w,d,h,shop=false){
  const zf=z+d/2, eave=h+.08, rise=shop?1.24:1.05;
  stamp('box',x,.085,z,w+.2,.17,d+.25,MORTAR);
  stamp('box',x,h/2+.1,z,w,h,d,shop?'#ad7952':'#bca38d');
  for(const side of [-1,1]){
    const xx=x+side*w/2;
    // Side gable is clad in horizontal board courses below the slate roof.
    for(let i=0;i<9;i++){
      const t=(i+.48)/9,span=d*(1-t)+.02;
      stamp('box',xx,h+.15+i*rise/9,z,.095,rise/9+.03,span,shop?pick(['#a57651','#986b4d','#ae8057'],i,side):pick(STONE,i,side));
    }
    stamp('box',xx,h*.5,zf,.141,h,.17,FRAME);
    stamp('box',xx,h*.5,z-d/2,.141,h,.17,FRAME);
    stamp('box',xx,h*.64,z,.098,.1,d,FRAME);
  }
  if(shop){
    for(let i=1;i<12;i++)stamp('box',x-w/2+w*i/12,h*.47,zf+.02,.025,h*.87,.038,pick(['#795237','#976240','#b48457'],i));
    const lean=2.08,canopyH=1.69,slope=.65;
    for(let k=0;k<8;k++)stamp('box',x-w*.37+k*w*.095,canopyH+slope/2,zf+lean*.46,w*.10,.085,Math.hypot(lean,slope),pick(SLATE,k,2),.31);
    for(const xx of [-.36,.36])stamp('box',x+w*xx,canopyH/2,zf+lean*.84,.117,canopyH,.12,FRAME);
    stamp('box',x,canopyH-.02,zf+lean*.9,w*.79,.098,.109,FRAME);
    stamp('box',x-.84,.51,zf+1.16,1.22,.13,.46,OAK);
    for(const xx of [-1.28,-.42])stamp('box',x+xx,.231,zf+1.15,.103,.46,.37,FRAME);
    stamp('prism',x-.96,.68,zf+1.15,.41,.29,.38,'#485054');
    stamp('box',x-.87,.82,zf+1.15,.52,.10,.23,'#505965');
    for(let i=0;i<7;i++)stamp('prism',x+w*.30+(i%3)*.155,.10+Math.floor(i/3)*.155,zf+.78,.151,.84,.151,i%2?OAK:WOOD,Math.PI/2);
  }else{
    for(let r=0;r<6;r++)for(let k=0;k<9;k++){
      const bx=x+(k-4)*w/9+(r%2)*.063, y=.20+r*h*.14;
      if(Math.abs(bx-x)<.43&&y<1.64)continue;
      if(Math.abs(bx-x)>w*.47)continue;
      stamp('box',bx,y,zf+.012,w/9-.023,h*.134,.085,pick(STONE,r*9+k));
    }
    for(const sign of [-1,1]){
      beam(stamp,[x+sign*w*.48,h*.35,zf+.083],[x+sign*w*.29,h*.90,zf+.083],.10,FRAME,.073);
      windowFront(stamp,x+sign*w*.28,h*.56,zf+.074,.46,.53);
    }
  }
  stamp('box',x,h-.02,zf+.045,w+.05,.15,.16,FRAME);
  stamp('box',x,h*.43,zf+.055,w,.095,.11,FRAME);
  door(stamp,x,.07,zf+.07,shop?.85:.72,1.48);
  lamp(stamp,x+(shop?.77:.53),1.57,zf+.23);
  roof(stamp,x,z,w,d,eave,rise);
  const chx=x+w*.27,chz=z-d*.23;
  stamp('box',chx,h+rise*.89,chz,.36,1.09,.43,'#867773');
  for(let i=0;i<4;i++)stamp('box',chx,h+rise*.80+i*.22,chz,.38,.075,.45,pick(STONE,i,4));
  stamp('box',chx,h+rise*.89+.55,chz,.45,.13,.50,'#615867');
}
function booth(stamp,x,z,c1,c2,kind){
  const w=1.67,d=.95;
  for(const xx of [-1,1])for(const zz of [-1,1])stamp('box',x+xx*w*.44,.86,z+zz*d*.43,.067,1.72+zz*-.06,.063,FRAME);
  stamp('box',x,.48,z,w,.31,.68,WOOD);
  for(let j=0;j<9;j++)stamp('box',x+(j-4)*.175,.38,z+.354,.152,.53,.043,j%3?WOOD:OAK);
  stamp('box',x,.67,z,w+.09,.095,.72,OAK);
  for(let i=0;i<9;i++){
    const xx=x+(i-4)*.197,color=i%2?c1:c2;
    stamp('box',xx,1.69,z,.197,.07,1.24,color,.16);
    stamp('box',xx,1.54,z+.62,.197,.15,.047,color);
  }
  for(let i=0;i<3;i++)crate(stamp,x+(i-1)*.49,z+.09,.40,.72,i===2&&kind==='carrot'?'greens':kind);
  crate(stamp,x+w*.61,z+.19,.40);barrel(stamp,x-w*.63,z+.04);
}
function well(stamp,x,z){
  stamp('disk',x,.075,z,1.60,.15,1.60,'#a9937a');
  stamp('disk',x,.158,z,1.37,.045,1.37,'#638f8b',0,0,0,'glow');
  const radius=.645;
  for(let r=0;r<3;r++)for(let k=0;k<13;k++){
    const a=(k+r/2)/13*Math.PI*2;
    stamp('box',x+Math.cos(a)*radius,.15+.157*r,z+Math.sin(a)*radius,.20,.153,.293,pick(STONE,r*13+k),0,-a);
  }
  for(let k=0;k<13;k++){
    const a=k/13*Math.PI*2;
    stamp('box',x+Math.cos(a)*radius,.574,z+Math.sin(a)*radius,.27,.13,.317,pick(STONE,k,3),0,-a);
  }
  for(const xx of [-.73,.73])stamp('box',x+xx,1.06,z,.107,1.59,.112,FRAME);
  stamp('prism',x,1.31,z,.115,1.61,.115,WOOD,0,0,Math.PI/2);
  stamp('box',x,.96,z,.027,.71,.024,'#95815e');
  stamp('prism',x,.56,z,.225,.19,.225,WOOD);
  roof(stamp,x,z,1.59,.79,1.63,.32);
}
function plaza(stamp){
  const paved=(x,z)=>((x>-.99&&x<8.1&&Math.abs(z-.31)<1.19)||
    (((x-.17)*.46)**2+((z+.38)*.50)**2<1)||
    (x>-8.9&&x<-1.55&&Math.abs(z-(-.11+.10*(x+1)))<.69)||
    (x>-8.75&&x<-5.40&&z> -3.7&&z<-.6)||
    (x>1.1&&x<3.2&&z> -3.4&&z<-.6)||
    (x>-2.05&&x<-.50&&z>.76&&z<5.8)||
    (z>.60&&z<7.48&&Math.abs(x-(1.50+.17*Math.sin(z*.70)))<.93)||
    (x>7.5&&Math.abs(z-.12)<.92));
  for(let row=0;row<34;row++)for(let col=0;col<56;col++){
    const z=-5.6+row*.40,x=-9.72+(col+(row%2)*.5)*.401;
    if(!paved(x,z))continue;
    const key=row*61+col;
    stamp('box',x+(rnd(key,1)-.5)*.052,-.018+rnd(key,2)*.008,z+(rnd(key,3)-.5)*.033,
      .32+rnd(key,4)*.065,.05,.32+rnd(key,5)*.059,pick(EARTH,key),0,(rnd(key,2)-.5)*.11,0,'ground');
  }
}
function flowers(stamp,x,z,i){
  const tone=pick(['#eee0a0','#ebc65e','#c7a0bd','#ecd8ae','#afa6d1'],i,2);
  stamp('rock',x,0.063,z,.29,.17,.24,pick(GREEN,i,0),0,rnd(i,3)*Math.PI);
  for(let k=0;k<3;k++){
    const xx=x+(rnd(i+k,8)-.5)*.24,zz=z+(rnd(i+k,11)-.5)*.19,h=.14+rnd(i+k,9)*.087;
    stamp('box',xx,h*.49,zz,.014,h,.018,'#77894a');
    stamp('rock',xx,h,zz,.062,.051,.07,tone);
  }
}

// Layout uses renderer world units: 1 = 50 game units, +Z faces the camera.
export function createVillageScenery(){
  const village=new T.Group();village.name='Santuário · vila';
  const {stamp,compile}=painter();
  plaza(stamp);
  lodge(stamp,-6.30,-5.26,4.05,2.60,2.04,true);
  lodge(stamp,2.37,-5.13,3.16,2.41,2.0);
  booth(stamp,2.32,-1.63,'#a84b36','#e4cb9d','carrot');
  booth(stamp,4.72,-1.49,'#76516f','#e3cd9a','greens');
  well(stamp,-.82,.12);
  barrel(stamp,3.84,-3.8);barrel(stamp,-8.53,-3.70);
  crate(stamp,-8.59,-3.12,.53);
  crate(stamp,5.97,-2.15,.47,0,'carrot');
  for(let i=0;i<37;i++){
    const band=i%5,t=rnd(i,4);let x,z;
    if(band===0){x=-10.2+t*1.8;z=-5.7+rnd(i,6)*7.5;}
    if(band===1){x=-8.3+t*5.6;z=-2.95+rnd(i,6)*.30;}
    if(band===2){x=-.6+t*2.5;z=-6.8+rnd(i,6)*2.0;}
    if(band===3){x=4.9+t*4.7;z=1.75+rnd(i,6)*.36;}
    if(band===4){x=2.87+t*2.5;z=5.80+rnd(i,6)*1.03;}
    flowers(stamp,x,z,i);
  }
  compile(village);
  return village;
}
