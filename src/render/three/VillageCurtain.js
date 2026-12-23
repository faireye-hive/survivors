import * as T from 'three';
import {villageLayout} from '../../world/Village.js';
import {villageElevation} from '../../world/VillageElevation.js';

const UNIT=50;
export const CURTAIN_SCALE=Object.freeze({wall:1.74,merlon:2.14,tallPillar:2.70,foot:.72,body:.55,gateClear:2.54,gatehouse:5.12});
const STONE=['#9d8f84','#a4978c','#93857f','#a69b92','#928a85','#9b8c81','#ad9d90'];
const EDGE=['#b9a99b','#ab9d96','#beb2a8'];
const MORTAR='#706863',DARK_STONE='#8a7b73';
const OAK=['#805337','#8c5d3b','#986544','#714a36','#a26a41'];
const IRON='#413937';
const r=(n,k=0)=>{const v=Math.sin(147.13+19.32*n+79.27*k)*46163.42;return v-Math.floor(v);};
const pick=(a,n,k=0)=>a[Math.floor(r(n,k)*a.length)];
import {potteryOuterRun} from '../../world/PotteryQuarter.js';
export function curtainPlan(game){
  const {runs,outline,gates}=villageLayout(game);
  return {runs:runs.map(run=>run.map(v=>v/UNIT)),corners:outline.map(point=>point.map(v=>v/UNIT)),
    gates:gates.map(({x,y,half,turn})=>({x:x/UNIT,z:y/UNIT,half:half/UNIT,turn}))};
}
const poly=(w,d,cut)=>{
  const a=w/2,b=d/2,c=Math.min(cut,a*.55,b*.55);
  return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]];
};
function painter(){
  const chunks={stone:{v:[],c:[]},light:{v:[],c:[]}};
  const color=new T.Color();
  function triangle(a,b,c,shade,light=false,tone=1){
    const target=light?chunks.light:chunks.stone;
    color.set(shade).multiplyScalar(tone);
    target.v.push(...a,...b,...c);
    for(let i=0;i<3;i++)target.c.push(color.r,color.g,color.b);
  }
  function block(x,y,z,w,h,d,theta,shade,{cut=.05,bevel=.024,seed=0,light=false,levels=null}={}){
    const cs=Math.cos(theta),sn=Math.sin(theta);
    const upper=bevel>.001;
    const rings=(levels??[[0,w,d],[upper?.72:1,w,d],...(upper?[[1,w-bevel*2,d-bevel*2]]:[])])
      .map(([level,ww,dd]) =>(cut===0?[[-ww/2,-dd/2],[ww/2,-dd/2],[ww/2,dd/2],[-ww/2,dd/2]]:poly(ww,dd,cut)).map(([u,v],j)=>{
        const edge=upper&&level>0?.92+r(seed,j)*.16:1;
        return [x+u*cs+v*sn,y+level*h*edge,z-u*sn+v*cs];
      }));
    for(let k=0;k<rings.length-1;k++){
      const a=rings[k],b=rings[k+1];
      for(let j=0;j<a.length;j++){
        const next=(j+1)%a.length;
        const tone=(k?.99:.94)+r(seed,j+21)*.075;
        triangle(a[j],b[j],a[next],shade,light,tone);
        triangle(b[j],b[next],a[next],shade,light,tone);
      }
    }
    const last=rings.at(-1);
    for(let j=1;j<last.length-1;j++)triangle(last[0],last[j+1],last[j],shade,light,1.045);
  }
  function build(){
    const root=new T.Group();root.name='Santuário · muralha de cantaria';root.userData.compiled=true;
    for(const [key,chunk] of Object.entries(chunks)){
      if(!chunk.v.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(chunk.v,3));
      g.setAttribute('color',new T.Float32BufferAttribute(chunk.c,3));
      g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
      const light=key==='light';
      const mat=light?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
      const mesh=new T.Mesh(g,mat);mesh.name=light?'Lanternas dos portões':'Pedra, madeira e ferragens';
      mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;
      mesh.castShadow=mesh.receiveShadow=!light;root.add(mesh);
    }
    return root;
  }
  return {block,triangle,build};
}
function drawRun(stamp,run,index,simple=false){
  const {wall,merlon,foot,body}=CURTAIN_SCALE;
  const [ax,az,bx,bz]=run,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  if(length<.12)return;
  const yaw=Math.atan2(-dz,dx),ux=dx/length,uz=dz/length,cx=(ax+bx)/2,cz=(az+bz)/2;
  const world=(u)=>[cx+u*ux,cz+u*uz];
  const at=(u,dy,w,h,d,shade,opt={})=>{
    const [x,z]=world(u);
    stamp(x,villageElevation(x,z)+dy,z,w,h,d,yaw,shade,opt);
  };
  if(potteryOuterRun(ax,az,bx,bz)){
    // A plastered brick curtain around the clay quarter, batched with the old
    // walls, not another 36 m of individually modelled castle masonry.
    const segments=Math.ceil(length/2.4),w=length/segments;
    for(let i=0;i<segments;i++){
      const u=-length/2+(i+.5)*w;
      at(u,-.11,w+.02,.37,.61,'#837763',{cut:0,bevel:0});
      at(u,.24,w+.02,1.40,.43,'#b49b7b',{cut:0,bevel:0});
      at(u,1.61,w+.04,.17,.58,'#a16e51',{cut:.02,bevel:.012});
      at(u-w*.48,.16,.24,1.72,.58,'#a48568',{cut:0,bevel:0});
      at(u-w*.48,1.86,.34,.09,.66,'#b97b58',{cut:.015,bevel:0});
    }
    return;
  }
  const count=Math.max(1,Math.round(length/.94)),pitch=length/count;
  for(let i=0;i<count;i++){
    const u=-length/2+(i+.5)*pitch,[x,z]=world(u);
    const [x0,z0]=world(u-pitch*.5),[x1,z1]=world(u+pitch*.5);
    const here=villageElevation(x,z),low=Math.min(here,villageElevation(x0,z0),villageElevation(x1,z1));
    const sunk=here-low+.10;
    at(u,-sunk,pitch+.055,wall+sunk-.13,.48,MORTAR,{cut:simple?0:.018,bevel:0});
    at(u,-.06,pitch+.035,.25,foot,DARK_STONE,{bevel:.036,cut:.078,seed:26+i+index});
    at(u,wall-.15,pitch+.042,.15,.70,pick(EDGE,i,index),{bevel:.029,cut:.052,seed:145+i});
  }
  const height=.345,nr=Math.round(length/(simple?1.03:.66)),w=length/Math.max(1,nr);
  // Individual lengths are jittered, but share actual boundaries with their neighbors.
  for(let row=0;row<4;row++){
    const knots=[-length/2];
    for(let i=1;i<=nr;i++){
      const p=-length/2+(i-(row%2)*.5+(r(i+index*37,row)-.5)*.35)*w;
      if(p>-length/2+.17&&p<length/2-.17)knots.push(p);
    }
    knots.push(length/2);
    for(let i=1;i<knots.length;i++){
      const a=knots[i-1],b=knots[i],seed=index*631+row*73+i;
      at((a+b)/2,.20+row*height,b-a-.026,height-.025,body+(.07*(3-row)/3)+.018*r(seed,4),
        pick(STONE,seed),{cut:simple?0:.036,bevel:simple?0:.029,seed});
    }
  }
  const crenels=Math.floor(length/1.48);
  for(let k=0;k<crenels;k++){
    const u=-length/2+(k+.5)*length/crenels,w=Math.min(.65,length/crenels*.52);
    at(u,wall,w,merlon-wall,.61,pick(STONE,k,4+index),{cut:.09,bevel:.055,seed:(k+index*8)*7});
  }
}
function corner(stamp,x,z,i){
  const alt=villageElevation(x,z),diam=1.05;
  stamp(x,alt-.07,z,diam+.19,.26,diam+.19,Math.PI*.25,DARK_STONE,{cut:.30,bevel:.044,seed:i*11});
  for(let k=0;k<4;k++)stamp(x,alt+.16+k*.374,z,diam,.371,diam,Math.PI*.25,pick(STONE,k,i),{cut:.28,bevel:.024,seed:k+i*3});
  stamp(x,alt+1.64,z,diam+.16,.15,diam+.16,Math.PI*.25,pick(EDGE,i),{cut:.33,bevel:.042,seed:i});
  stamp(x,alt+1.78,z,diam-.12,.35,diam-.12,Math.PI*.25,pick(STONE,i),{cut:.187,bevel:.07,seed:i});
}
function drawGate(stamp,{x,z,half,turn},gateIndex){
  const h=CURTAIN_SCALE.tallPillar;
  const alt=villageElevation(x,z),cs=Math.cos(turn),sn=Math.sin(turn);
  const place=(u,y,v,w,height,d,shade,opt={})=>stamp(x+u*cs+v*sn,alt+y,z-u*sn+v*cs,w,height,d,turn,shade,opt);
  for(const sign of [-1,1]){
    const u=sign*(half+.46);
    place(u,-.08,0,.91,.27,.99,DARK_STONE,{cut:.13,bevel:.04});
    for(let i=0;i<6;i++){
      const y=.15+i*.36;
      place(u,y,0,.70,.353,.83,pick(STONE,gateIndex*41+i,sign),{cut:.10,bevel:.03,seed:i*17+sign*3});
    }
    place(u,h-.40,0,.84,.17,.93,pick(EDGE,gateIndex,sign),{cut:.16,bevel:.038});
    place(u,h-.23,0,.65,.23,.68,'#9f9083',{cut:.14,bevel:.057,seed:12+sign});
    const hinge=sign*(half+.082);
    // Thin doors remain visibly open, occupying depth rather than the traversal width.
    for(let j=0;j<7;j++)place(hinge+sign*j*.028,.10,.15+j*.153,.119,1.88-(j%3)*.015,.155,pick(OAK,j,gateIndex),{cut:.012,bevel:.015});
    for(const y of [.45,1.45])place(hinge+sign*.060,y,.63,.15,.117,1.03,IRON,{cut:.013,bevel:.015});
    place(u,1.20,.53,.29,.09,.28,IRON,{cut:.04,bevel:.015});
    place(u,1.30,.53,.162,.239,.18,'#ffbf64',{cut:.015,light:true,bevel:0});
    place(u,1.54,.53,.33,.079,.30,IRON,{cut:.055,bevel:.03});
    for(const i of [-1,1])for(const v of [.434,.634])place(u+i*.11,1.27,v,.034,.31,.036,'#594237',{cut:.01,bevel:0});
  }
}
// Gate-facing local axes: u spans the opening; v is the depth of the tunnel.
function drawGatehouse(mesh,{x,z,half,turn}){
  const alt=villageElevation(x,z),cs=Math.cos(turn),sn=Math.sin(turn);
  const point=(u,h,v)=>[x+u*cs+v*sn,alt+h,z-u*sn+v*cs];
  const place=(u,h,v,w,height,d,shade,opt={})=>mesh.block(...point(u,h,v),w,height,d,turn,shade,opt);
  const face=(a,b,c,color)=>mesh.triangle(point(...a),point(...b),point(...c),color);
  const panel=(a,b,c,d,color)=>{face(a,b,c,color);face(a,c,d,color);face(c,b,a,color);face(d,c,a,color);};
  const clearance=CURTAIN_SCALE.gateClear;
  // Load-bearing masonry and a lintel leave at least 2.54 m clear beneath.
  for(const side of [-1,1]){
    const u=side*(half+.42);
    place(u,-.09,0,.86,.27,1.61,DARK_STONE,{cut:.095,bevel:.025});
    for(let i=0;i<7;i++)
      place(u,.16+i*.34,0,.77,.333,1.45,pick(STONE,i,side),{cut:.07,bevel:.021,seed:i-4*side});
    place(u,2.50,0,.80,.27,1.51,'#a4978c',{cut:.065,bevel:.019});
    // Stone guides and iron tracks for the raised portcullis.
    place(side*(half+.018),.08,-.79,.085,2.59,.17,'#695949',{bevel:.009,cut:.01});
    place(side*(half-.014),.11,-.856,.034,2.55,.020,IRON,{bevel:0,cut:.005});
    for(const v of [-.775,.775]){
      place(u,1.43,v,.12,.11,.11,IRON);
      place(u,1.54,v,.14,.20,.10,'#ffbf66',{light:true,bevel:0});
      place(u,1.74,v,.17,.054,.14,IRON);
    }
  }
  place(0,clearance+.185,0,3.85,.22,1.62,'#a99b90',{cut:.09,bevel:.035});
  place(0,clearance+.385,0,4.01,.14,1.76,'#bbae9f',{cut:.105,bevel:.035});
  // The visible lower comb is held up above the head of a fully armoured hero.
  for(let i=-5;i<=5;i++){
    const u=i*.197;
    place(u,clearance+.021,-.874,.073,1.00,.089, i%2?'#4a443a':'#574b3d',{cut:.016,bevel:.006});
    place(u,clearance,-.874,.049,.065,.054,IRON,{cut:.014,bevel:.011});
  }
  for(const h of [clearance+.20,clearance+.56])
    place(0,h,-.884,2.15,.090,.105,IRON,{cut:.015,bevel:.009});
  // Timber guard room, firing no projectiles: glazing/slits and a wooden
  // windlass are visual detail only. Leave the main gateway open at all times.
  const deck=clearance+.51,eave=4.33,ridge=5.12;
  for(const v of [-.75,.75]){
    const sign=Math.sign(v);
    for(const u of [-1.79,-.62,.62,1.79]){
      place(u,deck-.015,v,.14,eave-deck+.07,.15,'#5e4435',{bevel:.018,cut:.02});
    }
    for(const u of [-1.19,0,1.19]){
      place(u,deck+.05,v,1.04,.52,.105,'#9a7957',{cut:.02,bevel:.015});
      place(u,eave-.22,v,1.04,.27,.103,'#987854',{cut:.024,bevel:.018});
      place(u,deck+.53,v+.03*sign,.63,.62,.04,'#3e3934',{bevel:0,cut:.009});
      for(const s of [-.27,.27])place(u+s,deck+.58,v+.065*sign,.067,.55,.070,'#624837',{cut:.014});
      place(u,deck+.49,v+.09*sign,.69,.084,.15,'#b69a76',{cut:.019});
      place(u,deck+.63,v+.08*sign,.059,.42,.055,'#775640',{bevel:.009});
    }
    place(0,deck,v,3.72,.15,.16,'#5e4435');
    place(0,eave-.12,v,3.84,.17,.18,'#614638');
  }
  for(const side of [-1,1]){
    place(side*1.78,deck,0,.14,eave-deck,1.39,'#977554',{cut:.03,bevel:.022});
    face([side*1.79,eave,-.75],[side*1.79,eave,.75],[side*1.79,ridge,0],'#88664c');
    face([side*1.79,eave,.75],[side*1.79,eave,-.75],[side*1.79,ridge,0],'#88664c');
    for(let row=0;row<5;row++){
      const t=row/5,end=(row+1.06)/5;
      const y=eave+(ridge-eave)*t,yy=eave+(ridge-eave)*end;
      for(let i=0;i<10;i++){
        const a=-2.08+i*.417,b=a+.407;
        panel([a,y,side*1.01*(1-t)],[b,y,side*1.01*(1-t)],
          [b,yy,side*1.01*(1-end)],[a,yy,side*1.01*(1-end)],
          pick(['#594c53','#645662','#71616b','#4f4754'],row*19+i,side));
      }
    }
    place(0,eave-.034,side*.99,4.22,.10,.13,'#6b5448',{cut:.02,bevel:.015});
  }
  place(0,ridge-.015,0,4.21,.16,.145,'#5b4851',{cut:.04,bevel:.03});
}
export function createVillageCurtain(game){
  const plan=curtainPlan(game),mesh=painter();
  plan.runs.forEach((run,i)=>drawRun(mesh.block,run,i,true));
  plan.corners.forEach(([x,z],i)=>corner(mesh.block,x,z,i));
  plan.gates.forEach((gate,i)=>i===1?drawGatehouse(mesh,gate):drawGate(mesh.block,gate,i));
  return mesh.build();
}
