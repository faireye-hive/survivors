// Residential garden plots in the Novo Santuário, in metres. The fence
// segments are shared by the renderer, the player and NPC route collision.
// Gates are permanent, physically open gaps, never invisible barriers.
// The selected six private properties have their own continuous boundaries.
// Front and side gates are sized for both the player and the integer NPC grid;
// the public workshops, guild, streets and plaza remain open.
const design=Object.freeze([
 {lot:'casa-02',name:'Jardim das Malvas',x:-20,front:24.12,back:37.68,left:-26.5,right:-11.9,gardenX:-13.4,gate:2.4,style:'picket',palette:'mauve'},
 {lot:'casa-03',name:'Jardim da Macieira',x:20,front:24.12,back:37.68,left:11.9,right:26.5,gardenX:13.4,gate:2.4,style:'rail',palette:'gold'},
 {lot:'casa-14',name:'Jardim do Alecrim',x:-20,front:-24.12,back:-37.68,left:-26.5,right:-11.9,gardenX:-13.4,gate:2.4,style:'stone',palette:'herb'},
 {lot:'casa-15',name:'Jardim da Escola',x:20,front:-24.12,back:-37.68,left:11.9,right:26.5,gardenX:13.4,gate:2.4,style:'picket',palette:'rose'},
 {lot:'casa-08',name:'Pátio das Rosas',x:36,front:3.80,back:18.82,left:29.55,right:42.45,gate:3.10,style:'picket',palette:'rose',court:true},
 {lot:'casa-12',name:'Horto da Botica',x:36,front:-3.80,back:-18.82,left:29.55,right:42.45,gate:3.10,style:'stone',palette:'herb',court:true}
].map(Object.freeze));
function makeYard(d){
 const {x,front,back,left,right,gardenX,gate,style,court}=d,s=Math.sign(back-front),
  low=Math.min(front,back),high=Math.max(front,back),half=.205,
  gates=[{x,z:front,width:gate,role:'main'}];
 if(gardenX!==undefined)gates.push({x:gardenX,z:front,width:1.96,role:'garden'});
 gates.sort((a,b)=>a.x-b.x);
 const segments=[];let cursor=left;
 for(const g of gates){segments.push([cursor,front,g.x-g.width/2,front]);cursor=g.x+g.width/2;}
 segments.push([cursor,front,right,front],[left,front,left,back],[right,front,right,back],[left,back,right,back]);
 const fences=segments.map(([ax,az,bx,bz],n)=>Object.freeze({ax,az,bx,bz,half,style,index:n}));
 const beds=court?[-1,1].map(side=>Object.freeze({x:x+side*3.11,z:front+s*1.15,w:2.36,d:1.24})):
  [Object.freeze({x:gardenX-Math.sign(gardenX)*.74,z:front+s*6.55,w:.56,d:10.25})];
 // Continuous paths from the gates to the porch, around the side garden and
 // towards the rear. The narrow spaces by the middle-row rear walls are
 // planted boundaries, not extra roads laid over the transverse street.
 const paving=[];
 const walk=(xx,z0,z1,w)=>{const n=Math.max(1,Math.ceil(Math.abs(z1-z0)/.54)),step=(z1-z0)/n;
  for(let i=0;i<n;i++)paving.push(Object.freeze({x:xx,z:z0+(i+.5)*step,w,d:Math.abs(step)-.025}));};
 if(court)walk(x,front+.05*s,front+2.35*s,1.30);
 else walk(x,front+.03*s,front+.30*s,1.25);
 if(!court)walk(gardenX+Math.sign(gardenX)*.23,front+.10*s,back-.58*s,1.02);
 const path=paving.slice(court?0:1);
 const openGates=gates.map(g=>Object.freeze({...g,clearWidth:g.width-2*half,open:true,
  entrance:Object.freeze({x:g.x,z:g.z-s*1.10}),inside:Object.freeze({x:g.x,z:g.z+s*.55})}));
 return Object.freeze({...d,w:right-left,left,right,low,high,s,half,fences:Object.freeze(fences),beds:Object.freeze(beds),
  paving:Object.freeze(paving),path:Object.freeze(path),gates:Object.freeze(openGates),
  entrance:openGates.find(g=>g.role==='main').entrance,inside:openGates.find(g=>g.role==='main').inside});
}
export const CITY_YARDS=Object.freeze(design.map(makeYard));
function nearYard(y,x,z,r){
 return x>=y.left-r && x<=y.right+r && z>=y.low-r && z<=y.high+r;
}
function distance2(f,x,z){
 const dx=f.bx-f.ax,dz=f.bz-f.az,
  t=Math.max(0,Math.min(1,((x-f.ax)*dx+(z-f.az)*dz)/(dx*dx+dz*dz)));
 return (x-f.ax-t*dx)**2+(z-f.az-t*dz)**2;
}
export function cityYardBlocked(x,z,r=.28){
 for(const y of CITY_YARDS){
  if(!nearYard(y,x,z,r+y.half))continue;
  for(const f of y.fences)if(distance2(f,x,z)<(r+f.half)**2)return true;
 }
 return false;
}
// Used for decoration reservation only. Do not block the soft garden beds
// or turn the permanent entrance gaps into solid objects.
export function cityYardReserve(x,z,pad=0){
 if(cityYardBlocked(x,z,pad))return true;
 for(const y of CITY_YARDS){
  if(!nearYard(y,x,z,pad))continue;
  if([...y.beds,...y.paving].some(b=>Math.abs(x-b.x)<=b.w/2+pad&&Math.abs(z-b.z)<=b.d/2+pad))return true;
 }
 return false;
}
