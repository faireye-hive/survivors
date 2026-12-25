import test from 'node:test';
import assert from 'node:assert/strict';
import {VALLEY_PATHS,distanceToPathEdge} from '../src/render/three/ValleyPaths.js';
import {SCENIC_THEMES,valleyMarginSites,cityMarginSites,safeValleyMargin,safeCityMargin,createScenicMargins} from '../src/render/three/assets/ScenicMargins.js';
import {paintRoadAt,ROAD_ATLAS,valleyRoadAtlas} from '../src/render/three/assets/RoadFinish.js';
import {cityGround} from '../src/world/SantuarioCity.js';
import {surfaceElevation} from '../src/world/Volcano.js';

test('every named Valley trail and nine exterior city scenery themes have repeatable, distinct verge art',()=>{
 const v=valleyMarginSites(),c=cityMarginSites();
 assert.deepEqual(v,valleyMarginSites());assert.deepEqual(c,cityMarginSites());
 assert.deepEqual(new Set(v.map(p=>p.id)),new Set(VALLEY_PATHS.map(p=>p.id)));
 assert.deepEqual(new Set(c.map(p=>p.id)),new Set(['city-west','city-north','city-east','city-south','pico-sem-nome','city-ambar','city-abadia','city-cisternas','city-estelas']));
 assert.equal(new Set(Object.values(SCENIC_THEMES).map(a=>a.join('|'))).size,23);
 for(const p of v){assert.ok(safeValleyMargin(p.x,p.z));assert.ok(distanceToPathEdge(p.x,p.z)>.65);assert.ok(Math.abs(p.y-surfaceElevation(p.x,p.z)-.018)<1e-7);}
 for(const p of c){assert.ok(safeCityMargin(p.x,p.z));assert.ok(Math.abs(p.y-cityGround(p.x,p.z)-.018)<1e-7);}
 for(const points of [v,c]){
  const scene=createScenicMargins(points);let meshes=0,tris=0;
  scene.traverse(o=>{if(!o.isMesh)return;meshes++;assert.equal(o.castShadow,false);const a=o.geometry.attributes.position;assert.ok(a.array.every(Number.isFinite));tris+=(o.geometry.index?.count??a.count)/3;});
  assert.ok(meshes<=55);assert.ok(tris<60000);assert.equal(scene.userData.siteCount,points.length);
 }
});
test('expanded road atlas paints formerly clipped northern approach to Dao ruins',()=>{
 const points=VALLEY_PATHS.find(p=>p.id==='pico-sem-nome').points;
 const {image:{data,width,height}}=valleyRoadAtlas();
 const painted=points.filter(([x,z])=>z<-31&&paintRoadAt(x,z)?.alpha>.4);
 assert.ok(painted.length>10);
 for(const [x,z] of painted){
  const u=Math.floor((x-ROAD_ATLAS.x)*ROAD_ATLAS.scale),v=Math.floor((z-ROAD_ATLAS.z)*ROAD_ATLAS.scale);
  assert.ok(u>=0&&v>=0&&u<width&&v<height);
  assert.ok(data[(v*width+u)*4+3]>65);
 }
});
test('old Estelas terrace art never overlaps the Teia branch',async()=>{
 const {estelasTerraceClear}=await import('../src/render/three/assets/ValleySurface.js');
 assert.equal(estelasTerraceClear(46.5,39,5,3),false);
 assert.equal(estelasTerraceClear(35,45,4,2.9),true);
});
