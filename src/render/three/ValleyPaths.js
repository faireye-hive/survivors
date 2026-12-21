import {METEOR_PATH} from '../../world/Meteor.js';
import {EXPLORATION_SITES} from '../../world/Exploration.js';
import {CatmullRomCurve3,Vector3} from 'three';
import {TRAIL_ROUTES} from '../../world/ValleyTrails.js';
import {VOLCANO_ENTRANCE,volcanoTrail} from '../../world/Volcano.js';

// All surfaces, vegetation clearances and the minimap use the same paths.
const CELL=3,grid=new Map();
const key=(x,z)=>x+':'+z;
const toe=volcanoTrail(.015),entrance=[VOLCANO_ENTRANCE.x,VOLCANO_ENTRANCE.z];
// West road leaves the forest, zigzags between the low foothills and
// meets the existing climb from the east rather than cutting into its slope.
const access=[[-25.08,5.77],[-27.54,2.94],[-29.20,.20],[-31.85,-1.15],[-35.2,-1.95],
  [-42.2,-2.3],[-49,-4.6],[-55.4,-9.4],[-62.6,-12.7],[-69.4,-13.1],[-74.6,-11.6],
  entrance,[toe.x,toe.z]];
export const VALLEY_PATHS=Object.freeze([
  ['west',.99,'#967654',TRAIL_ROUTES.west],
  ['east',1.16,'#92816a',TRAIL_ROUTES.east],
  ['southeast',.88,'#a47a5a',TRAIL_ROUTES.southeast],
  ['volcano',1.04,'#967456',access],
  ...EXPLORATION_SITES.map(s=>[s.id,.60,'#957958',s.points]),
  ['meteor',.72,'#978064',METEOR_PATH]
].map(([id,width,color,route])=>{
  const curve=new CatmullRomCurve3(route.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal');
  const length=curve.getLength();
  const points=curve.getSpacedPoints(Math.ceil(length*4)).map(p=>Object.freeze([p.x,p.z]));
  let along=0;
  for(let i=0;i<points.length-1;i++){
    const [x,z]=points[i],[nx,nz]=points[i+1],dx=nx-x,dz=nz-z,len=Math.hypot(dx,dz)||1;
    const item={id,x,z,dx,dz,len,inv:1/(len*len),width,along,length};
    along+=len;
    const pad=width+1.65;
    for(let tx=Math.floor((Math.min(x,nx)-pad)/CELL);tx<=Math.floor((Math.max(x,nx)+pad)/CELL);tx++){
      for(let tz=Math.floor((Math.min(z,nz)-pad)/CELL);tz<=Math.floor((Math.max(z,nz)+pad)/CELL);tz++){
        const id=key(tx,tz);
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(item);
      }
    }
  }
  return Object.freeze({id,width,color,points:Object.freeze(points)});
}));
function sample(x,z,out){
  let nearest=Infinity,found=null,tBest=0;
  for(const s of grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))??[]){
    const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv));
    const d=Math.hypot(x-s.x-s.dx*t,z-s.z-s.dz*t)-s.width;
    if(d<nearest){nearest=d;found=s;tBest=t;}
  }
  if(out&&found){
    out.id=found.id;out.width=found.width;out.distance=nearest;
    out.across=((x-found.x)*found.dz-(z-found.z)*found.dx)/found.len;
    out.along=found.along+tBest*found.len;out.length=found.length;
  }
  return nearest;
}
export const distanceToPathEdge=(x,z)=>sample(x,z,null);
export const sampleValleyRoad=(x,z,out={})=>sample(x,z,out)===Infinity?null:out;
