// Posto dos Orcs remains the landmark at (59, 8). The palisade opens into
// a separate hamlet farther east; all plans and routines use metres.
export const ORC_UNIT=50;
const point=(x,z)=>Object.freeze({x,z});
const bounds=Object.freeze({left:64,right:84,top:0,bottom:20});
export const ORC_VILLAGE=Object.freeze({
  name:'Vila dos Orcs',bounds,entry:point(63.3,4.5),center:point(73.4,9),
  marker:point(59,8),forestExit:point(77,20)
});
export const ORC_ANCHORS=Object.freeze({
  gate:point(65.35,4.5),commons:point(71.8,8.1),well:point(72.2,9.88),
  fields:point(68.4,15.35),forge:point(77.25,5.73),market:point(75.35,11.25),
  forest:point(79,22.45),'home-west':point(68.75,5.46),'home-east':point(81.02,10.4),
  hall:point(78.7,15.05)
});
const structure=(id,kind,x,z,w,d,turn=0)=>Object.freeze({id,kind,x,z,w,d,turn});
export const ORC_STRUCTURES=Object.freeze([
  structure('home-west','lodge',69,2.75,3.65,2.65),
  structure('forge','forge',77.25,3,4.05,2.55),
  structure('home-east','lodge',81,12.9,3.35,2.68,Math.PI),
  structure('hall','hall',78.7,17.05,5.35,2.45,Math.PI),
  structure('market','market',75.35,13.30,2.85,1.40,Math.PI),
  structure('well','well',72.4,11.24,1.47,1.47)
]);
export const ORC_FARM=Object.freeze({left:65.7,right:71.12,top:14.15,bottom:18.75});
const segment=(x,z,nx,nz)=>Object.freeze({x,z,nx,nz});
export const ORC_PALISADE=Object.freeze([
  segment(64,0,84,0),segment(84,0,84,20),
  segment(64,0,64,3.16),segment(64,5.84,64,20),
  segment(64,20,75.76,20),segment(78.24,20,84,20)
]);
const trail=(width,points)=>Object.freeze({width,points:Object.freeze(points.map(([x,z])=>point(x,z)))});
export const ORC_TRAILS=Object.freeze([
  trail(.66,[[54.0,7.63],[56.50,5.14],[58.85,2.65],[61.12,3.12],[63.3,4.5]]),
  trail(.88,[[63.3,4.5],[65.35,4.5],[67.15,6.67],[71.80,8.10],[75.20,8.96],[78.9,8.86],[81.02,10.4]]),
  trail(.57,[[67.15,6.67],[68.75,5.46]]),
  trail(.62,[[71.80,8.10],[72.20,9.88]]),
  trail(.71,[[71.80,8.10],[70.41,10.74],[68.40,13.51],[68.40,15.35]]),
  trail(.58,[[75.20,8.96],[75.35,11.25]]),
  trail(.65,[[75.20,8.96],[77.35,11],[77.55,13.20],[77.30,14.68],
    [75.43,15.02],[75.05,18.99],[76.92,19.03],[77,20],[79,22.45]]),
  trail(.62,[[77.30,14.68],[78.70,15.05]]),
  trail(.68,[[75.20,8.96],[76.07,6.77],[77.25,5.73]])
]);
const rect=(left,right,top,bottom)=>Object.freeze({left,right,top,bottom});
export const ORC_OBSTACLES=Object.freeze([
  ...ORC_STRUCTURES.map(s=>rect(s.x-s.w/2,s.x+s.w/2,s.z-s.d/2,s.z+s.d/2)),
  ...ORC_PALISADE.map(({x,z,nx,nz})=>rect(Math.min(x,nx)-.165,Math.max(x,nx)+.165,Math.min(z,nz)-.165,Math.max(z,nz)+.165))
]);
const contains=(b,x,z,p=0)=>x>b.left-p&&x<b.right+p&&z>b.top-p&&z<b.bottom+p;
const away=(x,z,p=0)=>!contains(bounds,x,z,1.1+p);
const roadSegments=ORC_TRAILS.flatMap(({width,points})=>points.slice(1).map((b,i)=>{
  const a=points[i],dx=b.x-a.x,dz=b.z-a.z;
  return {x:a.x,z:a.z,width,dx,dz,invSq:1/(dx*dx+dz*dz)};
}));
const nearDistrict=(x,z,p)=>x>=53-p&&x<=85+p&&z>=-1-p&&z<=24+p;
const onRoad=(x,z,p)=>roadSegments.some(a=>{
  const dx=x-a.x,dz=z-a.z,t=Math.max(0,Math.min(1,(dx*a.dx+dz*a.dz)*a.invSq));
  return (dx-t*a.dx)**2+(dz-t*a.dz)**2<(a.width+p)**2;
});
export function orcVillageReserved(x,z,pad=0){
  return nearDistrict(x,z,pad)&&(contains(bounds,x,z,.44+pad)||onRoad(x,z,pad));
}
export function orcVillageDetailReserved(x,z,pad=0){
  return nearDistrict(x,z,pad)&&(orcVillageBlocked(x,z,.36+pad)
    ||contains(ORC_FARM,x,z,.22+pad)||onRoad(x,z,pad));
}
export function orcVillageBlocked(x,z,radius=0){
  return ORC_OBSTACLES.some(b=>contains(b,x,z,radius));
}
export function moveAtOrcVillage(from,to,radius=16){
  const u=ORC_UNIT,r=Math.max(0,radius/u);
  let x=from.x/u,z=from.y/u,nx=to.x/u,nz=to.y/u;
  // Segment AABB broad phase catches fast steps across the whole hamlet.
  if(away(x,z,r)&&away(nx,nz,r)&&(
    Math.max(x,nx)<bounds.left-r-.2||Math.min(x,nx)>bounds.right+r+.2||
    Math.max(z,nz)<bounds.top-r-.2||Math.min(z,nz)>bounds.bottom+r+.2))return to;
  const move=(a,b,fixed,minKey,maxKey,orthMin,orthMax)=>{
    for(const o of ORC_OBSTACLES){
      if(fixed<=o[orthMin]-r||fixed>=o[orthMax]+r)continue;
      const lo=o[minKey]-r,hi=o[maxKey]+r;
      if(a<=lo&&b>lo)b=Math.min(b,lo-.001);
      if(a>=hi&&b<hi)b=Math.max(b,hi+.001);
    }
    return b;
  };
  nx=move(x,nx,z,'left','right','top','bottom');
  nz=move(z,nz,nx,'top','bottom','left','right');
  return {x:nx*u,y:nz*u};
}

// Visibility-graph waypoint routing, measured in metres. It is only needed
// when a resident's destination changes, never in the per-frame lookups.
function segmentClear(a,b,r){
  for(const o of ORC_OBSTACLES){
    let lo=0,hi=1;
    for(const [key,min,max] of [['x','left','right'],['z','top','bottom']]){
      const d=b[key]-a[key],low=o[min]-r,high=o[max]+r;
      if(Math.abs(d)<1e-8){
        if(a[key]<=low||a[key]>=high){lo=1;hi=0;break;}
      }else{
        const f=(low-a[key])/d,t=(high-a[key])/d;
        lo=Math.max(lo,Math.min(f,t));hi=Math.min(hi,Math.max(f,t));
      }
    }
    if(lo<=hi&&hi>=0&&lo<=1)return false;
  }
  return true;
}
export function routeInOrcVillage(from,to,r=.32){
  // The gameplay sweep resolves X before Z, so keep a little space for
  // that stair-step near diagonal corners, not just for the ideal line.
  r+=.19;
  if(segmentClear(from,to,r))return [to];
  const margin=r+.12,vertices=[from,to,
    ...ORC_OBSTACLES.flatMap(o=>[o.left-margin,o.right+margin].flatMap(x=>
      [o.top-margin,o.bottom+margin].map(z=>({x,z})))).filter(p=>!orcVillageBlocked(p.x,p.z,r))];
  const seen=new Set(),cost=[0],prev=[];
  let current=0;
  while(current!==undefined&&current!==1){
    seen.add(current);
    const a=vertices[current];
    for(let k=1;k<vertices.length;k++){
      if(seen.has(k))continue;
      const b=vertices[k],next=cost[current]+Math.hypot(b.x-a.x,b.z-a.z);
      if(next<(cost[k]??Infinity)&&segmentClear(a,b,r)){cost[k]=next;prev[k]=current;}
    }
    current=undefined;
    for(let i=1;i<vertices.length;i++)
      if(!seen.has(i)&&cost[i]!==undefined&&(current===undefined||cost[i]<cost[current]))current=i;
  }
  if(current!==1)return [];
  const route=[];
  for(let i=1;i!==0;i=prev[i])route.push(vertices[i]);
  return route.reverse();
}
