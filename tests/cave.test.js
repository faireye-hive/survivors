import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine/Game.js';
import {SEWER_CAVE_LINK,SEWER_DOOR,sewerWalkable} from '../src/world/Sewer.js';
import {CAVE_ID,ABANDONED_ID,CAVE_START,CAVE_LINKS,approachX,nearCaveLink,caveWalkable,caveGround,
  moveInCave,WATER_LEVEL} from '../src/world/Cave.js';
import {buildInteriorScene,roomObstacles} from '../src/render/three/InteriorScenes.js';

test('dá para percorrer o ramal de terra, a ponte e a ilha sem atravessar a água',()=>{
  let actor={...CAVE_START};
  assert.equal(nearCaveLink(actor),'sewer');
  assert.ok(caveWalkable(actor.x,actor.y,16));
  assert.ok(sewerWalkable(SEWER_CAVE_LINK.x,SEWER_CAVE_LINK.y,16));
  for(let y=actor.y-10;y>=CAVE_LINKS.house.y;y-=10){
    const z=y/50,x=z>=17?approachX(z)*50:0;
    actor=moveInCave(actor,x-actor.x,y-actor.y,16);
    assert.ok(Math.hypot(actor.x-x,actor.y-y)<1e-6,[x,y,actor.x,actor.y]);
    assert.ok(caveGround(actor.x/50,actor.y/50)>WATER_LEVEL);
  }
  assert.equal(nearCaveLink(actor),'house');
  const water=moveInCave(actor,800,0,16);
  assert.ok(water.x<250&&water.x>0);
  assert.equal(caveWalkable(490,-300,16),false);
  assert.equal(caveWalkable(1500,-300,16),false);
});

test('da vila à casa e de volta, cada passagem exige proximidade e preserva o lugar anterior',()=>{
  const game=Object.assign(Object.create(Game.prototype),{
    villageActive:true,state:'playing',viewMode:'first',paused:false,safeZoneOpen:false,
    player:{x:SEWER_DOOR.x,y:SEWER_DOOR.y+5,radius:16,speed:205},gaze:{yaw:.23,pitch:.05},worldTime:74,elapsed:68,
    ui:{update(){},closeInfo(){}},input:{reset(){},setLookEnabled(){},consumeKey(){return false},held:new Set(),vector(){return {x:0,y:0}}},
    updateInteractionTarget(){if(this.interior)this.updateRoomTarget();}
  });
  const exterior={...game.player};
  assert.ok(game.enterRoom('sewer'));assert.equal(game.goDeeper(CAVE_ID),false);
  const sewer=game.interior;
  Object.assign(sewer.actor,{x:SEWER_CAVE_LINK.x+16,y:SEWER_CAVE_LINK.y-10});
  game.updateRoomTarget();assert.equal(game.nearbyInteraction.kind,'room-cave');
  assert.ok(game.interact());const cave=game.interior;
  assert.equal(cave.id,CAVE_ID);assert.equal(game.goDeeper(ABANDONED_ID),false);
  Object.assign(cave.actor,{x:7,y:CAVE_LINKS.house.y+24});
  game.updateRoomTarget();assert.equal(game.nearbyInteraction.kind,'room-abandoned');
  assert.equal(game.leaveRoom(),false);assert.ok(game.interact());
  assert.equal(game.interior.id,ABANDONED_ID);
  game.step(.05);assert.equal(game.worldTime,74);assert.equal(game.elapsed,68);
  assert.ok(game.leaveRoom());assert.equal(game.interior,cave);
  assert.equal(cave.actor.x,7);
  Object.assign(cave.actor,CAVE_LINKS.sewer);
  assert.ok(game.leaveRoom());assert.equal(game.interior,sewer);
  assert.equal(sewer.actor.x,SEWER_CAVE_LINK.x+16);
  assert.deepEqual(game.player,exterior);
});

test('caverna e casa têm cenas próprias, piso finito e corte de câmera',()=>{
  const cave=buildInteriorScene(CAVE_ID),house=buildInteriorScene(ABANDONED_ID);
  assert.notEqual(cave.scene,house.scene);
  assert.ok(roomObstacles(ABANDONED_ID).length>=3);
  assert.ok(cave.cutaway.length>=3);
  assert.ok(cave.room.children.length<12);
  for(const room of [cave.room,house.room])room.traverse(node=>{
    if(!node.isMesh)return;
    assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(node.userData.ownGeometry&&node.userData.ownMaterial);
    node.geometry.dispose();node.material.dispose();
  });
  house.shadow.dispose();
});
