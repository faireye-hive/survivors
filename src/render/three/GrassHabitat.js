import {orcVillageDetailReserved} from '../../world/OrcVillage.js';
import {daoReserve} from '../../world/DaoRuins.js';
import {meteorDistance,METEOR} from '../../world/Meteor.js';
import {EXPLORATION_SITES} from '../../world/Exploration.js';
import {smoothNoise} from '../../core/math.js';
import {FARM_PADDOCK} from '../../world/Farmland.js';
import {TRAIL_SHAPES,trailRatio} from '../../world/ValleyTrails.js';
import {VALLEY_SITES} from '../../world/Valley.js';
import {RIVER,riverX,riverNear,riverBankOuter,inValleyWater,riverTaper} from '../../world/ValleyRiver.js';
import {VOLCANO,volcanicDistance} from '../../world/Volcano.js';
import {distanceToPathEdge} from './ValleyPaths.js';
import {VILLAGE_BASE} from '../../world/Village.js';

export const RELVA=0,TUFOS=1,CAPIM=2;
const clamp=x=>Math.max(0,Math.min(1,x));
export function valleyGreen(x,z){
  if(x< -50||x>62||z< -37||z>55)return 0;
  return clamp(Math.min((x+50)/8,(62-x)/9,(z+37)/8,(55-z)/8));
}
export function grassHabitat(x,z,biome,village){
  if(!village)return {type:TUFOS,greenness:0,edge:Infinity};
  if(orcVillageDetailReserved(x,z,.14))return null;
  if(volcanicDistance(x,z)<VOLCANO.mantle+.65)return null;
  const edge=distanceToPathEdge(x,z);
  if(edge<.19||daoReserve(x,z,-.32)||meteorDistance(x,z)<METEOR.outer+.32||EXPLORATION_SITES.some(s=>Math.hypot(x-s.mx,z-s.mz)<1.65))return null;
  if(TRAIL_SHAPES.some(p=>trailRatio(p,x,z,.47)<1))return null;
  if(Object.values(VALLEY_SITES).some(site=>Math.hypot(x-site.x/50,z-site.y/50)<(site.id==='estelas'?4.25:5.9)))return null;
  const F=FARM_PADDOCK;
  if(x>F.left/50-.22&&x<F.right/50+.22&&z>F.top/50-.20&&z<F.bottom/50+.15){
    // Keep portão/plantação and its fence clear; only the outer verge grows.
    if(x>F.left/50+.76&&x<F.right/50-.76)return null;
  }
  const lawn=x>VILLAGE_BASE.left/50-.25&&x<17.85&&z>VILLAGE_BASE.top/50-.16&&z<7.15;
  if(riverNear(x,z,1.8)&&riverTaper(z)>.25){
    const dx=x-riverX(z),lip=riverBankOuter(z,Math.sign(dx));
    const crossing=Math.min(Math.abs(z-RIVER.bridgeZ),Math.abs(z-RIVER.fordZ));
    if(inValleyWater(x,z,.44)|| (crossing<2.28&&Math.abs(dx)<lip+.65))return null;
    const wet=clamp(1-Math.abs(Math.abs(dx)-lip+.15)/1.6);
    const patch=smoothNoise(x*.23,z*.33,1652);
    if(wet>.04&&crossing>2.45&&patch+.24*wet>.51)
      return {type:CAPIM,greenness:wet,edge};
  }
  const greenness=valleyGreen(x,z);
  return {type:lawn?RELVA:greenness>.12?TUFOS:biome==='meadow'?RELVA:TUFOS,greenness,edge};
}
