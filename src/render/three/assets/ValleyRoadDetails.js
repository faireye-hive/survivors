import {compileModel,group,part} from '../Models.js';
import {VALLEY_PATHS,distanceToPathEdge} from '../ValleyPaths.js';
import {surfaceElevation} from '../../../world/Volcano.js';
import {inValleyWater} from '../../../world/ValleyRiver.js';
import {trailBlocked} from '../../../world/ValleyTrails.js';
import {nearSewerHatch} from '../../../world/Sewer.js';

const anchors={west:[[-25,6,1],[-34,9,-1],[-36,17,1]],
  east:[[22,-.5,1],[36.5,-6.7,1],[43,-8,-1]],
  southeast:[[16,26,1],[24,35,-1],[42,39,1]],
  volcano:[[-29,.2,-1],[-41,-2,1],[-55,-9,-1],[-68,-13,1],[-77,-10,-1]]};
export function roadDetailSites(){
  return VALLEY_PATHS.flatMap(({id,points,width})=>(anchors[id]??[]).flatMap(([ax,az,side],index)=>{
    const i=points.reduce((k,[x,z],j)=>Math.hypot(x-ax,z-az)<Math.hypot(points[k][0]-ax,points[k][1]-az)?j:k,0);
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const [cx,cz]=points[i],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;
    for(const s of [side,-side])for(const pad of [1.05,1.40,1.82]){
      const nx=-s*dz/d,nz=s*dx/d,x=cx+nx*(width+pad),z=cz+nz*(width+pad);
      if(distanceToPathEdge(x,z)<=.73||trailBlocked(x,z,.69)||inValleyWater(x,z,1.12)||nearSewerHatch(x*50,z*50,102))continue;
      return [{id,index,x,z,yaw:Math.atan2(-nx,-nz)}];
    }
    return [];
  }));
}
function west(p,i){
  p('shard','#6f765c',0,.065,0,.31,.14,.23);
  p('box','#66442c',0,.55,0,.13,1.18,.13,0,-.045);
  p('box','#8d6341',.11,1.08,0,.51,.12,.13);
  p('box','#815734',.16,.92,0,.34,.078,.088,0,.66);
  p('box','#40362f',.31,.93,0,.025,.24,.028);
  p('box','#493a31',.31,.79,0,.22,.065,.21);
  p('box','#e6b068',.31,.88,0,.115,.125,.113,0,0,true);
  p('cone','#4f4c49',.31,.993,0,.165,.123,.165);
  for(const a of [0,1,2])p('shard',['#918056','#a79566','#6a704c'][a],-.26+a*.12,.047,.13+a*.04,.105,.083,.075,0,a*.2);
  if(i===1)p('box','#85593b',-.19,.65,.015,.29,.12,.065,0,.22);
}
function east(p,i){
  p('box','#746f65',0,.01,0,.53,.21,.37,0,-.04);
  p('box','#a0937c',0,.21,0,.36,.30,.29,0,.03);
  p('box','#b9a68a',.018,.51,0,.32,.29,.25,0,-.06);
  p('box','#827b69',.013,.66,0,.37,.096,.28,0,.10);
  p('box','#52696a',.018,.5,.13,.207,.188,.024);
  p('box','#91aea2',.018,.5,.145,.039,.116,.019,0,.78);
  p('box','#91aea2',.018,.5,.145,.039,.116,.019,0,-.78);
  for(const a of [-1,1])p('shard','#8d8b7b',a*(i===1?.26:.20),.04,.22,.13,.095,.12,0,a*.25);
}
function southeast(p,i){
  p('shard','#9e7a62',0,.10,0,.27,.13,.23,0,.24);
  p('shard','#65575a',.025,.35,0,.18,.43,.16,0,.12);
  p('box','#9f6e47',.038,.52,.14,.28,.24,.047,0,.12);
  p('box','#e4bd78',.038,.53,.167,.182,.032,.023,0,-.55);
  p('box','#e4bd78',.038,.47,.173,.159,.028,.02,0,-.55);
  p('box','#483d37',.039,.65,.13,.29,.075,.077,0,.12);
  p('shard','#b38b65',-.22,.06,.12,.13,.11,.095,0,i*.2);
}
function volcano(p,i){
  for(let n=0;n<3;n++){
    const w=.50-n*.10;
    p('shard',['#686269','#4c4145','#695356'][n],.035*n,.12+n*.19,0,w,.25,w*.83,0,.13*n);
  }
  p('box','#e28e49',.045,.66,.13,.08,.09,.04,0,i*.13,true);
}
export function createValleyRoadDetails(){
  const root=group();root.name='Vale · marcos das estradas';
  const art={west,east,southeast,volcano};
  for(const {id,index,x,z,yaw} of roadDetailSites()){
    const c=Math.cos(yaw),s=Math.sin(yaw),y=surfaceElevation(x,z);
    const brush=(kind,color,lx,ly,lz,w,h,d,rx=0,rz=0,glow=false)=>{
      const o=part(root,kind,color,[x+c*lx+s*lz,y+ly,z-s*lx+c*lz],[w,h,d],glow);
      o.rotation.set(rx,yaw,rz,'YXZ');
    };
    art[id](brush,index);
  }
  return compileModel(root);
}
