import {SANCTUARY_PORTAL} from '../world/FrontierPortal.js';
import {ORC_VILLAGE} from '../world/OrcVillage.js';
import {FIRST} from '../core/CameraView.js';
import {nearVillageFrontier,villageFootprint} from '../world/Village.js';
import {FARM_PADDOCK} from '../world/Farmland.js';
import {VOLCANO} from '../world/Volcano.js';
import {MINIMAP_RADIUS} from './HudData.js';
const UNIT=50;
const rect=(left,top,right,bottom)=>({left,top,right,bottom});
const volcanoPad=VOLCANO.mantle+4;
const VALLEY_BOUNDS=rect(
  Math.min(-88,VOLCANO.x-volcanoPad)*UNIT,Math.min(-60,VOLCANO.z-volcanoPad)*UNIT,
  (ORC_VILLAGE.bounds.right+5)*UNIT,61*UNIT);
const contains=(r,p,pad=0)=>p.x>=r.left-pad&&p.x<=r.right+pad&&p.y>=r.top-pad&&p.y<=r.bottom+pad;

export function mapProjection(width,height,bounds,pad=10){
  const scale=Math.min(Math.max(1,width-pad*2)/(bounds.right-bounds.left),
    Math.max(1,height-pad*2)/(bounds.bottom-bounds.top));
  const cx=(bounds.left+bounds.right)*.5,cy=(bounds.top+bounds.bottom)*.5;
  return {scale,point:(x,y)=>({x:width*.5+(x-cx)*scale,y:height*.5+(y-cy)*scale}),
    worldPoint:(x,y)=>({x:cx+(x-width*.5)/scale,y:cy+(y-height*.5)/scale}),
    viewport:rect(cx-width/(scale*2),cy-height/(scale*2),cx+width/(scale*2),cy+height/(scale*2))};
}
export const mapActor=game=>game.interior?.actor??game.player;
export function mapYaw(game,actor=mapActor(game)){
  return game.viewMode===FIRST?(game.gaze?.yaw??0):(actor.facing??-Math.PI/2)+Math.PI/2;
}
export function surfaceMapView(game,expanded){
  const p=game.player;
  const station=game.villageActive&&(game.campaign?.region??0)===0?SANCTUARY_PORTAL:null;
  if(expanded&&game.villageActive&&(nearVillageFrontier(game,p)||(station&&Math.hypot(p.x-station.x,p.y-station.y)<station.range+50))){
    const f=villageFootprint(game),b=FARM_PADDOCK;
    const bounds=rect(Math.min(f.left,b.left)-175,Math.min(f.top,b.top)-175,
      Math.max(f.right,b.right,station?.x??f.right)+175,Math.max(f.bottom,b.bottom)+175);
    return {bounds,name:'SANTUÁRIO E FAZENDA',mode:'village',pad:9};
  }
  if(expanded&&game.villageActive&&contains(VALLEY_BOUNDS,p)){
    return {bounds:VALLEY_BOUNDS,name:'VALE DAS RUÍNAS',mode:'valley',pad:9};
  }
  const r=expanded?MINIMAP_RADIUS*2.2:MINIMAP_RADIUS;
  return {bounds:rect(p.x-r,p.y-r,p.x+r,p.y+r),name:expanded?'REGIÃO':'ARREDORES',mode:'local',pad:0};
}
