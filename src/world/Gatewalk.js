import plan from './Gatewalk.plan.json' with {type:'json'};

// +z faces south; rows are the surveyed left/right kerbs in metres. Narrow at
// the original north gate, wide at the well; includes no new simulation clock.
export const GATEWALK_ROWS=Object.freeze(plan.rows.map(Object.freeze));
export const GATEWALK_FURNITURE=Object.freeze(plan.streetFurniture.map(Object.freeze));
export const NORTH_GALLERY=Object.freeze(plan.gallery);
export const GATEWALK_OBSTACLES=Object.freeze([...GATEWALK_FURNITURE,
  ...[-1.90,0,1.90].map(dx=>({x:NORTH_GALLERY.x+dx,z:NORTH_GALLERY.z+.56,rx:.13,rz:.14})),
  {x:NORTH_GALLERY.x,z:NORTH_GALLERY.z-.52,rx:2,rz:.22}
].map(({x,z,rx,rz})=>
  Object.freeze({left:(x-rx)*50,right:(x+rx)*50,top:(z-rz)*50,bottom:(z+rz)*50})));
const first=GATEWALK_ROWS[0][0],last=GATEWALK_ROWS.at(-1)[0];
const segments=GATEWALK_ROWS.slice(1).map(([z,l,r],i)=>{
  const [a,al,ar]=GATEWALK_ROWS[i];return {a,z,al,ar,dl:(l-al)/(z-a),dr:(r-ar)/(z-a)};
});
function segment(z){
  if(z<first||z>last)return null;
  let lo=0,hi=segments.length-1;
  while(lo<hi){const i=(lo+hi)>>1;if(z<=segments[i].z)hi=i;else lo=i+1;}
  return segments[lo];
}
export function gatewalkSpan(z){
  const s=segment(z);if(!s)return null;
  const t=z-s.a;return [s.al+t*s.dl,s.ar+t*s.dr];
}
export function gatewalkDistance(x,z){
  if(x< -15.4||x> -4.35)return Infinity;
  const s=segment(z);if(!s)return Infinity;
  const t=z-s.a;return Math.max(s.al+t*s.dl-x,x-(s.ar+t*s.dr),first-z,z-last);
}
