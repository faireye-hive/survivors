import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnEnemy,updateEnemies} from '../src/systems/Enemies.js';
import {insideFortress,fortressRects} from '../src/world/FortressBounds.js';
import {PATROL_LIMIT,PERIMETER_LIMIT,perimeterCounts,updatePatrolSpawns,moveWithPerimeterCap} from '../src/systems/Patrols.js';

const seedRandom=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const game=()=>({state:'playing',width:720,height:480,elapsed:220,spawnTimer:.01,
  player:{x:0,y:0,level:5,hp:1000,radius:16,inv:0,armor:0},
  enemies:[],hazards:[],enemyShots:[],campaign:{fortresses:[{}]},audio:{play(){}},
  addText(){},burst(){},finish(){this.state='dead';}
});

test('dez minutos protegidos: só patrulhas, sem incursão, dano ou ciclo acumulado',t=>{
  const g=game(),original=Math.random;Math.random=seedRandom(7);
  t.after(()=>{Math.random=original;});
  const seen=new Set();let peak=0,min=Infinity;
  for(let i=0;i<12000;i++){
    updateEnemies(g,.05);
    for(const e of g.enemies)seen.add(e.id);
    assert.ok(g.enemies.every(e=>e.patrol&&!insideFortress(g,e)));
    assert.ok(perimeterCounts(g,fortressRects(g))[0]<=PERIMETER_LIMIT);
    peak=Math.max(peak,g.enemies.length);min=Math.min(min,g.enemies.length);
  }
  assert.ok(seen.size>=5,`expected patrol turnover, got ${seen.size}`);
  assert.equal(min,0);assert.ok(peak<=PATROL_LIMIT);
  assert.equal(g.player.hp,1000);
  assert.equal(g.spawnTimer,.01);
  assert.equal(g.encountersSeen,undefined);
});

test('chefe e perseguidor se afastam; nenhum ataque carregado cruza a proteção',()=>{
  const g=game();
  const edge=fortressRects(g)[0].right;
  const boss=spawnEnemy(g,'colossus',{position:{x:edge+110,y:0}});
  const common=spawnEnemy(g,'spore',{position:{x:edge+85,y:0}});
  boss.novaWarmup=.01;boss.rushWarmup=.01;boss.rushTime=.7;common.sporeTimer=.01;
  updateEnemies(g,.05);
  assert.ok(boss.x>edge+110);
  assert.ok(common.x>edge+85);
  assert.equal(g.enemyShots.length,0);
  assert.equal(g.hazards.length,0);
  assert.equal(boss.novaWarmup,0);
  assert.equal(boss.rushTime,0);
});

test('lotação impede outro perseguidor de entrar no anel, sem remover do mapa',()=>{
  const rects=[{left:-300,right:300,top:-165,bottom:165}];
  const enemies=Array.from({length:PERIMETER_LIMIT},(_,i)=>({id:i,x:440,y:i*20,hp:10}));
  const approaching={id:20,x:566,y:0,hp:10,vx:-75,vy:0,speed:75};
  const g={enemies:[...enemies,approaching]},counts=perimeterCounts(g,rects);
  moveWithPerimeterCap(approaching,.1,rects,counts,()=>{});
  assert.ok(approaching.x>=566);
  assert.equal(perimeterCounts(g,rects)[0],PERIMETER_LIMIT);
  assert.equal(g.enemies.length,PERIMETER_LIMIT+1);
});

test('patrulha não aparece diante do jogador nem ao explorar longe',()=>{
  const rects=[{left:-300,right:300,top:-165,bottom:165}];
  const g={player:{x:2000,y:0},patrolTimer:0,enemies:[]};
  let calls=0;
  const spawn=()=>{calls++;return {};};
  updatePatrolSpawns(g,.1,rects,[0],spawn,seedRandom(1));
  assert.equal(calls,0);
  g.player.x=0;
  const veryWideCamera={matrixWorldInverse:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,-100,1]},
    projectionMatrix:{elements:[.1,0,0,0,0,.1]}};
  g.renderer={camera:veryWideCamera};
  updatePatrolSpawns(g,.1,rects,[0],spawn,seedRandom(2));
  assert.equal(calls,0);
});

test('retomar fora da fortaleza mantém o gatilho da expedição',()=>{
  const g=game();
  updateEnemies(g,.05);
  g.player.x=5400;
  updateEnemies(g,.05);
  assert.ok(g.enemies.some(e=>!e.patrol));
  assert.ok(g.encountersSeen.size>0);
});

test('alternar entre portão e expedição não acumula criaturas no perímetro',t=>{
  const g=game(),original=Math.random;Math.random=seedRandom(41);
  t.after(()=>{Math.random=original;});
  const rects=fortressRects(g),edge=rects[0].right;
  for(let i=0;i<4800;i++){
    const advancing=Math.floor(i/180)%2!==0;
    g.player.x=edge+(advancing?100:-35);
    if(advancing)g.elapsed+=.05;
    g.player.inv=100; // test isolation: focus on density, not hero survivability outdoors
    updateEnemies(g,.05);
    assert.ok(perimeterCounts(g,rects)[0]<=PERIMETER_LIMIT);
  }
  assert.ok(g.encountersSeen.size>0);
});
