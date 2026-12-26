import test from 'node:test';
import assert from 'node:assert/strict';
import {ROAD_DISCOVERIES,ROAD_DISCOVERY_REWARD,normalizeRoadDiscoveries,roadDiscovered,roadDiscoveryTarget,visitRoadDiscovery} from '../src/world/CityRoadDiscoveries.js';
import {CITY_ID,cityGround,cityRoom,moveInCity,CITY_UNIT} from '../src/world/SantuarioCity.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../src/world/CityRoads.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
const at=(s,add=0)=>({id:CITY_ID,actor:{x:s.x*CITY_UNIT,y:s.z*CITY_UNIT,h:cityGround(s.x,s.z)+.055+add}});
const memory=()=>{const m=new Map();return {setItem:(k,v)=>m.set(k,v),getItem:k=>m.get(k)??null}};
test('three actual reachable discoveries and a single completion prize, preserved across saves',()=>{
 const s=memory(),wallet={coins:32,stock:{water:1},other:{preserve:true}},g={state:'playing',town:{wallet}};
 assert.equal(ROAD_DISCOVERIES.length,3);assert.equal(new Set(ROAD_DISCOVERIES.map(p=>p.id)).size,3);
 assert.ok(CITY_ROAD_LINES.length>=30);
 for(const p of ROAD_DISCOVERIES){
  assert.ok([p.x,p.z].every(Number.isFinite));assert.ok(p.name&&p.description);
  g.interior=at(p);assert.ok(roadDiscoveryTarget(g.interior,wallet,p.id),p.id);
  assert.ok(cityRoadDistance(p.x,p.z)<4.5,p.id);
  const before=structuredClone(wallet);
  assert.equal(visitRoadDiscovery(g,p.id,()=>false).ok,false);
  assert.deepEqual(wallet,before);
  assert.equal(visitRoadDiscovery(g,p.id,w=>saveTownWallet(w,s)).changed,true);
  assert.equal(roadDiscovered(loadTownWallet(s),p.id),true);
  assert.equal(visitRoadDiscovery(g,p.id,w=>saveTownWallet(w,s)).changed,false);
 }
 assert.equal(wallet.coins,32+ROAD_DISCOVERY_REWARD);
 assert.ok(wallet.roadDiscoveries.rewarded);
 assert.equal(loadTownWallet(s).coins,wallet.coins);
 assert.deepEqual(loadTownWallet(s).roadDiscoveries,wallet.roadDiscoveries);
 assert.deepEqual(wallet.other,{preserve:true});
});
test('discovery rejects stale/higher floor/paused/future saves and sanitizes duplicated records',()=>{
 const p=ROAD_DISCOVERIES[0],wallet={coins:32},g={state:'playing',town:{wallet},interior:at(p)};
 let writes=0;const save=()=>{writes++;return true};
 for(const change of [{state:'menu'},{paused:true},{safeZoneOpen:true},{interior:at(p,2)},{interior:cityRoom({yaw:0},{home:true})},{interior:{...at(p),id:'eco'}}])assert.equal(visitRoadDiscovery({...g,...change},p.id,save).ok,false);
 assert.equal(visitRoadDiscovery({...g,town:{wallet:{coins:32,roadDiscoveries:{version:2,seen:[]}}}},p.id,save).ok,false);
 assert.equal(writes,0);
 assert.deepEqual(normalizeRoadDiscoveries({version:1,seen:[p.id,p.id,'fake'],rewarded:false}),{version:1,seen:[p.id],rewarded:false});
});
