// Physical pass at the end of the northern Vigia road. All coordinates
// are in metres and shared by road, decoration, map and collision.
export const NORTH_VOLCANO_PASS=Object.freeze({x:14,z:-94.5,returnX:11.2,returnZ:-94.5,range:1.8});
export const NORTH_VOLCANO_ROAD=Object.freeze({
 id:'serra-brasa',name:'Estrada da Serra de Brasa',width:3.3,kind:'branch',
 knots:Object.freeze([[-1,-92],[2,-93.3],[6,-94.1],[10,-94.5],[NORTH_VOLCANO_PASS.x,NORTH_VOLCANO_PASS.z]].map(Object.freeze))
});
export const NORTH_PASS_PIERS=Object.freeze([-1,1].map(s=>Object.freeze({x:15.8,z:NORTH_VOLCANO_PASS.z+s*2.35})));
export function northVolcanoReserve(x,z,pad=0){
 if(x>12.4-pad&&x<28+pad&&Math.abs(z-NORTH_VOLCANO_PASS.z)<3.4+pad)return true;
 const k=NORTH_VOLCANO_ROAD.knots;
 for(let i=1;i<k.length;i++){
  const [ax,az]=k[i-1],[bx,bz]=k[i],dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  if(Math.hypot(x-ax-dx*t,z-az-dz*t)<NORTH_VOLCANO_ROAD.width/2+pad+.6)return true;
 }
 return false;
}
export function northPassBlocked(x,z,r=.28){
 return NORTH_PASS_PIERS.some(p=>Math.abs(x-p.x)<.62+r&&Math.abs(z-p.z)<.56+r);
}
