// Authoritative plan in metres (+z south). The western quarter is a physical
// extension. It does not enlarge the rectangular core or move any old gate.
const U=50,freeze=Object.freeze,rows=a=>freeze(a.map(freeze));
export const POTTERY=freeze({left:-33.5,right:-21.5,top:-21,bottom:-9,crossingZ:-15.45,crossingHalf:1.65});
export const POTTERY_HOUSE=freeze({x:-30.65,z:-18.72,w:3.86,d:2.63,h:2.27});
export const POTTER_HOME_ID='casa-oleiro';
export const POTTER_HOME_DOOR=freeze({id:POTTER_HOME_ID,name:'Casa do Oleiro',x:POTTERY_HOUSE.x*U,y:(POTTERY_HOUSE.z+POTTERY_HOUSE.d/2+.34)*U,range:65});
export const POTTER_STUDIO_SOLIDS=rows([{left:-3.41,right:-2.59,top:.81,bottom:1.59},{left:-4.18,right:-3.32,top:1.95,bottom:2.63}]);
export const POTTERY_KILN=freeze({x:-25.91,z:-18.48,r:1.07});
export const POTTERY_STALL=freeze({x:-30.55,z:-11.12,w:3.40,d:1.70});
export const POTTERY_GARDENS=rows([{x:-22.98,z:-19.35,w:1.56,d:.87},{x:-24.37,z:-10.44,w:1.56,d:.87}]);
export const POTTERY_TREES=rows([{x:-32.24,z:-13.06},{x:-23.18,z:-17.13}]);
// Spans along x, north/south edge of the continuous paving. Narrow cobbled
// lane between the original homes; opens to a genuine low plaza outside the old wall.
export const POTTERY_ROAD=rows([
 [-32.46,-16.44,-14.26],[-31.30,-17.03,-12.35],[-28.65,-17.30,-12.25],
 [-26.6,-17.06,-12.88],[-25.1,-16.73,-13.42],[-23.2,-16.62,-14.05],
 [-21.5,-16.43,-14.45],[-19.8,-16.55,-14.52],[-17.5,-16.48,-14.48],
 [-15.35,-16.68,-14.42],[-14.42,-16.50,-14.46]
]);
export function potteryRoadDistance(x,z){
 if(x<POTTERY_ROAD[0][0]||x>POTTERY_ROAD.at(-1)[0]||z< -18||z> -12)return Infinity;
 let i=1;while(i<POTTERY_ROAD.length-1&&x>POTTERY_ROAD[i][0])i++;
 const [a,n,s]=POTTERY_ROAD[i-1],[b,nn,ss]=POTTERY_ROAD[i],t=(x-a)/(b-a);
 return Math.max(n+(nn-n)*t-z,z-(s+(ss-s)*t),POTTERY_ROAD[0][0]-x,x-POTTERY_ROAD.at(-1)[0]);
}
const rect=(x,z,w,d)=>freeze({left:(x-w/2)*U,right:(x+w/2)*U,top:(z-d/2)*U,bottom:(z+d/2)*U});
export const POTTERY_SOLIDS=freeze([
 rect(POTTERY_HOUSE.x,POTTERY_HOUSE.z,POTTERY_HOUSE.w+.12,POTTERY_HOUSE.d+.12),
 rect(POTTERY_KILN.x,POTTERY_KILN.z,2.06,1.95),rect(POTTERY_STALL.x,POTTERY_STALL.z,3.10,1.06),
 ...POTTERY_GARDENS.map(p=>rect(p.x,p.z,p.w,p.d)),...POTTERY_TREES.map(p=>rect(p.x,p.z,.25,.25))
]);
export const potteryReserved=(x,z,pad=0)=>x>=POTTERY.left-pad&&x<=POTTERY.right+pad&&z>=POTTERY.top-pad&&z<=POTTERY.bottom+pad;
export function potteryOuterRun(ax,az,bx,bz){
 return ax===POTTERY.left&&bx===POTTERY.left || ((az===POTTERY.top&&bz===az)||(az===POTTERY.bottom&&bz===az))&&Math.min(ax,bx)===POTTERY.left;
}
const station=(kind,x,z,range)=>freeze({kind,x:x*U,y:z*U,range:range*U});
export const POTTERY_COUNTER=station('pottery-water',POTTERY_STALL.x,POTTERY_STALL.z-.89,1.08);
export const POTTERY_PLAQUE=station('pottery-lore',POTTERY_KILN.x,POTTERY_KILN.z+1.06,1.05);
