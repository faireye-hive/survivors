import {WEST_ROADS} from '../src/world/CityWestRoads.js';
import {EAST_ROADS} from '../src/world/CityEastRoads.js';
import {CITY_SOUTH_ROADS} from '../src/world/CitySouthRoads.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {CITY_ADVENTURE_SITES} from '../src/world/CityAdventureSites.js';
import {CITY_ROADS,CITY_ROAD_LINES,cityRoadDistance,cityRoadWidth} from '../src/world/CityRoads.js';
import {CITY_FIELDS,CITY_BOUNDS,CITY_UNIT,cityGround,cityRiverX,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {CITY_RELICS} from '../src/world/CityRelics.js';
import {CITY_TRAIL_SITES} from '../src/world/CityTrailWorks.js';
import {CITY_SUPPLY_SITES} from '../src/world/CitySupply.js';
import {CITY_ROAD_SIGNS,buildCityRoads,cityRoadGeometry} from '../src/render/three/CityRoadsScene.js';

test('exterior roads connect all four gates, branches, visible landmarks and harvest sites',()=>{
 assert.equal(CITY_ROADS.length,17+CITY_ADVENTURE_SITES.length+WEST_ROADS.length+EAST_ROADS.length+CITY_SOUTH_ROADS.length);
 const ids=new Set(CITY_ROADS.map(r=>r.id));assert.equal(ids.size,CITY_ROADS.length);
 for(const [x,z] of [[-48.3,0],[0,-40.3],[54,0],[79,0],[0,40.3]])assert.ok(cityRoadDistance(x,z)<=0);
 for(const s of [...CITY_TRAIL_SITES,...CITY_RELICS,...CITY_SUPPLY_SITES])assert.ok(cityRoadDistance(s.x,s.z)<2.4,s.id);
 for(const r of CITY_ROAD_LINES.filter(x=>x.kind==='branch')){
  const [x,z]=r.knots[0];assert.ok(CITY_ROAD_LINES.some(o=>o.id!==r.id&&o.points.some(([a,b])=>Math.hypot(a-x,b-z)<o.width/2+.7)),r.id+' not connected');
 }
});
test('every metre of road is walkable across its full width and follows playable terrain',()=>{
 for(const r of CITY_ROAD_LINES){
  const [x,z]=r.points[0];let actor={x:x*CITY_UNIT,y:z*CITY_UNIT,h:cityGround(x,z)+.055};
  for(let i=0;i<r.points.length;i++){
   const [x,z]=r.points[i],a=r.points[Math.max(0,i-1)],b=r.points[Math.min(r.points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);
   assert.ok(x>=CITY_BOUNDS.left&&x<=CITY_BOUNDS.right&&z>=CITY_BOUNDS.top&&z<=CITY_BOUNDS.bottom,r.id);
   for(const f of [-.5,-.25,0,.25,.5]){
    const off=f*cityRoadWidth(r,x,z),px=x-dz/d*off,pz=z+dx/d*off,h=cityGround(px,pz);
    assert.notEqual(cityWalkHeight({x:px*CITY_UNIT,y:pz*CITY_UNIT,h:h+.055},px,pz),null,r.id+' '+[px,pz]);
    assert.ok(!CITY_FIELDS.some(q=>Math.abs(px-q.x)<q.w/2&&Math.abs(pz-q.z)<q.d/2),r.id+' field');
    assert.ok(Math.abs(px-cityRiverX(pz))>6.75,r.id+' river');
   }
   if(i){const p=r.points[i-1],grade=Math.abs(cityGround(x,z)-cityGround(...p))/Math.hypot(x-p[0],z-p[1]);assert.ok(grade<.6,r.id+' steep '+grade);}
   actor=moveInCity(actor,x*CITY_UNIT-actor.x,z*CITY_UNIT-actor.y);
   assert.ok(Math.hypot(actor.x/CITY_UNIT-x,actor.y/CITY_UNIT-z)<.06,r.id+' route blocked');
  }
 }
});
test('roads are bounded static meshes with terrain, feathered edges and valid normal orientation',()=>{
 const root=new Group(),built=buildCityRoads(root);let tris=0;
 assert.equal(built.roads.length,17+CITY_ADVENTURE_SITES.length+WEST_ROADS.length+EAST_ROADS.length+CITY_SOUTH_ROADS.length);assert.ok(CITY_ROAD_SIGNS.length>=6);
 for(const site of CITY_ADVENTURE_SITES.filter(s=>s.sign))assert.ok(CITY_ROAD_SIGNS.some(sign=>sign.id===site.road),site.id+' branch sign');
 for(const m of built.roads){
  const g=m.geometry,p=g.getAttribute('position'),c=g.getAttribute('color'),normal=g.getAttribute('normal');
  assert.equal(m.castShadow,false);assert.ok(m.frustumCulled);assert.ok(p.array.every(Number.isFinite));
  assert.equal(c.itemSize,4);assert.equal(c.getW(0),0);assert.ok(c.array.some(a=>a===1));
  for(let i=0;i<p.count;i++){assert.ok(p.getY(i)>cityGround(p.getX(i),p.getZ(i))+.06);assert.ok(normal.getY(i)>0);}
  tris+=g.index.count/3;
 }
 assert.ok(tris<65000,tris);assert.ok(CITY_ROAD_SIGNS.every(({p:[x,z]})=>cityRoadDistance(x,z)>.4));
 built.dispose();assert.equal(root.children.length,0);
});
