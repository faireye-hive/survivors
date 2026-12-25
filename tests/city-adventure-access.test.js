import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine/Game.js';
import {CITY_ID,CITY_UNIT,cityRoom,cityGround,cityWalkHeight} from '../src/world/SantuarioCity.js';
import {CITY_ADVENTURE_SITES,CITY_ADVENTURE_BY_ID} from '../src/world/CityAdventureSites.js';
import {cityAdventureTarget,cityAdventureReturnSite,positionAtCityAdventureExit} from '../src/world/CityAdventureAccess.js';
import {EXPLORATION_BY_ID} from '../src/world/Exploration.js';
import {EXPLORATION_ROOMS} from '../src/world/ExplorationRooms.js';
import {createTownLife} from '../src/world/TownLife.js';
import {getFarm} from '../src/storage/Farm.js';
import {caveRecord,beginCaveCombat} from '../src/world/CaveCombat.js';
import {CINDER_ID,CINDER_POINTS} from '../src/world/Cinder.js';

function mock(){
 const town=createTownLife(),city=cityRoom({yaw:0,pitch:0},{home:true});
 const g=Object.assign(Object.create(Game.prototype),{state:'playing',villageActive:true,paused:false,safeZoneOpen:false,
   interior:city,player:{hp:140,maxHp:140,armor:2,might:1,radius:16,attackPose:0,x:83,y:56},gaze:{yaw:0,pitch:0},
   discoveries:new Set(),town,farm:getFarm(),farmSeed:'wheat',weapons:[{id:'blade',level:1,cooldown:0}],valley:{},
   audio:{play(){}},input:{reset(){},setLookEnabled(){}},ui:{update(){},closeInfo(){}},renderer:{isCityAnimalVisible(){return false;}},
   syncLook(){},updateInteractionTarget(){if(this.interior)this.updateRoomTarget();}});
 return {g,city};
}
function at(city,site){
 const {x,z}=site;
 Object.assign(city.actor,{x:x*CITY_UNIT,y:z*CITY_UNIT,h:cityGround(x,z)+.055,vx:0,vy:0});
}
function exit(g,id='entry'){
 const e=EXPLORATION_ROOMS[g.interior.id].exits.find(e=>e.id===id);
 Object.assign(g.interior.actor,{x:e.x*50,y:e.z*50});
 g.updateRoomTarget();assert.equal(g.nearbyInteraction.kind,'exploration-exit');
 assert(g.interact());
}
test('nearby physical city cave mouths enter the existing chambers and return to their respective new city locations',()=>{
 for(const id of ['eco','teia']){
  const {g,city}=mock(),site=CITY_ADVENTURE_BY_ID[id];
  assert(site);assert.equal(g.enterCityAdventure(id),false);
  at(city,site);
  assert.equal(cityAdventureTarget(city,id)?.key,id);
  g.updateRoomTarget();
  assert.equal(g.nearbyInteraction.kind,'city-adventure');
  assert(g.interact());assert.equal(g.interior.id,id);
  assert.equal(g.interior.cityAdventureReturn.city,city);assert(g.interior.caveCombat);
  assert(g.discoveries.has(id));const wallet=g.town.wallet,coins=wallet.coins;
  exit(g);assert.equal(g.interior,city);
  assert.equal(city.actor.x,site.returnX*50);assert.equal(city.actor.y,site.returnZ*50);
  assert.equal(wallet.coins,coins);
 }
});
test('both ends of the original two-mouth tunnel return to the proper city bank, and old valley access remains backward compatible',()=>{
 const {g,city}=mock(),west=CITY_ADVENTURE_BY_ID['atalho-oeste'],east=CITY_ADVENTURE_BY_ID['atalho-leste'];
 assert(west&&east);
 at(city,west);assert(g.enterCityAdventure(west.id));assert.equal(g.interior.id,'atalho');
 exit(g,'far');assert.equal(g.interior,city);assert.equal(city.actor.x,east.returnX*50);assert(g.discoveries.has(east.id));
 at(city,east);assert(g.enterCityAdventure(east.id));exit(g,'entry');assert.equal(city.actor.x,west.returnX*50);
 const old=mock().g,site=EXPLORATION_BY_ID.eco;
 old.interior=null;Object.assign(old.player,{x:site.x,y:site.y});
 assert(old.inspectDiscovery('eco'));assert.equal(old.interior.cityAdventureReturn,undefined);
 exit(old);assert.equal(old.interior,null);
});
test('same cave defeat ledger applies at both maps, neither entrance creates an extra relic or reward',()=>{
 const {g,city}=mock(),site=CITY_ADVENTURE_BY_ID.eco,w=g.town.wallet;
 at(city,site);assert(g.enterCityAdventure('eco'));const first=g.interior.caveCombat;
 // Emulate the pre-existing saved defeat bit from any entrance.
 (w.quests??={}).caveCombat={version:1,records:{eco:{defeated:1,recovered:false}}};
 // Recover exact accepted shape using the actual ledger module if its future format changes.
 const before=caveRecord(w,'eco');assert.equal(before.defeated,1);
 exit(g);at(city,site);assert(g.enterCityAdventure('eco'));
 assert.equal(caveRecord(w,'eco').defeated,before.defeated);
 assert.equal(g.interior.caveCombat.enemies[0].hp,before.defeated&1?0:first.enemies[0].maxHp);
});
test('every city mouth has a reachable return coordinate and rejects invalid or elevated interaction',()=>{
 for(const s of CITY_ADVENTURE_SITES){
  const {city}=mock();at(city,s);assert(cityAdventureTarget(city,s.id),s.id);
  city.actor.h+=3;assert.equal(cityAdventureTarget(city,s.id),null);
  assert(positionAtCityAdventureExit(city,s),s.id+' return');
  assert.notEqual(cityWalkHeight(city.actor,city.actor.x/50,city.actor.y/50),null);
 }
});
test('the new descent leads into the original Cidade de Cinza and either lift returns to the city',()=>{
 const {g,city}=mock(),site=CITY_ADVENTURE_BY_ID.meteor;
 assert(site);assert.equal(g.fallToCinder(city),false);at(city,site);
 assert(g.enterCityAdventure('meteor'));
 assert.equal(g.interior.id,CINDER_ID);assert(g.interior.fall>0);assert.equal(g.interior.cityAdventureReturn.city,city);
 for(const name of ['lift','archive']){
  if(g.interior===city){at(city,site);assert(g.enterCityAdventure('meteor'));}
  g.interior.fall=0;
  const point=CINDER_POINTS.find(q=>q.id===name);
  Object.assign(g.interior.actor,{x:point.x*50,y:point.z*50});
  assert(g.cinderInteraction());assert.equal(g.interior,city);
  assert.equal(city.actor.x,site.returnX*50);assert.equal(city.actor.y,site.returnZ*50);
 }
});

test('walking onto the luminous city core triggers descent without interaction and return cannot immediately retrigger',()=>{
 const {g,city}=mock(),site=CITY_ADVENTURE_BY_ID.meteor;
 g.input.vector=()=>({x:0,y:0});g.input.consumeKey=()=>false;g.player.speed=205;g.farmTimer=1;
 at(city,{x:site.x+1.5,z:site.z});g.stepRoom(.05);assert.equal(g.interior,city);
 at(city,site);g.stepRoom(.05);assert.equal(g.interior.id,CINDER_ID);
 g.interior.fall=0;const lift=CINDER_POINTS.find(q=>q.id==='lift');
 Object.assign(g.interior.actor,{x:lift.x*50,y:lift.z*50});assert(g.cinderInteraction());
 g.stepRoom(.05);assert.equal(g.interior,city);
});
