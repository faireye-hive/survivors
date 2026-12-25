import {northVolcanoCityTarget} from '../src/world/NorthVolcano.js';
import {CITY_YARDS} from '../src/world/CityYards.js';
import {CITY_ADVENTURE_SITES} from '../src/world/CityAdventureSites.js';
import {cityAdventureTarget} from '../src/world/CityAdventureAccess.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_BOUNDS,CITY_LOTS,CITY_FIELDS,CITY_STATIONS,CITY_CONTRACT_STOPS,moveInCity,cityRoom,CITY_SEWER,CITY_STORY_WELL,CITY_ENTRY} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS} from '../src/world/CityFauna.js';
import {VALLEY_PATHS,distanceToPathEdge} from '../src/render/three/ValleyPaths.js';
import {VILLAGE_STREET_PATHS} from '../src/render/three/VillageScenery.js';
import {moveAtValleySurface,VALLEY_SITES,CAVE_SHORTCUT} from '../src/world/Valley.js';
import {moveOnVolcano,volcanoTrail,VOLCANO} from '../src/world/Volcano.js';
import {moveAtFacades,DOORS} from '../src/world/Interiors.js';
import {moveAtVillageWall} from '../src/world/Village.js';
import {moveAtExplorationWall,EXPLORATION_SITES} from '../src/world/Exploration.js';
import {moveAtOrcVillage,ORC_ANCHORS,ORC_TRAILS} from '../src/world/OrcVillage.js';
import {walkPastRoost,ROOST,roostTarget} from '../src/world/SunsetFlight.js';
import {SEWER_START,SEWER_EXITS,moveInSewer,sewerExitNear,nearSewerCave} from '../src/world/Sewer.js';
import {FERRY} from '../src/world/Archipelago.js';
import {METEOR,crossesMeteor} from '../src/world/Meteor.js';
import {CAVE_START,moveInCave,nearCaveLink} from '../src/world/Cave.js';
import {EXPLORATION_ROOMS,explorationRoomSpawn,moveInExplorationRoom,explorationExitNear} from '../src/world/ExplorationRooms.js';

const UNIT=50, R=16;
const surfaceGame={villageActive:true,farm:{plots:[]},campaign:{region:0}};
const world=(x,z)=>({x:x*UNIT,y:z*UNIT,radius:R});
// Match the full Game.step collision chain, including the later perch,
// Orc village and facade obstacles omitted by the older trail-only tests.
function walkSurface(p,n){
  const gate=moveAtVillageWall(surfaceGame,p,n.x,n.y);
  const facade=moveAtFacades(p,gate,R,false);
  const volcano=moveOnVolcano(p,facade,R);
  const terrain=moveAtValleySurface(p,volcano,R);
  const landmark=moveAtExplorationWall(p,terrain,R);
  const orcs=moveAtOrcVillage(p,landmark,R);
  return {...walkPastRoost(p,orcs,R),radius:R};
}
function follow(points){
  let p=world(...points[0]);
  for(const point of points.slice(1)){
    const a=p,target=world(...point);
    // Small chunks reproduce a real movement frame; don't jump to waypoints.
    const n=Math.max(1,Math.ceil(Math.hypot(target.x-a.x,target.y-a.y)/8));
    for(let i=1;i<=n;i++){
      const next={x:a.x+(target.x-a.x)*i/n,y:a.y+(target.y-a.y)*i/n};
      p=walkSurface(p,next);assert.ok(Math.hypot(next.x-p.x,next.y-p.y)<.12,JSON.stringify({point,next,p}));
    }
  }
  return p;
}
test('42 caminhos existentes aceitam a cadeia de colisão completa, incluindo o desvio do poleiro',()=>{
  for(const path of VALLEY_PATHS)follow(path.points);
  for(const path of VILLAGE_STREET_PATHS)follow(path.points);
  for(const path of ORC_TRAILS)follow(path.points.map(p=>[p.x,p.z]));
  assert.equal(VALLEY_PATHS.length+VILLAGE_STREET_PATHS.length+ORC_TRAILS.length,42);
  // The painted road clears the complete base and player radius.
  assert.ok(distanceToPathEdge(ROOST.x,ROOST.z)>1.48+R/UNIT);
  const near=follow([[14.2,26.7],[14.2,26.1]]);
  assert.equal(roostTarget({...surfaceGame,player:near})?.kind,'eagle-roost');
  const summit=Array.from({length:986},(_,i)=>{
    const p=volcanoTrail((15+i)/1000);return [p.x,p.z];
  });
  follow(summit);
});
function flood({start,move,step,bounds,stop=()=>false}){
  const queue=[start],key=p=>Math.round((p.x-start.x)/step)+':'+Math.round((p.y-start.y)/step),seen=new Set([key(start)]);
  for(let i=0;i<queue.length;i++){
    const p=queue[i];if(stop(p))continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const n={x:p.x+dx*step,y:p.y+dy*step};
      if(n.x<bounds[0]||n.x>bounds[1]||n.y<bounds[2]||n.y>bounds[3])continue;
      const k=key(n);if(seen.has(k))continue;
      const q=move(p,n);if(Math.hypot(q.x-n.x,q.y-n.y)>.01)continue;
      seen.add(k);queue.push(q);
    }
  }
  return queue;
}
test('Novo Santuário: 81 destinos, dez portões residenciais e Serra de Brasa ligados desde a praça',()=>{
  const a=cityRoom({yaw:0},{home:true}).actor,b=CITY_BOUNDS;
  const q=flood({start:a,step:UNIT,bounds:[b.left*UNIT,b.right*UNIT,b.top*UNIT,b.bottom*UNIT],move:(p,n)=>moveInCity(p,n.x-p.x,n.y-p.y)});
  const targets=[
    ...CITY_LOTS.map(l=>({id:l.id,x:l.doorX,z:l.doorZ})),
    ...CITY_FIELDS,...CITY_FAUNA_HABITATS,
    ...Object.entries(CITY_STATIONS).map(([id,p])=>({id,...p})),
    ...Object.entries(CITY_CONTRACT_STOPS).map(([id,p])=>({id:'contrato:'+id,...p})),
    {id:'fonte',...CITY_STORY_WELL},{id:'galerias',...CITY_SEWER},
    ...[[0,43],[0,-43],[-51,0],[51,0],[70,0],[110,0],[-103,0],[0,-95],[0,82]].map(([x,z])=>({id:'via '+x+','+z,x,z}))
  ];
  // Ten solid entrances (including the full-size Furna) occupy a few hundred cells.
  // Require the established 71 destinations AND ten reachable interaction mouths.
  assert.equal(targets.length,71);assert.equal(CITY_ADVENTURE_SITES.length,10);assert.ok(q.length>32000,'a maior parte do terreno continua navegável');
  for(const t of targets)assert.ok(q.some(p=>Math.hypot(p.x/UNIT-t.x,p.y/UNIT-t.z)<.6),t.id);
  for(const yard of CITY_YARDS)for(const gate of yard.gates)assert.ok(q.some(p=>Math.hypot(p.x/UNIT-gate.inside.x,p.y/UNIT-gate.inside.z)<.71),yard.lot+' '+gate.role);
  for(const s of CITY_ADVENTURE_SITES)assert.ok(q.some(p=>Math.hypot(p.x/UNIT-s.x,p.y/UNIT-s.z)<=s.range&&cityAdventureTarget({id:'santuario-ampliado',actor:p},s.id)),s.id);
  assert.ok(q.some(p=>northVolcanoCityTarget({id:'santuario-ampliado',actor:p})), 'Serra de Brasa');
});
test('Vale antigo: 49 marcos conectados desde o nascimento pela malha amostral de meio metro',()=>{
  const start=walkSurface({x:15,y:100,radius:R},{x:25,y:100});
  assert.ok(Math.hypot(start.x-25,start.y-100)<.01);
  const q=flood({start,step:25,bounds:[-6250,4500,-3625,3750],move:walkSurface,
    // A portal/crater is a destination, not a free corridor.
    stop:p=>crossesMeteor(p,p)||Math.hypot(p.x/UNIT-VOLCANO.x,p.y/UNIT-VOLCANO.z)<=1.05});
  const targets=[
    ...VALLEY_PATHS.map(t=>({id:'inicio:'+t.id,x:t.points[0][0]*UNIT,y:t.points[0][1]*UNIT,range:45})),
    ...Object.values(VALLEY_SITES),...EXPLORATION_SITES,...Object.values(DOORS),
    ...SEWER_EXITS.filter(e=>e.surface).map(e=>({id:e.id,...e.surface,range:30})),
    {id:'barca',...FERRY},{id:'cratera',x:METEOR.x*UNIT,y:METEOR.z*UNIT,range:METEOR.trigger*UNIT},
    {id:'cidade',...CITY_ENTRY},{id:'águia',x:ROOST.x*UNIT,y:ROOST.z*UNIT,range:125},
    ...Object.entries(ORC_ANCHORS).map(([id,p])=>({id:'orc:'+id,x:p.x*UNIT,y:p.z*UNIT,range:45}))
  ];
  assert.equal(targets.length,49);assert.ok(q.length>100000);
  for(const t of targets)assert.ok(q.some(p=>Math.hypot(p.x-t.x,p.y-t.y)<=t.range),t.id);
});
test('galerias, caverna do lago e grutas/túnel existentes têm acessos e saídas caminháveis',()=>{
  const crawl=(start,step,bounds,move)=>flood({start,step,bounds,move:(p,n)=>move(p,n.x-p.x,n.y-p.y)});
  const sewer=crawl(SEWER_START,17,[-1100,1100,-1000,1000],(p,dx,dy)=>moveInSewer(p,dx,dy,R));
  for(const e of SEWER_EXITS)assert.ok(sewer.some(p=>sewerExitNear(p)?.id===e.id),e.id);
  assert.ok(sewer.some(nearSewerCave));
  const cave=crawl(CAVE_START,25,[-1450,1450,-1600,1750],(p,dx,dy)=>moveInCave(p,dx,dy,R));
  for(const id of ['sewer','house'])assert.ok(cave.some(p=>nearCaveLink(p)===id),id);
  assert.ok(cave.some(p=>Math.hypot(p.x-CAVE_SHORTCUT.x,p.y-CAVE_SHORTCUT.y)<=CAVE_SHORTCUT.range));
  // New rooms with dynamic obstacles need their own movement tests.
  for(const id of ['tres-brasas','eco','teia','atalho']){
    const room=EXPLORATION_ROOMS[id];
    const {left,right,top,bottom}=room.bounds;
    const walk=crawl(explorationRoomSpawn(id),13.25,[left*UNIT,right*UNIT,top*UNIT,bottom*UNIT],(p,dx,dy)=>moveInExplorationRoom(id,p,dx,dy,R));
    for(const exit of room.exits)assert.ok(walk.some(p=>explorationExitNear(id,p)?.id===exit.id),id+':'+exit.id);
  }
});
