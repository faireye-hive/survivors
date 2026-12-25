import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine/Game.js';
import {CITY_ID,CITY_UNIT,CITY_SEWER,cityGround,cityRoom} from '../src/world/SantuarioCity.js';
import {CITY_ADVENTURE_BY_ID} from '../src/world/CityAdventureSites.js';
import {cityAdventureTarget} from '../src/world/CityAdventureAccess.js';
import {VALLEY_SITES,RUIN_EXIT,CAVE_SHORTCUT,HOUSE_SHORTCUT,loadValley,isValleyRoom,ruinWalkable} from '../src/world/Valley.js';
import {SEWER_ID,SEWER_EXITS,SEWER_CAVE_LINK} from '../src/world/Sewer.js';
import {CAVE_ID,CAVE_LINKS,ABANDONED_ID} from '../src/world/Cave.js';
import {ROOM_EXIT} from '../src/world/Interiors.js';
import {createTownLife} from '../src/world/TownLife.js';
import {getFarm} from '../src/storage/Farm.js';
import {QUESTS,acceptQuest,claimQuest,questStatus} from '../src/world/Quests.js';
const ids=['abbey','cistern','estelas'];
const mock=()=>{
 const town=createTownLife(),city=cityRoom({yaw:0,pitch:0},{home:true});
 const g=Object.assign(Object.create(Game.prototype),{state:'playing',villageActive:true,paused:false,safeZoneOpen:false,
 interior:city,player:{x:83,y:56,hp:140,maxHp:140,armor:2,radius:16,attackPose:0},gaze:{yaw:0,pitch:0},
 discoveries:new Set(),town,farm:getFarm(),farmSeed:'wheat',valley:loadValley(),
 audio:{play(){}},input:{reset(){},setLookEnabled(){}},ui:{update(){},closeInfo(){}},renderer:{isCityAnimalVisible(){return false;}},
 syncLook(){},updateInteractionTarget(){if(this.interior)this.updateRoomTarget();}});
 g.valley={abbey:false,cistern:false,estelas:false,sequence:[]};
 return {g,city};
};
function atCity(city,id){
 const site=CITY_ADVENTURE_BY_ID[id];assert(site,id);
 Object.assign(city.actor,{x:site.x*CITY_UNIT,y:site.z*CITY_UNIT,h:cityGround(site.x,site.z)+.055,vx:0,vy:0});
 assert.equal(cityAdventureTarget(city,id)?.key,id);
}
function act(g,x,y,kind,id){
 if(isValleyRoom(g.interior.id))assert(ruinWalkable(x,y,g.player.radius,g.interior.id,g.valley),'Interaction must be on a walkable cell: '+g.interior.id+' '+[x,y]);
 Object.assign(g.interior.actor,{x,y});g.updateRoomTarget();
 const target=g.nearbyInteraction;
 assert.equal(target?.kind,kind,JSON.stringify(target));if(id)assert.equal(target.id,id);
 assert.equal(g.interact(),true);
}
const metres=(g,x,z,kind,id)=>act(g,x*50,z*50,kind,id);
function exit(g,city,id){
 act(g,RUIN_EXIT.x,RUIN_EXIT.y,'valley-exit');
 assert.equal(g.interior,city);
 assert.equal(city.actor.x,CITY_ADVENTURE_BY_ID[id].returnX*50);
 assert.equal(city.actor.y,CITY_ADVENTURE_BY_ID[id].returnZ*50);
}
test('all three city ruins reject remote action and return to matching new city entry',()=>{
 for(const id of ids){
  const {g,city}=mock();assert.equal(g.enterCityAdventure(id),false);
  atCity(city,id);assert(g.enterCityAdventure(id));assert.equal(g.interior.id,id);
  assert.equal(g.interior.cityAdventureReturn.city,city);
  exit(g,city,id);
 }
});
test('complete three subterranean puzzles and quest, linked Estelas → cistern → abandoned house → lake → city hatch',()=>{
 const {g,city}=mock(),w=g.town.wallet,quest=QUESTS.find(q=>q.id==='three-gates');
 assert(acceptQuest(w,quest.id));
 atCity(city,'abbey');assert(g.enterCityAdventure('abbey'));
 metres(g,0,-3.7,'valley-action','abbey');assert(g.valley.abbey);
 metres(g,0,-12,'valley-link','abbey');assert.equal(g.interior.id,CAVE_ID);
 act(g,CAVE_SHORTCUT.x,CAVE_SHORTCUT.y,'valley-link','abbey');assert.equal(g.interior.id,'abbey');exit(g,city,'abbey');
 atCity(city,'estelas');assert(g.enterCityAdventure('estelas'));
 metres(g,0,4,'valley-action','clue');
 metres(g,-4.8,.6,'valley-action','lua');assert(!g.valley.estelas);
 metres(g,4.8,.6,'valley-action','sol');metres(g,0,-2.4,'valley-action','estrela');metres(g,-4.8,.6,'valley-action','lua');assert(g.valley.estelas);
 metres(g,0,-12,'valley-link','estelas');assert.equal(g.interior.id,'cistern');
 metres(g,2.7,-3,'valley-action','cistern');assert(g.valley.cistern);
 assert.equal(questStatus(w,quest),'ready');const prior=w.coins;
 assert(claimQuest(w,quest.id));assert.equal(w.coins,prior+quest.coins);assert.equal(claimQuest(w,quest.id),false);
 metres(g,3.8,-12,'valley-link','estelas');assert.equal(g.interior.id,'estelas');exit(g,city,'estelas');
 atCity(city,'cistern');assert(g.enterCityAdventure('cistern'));
 metres(g,-3.8,-12,'valley-link','cistern');assert.equal(g.interior.id,ABANDONED_ID);
 act(g,HOUSE_SHORTCUT.x,HOUSE_SHORTCUT.y,'valley-link','cistern');assert.equal(g.interior.id,'cistern');
 metres(g,-3.8,-12,'valley-link','cistern');
 act(g,ROOM_EXIT.x,ROOM_EXIT.y,'room-exit');assert.equal(g.interior.id,CAVE_ID);
 act(g,CAVE_LINKS.sewer.x,CAVE_LINKS.sewer.y,'room-exit');assert.equal(g.interior.id,SEWER_ID);
 assert(g.interior.cityReturn===city);
 const hatch=SEWER_EXITS[0];act(g,hatch.x,hatch.y,'room-exit');assert.equal(g.interior,city);
 assert.equal(city.actor.x,CITY_SEWER.x*50);assert.equal(city.actor.y,CITY_SEWER.z*50);
});
test('old Vale direct access and old exits still work; completed saves can revisit to unlock quest',()=>{
 const {g,city}=mock();g.valley.abbey=true;const w=g.town.wallet,quest=QUESTS.find(q=>q.id==='three-gates');assert(acceptQuest(w,quest.id));
 g.interior=null;Object.assign(g.player,{x:VALLEY_SITES.abbey.x,y:VALLEY_SITES.abbey.y});assert(g.enterValley('abbey'));
 assert(!g.interior.cityAdventureReturn);assert.equal(w.quests[quest.id].mask,1);
 act(g,RUIN_EXIT.x,RUIN_EXIT.y,'valley-exit');assert.equal(g.interior,null);
 g.interior=city;atCity(city,'abbey');assert(g.enterCityAdventure('abbey'));assert.equal(w.quests[quest.id].mask,1);
 exit(g,city,'abbey');
});
test('city → existing sewer → cave → Abbey can exit via new city without losing provenance',()=>{
 const {g,city}=mock();g.valley.abbey=true;
 Object.assign(city.actor,{x:CITY_SEWER.x*50,y:CITY_SEWER.z*50,h:cityGround(CITY_SEWER.x,CITY_SEWER.z)+.055});
 assert(g.enterCitySewer());Object.assign(g.interior.actor,SEWER_CAVE_LINK);
 assert(g.goDeeper(CAVE_ID));act(g,CAVE_SHORTCUT.x,CAVE_SHORTCUT.y,'valley-link','abbey');
 assert.equal(g.interior.id,'abbey');exit(g,city,'abbey');
});

test('new Mina do Âmbar is only discoverable through its new entrance and returns with room progress',()=>{
 const {g,city}=mock();assert.equal(g.openDiscoverySite('mina-ambar'),false);
 assert.equal(g.enterCityAdventure('mina-ambar'),false);
 atCity(city,'mina-ambar');assert(g.enterCityAdventure('mina-ambar'));
 assert.equal(g.interior.id,'mina-ambar');assert.equal(g.interior.caveCombat.enemies.length,3);
 assert(g.discoveries.has('mina-ambar'));
 // The authored entrance is centered at (0,18.55m) in the mining gallery.
 act(g,0,18.55*50,'exploration-exit');assert.equal(g.interior,city);
 const s=CITY_ADVENTURE_BY_ID['mina-ambar'];assert.equal(city.actor.x,s.returnX*50);assert.equal(city.actor.y,s.returnZ*50);
});
