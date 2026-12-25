import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine/Game.js';
import {CITY_ID,cityRoom,cityGround,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {CITY_ROAD_LINES} from '../src/world/CityRoads.js';
import {NORTH_VOLCANO_PASS} from '../src/world/NorthVolcanoRoad.js';
import {NORTH_VOLCANO_ID,NORTH_VOLCANO_EXIT,NORTH_VOLCANO_START,NORTH_VOLCANO_RADIUS,northVolcanoCityTarget,northVolcanoApproach,northVolcanoRoom,northVolcanoGround,moveInNorthVolcano} from '../src/world/NorthVolcano.js';
import {VOLCANO as V,VOLCANO_ROAD_LENGTH,volcanoTrail} from '../src/world/Volcano.js';
import {CELESTIAL_ID,CELESTIAL_GATES,VOLCANO_RETURN} from '../src/world/Celestial.js';
import {PLANET_RETURN} from '../src/world/CelestialRoutes.js';
import {createTownLife} from '../src/world/TownLife.js';
import {getFarm} from '../src/storage/Farm.js';
import {buildNorthVolcano} from '../src/render/three/NorthVolcanoScene.js';
import {paintMinimap} from '../src/ui/WorldMinimap.js';

const pos=({x,z})=>({x:x*50,y:z*50,h:northVolcanoGround(x,z)});
const radial=r=>({x:V.x+r*Math.cos(V.bridgeAngle),z:V.z+r*Math.sin(V.bridgeAngle)});
function move(actor,target){
 const next=moveInNorthVolcano(actor,target.x*50-actor.x,target.z*50-actor.y,16);
 assert.ok(Math.hypot(next.x-target.x*50,next.y-target.z*50)<1e-5,JSON.stringify({next,target}));
 return next;
}
function gameMock(){
 const town=createTownLife(),city=cityRoom({yaw:0,pitch:0},{home:true});
 const g=Object.assign(Object.create(Game.prototype),{state:'playing',villageActive:true,paused:false,safeZoneOpen:false,viewMode:'overhead',
   interior:city,player:{hp:140,maxHp:140,armor:2,might:1,radius:16,speed:205,attackPose:0,x:83,y:56},gaze:{yaw:0,pitch:0},
   discoveries:new Set(),town,farm:getFarm(),farmSeed:'wheat',weapons:[{id:'blade',level:1,cooldown:0}],valley:{},interactionMessageTime:0,
   audio:{play(){}},input:{reset(){},setLookEnabled(){},vector(){return {x:0,y:0}},consumeKey(){return false;}},ui:{update(){},closeInfo(){}},renderer:{isCityAnimalVisible(){return false;}},
   syncLook(){},updateInteractionTarget(){if(this.interior)this.updateRoomTarget();}});
 return {g,city};
}
test('the road to the Passo is connected, walkable and requires proximity',()=>{
 const {g,city}=gameMock();assert.equal(g.enterNorthVolcano(),false);
 let actor=city.actor;const north=CITY_ROAD_LINES.find(r=>r.id==='vigia'),branch=CITY_ROAD_LINES.find(r=>r.id==='serra-brasa');
 // The avenue centre is continuous between the plaza and northern gate.
 for(let z=8;z>=-40;z-=.25)actor=moveInCity(actor,-actor.x,z*50-actor.y);
 for(const [x,z] of [...north.points,...branch.points]){
  actor=moveInCity(actor,x*50-actor.x,z*50-actor.y);
  assert.ok(Math.hypot(actor.x/50-x,actor.y/50-z)<.06,[x,z,actor.x/50,actor.y/50]);
 }
 city.actor=actor;assert.ok(northVolcanoCityTarget(city));
 city.actor.h+=2;assert.equal(northVolcanoCityTarget(city),null);city.actor.h-=2;
 g.updateRoomTarget();assert.equal(g.nearbyInteraction.kind,'north-volcano');assert(g.interact());assert.equal(g.interior.id,NORTH_VOLCANO_ID);
 assert.equal(g.leaveRoom(),false);
 Object.assign(g.interior.actor,pos(NORTH_VOLCANO_EXIT));g.updateRoomTarget();assert(g.interact());assert.equal(g.interior,city);
 assert.equal(city.actor.x,NORTH_VOLCANO_PASS.returnX*50);assert.equal(city.actor.y,NORTH_VOLCANO_PASS.returnZ*50);
 assert.notEqual(cityWalkHeight(city.actor,city.actor.x/50,city.actor.y/50),null);
});
test('walk the complete curved approach, ascent, chain bridge and descent',()=>{
 let actor=pos(NORTH_VOLCANO_START),last=actor.h,dist=0;
 for(let i=24;i<=100;i++)actor=move(actor,northVolcanoApproach(i/100));
 for(let i=1;i<=800;i++){
  const q=volcanoTrail(i/800);let n=move(actor,q);dist+=Math.hypot(n.x-actor.x,n.y-actor.y)/50;
  assert.ok(Math.abs(n.h-last)<.31);last=n.h;actor=n;
 }
 assert.ok(dist>138&&VOLCANO_ROAD_LENGTH>138);
 for(let i=1;i<=104;i++)actor=move(actor,radial(V.trailEndRadius*(1-i/104)));
 assert.equal(actor.h,V.deck);assert.ok(V.deck>V.lava+3);
 for(let i=103;i>=0;i--)actor=move(actor,radial(V.trailEndRadius*(1-i/104)));
 for(let i=799;i>=0;i--)actor=move(actor,volcanoTrail(i/800));
 for(let i=99;i>=8;i--)actor=move(actor,northVolcanoApproach(i/100));
 assert.ok(Math.hypot(actor.x-NORTH_VOLCANO_EXIT.x*50,actor.y-NORTH_VOLCANO_EXIT.z*50)<30);
 // Lava and off-trail steep flank cannot be crossed; the region is finite.
 const a=V.bridgeAngle+Math.PI/2,edge=pos({x:V.x+11.05*Math.cos(a),z:V.z+11.05*Math.sin(a)});
 const unsafe=moveInNorthVolcano(edge,(V.x*50-edge.x),(V.z*50-edge.y),16);
 assert.ok(Math.hypot(unsafe.x/50-V.x,unsafe.y/50-V.z)>9.6);
 const boundary=moveInNorthVolcano(pos(NORTH_VOLCANO_EXIT),6000,6000,16);
 assert.ok(Math.hypot(boundary.x/50-V.x,boundary.y/50-V.z)<NORTH_VOLCANO_RADIUS);
});
test('summit automatically enters temple and each planet preserves the correct mountain and city on return',()=>{
 for(const [id,gate] of Object.entries(CELESTIAL_GATES)){
  const {g,city}=gameMock();
  Object.assign(city.actor,{x:NORTH_VOLCANO_PASS.x*50,y:NORTH_VOLCANO_PASS.z*50,h:cityGround(NORTH_VOLCANO_PASS.x,NORTH_VOLCANO_PASS.z)+.055});
  assert(g.enterNorthVolcano());const mountain=g.interior;
  Object.assign(mountain.actor,pos(V));g.stepRoom(.01);assert.equal(g.interior.id,CELESTIAL_ID);assert.equal(g.interior.mountain,mountain);
  Object.assign(g.interior.actor,{...pos(gate),h:gate.y,grounded:true});
  assert(g.enterPlanet(id));assert.equal(g.interior.id,id);assert.equal(g.interior.mountain,mountain);
  Object.assign(g.interior.actor,{x:PLANET_RETURN.x*50,y:PLANET_RETURN.z*50,h:0,grounded:true});assert(g.leaveRoom());assert.equal(g.interior.id,CELESTIAL_ID);
  Object.assign(g.interior.actor,{x:VOLCANO_RETURN.x*50,y:VOLCANO_RETURN.z*50,h:0,grounded:true});assert(g.leaveRoom());assert.equal(g.interior,mountain);
  g.stepRoom(.01);assert.equal(g.interior,mountain,'beacon must remain latched until player moves away');
  Object.assign(mountain.actor,pos(NORTH_VOLCANO_EXIT));assert(g.leaveRoom());assert.equal(g.interior,city);
 }
 const {g}=gameMock();g.interior=null;g.enterCelestial();
 Object.assign(g.interior.actor,{x:VOLCANO_RETURN.x*50,y:VOLCANO_RETURN.z*50,h:0,grounded:true});assert(g.leaveRoom());assert.equal(g.interior,null);
});
test('north mountain scene has finite geometry and shared animated lava; Atlas uses its own actor',()=>{
 const s=buildNorthVolcano();assert(s.northVolcano);let tris=0;
 s.room.traverse(o=>{if(o.isMesh){assert(o.geometry.attributes.position.array.every(Number.isFinite));tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 assert(tris<100000,tris);s.update(1,false);assert.equal(s.room.getObjectByName('Lava animada da caldeira').material.uniforms.uTime.value,1);
 const {g,city}=gameMock();g.interior=northVolcanoRoom(city,g.gaze);
 const ctx={beginPath(){},closePath(){},moveTo(){},lineTo(){},arc(){},ellipse(){},save(){},restore(){},rotate(){},translate(){},clearRect(){},fillRect(){},strokeRect(){},fill(){},stroke(){},fillText(){},strokeText(){}};
 const a=paintMinimap(ctx,330,224,g,true);g.player.x+=1500;assert.deepEqual(paintMinimap(ctx,330,224,g,true).player,a.player);
 Object.assign(g.interior.actor,pos(V));assert.notDeepEqual(paintMinimap(ctx,330,224,g,true).player,a.player);
});
