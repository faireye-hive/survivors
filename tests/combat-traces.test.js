import test from 'node:test';
import assert from 'node:assert/strict';
import {updateCombat} from '../src/systems/Combat.js';
import {updateEnemyShots,fireBossNova} from '../src/systems/Enemies.js';
const mob=(id,x,y,radius=8)=>({id,x,y,radius,hp:100,territory:{state:'chase'}});
const run=(enemies=[])=>({mode:'adventure',villageActive:false,viewMode:'overhead',
 player:{x:0,y:0,facing:0,might:1,armor:2,hp:100,inv:0,radius:16},enemies,weapons:[],projectiles:[],enemyShots:[],
 effects:[],floatTexts:[],audio:{play(){}},addText(){},burst(){},finish(){}});
const shot=(o={})=>({kind:'bolt',x:0,y:0,vx:500,vy:0,radius:4,damage:12,pierce:0,life:1,hitIds:new Set(),...o});
test('magia alinhada com os pés acerta um alvo lateral pequeno sem depender do lado',()=>{
 const g=run([mob(1,100,0)]);g.weapons=[{id:'bolt',level:1,cooldown:0}];
 for(let i=0;i<15;i++)updateCombat(g,.02);
 assert.equal(g.enemies[0].hp,74);
});
test('primeira pessoa favorece o alvo visível; costas não gastam a recarga, aura continua circular',()=>{
 const front=mob(1,0,-75),back=mob(2,0,44),g=run([back,front]);g.viewMode='first';g.gaze={yaw:0};
 g.weapons=[{id:'blade',level:1,cooldown:0}];updateCombat(g,.01);
 assert.equal(front.hp,72);assert.equal(back.hp,100);
 g.enemies=[back];g.weapons[0].cooldown=0;updateCombat(g,.01);assert.equal(back.hp,100);
 assert.ok(g.weapons[0].cooldown<.2);
 g.weapons=[{id:'aura',level:1,cooldown:0}];updateCombat(g,.01);assert.equal(back.hp,84);
});
test('projétil atinge o primeiro alvo no trajeto e ignora a ordem de inserção; perfuração não duplica acertos',()=>{
 const far=mob(1,69,0),near=mob(2,30,0),g=run([far,near]);g.projectiles=[shot()];
 updateCombat(g,.20);assert.deepEqual([near.hp,far.hp],[88,100]);
 g.projectiles=[shot({pierce:1})];updateCombat(g,.052);updateCombat(g,.1);
 assert.deepEqual([near.hp,far.hp],[76,88]);assert.equal(g.projectiles.length,0);
});
test('fim da vida corta o trajeto sem apagar acerto anterior à expiração',()=>{
 const near=mob(1,24,0),far=mob(2,72,0),g=run([near,far]);g.projectiles=[shot({pierce:5,life:.08})];
 updateCombat(g,.3);assert.deepEqual([near.hp,far.hp],[88,100]);assert.equal(g.projectiles.length,0);
});
test('paliçada orc bloqueia seleção e projéteis dos dois lados, mas uma abertura real deixa o tiro passar',()=>{
 for(const [z,blocked] of [[8,true],[4.5,false]]){
 const foe=mob(1,65.1*50,z*50),g=run([foe]);Object.assign(g.player,{x:63*50,y:z*50});
 g.weapons=[{id:'bolt',level:1,cooldown:0}];updateCombat(g,0);
 assert.equal(g.projectiles.length,blocked?0:1);g.weapons=[];
 g.projectiles=[shot({x:g.player.x,y:g.player.y})];updateCombat(g,.24);assert.equal(foe.hp,blocked?100:88);
 g.enemyShots=[{x:foe.x,y:foe.y,vx:-500,vy:0,radius:4,damage:12,life:1}];
 updateEnemyShots(g,.24);assert.equal(g.player.hp,blocked?100:90);
 }
});
test('nova do chefe nasce no chão do dono e atravessar o jogador entre quadros respeita armadura e recuperação',()=>{
 const g=run();fireBossNova(g,{x:110,y:62,hp:12,maxHp:12,damage:15,id:1});
 assert.ok(g.enemyShots.every(pr=>pr.x===110&&pr.y===62));
 g.enemyShots=[{x:-50,y:0,vx:500,vy:0,radius:4,damage:12,life:.17}];
 updateEnemyShots(g,.25);assert.equal(g.player.hp,90);assert.ok(g.player.inv>0);
});
