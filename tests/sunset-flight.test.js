import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ROOST,MARKS,FLIGHT_MARKS,AIRSPACE,eagleAction,flightMemory,tickFlight,advanceFlight,roostTarget,trackPoint,walkPastRoost,adjustFlightHeight} from '../src/world/SunsetFlight.js';
import {eagle,poseEagle} from '../src/render/three/assets/flight/EagleArt.js';
import * as T from 'three';
import {canUseCombatActions} from '../src/systems/Combat.js';
import {Game} from '../src/engine/Game.js';
import {createTownLife} from '../src/world/TownLife.js';
import {valleyElapsed} from '../src/world/ValleyClock.js';

const storage=()=>{const s=new Map();return {getItem:k=>s.get(k),setItem:(k,v)=>s.set(k,v)};};
const game=(cls='ranger')=>({state:'playing',villageActive:true,player:{classId:cls,x:ROOST.x*50,y:ROOST.z*50,inv:0},ui:{update(){},closeInfo(){}},worldTime:0,
  input:{consumeKey:()=>false,vector:()=>({x:0,y:0}),reset(){}},syncLook(){},updateInteractionTarget(){},gaze:{yaw:.12,pitch:-.02},interactionMessageTime:0});

test('permission: ranger can ride immediately; others read invitation only at the roost and retain it on reload',()=>{
  const store=storage(),g=game('mage');assert.match(roostTarget(g).label,/convite/);
  g.player.y+=999;assert.equal(eagleAction(g,store),false);g.player.y=ROOST.z*50;
  assert.ok(eagleAction(g,store));assert.equal(g.eagleFlight,undefined);
  const loaded=flightMemory(store);assert.deepEqual(loaded,{invited:true,best:0});g.eagleJournal=loaded;assert.match(roostTarget(g).label,/Montar/);
  assert.ok(eagleAction(g,store));const r=game();assert.ok(eagleAction(r,storage()));assert.equal(r.eagleFlight.phase,'launch');
  const busy=game();for(const key of ['paused','safeZoneOpen','interior']){busy[key]=true;assert.equal(eagleAction(busy,store),false);busy[key]=false;}
});

const launch=(g,store)=>{eagleAction(g,store);for(let i=0;i<80&&g.eagleFlight.phase==='launch';i++)tickFlight(g,.04,store);assert.equal(g.eagleFlight.phase,'cruise');return g.eagleFlight;};
const move=(f,seconds,v={},lift=0)=>{for(let i=0;i<Math.round(seconds/.02);i++)advanceFlight(f,.02,v,lift);};
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));

test('arcade: launch into a hover, move only when commanded, reverse, rotate without flying forward, brake on release',()=>{
  const g=game(),f=launch(g,storage()),x=f.x,z=f.z;
  move(f,3);assert.deepEqual([f.x,f.z,f.height],[x,z,13]);
  move(f,1,{x:1,y:0});assert.equal(f.x,x);assert.equal(f.z,z);assert.ok(f.yaw< -2.5);
  f.yaw=0;move(f,1,{x:0,y:-1});assert.ok(f.z>z+5.5);
  const moving=f.z;move(f,.4);assert.equal(f.speed,0);assert.ok(f.z-moving<1);
  const stopped=f.z;move(f,1);assert.equal(f.z,stopped);
  move(f,1,{x:0,y:1});assert.ok(f.z<stopped-2.8);assert.ok(f.height===13);
  assert.equal(canUseCombatActions(g),false);
});

test('three currents remain independently retriable and the entire course is flyable in arbitrary order',()=>{
  const store=storage(),g=game(),f=launch(g,store),home=[f.homeX,f.homeY];
  for(const index of [2,0,1]){
    const m=FLIGHT_MARKS[index];
    f.targetHeight=m.height;
    // Steer using the same normalized directional input as a joystick player.
    for(let i=0;i<1000&&!(f.claimed&(1<<index));i++){
      const dx=m.x-f.x,dz=m.z-f.z,err=angle(Math.atan2(dx,dz)-f.yaw);
      const forward=Math.abs(err)<.34&&Math.hypot(dx,dz)>1.5;
      advanceFlight(f,.02,{x:Math.max(-1,Math.min(1,-err*3)),y:forward?-.8:0});
    }
    assert.ok(f.claimed&(1<<index),m.name);
  }
  assert.equal(f.seals,3);assert.equal(f.phase,'cruise');move(f,40);assert.equal(f.phase,'cruise');
  assert.equal(f.seals,3);assert.ok(eagleAction(g,store));
  for(let i=0;i<1200&&g.eagleFlight;i++)tickFlight(g,.04,store);
  assert.equal(g.eagleFlight,null);assert.deepEqual(flightMemory(store),{invited:false,best:3});
  assert.deepEqual([g.player.x,g.player.y],home);assert.equal(g.interior,undefined);assert.deepEqual(g.gaze,{yaw:.12,pitch:-.02});
});

test('altitude uses separate keyboard and touch commands, clamps and holds after releasing',()=>{
  const g=game(),f=launch(g,storage());
  assert.ok(adjustFlightHeight(g,2));move(f,.5);assert.equal(f.height,15);
  move(f,10,{},1);assert.equal(f.height,AIRSPACE.maxHeight);
  move(f,10,{},-1);assert.equal(f.height,AIRSPACE.minHeight);
  move(f,2);assert.equal(f.height,AIRSPACE.minHeight);
  g.paused=true;assert.equal(adjustFlightHeight(g,2),false);g.paused=false;
  g.input.held=new Set(['Space']);for(let i=0;i<40;i++)tickFlight(g,.04,storage());
  assert.ok(f.height>AIRSPACE.minHeight+5);
  g.input.held=new Set(['ShiftLeft']);for(let i=0;i<40;i++)tickFlight(g,.04,storage());
  assert.equal(f.height,AIRSPACE.minHeight);
});

test('first person mouse steering follows the gaze, and the village clock advances in flight',()=>{
  const g=game();g.viewMode='first';g.town=createTownLife();g.calendarSavedTick=g.town.economy.tick;g.artCooldown=2;
  const f=launch(g,storage()),yaw=f.yaw;
  Game.prototype.turnView.call(g,400,0);
  assert.notEqual(f.yaw,yaw);
  g.input.held=new Set();g.turnView=(dx,dy)=>Game.prototype.turnView.call(g,dx,dy);const before=valleyElapsed(g.town.economy);
  for(let i=0;i<50;i++)Game.prototype.step.call(g,.04);
  assert.ok(valleyElapsed(g.town.economy)>before);assert.ok(g.artCooldown<.1);
});
test('free recovery: request landing on takeoff or cruise, no jumping into rooms, no midair save',()=>{
  for(const steps of [0,20,350]){
    const store=storage(),g=game();eagleAction(g,store);
    for(let i=0;i<steps;i++)tickFlight(g,.04,store);
    assert.ok(eagleAction(g,store));assert.equal(g.eagleFlight.phase,'return');assert.equal(eagleAction(g,store),false);
    for(let i=0;i<500&&g.eagleFlight;i++)tickFlight(g,.04,store);
    assert.equal(g.eagleFlight,null);assert.equal(g.player.x,ROOST.x*50);assert.ok(!Object.hasOwn(flightMemory(store),'height'));
  }
  const c=trackPoint(0),end=trackPoint(1);assert.ok(Math.hypot(c.x-end.x,c.z-end.z)<1e-6);
});

test('invalid and stuck input cannot escape the finite training region; turn back and land from a boundary',()=>{
  const g=game(),store=storage(),f=launch(g,store),before=f.time;
  advanceFlight(f,Infinity,{x:NaN,y:NaN});assert.equal(f.time,before);
  f.yaw=0;move(f,20,{x:0,y:-37},22);
  assert.equal(f.z,AIRSPACE.bottom);assert.equal(f.limit,true);assert.equal(f.height,AIRSPACE.maxHeight);
  for(const yaw of [Math.PI/2,Math.PI,-Math.PI/2]){
    f.yaw=yaw;move(f,20,{x:0,y:-37});
    assert.ok(f.x>=AIRSPACE.left&&f.x<=AIRSPACE.right&&f.z>=AIRSPACE.top&&f.z<=AIRSPACE.bottom);
  }
  assert.ok(eagleAction(g,store));
  for(let i=0;i<800&&g.eagleFlight;i++)tickFlight(g,.04,store);
  assert.equal(g.eagleFlight,null);
});

test('real Blender eagle: single indexed skinned draw, finite resting deformation, individual articulations for wings, tail, head and feet',()=>{
  const b=eagle(),m=b.userData.mesh,g=m.geometry,rig=b.userData.bones,p=g.attributes.position;
  assert.equal(m.skeleton.bones.length,9);assert.ok(Math.max(...g.index.array)<p.count);assert.ok(g.index.count/3<18000);
  const n=new T.Vector3(),r=new T.Vector3();m.updateMatrixWorld(true);m.skeleton.update();
  for(let i=0;i<p.count;i+=27)assert.ok(m.applyBoneTransform(i,n.fromBufferAttribute(p,i)).distanceTo(r.fromBufferAttribute(p,i))<1e-5);
  poseEagle(b,1,false);const fold=rig.wingR.rotation.y;poseEagle(b,1,true);assert.ok(rig.wingR.rotation.y<fold*.2);assert.ok(rig.legR.rotation.x>.5);
  m.skeleton.dispose();m.geometry.dispose();m.material.dispose();
});

test('stone perch stops at its rim and lets old player locations move outward',()=>{
 const home={x:ROOST.x*50,y:ROOST.z*50},p={x:home.x,y:home.y+75},next={x:home.x,y:home.y+25};
 const stop=walkPastRoost(p,next,16);assert.ok(stop.y>next.y&&stop.y<p.y);
 assert.deepEqual(walkPastRoost(home,next,16),next);
});
