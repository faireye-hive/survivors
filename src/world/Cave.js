// Cave geography in metres; actors and interaction anchors use 50 units/m.
export const CAVE_ID='cave',ABANDONED_ID='abandoned-house';
export const CAVE_NAMES=Object.freeze({[CAVE_ID]:'Gruta do Lago Silencioso',[ABANDONED_ID]:'Casa Abandonada'});
export const CAVE_METRE=50,LAKE_Z=-5,CAVE_Z=-5,WATER_LEVEL=-.37;
export const CAVE_BOUNDS=Object.freeze({left:-29,right:29,top:-32,bottom:35});
export const CAVE_LINKS=Object.freeze({
  sewer:Object.freeze({x:0,y:1650,range:98}),
  house:Object.freeze({x:0,y:-300,range:78})
});
export const CAVE_START=Object.freeze({x:0,y:1575});
export const BRIDGE=Object.freeze({half:1.22,from:-3.1,to:11.5,height:.34});
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function outerRadius(a){
  return 1+.057*Math.sin(a*3+.63)+.045*Math.cos(a*5+.84)+.032*Math.sin(a*9);
}
const shoreRadius=a=>1+.088*Math.sin(3*a+.6)+.047*Math.cos(5*a);
const islandRadius=a=>1+.14*Math.sin(3*a)+.084*Math.cos(5*a+.8);
export function caveBoundary(a){
  const r=outerRadius(a);return [26.4*r*Math.cos(a),CAVE_Z+24.2*r*Math.sin(a)];
}
export function waterBoundary(a){
  const r=shoreRadius(a);return [17.5*r*Math.cos(a),LAKE_Z+13.1*r*Math.sin(a)];
}
export function approachX(z){
  return .85*Math.sin((z-17)*.38)*smooth((32-z)/6);
}
export function approachWidth(z){
  return 1.65+.32*Math.sin(z*.77+.2)+.42*(1-smooth((z-18)/3));
}
function polar(x,y,w,h,radius){
  const a=x/w,b=y/h;
  return Math.hypot(a,b)/radius(Math.atan2(b,a));
}
export const chamberRatio=(x,z)=>polar(x,z-CAVE_Z,26.4,24.2,outerRadius);
export const lakeRatio=(x,z)=>polar(x,z-LAKE_Z,17.5,13.1,shoreRadius);
export const islandRatio=(x,z)=>polar(x,z-LAKE_Z,4.35,4.05,islandRadius);
function onBridge(x,z){
  return Math.abs(x)<=BRIDGE.half&&z>=BRIDGE.from&&z<=BRIDGE.to;
}
export function caveContains(x,z,margin=0){
  return chamberRatio(x,z)<=1+margin || (z>=15&&z<=34.25&&Math.abs(x-approachX(z))<=approachWidth(z)+margin*8);
}
export function caveBed(x,z){
  const lake=lakeRatio(x,z),island=islandRatio(x,z);
  const skirt=smooth((lake-.78)/.24),core=1-smooth((island-.69)/.34);
  const n=.12*Math.sin(x*.56+z*.31)+.072*Math.cos(x*1.18-z*.61)+.044*Math.sin(z*2.1);
  return -1.04+1.12*skirt+1.36*core+n*(.22+.78*skirt);
}
export const caveGround=(x,z)=>onBridge(x,z)?BRIDGE.height:Math.max(-.12,caveBed(x,z));
export function caveWalkable(x,y,radius=0){
  for(const a of [-radius,radius])for(const b of [-radius,radius]){
    const mx=(x+a)/CAVE_METRE,mz=(y+b)/CAVE_METRE;
    if(!caveContains(mx,mz))return false;
    if(!onBridge(mx,mz)&&lakeRatio(mx,mz)<1.007&&islandRatio(mx,mz)>.88)return false;
  }
  return true;
}
export function moveInCave(p,dx,dy,radius){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/10));
  let {x,y}=p;
  for(let i=0;i<n;i++){
    if(caveWalkable(x+dx/n,y,radius))x+=dx/n;
    if(caveWalkable(x,y+dy/n,radius))y+=dy/n;
  }
  return {x,y};
}
export function nearCaveLink(actor){
  for(const [id,point] of Object.entries(CAVE_LINKS)){
    if(Math.hypot(actor.x-point.x,actor.y-point.y)<=point.range)return id;
  }
  return null;
}
