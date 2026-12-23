import {valleyElapsed} from '../world/ValleyClock.js';
import {bondedHome} from '../world/RangerBond.js';
import {TEMPERAMENTS,TERRITORIES,LAIRS,isAdventure} from '../data/territories.js';
import {miniBossType,milestoneForLevel} from '../data/levelMilestones.js';
import {distanceSquared,normalize} from '../core/math.js';
import {fortressClearance,crossesFortress,excludeEnemyFromFortresses} from '../world/FortressBounds.js';
import {crossesVolcano,volcanicDistance,VOLCANO,keepEnemyOffVolcano} from '../world/Volcano.js';
import {moveAtValleySurface} from '../world/Valley.js';
import {moveAtExplorationWall} from '../world/Exploration.js';
import {ORC_UNIT,ORC_VILLAGE,moveAtOrcVillage} from '../world/OrcVillage.js';
import {createWildlifeLife,setWildlifeActivity,wildlifeGoal,wildlifeNeeds} from '../world/WildlifeLife.js';

const SIGHT_LOAD=2500; // load landmarks before their occupants get within aggro range
const orcBounds=ORC_VILLAGE.bounds;
const inOrcVillage=({x,y},pad=0)=>x>orcBounds.left*ORC_UNIT-pad&&x<orcBounds.right*ORC_UNIT+pad&&
  y>orcBounds.top*ORC_UNIT-pad&&y<orcBounds.bottom*ORC_UNIT+pad;

export function populateTerritories(g,spawn){
  g.defeatedTerritories??=new Set();
  g.territoryRespawns??=new Map();
  const companionHome=bondedHome(g);
  const populated=new Set(g.enemies.map(e=>e.territory?.id));
  function visit(home,type,options={}){
    if(home.id===companionHome||populated.has(home.id)||g.defeatedTerritories.has(home.id)||
      distanceSquared(g.player,home)>SIGHT_LOAD**2||home.faction!=='orc'&&inOrcVillage(home))return;
    const respawn=g.territoryRespawns.get(home.id);
    if(respawn!==undefined&&((g.worldTime??0)<respawn||distanceSquared(g.player,home)<1100**2))return;
    // Expanding a wall must not spawn a creature inside the base or leave its
    // anchor inside. Keep it absent if terrain/fortresses now cover the point.
    const e=spawn(g,type,{
      ...options,position:home,
      admit:e=>distanceSquared(e,home)<.01&&!crossesFortress(g,home,home,fortressClearance(e)+.5)&&
        volcanicDistance(home.x/50,home.y/50)>VOLCANO.foot&&
        // If tiny motions are impossible the point may be in a pit/solid.
        clearStep(home,{x:home.x+1,y:home.y},e.radius)
    });
    if(!e)return;
    g.territoryRespawns.delete(home.id);
    const spec=options.milestoneLevel?
      {aggressive:true,notice:e.boss?300:260,leash:e.boss?570:480}:
      home.faction==='orc'?{aggressive:true,notice:185,leash:295}:TEMPERAMENTS[type];
    if(home.faction==='orc')e.name='Sentinela orc';
    e.territory={...home,...spec,state:'idle',quiet:0};
  }
  for(const home of TERRITORIES)visit(home,home.type);
  for(const lair of LAIRS){
    // A site has one boss at a time. The next level variant becomes available
    // only after its predecessor's defeat and after leaving the arena.
    for(let level=lair.first;level<=Math.min(g.player.level,lair.first+100);level+=10){
      const id=lair.id+':'+level;
      if(g.defeatedTerritories.has(id))continue;
      if(level===lair.first||distanceSquared(g.player,lair)>720**2){
        const m=milestoneForLevel(level);
        visit({...lair,id},m.kind==='boss'?'colossus':miniBossType(level),{
          miniBoss:m.kind==='mini',mainBoss:m.kind==='boss',milestoneLevel:level,bountyGold:m.bonusGold
        });
      }
      break;
    }
  }
}

function walkStep(from,to,radius){
  const surface=moveAtValleySurface(from,to,radius);
  const site=moveAtExplorationWall(from,surface,radius);
  return moveAtOrcVillage(from,site,radius);
}
function clearStep(from,to,radius){
  const q=walkStep(from,to,radius);
  return distanceSquared(q,to)<.0025;
}
function openPath(g,e,from,to){
  return (e.territory?.faction==='orc'||!inOrcVillage(to,e.radius))&&
    !crossesFortress(g,from,to,fortressClearance(e)+1)&&!crossesVolcano(g,from,to)&&clearStep(from,to,e.radius);
}
function aim(e,x,y,dt,pace){
  const dx=x-e.x,dy=y-e.y,dir=normalize(dx,dy);
  const s=Math.min(e.speed*pace,Math.hypot(dx,dy)/(dt||1));
  e.vx=dir.x*s;e.vy=dir.y*s;
}
export function updateTerritoryIntent(g,e,dt,protectedPlayer){
  const home=e.territory,p=g.player;
  if(!home){e.vx=0;e.vy=0;return false;}
  const now=valleyElapsed(g.town?.economy,g.worldTime),reachable=(from,to)=>openPath(g,e,from,to);
  const life=home.life??=createWildlifeLife(home,e.type,now,reachable);
  wildlifeNeeds(life,dt);
  home.quiet=Math.max(0,home.quiet-dt);
  if(home.state==='chase'){
    if(protectedPlayer||distanceSquared(home,p)>home.leash**2||
      distanceSquared(home,e)>home.leash**2||distanceSquared(e,p)>(home.notice+170)**2||
      !openPath(g,e,e,p)||!openPath(g,e,home,p)){
      home.state='return';home.quiet=1.5;
    }
  }else if(home.state==='idle'&&home.aggressive&&!home.quiet&&!protectedPlayer&&
    distanceSquared(e,p)<=home.notice**2&&distanceSquared(home,p)<=home.leash**2&&
    openPath(g,e,e,p)&&openPath(g,e,home,p)){
    home.state='chase';
  }
  if(home.state==='chase'){setWildlifeActivity(life,'alert');return true;}
  if(home.state==='return'){
    setWildlifeActivity(life,'seekDen');
    if(distanceSquared(home,e)<4){
      home.state='idle';
      e.vx=0;e.vy=0;
    }else aim(e,home.x,home.y,dt,.72);
  }else{
    const {point,pace}=wildlifeGoal(life,e,home,now,dt,reachable);
    aim(e,point.x,point.y,dt,pace);
  }
  return false;
}

export function moveTerritorialEnemy(g,e,dt){
  const home=e.territory;
  if(!home||e.vx===0&&e.vy===0)return;
  const from={x:e.x,y:e.y};
  const want={x:e.x+e.vx*dt,y:e.y+e.vy*dt};
  // Sweep the same physical boundaries as the player, including holes and
  // riverbanks. A rush may hit the edge but may never bypass its leash.
  const pos=walkStep(from,want,e.radius);
  if(distanceSquared(home,pos)>(home.leash??home.life?.limit??80)**2||crossesVolcano(g,from,pos)||
    (home.state!=='return'&&!openPath(g,e,home,pos))){
    e.vx=0;e.vy=0;return;
  }
  Object.assign(e,pos);
  excludeEnemyFromFortresses(g,e,from);keepEnemyOffVolcano(g,e);
  if(distanceSquared(from,e)<.0001){e.vx=0;e.vy=0;}
}
export const isEngaged=e=>e.territory?.state==='chase';
export const canAutoTarget=(g,e)=>!isAdventure(g)||isEngaged(e);
export function recordTerritoryDefeat(g,e){
  if(!e.territory)return;
  if(e.boss||e.miniBoss){
    g.defeatedTerritories??=new Set();g.defeatedTerritories.add(e.territory.id);
  }else{
    g.territoryRespawns??=new Map();
    g.territoryRespawns.set(e.territory.id,(g.worldTime??0)+120);
  }
}
