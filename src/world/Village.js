import {POTTERY} from './PotteryQuarter.js';
import {PORTAL_PIERS} from './FrontierPortal.js';
import {SQUARE_BOUNDS,MARKET_COUNTER} from './MarketSquare.js';
import {slide} from './SlideBounds.js';
import {FARM_FIELDS,FARM_ENTRY,FARM_PADDOCK,inFarmland} from './Farmland.js';
// Gameplay coordinates, not render units. Used by scenery, player and enemies.
export const VILLAGE_BASE=Object.freeze({left:-1075,right:550,top:-1200,bottom:350});
export const VILLAGE_PLOTS=Object.freeze({
  ...Object.fromEntries(FARM_FIELDS.map(field=>[field.id,field])),
  'plot-5':{x:705,y:180,width:4.2,depth:2.8},
  'plot-6':{x:245,y:-1298,width:3.7,depth:2.1}
});
export const VILLAGE_SITES=Object.freeze({
  house:{x:367,y:241},tower:{x:466,y:-237},lumber:{x:435,y:137},
  quarry:{x:-420,y:-48},wall:{x:472,y:270}
});
export const VILLAGE_MARKET=MARKET_COUNTER;
export const VILLAGE_WORKSHOP=Object.freeze({x:-305,y:-205});
export const SOUTH_GATE=Object.freeze({at:75,half:56});
export const NORTH_GATE=Object.freeze({at:-500,half:73});
const EAST_DISTRICT_TOP=-425;
export const EAST_GATE=Object.freeze({at:0,half:59});
export const ownsPlot=(game,id)=>game.farm?.plots?.some(p=>p.id===id&&!p.locked)
  || (Array.isArray(game.campaign?.farm?.unlocked)&&game.campaign.farm.unlocked.includes(id));
const layouts=new Map();
export function villageLayout(game){
  const east=Boolean(ownsPlot(game,'plot-5')),north=Boolean(ownsPlot(game,'plot-6')),key=+east+2*+north;
  if(layouts.has(key))return layouts.get(key);
  const {left,bottom,top}=VILLAGE_BASE,coreRight=VILLAGE_BASE.right,
    annexTop=top-220,right=coreRight+(east?335:0),al=120,ar=380;
  const south=SOUTH_GATE,n=NORTH_GATE,e=EAST_GATE;
  const clay={left:POTTERY.left*50,top:POTTERY.top*50,bottom:POTTERY.bottom*50,
    mouth:POTTERY.crossingZ*50,half:POTTERY.crossingHalf*50};
  const outline=[[left,top],...(north?[[al,top],[al,annexTop],[ar,annexTop],[ar,top]]:[]),
    [coreRight,top],...(east?[[coreRight,EAST_DISTRICT_TOP],[right,EAST_DISTRICT_TOP]]:[]),
    [right,bottom],[left,bottom],[left,clay.bottom],[clay.left,clay.bottom],[clay.left,clay.top],[left,clay.top]];
  const runs=[
    [left,top,n.at-n.half,top],[n.at+n.half,top,north?al:coreRight,top],
    ...(north?[[al,top,al,annexTop],[al,annexTop,ar,annexTop],[ar,annexTop,ar,top],[ar,top,coreRight,top]]:[]),
    [left,top,left,clay.mouth-clay.half],[left,clay.mouth+clay.half,left,bottom],
    [left,clay.top,clay.left,clay.top],[clay.left,clay.top,clay.left,clay.bottom],[clay.left,clay.bottom,left,clay.bottom],
    [left,bottom,south.at-south.half,bottom],[south.at+south.half,bottom,right,bottom],
    [right,e.at+e.half,right,bottom],
    ...(east?[[coreRight,top,coreRight,EAST_DISTRICT_TOP],[coreRight,EAST_DISTRICT_TOP,right,EAST_DISTRICT_TOP],
      [right,EAST_DISTRICT_TOP,right,e.at-e.half]]:[[right,top,right,e.at-e.half]])
  ];
  const gates=[
    {x:south.at,y:bottom,half:south.half,turn:0},{x:right,y:e.at,half:e.half,turn:Math.PI/2},
    {x:n.at,y:top,half:n.half,turn:Math.PI}
  ];
  const areas=[{left,right:coreRight,top,bottom},
    {left:clay.left,right:left+1,top:clay.top,bottom:clay.bottom},
    ...(east?[{left:coreRight-1,right,top:EAST_DISTRICT_TOP,bottom}]:[]),
    ...(north?[{left:al,right:ar,top:annexTop,bottom:top+1}]:[])];
  const layout=Object.freeze({bounds:Object.freeze({left:clay.left,right,top:north?annexTop:top,bottom}),areas:Object.freeze(areas.map(Object.freeze)),
    outline:Object.freeze(outline.map(Object.freeze)),runs:Object.freeze(runs.map(Object.freeze)),gates:Object.freeze(gates.map(Object.freeze))});
  layouts.set(key,layout);return layout;
}
export const villageFootprint=game=>villageLayout(game).bounds;
const contains=(b,p,m=0)=>p.x>b.left-m&&p.x<b.right+m&&p.y>b.top-m&&p.y<b.bottom+m;
export function inVillage(game,p){
  return Boolean(game.villageActive)&&villageLayout(game).areas.some(b=>contains(b,p));
}
export function nearVillageFrontier(game,p,margin=165){
  if(!game.villageActive)return false;
  return inFarmland(p.x,p.y,margin)||villageLayout(game).areas.some(b=>contains(b,p,margin));
}
const squareAndPortal=Object.freeze([...SQUARE_BOUNDS,...PORTAL_PIERS]);
const hit=(a,b,edge)=>(a<edge&&b>=edge)||(a>edge&&b<=edge);
// Each wall is solid for the hero except the marked openings. Per-axis checks
// allow sliding against a wall instead of snagging on diagonal input.
export function moveAtVillageWall(game,p,x,y){
  if(!game.villageActive)return {x,y};
  const {runs}=villageLayout(game);
  for(const [a,b,c,d] of runs)
    if(a===c&&p.y>=Math.min(b,d)&&p.y<=Math.max(b,d)&&hit(p.x,x,a))x=p.x;
  for(const [a,b,c,d] of runs)
    if(b===d&&x>=Math.min(a,c)&&x<=Math.max(a,c)&&hit(p.y,y,b))y=p.y;
  const f=FARM_PADDOCK;
  if(p.y>VILLAGE_BASE.bottom&&p.y<f.bottom&&(hit(p.x,x,f.left)||hit(p.x,x,f.right)))x=p.x;
  if(x>f.left&&x<f.right&&hit(p.y,y,f.bottom)&&Math.abs(x-FARM_ENTRY.x)>FARM_ENTRY.half)y=p.y;
  return slide(p,x,y,(game.campaign?.region??0)===0?squareAndPortal:SQUARE_BOUNDS,p.radius??0);
}
