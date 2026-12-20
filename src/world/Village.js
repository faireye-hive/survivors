import {FARM_FIELDS,FARM_ENTRY,FARM_PADDOCK,inFarmland} from './Farmland.js';
// Gameplay coordinates, not render units. Used by scenery, player and enemies.
export const VILLAGE_BASE=Object.freeze({left:-1075,right:550,top:-425,bottom:350});
export const VILLAGE_PLOTS=Object.freeze({
  ...Object.fromEntries(FARM_FIELDS.map(field=>[field.id,field])),
  'plot-5':{x:705,y:180,width:4.2,depth:2.8},
  'plot-6':{x:350,y:-468,width:3.7,depth:2.1}
});
export const VILLAGE_SITES=Object.freeze({
  house:{x:367,y:241},tower:{x:466,y:-237},lumber:{x:435,y:137},
  quarry:{x:-420,y:-48},wall:{x:472,y:270}
});
export const VILLAGE_MARKET=Object.freeze({x:150,y:-52});
export const VILLAGE_WORKSHOP=Object.freeze({x:-305,y:-205});
export const SOUTH_GATE=Object.freeze({at:75,half:56});
export const EAST_GATE=Object.freeze({at:0,half:59});
export const ownsPlot=(game,id)=>game.farm?.plots?.some(p=>p.id===id&&!p.locked)
  || (Array.isArray(game.campaign?.farm?.unlocked)&&game.campaign.farm.unlocked.includes(id));
export function villageFootprint(game){
  return {left:VILLAGE_BASE.left,right:VILLAGE_BASE.right+(ownsPlot(game,'plot-5')?335:0),
    top:VILLAGE_BASE.top-(ownsPlot(game,'plot-6')?220:0),bottom:VILLAGE_BASE.bottom};
}
export function inVillage(game,p){
  if(!game.villageActive)return false;
  const b=villageFootprint(game);
  return p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.bottom;
}
export function nearVillageFrontier(game,p,margin=165){
  if(!game.villageActive)return false;
  const b=villageFootprint(game);
  if(inFarmland(p.x,p.y,margin))return true;
  return p.x>b.left-margin&&p.x<b.right+margin&&p.y>b.top-margin&&p.y<b.bottom+margin;
}
export const villageGateX=game=>villageFootprint(game).right+185;
const hit=(a,b,edge)=>(a<edge&&b>=edge)||(a>edge&&b<=edge);
// Each wall is solid for the hero except the marked openings. Per-axis checks
// allow sliding against a wall instead of snagging on diagonal input.
export function moveAtVillageWall(game,p,x,y){
  if(!game.villageActive)return {x,y};
  const {left,right,top,bottom}=villageFootprint(game);
  if(p.y>top&&p.y<bottom){
    if(hit(p.x,x,left)||(hit(p.x,x,right)&&Math.abs(p.y-EAST_GATE.at)>EAST_GATE.half))x=p.x;
  }
  if(x>left&&x<right){
    if(hit(p.y,y,top)||(hit(p.y,y,bottom)&&Math.abs(x-SOUTH_GATE.at)>SOUTH_GATE.half))y=p.y;
  }
  const f=FARM_PADDOCK;
  if(p.y>VILLAGE_BASE.bottom&&p.y<f.bottom&&(hit(p.x,x,f.left)||hit(p.x,x,f.right)))x=p.x;
  if(x>f.left&&x<f.right&&hit(p.y,y,f.bottom)&&Math.abs(x-FARM_ENTRY.x)>FARM_ENTRY.half)y=p.y;
  return {x,y};
}
