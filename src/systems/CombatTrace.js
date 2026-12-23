// All points in this module use the horizontal simulation plane (game units).
// Sprite height belongs to the 2D renderer, never to collision coordinates.
import { ORC_OBSTACLES, ORC_UNIT, ORC_VILLAGE } from '../world/OrcVillage.js';
import { crossesFortress } from '../world/FortressBounds.js';
import { crossesVolcano } from '../world/Volcano.js';
import { isAdventure } from '../data/territories.js';

export function impactFraction(from, to, target, radius) {
  const dx=to.x-from.x, dy=to.y-from.y, ox=from.x-target.x, oy=from.y-target.y;
  const c=ox*ox+oy*oy-radius*radius;
  if(c<=0)return 0;
  const a=dx*dx+dy*dy, b=ox*dx+oy*dy, disc=b*b-a*c;
  if(a===0||b>=0||disc<0)return Infinity;
  const t=(-b-Math.sqrt(disc))/a;
  return t>=0&&t<=1?t:Infinity;
}
const rect=b=>({left:b.left*ORC_UNIT,right:b.right*ORC_UNIT,top:b.top*ORC_UNIT,bottom:b.bottom*ORC_UNIT});
const district=rect(ORC_VILLAGE.bounds), orcSolids=ORC_OBSTACLES.map(rect);
function crossesBox(a,b,o,r){
  let near=0,far=1;
  for(const [value,delta,lo,hi] of [[a.x,b.x-a.x,o.left-r,o.right+r],[a.y,b.y-a.y,o.top-r,o.bottom+r]]){
    if(delta===0){if(value<lo||value>hi)return false;continue;}
    const t0=(lo-value)/delta,t1=(hi-value)/delta;
    near=Math.max(near,Math.min(t0,t1));far=Math.min(far,Math.max(t0,t1));
    if(near>far)return false;
  }
  return true;
}
export function blockedShot(game,a,b,r=0){
  return crossesFortress(game,a,b,r)||crossesVolcano(game,a,b)||
    (isAdventure(game)&&crossesBox(a,b,district,r+10)&&orcSolids.some(o=>crossesBox(a,b,o,r)));
}
export const atFraction=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
