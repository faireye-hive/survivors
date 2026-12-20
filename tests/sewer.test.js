import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine/Game.js';
import {nearVillageFrontier} from '../src/world/Village.js';
import {SEWER_CELL,SEWER_DOOR,SEWER_EXITS,SEWER_START,SEWER_TILES,moveInSewer,sewerExitNear,sewerWalkable} from '../src/world/Sewer.js';
import {buildInteriorScene} from '../src/render/three/InteriorScenes.js';

test('a rede tem ciclo, três saídas remotas e caminhos que cabem no personagem',()=>{
  const tiles=new Map(SEWER_TILES.map(p=>[p.x+','+p.y,p]));
  const start=SEWER_EXITS[0],queue=[start],dist=new Map([[start.x+','+start.y,0]]);
  let connections=0;
  for(let index=0;index<queue.length;index++){
    const tile=queue[index],k=tile.x+','+tile.y;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=tile.x+dx*SEWER_CELL,y=tile.y+dy*SEWER_CELL,id=x+','+y;
      if(!tiles.has(id))continue;
      connections++;
      const next=moveInSewer(tile,dx*SEWER_CELL,dy*SEWER_CELL,16);
      assert.ok(Math.hypot(next.x-x,next.y-y)<1e-7);
      if(!dist.has(id)){dist.set(id,dist.get(k)+1);queue.push(tiles.get(id));}
    }
  }
  assert.equal(dist.size,SEWER_TILES.length);
  assert.ok(connections/2>=dist.size+3);
  for(const exit of SEWER_EXITS){
    assert.equal(sewerExitNear(exit)?.id,exit.id);
    if(!exit.surface)continue;
    assert.ok(dist.get(exit.x+','+exit.y)>8);
    assert.ok(Math.hypot(exit.surface.x,exit.surface.y)>1700);
    assert.equal(nearVillageFrontier({villageActive:true},exit.surface),false);
  }
  assert.ok(sewerWalkable(SEWER_START.x,SEWER_START.y,16));
});

test('paredes bloqueiam movimento longo e diagonal nos cantos',()=>{
  const stopped=moveInSewer(SEWER_START,650,0,16);
  assert.ok(stopped.x>0&&stopped.x<70);
  let p=SEWER_START;
  for(let i=0;i<40;i++){
    p=moveInSewer(p,i%2===0?157:-52,i%3===0?-149:91,16);
    assert.ok(sewerWalkable(p.x,p.y,16));
  }
  assert.equal(sewerExitNear({x:0,y:0}),null);
});

function mockGame(){
  return Object.assign(Object.create(Game.prototype),{
    villageActive:true,state:'playing',viewMode:'first',paused:false,safeZoneOpen:false,
    player:{x:SEWER_DOOR.x,y:SEWER_DOOR.y+20,speed:205,radius:16},gaze:{yaw:.8,pitch:.1},
    worldTime:150,elapsed:130,
    ui:{update(){},closeInfo(){}},
    input:{reset(){},setLookEnabled(){},consumeKey(){return false},held:new Set(),vector(){return {x:0,y:-1}}},
    updateInteractionTarget(){if(this.interior)this.updateRoomTarget();}
  });
}
test('E só deixa subir na escada escolhida, sem alterar a posição durante a travessia',()=>{
  for(const exit of SEWER_EXITS){
    const game=mockGame(),start={...game.player},gaze={...game.gaze};
    assert.equal(game.enterRoom('sewer'),true);
    game.step(.05);
    assert.equal(game.worldTime,150);assert.equal(game.elapsed,130);
    assert.deepEqual(game.player,start);
    Object.assign(game.interior.actor,{x:0,y:0});
    game.updateRoomTarget();
    assert.equal(game.leaveRoom(),false);
    Object.assign(game.interior.actor,{x:exit.x,y:exit.y});
    game.updateRoomTarget();
    assert.match(game.interactionHint,new RegExp(exit.name));
    assert.equal(game.interact(),true);
    assert.equal(game.interior,null);
    if(exit.surface){
      assert.equal(game.player.x,exit.surface.x);
      assert.equal(game.player.y,exit.surface.y);
      assert.equal(game.gaze.yaw,exit.surface.yaw);
    }else{
      assert.deepEqual(game.player,start);
      assert.deepEqual(game.gaze,gaze);
    }
    assert.equal(game.leaveRoom(),false);
  }
  const away=mockGame();away.player.x=600;
  assert.equal(away.enterRoom('sewer'),false);
});

test('a cena do esgoto usa poucas malhas e pode esconder a abóbada',()=>{
  const scene=buildInteriorScene('sewer');
  assert.ok(scene.sewer);
  assert.equal(scene.cutaway.length,2);
  assert.equal(scene.room.children.length,6);
  assert.ok(scene.scene.children.filter(o=>o.isPointLight).length<=13);
  for(const mesh of scene.room.children){
    assert.ok(mesh.userData.ownGeometry&&mesh.userData.ownMaterial);
    const {position,normal,color}=mesh.geometry.attributes;
    assert.equal(position.count,normal.count);
    assert.equal(position.count,color.count);
    assert.ok(position.array.every(Number.isFinite));
    mesh.geometry.dispose();mesh.material.dispose();
  }
});
