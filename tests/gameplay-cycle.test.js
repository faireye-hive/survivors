import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_ID,CITY_UNIT,cityGround} from '../src/world/SantuarioCity.js';
import {CITY_SUPPLY_SITES,visitCitySupply,supplyReady} from '../src/world/CitySupply.js';
import {createTownEconomy} from '../src/world/TownEconomy.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {gearChange,gearStats,improveGear} from '../src/data/equipment.js';
import {activeWeapon} from '../src/data/activeWeapon.js';
import {prologueStatus,choosePrologueRoute} from '../src/world/StoryPrologue.js';
import {beginDodge} from '../src/systems/AdventureDefense.js';
import {beginCaveCombat,stepCaveCombat} from '../src/world/CaveCombat.js';
import {explorationRoomSpawn} from '../src/world/ExplorationRooms.js';

test('gathering, equipment improvements and story share one save without losing progress',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const save=w=>saveTownWallet(w,storage),w=loadTownWallet(storage);
 // Start with an owned bow and an accepted letter, e.g. after trading and talking to Elara.
 w.stock.bows=1;w.quests.storyPrologue={version:1,route:null,done:false};assert(choosePrologueRoute(w,'vigia'));
 const g={state:'playing',town:{wallet:w,economy:createTownEconomy()},player:{might:1,armor:0},weapons:[{id:'blade',level:1}]};
 for(const id of ['lenha','fibras']){
  const s=CITY_SUPPLY_SITES.find(s=>s.id===id);
  g.interior={id:CITY_ID,actor:{x:s.x*CITY_UNIT,y:s.z*CITY_UNIT,h:cityGround(s.x,s.z)+.055}};
  assert(visitCitySupply(g,id,save).ok);
 }
 assert(gearChange(g.player,w,'bows',save).ok);
 assert(improveGear(g.player,w,'bows',2,true,save).ok);
 const restored=loadTownWallet(storage);
 assert.equal(restored.stock.wood,2);assert.equal(restored.stock.fibre,2);
 assert.equal(gearStats('bows',restored.gearRanks).tier,'Refinado');
 assert.equal(activeWeapon({...g,town:{wallet:restored}}).id,'bow');
 assert.equal(prologueStatus(restored),'travel');
 assert(!supplyReady(restored,g.town.economy,'lenha'));
 assert(!supplyReady(restored,g.town.economy,'fibras'));
 assert.equal(restored.coins,26);
});

test('boss claws respect dodge window; ground web still damages a dodging hero inside the circle',()=>{
 const g={state:'playing',interior:{id:'teia',actor:{...explorationRoomSpawn('teia')}},town:{wallet:{quests:{},stock:{},coins:32}},player:{hp:100,armor:0,might:1,classId:'guardian'},ui:{currentPanel:null}};
 const c=beginCaveCombat(g.interior,g.town.wallet),e=c.enemies[1],p=g.interior.actor;
 c.enemies[0].hp=0;
 Object.assign(p,{x:e.x,y:e.y+65});
 assert(beginDodge(g.player,{x:0,y:1},0));
 Object.assign(e,{bossStage:1,phase:'windup',bossPattern:'claw',timer:.01,aimX:p.x,aimY:p.y});
 stepCaveCombat(g,.1,()=>true);
 assert.equal(g.player.hp,100);assert(g.player.dodgeFlash>0);
 Object.assign(e,{hp:80,bossStage:2,phase:'windup',bossPattern:'web',timer:.01,aimX:e.x,aimY:e.y});
 stepCaveCombat(g,.1,()=>true);
 assert.equal(g.player.hp,81);
});
