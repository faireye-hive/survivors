import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ROOST,MARKS,eagleAction,flightMemory,tickFlight,advanceFlight,roostTarget,trackPoint,walkPastRoost} from '../src/world/SunsetFlight.js';
import {eagle,poseEagle} from '../src/render/three/assets/flight/EagleArt.js';
import * as T from 'three';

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

test('course stays outside the village/gates, lateral and altitude controls are bounded and all three currents are reachable',()=>{
  const store=storage(),g=game();eagleAction(g,store);
  let done=false;const f=g.eagleFlight,home=[g.player.x,g.player.y];
  for(let i=0;i<1600&&!done;i++){
    const m=MARKS.find((_,j)=>!(f.crossed&1<<j));
    const v=m?{x:Math.sign(m.offset-f.lane),y:Math.sign(f.height-m.height)}:{x:0,y:0};
    g.input.vector=()=>v;tickFlight(g,.04,store);done=!g.eagleFlight;
    if(f.phase==='cruise'){assert.ok(f.height>=10&&f.height<=20);assert.ok(f.lane>=-3.3&&f.lane<=3.3);assert.ok(f.x>9&&f.x<46&&f.z>7&&f.z<46);}
  }
  assert.equal(done,true);assert.equal(f.seals,3);assert.deepEqual(flightMemory(store),{invited:false,best:3});
  assert.deepEqual([g.player.x,g.player.y],home);assert.equal(g.interior,undefined);assert.deepEqual(g.gaze,{yaw:.12,pitch:-.02});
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

test('invalid and stuck input cannot escape the training airspace; the eagle returns without input',()=>{
  const g=game();eagleAction(g,storage());const f=g.eagleFlight;
  advanceFlight(f,Infinity,{x:NaN,y:NaN});assert.equal(f.time,0);
  let ended=false;for(let i=0;i<1700&&!ended;i++){ended=advanceFlight(f,.065,{x:22,y:-37});assert.ok(f.height<=20);assert.ok(Math.abs(f.lane)<=3.3);}
  assert.ok(ended);assert.equal(f.seals,0);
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
