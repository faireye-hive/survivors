// Residential garden plots in the Novo Santuário, in metres. The fence
// segments are shared by the renderer, the player and NPC route collision.
// Gates are permanent, physically open gaps, never invisible barriers.
const design=Object.freeze([
 {lot:'casa-02',name:'Jardim das Malvas',x:-13.40,front:25.60,back:35.70,w:2.30,gate:1.84,style:'picket',palette:'mauve'},
 {lot:'casa-03',name:'Jardim da Macieira',x:13.40,front:25.60,back:35.70,w:2.30,gate:1.84,style:'rail',palette:'gold'},
 {lot:'casa-14',name:'Jardim do Alecrim',x:-13.40,front:-25.60,back:-35.70,w:2.30,gate:1.84,style:'stone',palette:'herb'},
 {lot:'casa-15',name:'Jardim da Escola',x:13.40,front:-25.60,back:-35.70,w:2.30,gate:1.84,style:'picket',palette:'rose'},
 {lot:'casa-08',name:'Pátio das Rosas',x:36,front:3.80,back:6.00,w:9.40,gate:3.10,style:'picket',palette:'rose',court:true},
 {lot:'casa-12',name:'Horto da Botica',x:36,front:-3.80,back:-6.00,w:9.40,gate:3.10,style:'stone',palette:'herb',court:true}
].map(Object.freeze));
function makeYard(d){
 const {x,front,back,w,gate,style,court}=d,s=Math.sign(back-front),left=x-w/2,right=x+w/2,
  low=Math.min(front,back),high=Math.max(front,back),half=style==='stone'?.205:.10,
  segments=[[left,front,x-gate/2,front],[x+gate/2,front,right,front],
            [left,front,left,back],[right,front,right,back]];
 if(!court)segments.push([left,back,right,back]);
 const fences=segments.map(([ax,az,bx,bz],n)=>Object.freeze({ax,az,bx,bz,half,style,index:n}));
 const beds=court?[-1,1].map(side=>Object.freeze({x:x+side*3.11,z:front+s*1.15,w:2.36,d:1.24})):
  [Object.freeze({x:x-Math.sign(x)*.70,z:front+s*5.42,w:.56,d:7.7})];
 // Stepping stones define the invitation into each garden, not a new obstacle.
 const pathX=court?x:x+Math.sign(x)*.25,
  path=Array.from({length:court?4:11},(_,i)=>Object.freeze({x:pathX,z:front+s*(.35+i*(court?.49:.79))}));
 const gates=Object.freeze([{x,z:front,clearWidth:gate-2*half},{x:pathX,z:back,clearWidth:w-2*half,open:!!court}].map(Object.freeze));
 return Object.freeze({...d,left,right,low,high,s,half,fences:Object.freeze(fences),beds:Object.freeze(beds),
  path:Object.freeze(path),gates,entrance:Object.freeze({x,z:front-s*1.1}),inside:Object.freeze({x:pathX,z:front+s*1.14})});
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
  if(y.beds.some(b=>Math.abs(x-b.x)<=b.w/2+pad&&Math.abs(z-b.z)<=b.d/2+pad))return true;
 }
 return false;
}
