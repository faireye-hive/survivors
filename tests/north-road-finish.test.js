import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {NORTH_ROAD_MILESTONES} from '../src/world/CityNorthRoadFinish.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../src/world/CityRoads.js';
import {cityGround,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {buildNorthRoadFinish} from '../src/render/three/CityNorthRoadFinishScene.js';
import {cityRoadGeometry,roadFinishTheme} from '../src/render/three/CityRoadsScene.js';
test('the old northern road retains the path while marked stones are solid off the verge',()=>{
 const road=CITY_ROAD_LINES.find(r=>r.id==='vigia');let p={x:0,y:-40.3*50,h:cityGround(0,-40.3)+.055};
 for(const[x,z] of road.points){p=moveInCity(p,x*50-p.x,z*50-p.y);assert.ok(Math.hypot(p.x-x*50,p.y-z*50)<.01);}
 for(const m of NORTH_ROAD_MILESTONES){
  assert.ok(cityRoadDistance(m.x,m.z)>.8);
  assert.equal(cityWalkHeight({x:m.x*50,y:m.z*50,h:cityGround(m.x,m.z)+.055},m.x,m.z),null);
 }
});
test('four local road palettes and bounded deterministic northern finish',()=>{
 const ids=['poente','vigia','travessia','horta'];
 assert.deepEqual(ids.map(id=>roadFinishTheme(CITY_ROAD_LINES.find(r=>r.id===id))),['west','north','east','south']);
 const palette=ids.map(id=>cityRoadGeometry(CITY_ROAD_LINES.find(r=>r.id===id)).attributes.color.array.slice(0,27).join('|'));
 assert.equal(new Set(palette).size,4);
 const root=new Group(),first=buildNorthRoadFinish(root),second=buildNorthRoadFinish(new Group());
 assert.ok(first.triangles<13000&&first.tufts>40);
 const mesh=first.root.getObjectByName('Vigia · lajes e cascalho'),v=mesh.geometry.attributes.position;
 for(let i=0;i<v.count;i++)assert.ok(v.getY(i)-cityGround(v.getX(i),v.getZ(i))>.09&&v.getY(i)-cityGround(v.getX(i),v.getZ(i))<.16);
 assert.deepEqual(v.array,second.root.getObjectByName(mesh.name).geometry.attributes.position.array);
 first.dispose();second.dispose();assert.equal(root.children.length,0);
});
