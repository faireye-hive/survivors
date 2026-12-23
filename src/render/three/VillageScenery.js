import {MARKET_STALLS,SQUARE_WELL} from '../../world/MarketSquare.js';
import {NORTH_HOMES,NORTH_STREETS,NORTH_SQUARE,NORTH_WELL} from '../../world/NorthDistrict.js';
import {WEST_HOMES,WEST_STREETS,WEST_FOUNTAIN,westSquare} from '../../world/VillageDistrict.js';
import {onGardenCurb,villageGardenRise} from '../../world/VillageGardens.js';
import * as T from 'three';
import { villageElevation,MIRANTE_PATH } from '../../world/VillageElevation.js';

const BROWN='#533226', FRAME='#70452d', WOOD='#9d6741', OAK='#b68151';
const MORTAR='#988376', LIGHT='#efaa55', DARK='#403029';
const SLATE=['#4d5365','#616878','#556075','#727b87','#46515f'];
const STONE=['#b7a28c','#a89381','#c1ad97','#a28b79','#c7b39c'];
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
  // Cobblestones are shallow convex fans, not one full box per stone.
  // Sample each vertex instead of lifting a rigid slab above a steep ramp.
  function surface(x,z,outline,color,lift,bevel=0){
    const [positions,normals,colours]=parts.ground;
    c.set(color);
    const center=new T.Vector3(x,villageElevation(x,z)+lift+bevel,z);
    const points=outline.map(([dx,dz])=>{
      const xx=x+dx,zz=z+dz;
      return new T.Vector3(xx,villageElevation(xx,zz)+lift,zz);
    });
    const edge=new T.Vector3();
    for(let i=0;i<points.length;i++){
      const a=points[(i+1)%points.length],b=points[i];
      n.subVectors(a,center).cross(edge.subVectors(b,center)).normalize();
      for(const v of [center,a,b]){
        positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colours.push(c.r,c.g,c.b);
      }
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
  return {stamp,surface,compile};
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
function roof(stamp,x,z,wide,deep,eave,rise,tiles=SLATE){
  const side=deep/2+.21, pitch=Math.atan2(rise,side), slope=Math.hypot(side,rise);
  for(const sign of [-1,1]){
    const xx=wide+.43,rows=Math.ceil(slope/.31),cols=Math.ceil(xx/.46);
    stamp('box',x,eave+rise/2,z+sign*side/2,xx,.14,slope,'#363e4d',sign*pitch);
    for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
      const t=(r+.53)/rows,shift=(r%2-.5)*.10;
      stamp('box',x+(k+.5-cols/2)*xx/cols+shift,eave+rise*(1-t)+.09,z+sign*side*t,
        xx/cols-.012,.075,slope/rows+.015,pick(tiles,r*57+k,sign),sign*pitch);
    }
    stamp('box',x,eave-.015,z+sign*(side-.01),xx+.05,.12,.12,FRAME);
    for(const gx of [x-wide/2-.21,x+wide/2+.21])stamp('box',gx,eave+rise/2+.06,z+sign*side/2,.135,.14,slope+.08,FRAME,sign*pitch);
  }
  stamp('prism',x,eave+rise+.08,z,.16,wide+.53,.16,'#554248',0,0,Math.PI/2);
}
function lodge(stamp,x,z,w,d,h,shop=false,skin={}){
  const zf=z+d/2, eave=h+.08, rise=skin.rise??(shop?1.24:1.05);
  stamp('box',x,.085,z,w+.2,.17,d+.25,MORTAR);
  stamp('box',x,h/2+.1,z,w,h,d,skin.wall??(shop?'#ad7952':'#bca38d'));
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
      stamp('box',bx,y,zf+.012,w/9-.023,h*.134,.085,skin.wall??pick(STONE,r*9+k));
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
  roof(stamp,x,z,w,d,eave,rise,skin.tiles);
  const chx=x+w*.27,chz=z-d*.23;
  stamp('box',chx,h+rise*.89,chz,.36,1.09,.43,'#867773');
  for(let i=0;i<4;i++)stamp('box',chx,h+rise*.80+i*.22,chz,.38,.075,.45,pick(STONE,i,4));
  stamp('box',chx,h+rise*.89+.55,chz,.45,.13,.50,'#615867');
}
function villageWorkshop(stamp,x,z){
  const timber=['#65351f','#89502d','#a36a3d','#b27a49'];
  const slate=['#494551','#53505e','#5b5865','#615d69','#4f4a59'];
  const warmStone=['#a18b75','#b49b81','#9b826c','#c2a185'];
  const front=z+1.28,w=3.95,eave=1.98,rise=1.23;
  // Stone plinth, timber-framed sides and a deep, partially open frontage.
  stamp('box',x,.12,z,w+.22,.24,2.64,MORTAR);
  stamp('box',x,1.05,z-.29,w,1.85,1.95,'#77513a');
  for(const side of [-1,1]){
    for(let i=0;i<9;i++)stamp('box',x+side*1.99,.97,z-1.20+i*.244,.07,1.62,.238,pick(timber,i,side));
    for(const zz of [-1.28,1.28])stamp('box',x+side*2,1.1,z+zz,.16,2.09,.20,BROWN);
    beam(stamp,[x+side*2.02,.47,z-.84],[x+side*2.02,1.58,z+.96],.14,FRAME,.11);
    for(let r=0;r<2;r++)for(let i=0;i<3;i++)stamp('box',x+side*2.014,.13+r*.123,z-.85+i*.79,.13,.116,.765,pick(warmStone,i,r));
    const edge=x+side*1.74;
    stamp('box',edge,1.04,front-.03,.48,1.83,.14,WOOD);
    stamp('box',x+side*1.44,1.1,front+.03,.143,2.04,.19,BROWN);
  }
  stamp('box',x,1.915,front+.034,4.08,.185,.21,BROWN);
  stamp('box',x,.115,front+.43,3.90,.22,.91,'#a28b73');
  // The triangular plank gable faces the path rather than presenting the roof's side.
  for(let i=0;i<12;i++){
    const offset=(i-5.5)*.322,h=rise*(1-Math.abs(offset)/2.13);
    stamp('box',x+offset,eave+h/2,front,.309,h,.13,pick(timber,i,4));
  }
  for(const s of [-1,1]){
    beam(stamp,[x+s*2.11,eave-.05,front+.12],[x,eave+rise+.05,front+.12],.146,FRAME,.157);
    beam(stamp,[x+s*1.54,1.10,front+.14],[x+s*.91,1.84,front+.14],.11,FRAME,.137);
    stamp('box',x+s*.75,1.75,front+.10,.114,.36,.16,FRAME,0,0,s*.56);
  }
  // Gold smith's cog: polygonal ring, individually modelled teeth and spokes.
  const sy=2.58,sz=front+.151,r=.235;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const xx=x+Math.sin(a)*r,yy=sy+Math.cos(a)*r;
    stamp('box',xx,yy,sz,.094,.071,.062,'#eeba63',0,0,-a);
    stamp('box',x+Math.sin(a)*.287,sy+Math.cos(a)*.287,sz+.004,.064,.074,.07,'#d99a4f',0,0,-a);
  }
  for(let i=0;i<3;i++)stamp('box',x,sy,sz,.044,.42,.06,'#e0a354',0,0,i*Math.PI/3);
  // Narrow slate courses with staggered seams. Peak runs away from the path.
  const half=2.22,depth=3.14,slope=Math.hypot(half,rise),angle=Math.atan2(rise,half);
  for(const sign of [-1,1]){
    stamp('box',x+sign*half/2,eave+rise/2,z,slope,.145,depth,'#403d4b',0,0,-sign*angle);
    for(let r=0;r<7;r++)for(let k=0;k<7;k++){
      const f=(r+.52)/7,zz=z+(k-3)*depth/7+(r%2?.048:-.048);
      stamp('box',x+sign*half*f,eave+rise*(1-f)+.075,zz,slope/7+.009,.073,depth/7-.013,pick(slate,r*83+k,sign),0,0,-sign*angle);
    }
    stamp('box',x+sign*2.18,eave-.023,z,.12,.15,depth+.11,FRAME);
  }
  stamp('prism',x,eave+rise+.092,z,.17,depth+.07,.17,'#51494c',Math.PI/2);
  const cx=x-1.33,cz=z-.76,base=2.49;
  stamp('box',cx,base+.34,cz,.485,.75,.50,'#716361');
  for(let r=0;r<5;r++)for(const face of [1])for(let i=0;i<2;i++){
    stamp('box',cx+(i-.5)*.239+(r%2-.5)*.035,base+r*.153,cz+face*.255,.221,.137,.036,pick(warmStone,r*3+i,face));
    stamp('box',cx+face*.247,base+r*.153,cz+(i-.5)*.236,.037,.136,.223,pick(warmStone,r*3+i,face*2));
  }
  stamp('box',cx,base+.752,cz,.62,.13,.64,'#b09a87');
  stamp('box',cx,base+.824,cz,.396,.023,.407,'#342725');
  // Low woodstore wing on the left keeps the sign and forge visible.
  const lx=x-1.49;
  for(let i=0;i<4;i++)for(let k=0;k<4;k++)
    stamp('box',lx+(i-1.5)*.28,1.36-k*.105,front+.15+k*.25,.288,.08,.345,pick(slate,k*4+i,6),.32);
  for(const d of [-.54,.54])stamp('box',lx+d,.592,front+1.05,.103,1.185,.12,FRAME);
  for(let i=0;i<10;i++){
    const row=Math.floor(i/4),shift=(i%4-1.5)*(.231-row*.037);
    const ly=.183+row*.202,xx=lx+shift,zz=front+.63+(i%3)*.045;
    stamp('prism',xx,ly,zz,.204,.91,.199,pick(timber,i,2),Math.PI/2);
    stamp('prism',xx,ly,zz+.465,.159,.025,.162,pick(['#d19b65','#ad7445','#d8a76c'],i,7),Math.PI/2);
    if(i%2===0)stamp('prism',xx,ly,zz+.483,.051,.021,.048,'#94603b',Math.PI/2);
  }
  // Small illuminated hearth set back behind a silhouetted workbench/anvil.
  const fx=x+.79;
  stamp('box',fx,.54,front-.43,.98,.99,.415,'#594138');
  stamp('box',fx,.523,front-.204,.57,.333,.026,'#4e2a27');
  stamp('box',fx,.48,front-.184,.45,.16,.032,'#d86f32',0,0,0,'glow');
  stamp('box',fx,.435,front-.159,.31,.055,.03,'#ffbd63',0,0,0,'glow');
  for(const side of [-1,1])lamp(stamp,x+side*1.24,1.37,front+.205);
  const ax=x+.17,az=front+.63;
  stamp('prism',ax,.241,az,.49,.46,.41,'#765037');
  stamp('box',ax,.50,az,.43,.098,.32,'#52505a');
  stamp('box',ax,.602,az,.28,.145,.24,'#69636a');
  stamp('box',ax,.703,az,.59,.085,.27,'#706c74');
  stamp('wedge',ax+.365,.686,az,.30,.11,.276,'#5a5861',0,Math.PI/2);
  barrel(stamp,x+1.58,front+.67);
  crate(stamp,x+1.21,front+.88,.34);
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
export const VILLAGE_STREET_PATHS=[
  // Workshop and market open onto the wider central square.
  {width:.82,points:[[-7.55,-3.14],[-6.65,-1.69],[-5.10,-.8],[-2.75,-.30],[-2.03,-.60],[-1.51,-1.12],[-.72,-1.17],[.08,-1.01],[.62,-.69]]},
  {width:.69,points:[[.55,-.60],[1.14,-1.33],[1.39,-2.64],[2.06,-3.29],[2.38,-3.50]]},
  {width:.72,points:[[-1.34,1.34],[-1.30,2.05],[-1.38,4.24],[-1.36,5.42],[.62,5.17]]},
  {width:.97,points:[[.72,.09],[1.41,1.55],[1.63,3.62],[1.59,5.6],[1.49,7.96]]},
  {width:1.02,points:[[1.18,-.25],[3.62,.01],[6.36,.22],[8.82,.03],[11.9,.10],[15.90,.13],[18.12,.12],[21.37,.02]]},
  // New public courtyard west of the original workshop and market.
  {width:.77,points:[[-4.85,-.63],[-7.88,-.47],[-10.26,.27],[-12.48,.62],[-14.25,.52]]},
  ...WEST_STREETS,
  ...NORTH_STREETS.map(s=>({...s,north:true})),
  // The hill is inside the curtain. Keep its whole approach on the village
  // side even before the Prado expansion, instead of climbing into a wall.
  {width:.68,outer:true,points:MIRANTE_PATH.map(([x,z])=>[x,z])},
  {width:.52,outer:true,points:[[13.45,.11],[14.34,1.68],[14.17,3.37]]}
];
function measurePaving(x,z,urbanOnly=false,includeNorth=true){
  // Signed, in metres. The small organic variation avoids a mathematically sharp border.
  let d=Math.min((Math.hypot((x-.48)/3.56,(z+.19)/1.71)-1)*1.77,
    (Math.hypot((x+14.21)/1.60,(z-.54)/1.35)-1)*1.35,
    (Math.hypot((x-westSquare.x)/westSquare.rx,(z-westSquare.z)/westSquare.rz)-1)*westSquare.rz);
  if(includeNorth&&z< -11&&z> -21&&x> -15&&x< -4)
    d=Math.min(d,(Math.hypot((x-NORTH_SQUARE.x)/NORTH_SQUARE.rx,(z-NORTH_SQUARE.z)/NORTH_SQUARE.rz)-1)*NORTH_SQUARE.rz);
  let outer=false;
  for(const {width,points,outer:routeOuter,north} of VILLAGE_STREET_PATHS)for(let i=1;i<points.length;i++){
    if(north&&(!includeNorth||x< -19||x>10||z>2||z< -31))continue;
    if(urbanOnly&&routeOuter)continue;
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    const next=Math.hypot(x-ax-t*dx,z-az-t*dz)-width;
    if(next<d){d=next;outer=Boolean(routeOuter);}
  }
  return [d,outer];
}
export const villageStreetDistance=(x,z)=>measurePaving(x,z,true)[0];
function paving(x,z,includeNorth=true){
  const [d,outer]=measurePaving(x,z,false,includeNorth);
  return [d+.10*Math.sin(x*2.95+z*.97)+.06*Math.cos(z*5.1-x*.82),outer];
}
export function villagePathCoverage(x,z){
  const [d]=paving(x,z);
  const t=Math.max(0,Math.min(1,(d+.16)/.52));
  return 1-t*t*(3-2*t);
}
const COBBLES=['#a58f7b','#ad947d','#a78f78','#b39b84','#b9a18a','#987f6d','#9d8676','#bea48b'];
const GRAVEL=['#a18b71','#ae977c','#987d66','#b39a7e'];
function plaza(surface){
  const stride=.425;
  const hex=[[-.96,-.48],[-.37,-.98],[.74,-.80],[1,.36],[.38,.98],[-.69,.76]];
  for(let row=0;row<44;row++)for(let col=-30;col<73;col++){
    const i=col>=-20?row*79+col:-5000+row*10+col,x=-8.6+(col+row%2*.5)*stride+(rnd(i,1)-.5)*.105;
    const z=-10.12+row*stride+(rnd(i,2)-.5)*.085;
    const [d,outer]=paving(x,z,false);
    if(d>.31||d>-.06&&rnd(i,9)<(d>.10?.65:.23))continue;
    const gravel=d>.09||outer&&rnd(i,8)<.64;
    const width=gravel?.085+rnd(i,14)*.075:.18+rnd(i,14)*.045;
    const depth=gravel?.080+rnd(i,15)*.07:.173+rnd(i,15)*.052;
    const angle=(rnd(i,3)-.5)*1.2,ca=Math.cos(angle),sa=Math.sin(angle);
    const shape=hex.map(([a,b],k)=>{
      const dx=a*width*(.89+rnd(i,k+31)*.21),dz=b*depth*(.89+rnd(i,k+119)*.21);
      return [dx*ca-dz*sa,dx*sa+dz*ca];
    });
    surface(x,z,shape,pick(gravel?GRAVEL:COBBLES,i,6),outer?.045:.027,gravel?.004:.017);
  }
}
function flowers(stamp,x,z,i){
  if(onGardenCurb(x,z))return;
  const tone=pick(['#eee0a0','#ebc65e','#c7a0bd','#ecd8ae','#afa6d1'],i,2);
  stamp('rock',x,.063+villageElevation(x,z),z,.29,.17,.24,pick(GREEN,i,0),0,rnd(i,3)*Math.PI);
  for(let k=0;k<3;k++){
    const xx=x+(rnd(i+k,8)-.5)*.24,zz=z+(rnd(i+k,11)-.5)*.19,h=.14+rnd(i+k,9)*.087;
    const rise=villageElevation(xx,zz);
    stamp('box',xx,rise+h*.49,zz,.014,h,.018,'#77894a');
    stamp('rock',xx,rise+h,zz,.062,.051,.07,tone);
  }
}

function districtFountain(stamp){
  const {x,z,r}=WEST_FOUNTAIN,y=villageElevation(x,z);
  stamp('disk',x,y+.085,z,2*r,.20,2*r,'#84776d');
  stamp('disk',x,y+.192,z,2*r-.10,.026,2*r-.10,'#4d8589');
  for(let k=0;k<16;k++){
    const a=(k+.5)*Math.PI/8;
    stamp('box',x+Math.cos(a)*(r-.064),y+.245,z+Math.sin(a)*(r-.064),.14,.16,.245,
      pick(STONE,k,18),0,-a);
  }
  stamp('prism',x,y+.34,z,.27,.36,.27,'#8f8278');
  stamp('taper',x,y+.535,z,.46,.16,.46,'#ab9b85');
  stamp('prism',x,y+.67,z,.11,.17,.11,'#77685b');
}

// Layout uses renderer world units: 1 = 50 game units, +Z faces the camera.
export function createVillageScenery(){
  const village=new T.Group();village.name='Santuário · vila';
  const {stamp,surface,compile}=painter();
  plaza(surface);
  for(const z of [-.55,1.61]){
    const x=-13.95,front=z<0?-1:1;
    const y=Math.max(...[-.78,0,.78].flatMap(dx=>[-.19,.19].map(dz=>villageElevation(x+dx,z+dz))));
    for(const dx of [-.64,.64]){
      const base=villageElevation(x+dx,z)-.04,top=y+.306;
      stamp('box',x+dx,(base+top)*.5,z,.19,top-base,.34,'#8c7d72');
    }
    for(const dz of [-.135,0,.135])stamp('box',x,y+.306,z+dz,1.63,.083,.122,WOOD);
    for(const dx of [-.67,.67])stamp('box',x+dx,y+.41,z+.178*front,.07,.32,.07,FRAME);
    stamp('box',x,y+.547,z+.178*front,1.65,.106,.054,WOOD);
  }
  const foundation=(x,z)=>{
    const rise=villageGardenRise(x,z);
    return (kind,x,y,z,...args)=>stamp(kind,x,y+rise,z,...args);
  };
  villageWorkshop(foundation(-6.30,-5.12),-6.30,-5.12);
  lodge(foundation(2.37,-5.13),2.37,-5.13,3.16,2.41,2.0);
  for(const h of WEST_HOMES){
    const y=villageElevation(h.x,h.z);
    const place=(kind,x,dy,z,w,height,d,color,rx=0,ry=0,rz=0,layer)=>
      stamp(kind,h.turn?2*h.x-x:x,y+dy,h.turn?2*h.z-z:z,w,height,d,color,
        h.turn?-rx:rx,h.turn?ry+Math.PI:ry,h.turn?-rz:rz,layer);
    place('box',h.x,-.055,h.z,h.w+.20,.24,h.d+.25,MORTAR);
    lodge(place,h.x,h.z,h.w,h.d,h.h,false,h);
    for(const side of [-1,1]){
      const x=h.x+side*(h.w*.5+.36),z=h.z+(h.turn?-1:1)*h.d*.55;
      flowers(stamp,x,z,Math.round((x+24)*12));
    }
  }
  districtFountain(stamp);
  booth(stamp,MARKET_STALLS[0].x,MARKET_STALLS[0].z,'#a84b36','#e4cb9d','carrot');
  booth(stamp,MARKET_STALLS[1].x,MARKET_STALLS[1].z,'#76516f','#e3cd9a','greens');
  well(stamp,SQUARE_WELL.x,SQUARE_WELL.z);
  barrel(stamp,3.84,-3.8);barrel(stamp,-8.53,-3.70);
  crate(stamp,-8.59,-3.12,.53);
  crate(stamp,5.79,-2.50,.47,0,'carrot');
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

// Compact geometry, batched by district block; the camera can cull a
// complete block rather than replaying every window/shingle in the city.
export function createNorthDistrict(){
  const root=new T.Group();root.name='Santuário · Bairro Norte';
  for(const [min,max] of [[-21.5,-12],[-12,-5.6],[-5.6,11]]){
    const block=new T.Group(),{stamp,surface,compile}=painter();
    block.name='Quadra norte';
    for(let z=-29.2;z<=-.9;z+=.59)for(let x=min+.3;x<max;x+=.61){
      const j=Math.round(x*29+z*97);
      const px=x+(rnd(j,9)-.5)*.14,pz=z+(rnd(j,13)-.5)*.14;
      if(pz> -8&&(Math.abs(px+10.35)>.84||pz> -1.7))continue;
      if(villagePathCoverage(px,pz)<.51)continue;
      const w=.20+.10*rnd(j,4),d=.20+.07*rnd(j,19);
      surface(px,pz,[[-w,-d*.54],[-w*.68,-d],[w*.73,-d],[w,d*.61],[w*.37,d],[-w*.85,d*.81]],
        pick(COBBLES,j,7),.028,.014);
    }
    for(const h of NORTH_HOMES.filter(h=>h.x>=min&&h.x<max)){
      const {x,z,w,d}=h,base=villageElevation(x,z),roofH=.83;
      const place=(kind,dx,dy,dz,ww,hh,dd,color,rx=0,layer)=>stamp(kind,x+dx,base+dy,z+dz,ww,hh,dd,color,rx,0,0,layer);
      place('box',0,-.018,0,w+.15,.22,d+.14,MORTAR);
      place('box',0,h.h*.5,0,w,h.h,d,h.wall);
      for(const side of [-1,1]){
        for(let tier=0;tier<4;tier++)place('box',side*w*.49,h.h+(tier+.52)*roofH/4,0,.105,roofH*.28,d*(1-tier/4),h.wall);
        const pitch=Math.atan2(roofH,d/2+.21);
        for(let stripe=0;stripe<4;stripe++){
          const k=(stripe+.5)/4;
          place('box',0,h.h+roofH*(1-k)+.08,side*(d/2+.22)*k,w+.42,.10,Math.hypot(d/2+.22,roofH)*.272,
            stripe%2?h.roof:new T.Color(h.roof).multiplyScalar(.90),side*pitch);
        }
        place('box',side*w*.47,h.h*.49,d/2+.025,.124,h.h,.17,FRAME);
        place('box',side*w*.47,h.h*.49,-d/2,.124,h.h,.17,FRAME);
        windowFront(stamp,x+side*w*.29,base+h.h*.57,z+d/2,.56,.53);
      }
      place('box',0,h.h-.17,d/2+.02,w,.14,.123,FRAME);
      door(stamp,x,base+.05,z+d/2,.83,1.42);
      if(h.id==='forja'||h.id==='cozinha')place('box',-w*.29,h.h+.42,-.35,.34,1.32,.36,'#817467');
      if(h.id!=='silva'){
        const color={tear:'#806597',botica:'#729563',escola:'#5c8098',forja:'#a96143',cozinha:'#b47a4e',carpintaria:'#677d53'}[h.id];
        place('box',w*.31,h.h*.84,d/2+.205,.64,.23,.095,FRAME);
        place('box',w*.31,h.h*.84,d/2+.27,.53,.16,.035,color);
      }
    }
    if(min===-12){
      const {x,z,r}=NORTH_WELL,y=villageElevation(x,z);
      stamp('prism',x,y+.30,z,r*2,.63,r*2,'#8d8175');
      stamp('disk',x,y+.616,z,r*1.65,.026,r*1.65,'#568389');
      for(const i of [-1,1]){
        stamp('box',x+i*.65,y+.98,z,.10,1.72,.10,FRAME);
        stamp('box',x+i*.74,y+1.76,z,.075,.085,.91,FRAME);
      }
      stamp('box',x,y+1.82,z,1.59,.115,1.04,'#53616c');
      for(const zz of [-17.35,-14.28]){
        const xx=-12.43,alt=villageElevation(xx,zz);
        stamp('box',xx,alt+.38,zz,1.31,.094,.33,WOOD);
        for(const dx of [-.46,.46])stamp('box',xx+dx,alt+.17,zz,.13,.34,.34,MORTAR);
        lamp(stamp,xx-.42,alt+1.42,zz+.27);
        stamp('box',xx-.42,alt+.73,zz+.27,.09,1.46,.09,FRAME);
      }
    }
    compile(block);root.add(block);
  }
  return root;
}
