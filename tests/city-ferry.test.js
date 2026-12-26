import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {CITY_FERRY as F,CITY_FERRY_ROAD,cityFerryDeckTop,cityFerryTarget,onCityFerryDeck,FERRY_POSTS,FERRY_CRATES} from '../src/world/CityFerry.js';
import {CITY_ROAD_LINES} from '../src/world/CityRoads.js';
import {CITY_ID,cityRoom,cityGround,cityWalkHeight,moveInCity,CITY_UNIT as U} from '../src/world/SantuarioCity.js';
import {Game} from '../src/engine/Game.js';
import {FERRY,SEA_ID,newSeaRoom,seaAction,seaTarget,tickSea,ISLES,recordSea,readSeaBook,seaXPDiscoveries} from '../src/world/Archipelago.js';
import {getAdventureStatus} from '../src/storage/AdventureRpg.js';
import {createTownLife} from '../src/world/TownLife.js';
import {getFarm} from '../src/storage/Farm.js';
import {buildCityFerryScene} from '../src/render/three/CityFerryScene.js';
import {waypointScope} from '../src/ui/AtlasWaypoint.js';
const actor=(x,z)=>({x:x*U,y:z*U,h:cityGround(x,z)+.055});
const walk=(a,x,z)=>{const b=moveInCity(a,x*U-a.x,z*U-a.y);assert.ok(Math.hypot(b.x/U-x,b.y/U-z)<.06,[x,z]+' bloqueado');return b;};
function mock(){
 const city=cityRoom({yaw:.25,pitch:0},{home:true}),g=Object.assign(Object.create(Game.prototype),{state:'playing',villageActive:true,paused:false,safeZoneOpen:false,viewMode:'overhead',interior:city,
  player:{x:83,y:56,hp:140,maxHp:140,radius:16,speed:205,attackPose:0},gaze:{yaw:1.25,pitch:-.09},discoveries:new Set(),town:createTownLife(),farm:getFarm(),valley:{},farmSeed:'wheat',
  input:{reset(){}},ui:{update(){},closeInfo(){}},audio:{play(){}},renderer:{isCityAnimalVisible(){return false;}},syncLook(){},updateInteractionTarget(){if(this.interior)this.updateRoomTarget();}});
 return {g,city};
}
function intoCais(p){
 for(const [x,z] of [[0,0],[48.3,0],[54,0],[57,-1.5],[58.5,-3],[59,-4.5]])p=walk(p,x,z);
 const line=CITY_ROAD_LINES.find(r=>r.id===CITY_FERRY_ROAD.id);assert.ok(line);
 let length=0;for(let i=0;i<line.points.length;i++){const q=line.points[i];if(i)length+=Math.hypot(q[0]-line.points[i-1][0],q[1]-line.points[i-1][1]);p=walk(p,...q);}
 assert.ok(length>32&&length<35);
 for(let x=F.startX+.10;x<F.x;x+=.10)p=walk(p,x,F.z);
 return walk(p,F.x,F.z);
}
test('Cais: route from birth is connected, physical ramp follows shared height, rails and river remain blocked',()=>{
 let p=intoCais(actor(0,8)),h=p.h;assert.equal(p.h,cityFerryDeckTop(F.x,F.z,cityGround)+.055);
 const room={id:CITY_ID,actor:p};assert.ok(cityFerryTarget(room,cityGround));p.h+=1;assert.equal(cityFerryTarget(room,cityGround),null);p.h=h;
 assert.equal(cityWalkHeight(p,F.endX+.3,F.z),null);assert.equal(cityWalkHeight(p,F.x,F.z+F.walkHalf+.12),null);
 assert.equal(cityWalkHeight(actor(F.x,F.z-3),F.x,F.z),null);
 assert.equal(cityWalkHeight(actor(65,-28),65,-28),null,'river must not become walkable');
 for(const s of [...FERRY_POSTS,...FERRY_CRATES])assert.equal(cityWalkHeight(actor(s.x,s.z),s.x,s.z),null);
 let maxGrade=0,old=p.h;for(let x=F.x-.1;x>=F.startX;x-=.1){p=walk(p,x,F.z);maxGrade=Math.max(maxGrade,Math.abs(p.h-old)/.1);old=p.h;}
 assert.ok(maxGrade<.34,maxGrade);
 p=walk(p,60.75,F.z);assert.equal(cityFerryTarget({id:CITY_ID,actor:p},cityGround),null);
});
test('Cais: guarded interaction, same city/actor/gaze return, shared Carta Náutica and no duplicate XP',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),db=new Map();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}});
 try{
  const {g,city}=mock();const original=g.gaze;assert.equal(g.enterCityFerry(),false);
  city.actor=intoCais(city.actor);city.people=[{id:'test-persistent'}];const point={...city.actor},people=city.people;
  g.updateRoomTarget();assert.equal(g.nearbyInteraction.kind,'city-ferry');g.paused=true;assert.equal(g.interact(),false);g.paused=false;
  assert.ok(g.interact());const sea=g.interior;assert.equal(sea.id,SEA_ID);assert.equal(sea.cityFerryReturn,city);assert.equal(waypointScope(g),SEA_ID);
  assert.equal(seaTarget(sea).key,'board');assert.ok(seaAction(sea,'board'));assert.equal(sea.ashore,null);
  const xp=getAdventureStatus().totalXp;assert.ok(recordSea(sea.book,'notes','coral'));assert.ok(getAdventureStatus().totalXp>xp);
  const total=getAdventureStatus().totalXp;
  // Fixture for return branch; original archipelago test sails to all 3 isles.
  sea.ashore='porto';Object.assign(sea.actor,{x:3.1*U,y:21*U});g.updateRoomTarget();assert.equal(g.nearbyInteraction.label,'E · Voltar ao Novo Santuário');
  assert.ok(g.interact());assert.equal(g.interior,city);assert.equal(g.interior.people,people);assert.equal(city.actor.x,point.x);assert.equal(city.actor.y,point.y);assert.equal(city.actor.h,point.h);assert.deepEqual(g.gaze,original);assert.equal(waypointScope(g),CITY_ID);
  assert.ok(g.interact());assert.deepEqual(g.interior.book,readSeaBook());assert.deepEqual(g.interior.book.notes,['coral']);
  assert.equal(recordSea(g.interior.book,'notes','coral'),false);assert.equal(getAdventureStatus().totalXp,total);
 }finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;}
});
test('Cais: antigo Vale ainda entra pela sua barca e o Porto retorna ao mesmo ator do Vale',()=>{
 const {g}=mock();g.interior=null;Object.assign(g.player,{x:FERRY.x,y:FERRY.y});
 g.nearbyInteraction={kind:'sea-gateway'};assert.ok(g.interact());assert.equal(g.interior.cityFerryReturn,undefined);
 Object.assign(g.interior.actor,{x:3.1*U,y:21*U});g.updateRoomTarget();assert.equal(g.nearbyInteraction.label,'E · Voltar ao Vale');
 assert.ok(g.interact());assert.equal(g.interior,null);assert.equal(g.player.x,FERRY.x);assert.equal(g.player.y,FERRY.y);
});
test('Cais: geometry matches deck, has static hull and bounded mesh count; disposal detaches root',()=>{
 const room=new Group(),built=buildCityFerryScene(room),deck=built.root.getObjectByName('Cais · tábuas seguindo a rampa real');
 assert.ok(deck);const p=deck.geometry.attributes.position;for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i),h=cityFerryDeckTop(x,z,cityGround);
  assert.ok(Math.abs(y-h)<1e-4||Math.abs(y+.085-h)<1e-4);
 }
 let tris=0,meshes=0;built.root.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert.equal(o.castShadow,false);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}assert.ok(!o.isLight);});
 assert.ok(built.root.getObjectByName('Cais · barca amarrada'));assert.ok(tris<9000,tris);assert.ok(meshes<15,meshes);built.dispose();assert.equal(room.children.length,0);
});
