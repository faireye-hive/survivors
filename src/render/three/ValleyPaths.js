import {CatmullRomCurve3,Vector3} from 'three';
import {TRAIL_ROUTES} from '../../world/ValleyTrails.js';

// Use the exact same samples and widths for the dirt ribbons and the
// vegetation clearance, including all bends rather than just endpoints.
const CELL=3,grid=new Map();
const key=(x,z)=>x+':'+z;
export const VALLEY_PATHS=Object.freeze([
  ['west',.88,'#9e8d63'],['east',1.08,'#ab9273'],['southeast',.79,'#bf946a']
].map(([id,width,color])=>{
  const curve=new CatmullRomCurve3(TRAIL_ROUTES[id].map(([x,z])=>new Vector3(x,0,z)),false,'centripetal');
  const points=curve.getSpacedPoints(Math.ceil(curve.getLength()*4)).map(p=>Object.freeze([p.x,p.z]));
  for(let i=0;i<points.length-1;i++){
    const [x,z]=points[i],[nx,nz]=points[i+1],dx=nx-x,dz=nz-z;
    const item={x,z,dx,dz,inv:1/(dx*dx+dz*dz||1),width};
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
export function distanceToPathEdge(x,z){
  let nearest=Infinity;
  for(const s of grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))??[]){
    const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)*s.inv));
    nearest=Math.min(nearest,Math.hypot(x-s.x-s.dx*t,z-s.z-s.dz*t)-s.width);
  }
  return nearest;
}
