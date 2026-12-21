import test from 'node:test';
import assert from 'node:assert/strict';
import {DAO_RUINS,DAO_PANELS,DAO_STATUES,DAO_COLUMNS,DAO_WALLS,daoBlocked,daoReadTarget} from '../src/world/DaoRuins.js';
import {EXPLORATION_BY_ID,moveAtExplorationWall,explorationBlocked,loadDiscoveries} from '../src/world/Exploration.js';
import {Game} from '../src/engine/Game.js';
import {SEWER_HATCHES} from '../src/world/Sewer.js';
import {TERRITORIES,LAIRS} from '../src/data/territories.js';
import {daoReserve} from '../src/world/DaoRuins.js';
import {METEOR,meteorDistance} from '../src/world/Meteor.js';

const {x,z,unit:U}=DAO_RUINS;
const at=(a,b)=>({x:(x+a)*U,y:(z+b)*U});
test('pátio e acessos ficam livres; paredes, pilares e pedestais têm colisão',()=>{
  assert.ok(meteorDistance(x,z)-METEOR.outer>7.5);
  assert.ok([...SEWER_HATCHES,...TERRITORIES,...LAIRS].every(p=>!daoReserve(p.x/U,p.y/U,.5)));
  assert.ok(EXPLORATION_BY_ID[DAO_RUINS.id]);
  for(const [a,b] of [[0,3],[0,0],[0,-4.9],[-4.55,-2.9],[4.55,-2.9]])assert.equal(daoBlocked(x+a,z+b,.32),false);
  for(const o of [...DAO_WALLS,...DAO_COLUMNS,...DAO_STATUES]){
    const p=at(o.x,o.z);
    assert.ok(explorationBlocked(p.x,p.y,16));
  }
  const p=at(0,-4.6),to=at(0,-6.77);
  const end=moveAtExplorationWall(p,to,16);
  assert.ok(end.y>to.y+20&&!explorationBlocked(end.x,end.y,16));
});
test('cada inscrição tem leitura acessível só diante da sua parede',()=>{
  for(const panel of DAO_PANELS){
    assert.ok(daoReadTarget(at(panel.x,panel.z+1.2),panel));
    assert.equal(daoReadTarget(at(panel.x,panel.z-.9),panel),null);
    assert.equal(daoReadTarget(at(panel.x+2,panel.z+.5),panel),null);
    assert.ok(panel.lines.at(-1).endsWith('…'));
  }
});
test('interagir lê o trecho exato, registra a descoberta e rejeita ação fora de alcance',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const memory=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}});
  try{
    const game=Object.create(Game.prototype);
    Object.assign(game,{state:'playing',villageActive:true,discoveries:new Set(),updateInteractionTarget(){},
      ui:{update(){}},audio:{count:0,play(){this.count++;}}});
    for(const q of DAO_PANELS){
      game.player=at(q.x,q.z+1.2);
      game.nearbyInteraction={kind:'dao-reading',key:q.id};
      assert.equal(game.interact(),true);
      assert.equal(game.interactionMessage,'“'+q.lines.join(' ')+'”');
      assert.equal(game.interactionMessageTime,13);
      game.player=at(q.x,q.z-1);
      assert.equal(game.interact(),false);
      game.interior={id:'eco'};game.player=at(q.x,q.z+1.2);
      assert.equal(game.interact(),false);game.interior=null;
    }
    assert.equal(game.audio.count,1);
    assert.ok(loadDiscoveries().has(DAO_RUINS.id));
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  }
});
