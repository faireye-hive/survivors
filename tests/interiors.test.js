import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Raycaster,Vector3} from 'three';
import {DOORS,roomSession,nearRoomExit,moveInRoom,moveAtFacades} from '../src/world/Interiors.js';
import {buildInteriorScene,roomObstacles} from '../src/render/three/InteriorScenes.js';
import {Game} from '../src/engine/Game.js';

test('rooms have separate scenes, cutaway walls, and clear central exit',()=>{
  for(const id of ['house','workshop']){
    const a=buildInteriorScene(id),b=buildInteriorScene(id);
    assert.notEqual(a.scene,b.scene);
    assert.ok(a.cutaway.length);
    assert.ok(a.cutaway.every(node=>node.userData.hideInOverview));
    assert.ok(new Box3().setFromObject(a.room).max.y>2.5);
    const hit=new Raycaster(new Vector3(0,1.45,5),new Vector3(0,0,-1),0,1.2);
    a.scene.updateMatrixWorld(true);
    assert.equal(hit.intersectObject(a.room,true).length,0);
  }
  assert.equal(buildInteriorScene('constructor')??null,null);
});
test('interiors stop at room walls or furniture, preserving the entrance route',()=>{
  const p=roomSession('house',{yaw:1,pitch:.1},roomObstacles('house'));
  p.actor.y=52;
  assert.deepEqual(moveInRoom(p,0,-51),{x:0,y:1});
  const hearth=moveInRoom(p,0,-240);
  assert.ok(hearth.y>-127.5&&hearth.y<-100);
  const side=moveInRoom(p,600,395);
  assert.ok(side.x<228&&side.y<186);
  assert.equal(nearRoomExit({x:0,y:160}),true);
  assert.equal(nearRoomExit({x:82,y:155}),false);
  assert.equal(roomSession('not-a-building',{}),null);
});
test('enter and return preserve the exterior position and independent room state',()=>{
  const game=Object.create(Game.prototype);
  Object.assign(game,{state:'playing',viewMode:'first',paused:false,safeZoneOpen:false,
    player:{x:DOORS.house.x,y:DOORS.house.y+32,vx:0,vy:0,speed:205,radius:16},
    gaze:{yaw:.83,pitch:-.12},worldTime:72,elapsed:63,farm:{},enemies:[{hp:11}],
    ui:{update(){},closeInfo(){}},input:{reset(){},setLookEnabled(){},consumeKey(){return false},held:new Set(),vector(){return{x:0,y:-1}}},
    updateInteractionTarget(){if(this.interior)this.updateRoomTarget();}
  });
  const outdoors={...game.player};
  assert.equal(game.enterRoom('house'),true);
  const z=game.interior.actor.y;
  game.step(.05);
  assert.ok(game.interior.actor.y<z);
  assert.equal(game.elapsed,63);assert.equal(game.worldTime,72);assert.equal(game.enemies[0].hp,11);
  assert.deepEqual(game.player,outdoors);
  assert.equal(game.enterRoom('workshop'),false);
  assert.equal(game.leaveRoom(),true);
  assert.equal(game.interior,null);
  assert.deepEqual(game.player,outdoors);
  assert.deepEqual(game.gaze,{yaw:.83,pitch:-.12});
});
test('exterior building faces remain solid but the front door is reachable',()=>{
  const house=DOORS.house,p={x:house.x,y:-133};
  const q=moveAtFacades(p,{x:p.x,y:-290},16);
  assert.ok(q.y>-196.25&&q.y<-176);
  assert.ok(Math.hypot(q.x-house.x,q.y-house.y)<house.range);
  assert.deepEqual(moveAtFacades({x:8,y:-110},{x:8,y:-260},16),{x:8,y:-260});
});
