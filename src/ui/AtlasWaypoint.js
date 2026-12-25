import {atlasDirection} from './AtlasCompass.js';
import {mapActor,mapYaw} from './MapProjection.js';

// A personal map pin is a bearing, not a route, interaction, or teleport.
// Local room coordinates must never be reused in another area.
export const WAYPOINT_ARRIVAL_METRES=1.4;
export function waypointScope(game){
  return game.interior?.id??'surface:'+String(game.campaign?.region??0);
}
export function waypointAtPixel(game,layout,x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!layout?.map||!layout?.view?.bounds)return null;
  const {map,view}=layout,p=map.worldPoint(x,y),b=view.bounds;
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<b.left||p.x>b.right||p.y<b.top||p.y>b.bottom)return null;
  return {scope:waypointScope(game),x:p.x,y:p.y};
}
export function waypointHere(game){
  const p=mapActor(game);
  return {scope:waypointScope(game),x:p.x,y:p.y};
}
export function waypointStatus(game,pin){
  if(!pin||pin.scope!==waypointScope(game))return null;
  const p=mapActor(game),dx=pin.x-p.x,dy=pin.y-p.y,metres=Math.hypot(dx,dy)/50;
  const yaw=Math.atan2(dx,-dy);
  return {metres,arrived:metres<=WAYPOINT_ARRIVAL_METRES,direction:atlasDirection(yaw),relativeYaw:yaw-mapYaw(game,p)};
}
