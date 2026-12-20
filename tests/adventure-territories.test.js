import test from 'node:test';
import assert from 'node:assert/strict';
import {ADVENTURE,TERRITORIES,LAIRS} from '../src/data/territories.js';
import {updateEnemies,spawnLevelMilestone} from '../src/systems/Enemies.js';
import {updateCombat} from '../src/systems/Combat.js';
import {recordTerritoryDefeat} from '../src/systems/TerritorialEnemies.js';
import {minimapMarkers} from '../src/ui/HudData.js';
import {getCampaign} from '../src/storage/Campaign.js';

function expedition(x=0,y=0){
  return {mode:ADVENTURE,villageActive:true,state:'playing',campaign:getCampaign(),
    player:{x,y,hp:140,level:1,radius:16,armor:0,inv:0,might:1,facing:0},
    elapsed:0,worldTime:0,width:1280,height:720,spawnTimer:0,
    enemies:[],hazards:[],enemyShots:[],effects:[],floatTexts:[],projectiles:[],weapons:[],drops:[],
    audio:{play(){}},addText(){},burst(){},finish(){this.state='lost';}};
}
const home=id=>TERRITORIES.find(h=>h.id===id);
const member=(g,id)=>g.enemies.find(e=>e.territory.id===id);
function tick(g,n=1,dt=.05){
  for(let i=0;i<n;i++){g.worldTime+=dt;g.elapsed+=dt;updateEnemies(g,dt);}
}
test('passar minutos parado não cria ondas, elites ou monstros ao redor do jogador',()=>{
  const g=expedition(-20*50,23*50);
  tick(g);
  const roster=g.enemies.map(e=>e.id);
  assert.ok(roster.length>0&&roster.length<=TERRITORIES.length);
  for(const time of [75,210,360,600,1200]){
    g.elapsed=time;g.worldTime=time;tick(g,20);
    assert.deepEqual(g.enemies.map(e=>e.id),roster);
    assert.equal(g.eventBanner,undefined);
  }
});
test('monstro neutro ignora contato e armas não disparam contra ele',()=>{
  const h=home('limo-campos'),g=expedition(h.x,h.y);
  tick(g);
  const e=member(g,h.id),hp=e.hp;
  assert.equal(minimapMarkers(g).enemies.some(m=>m.neutral),true);
  g.weapons=['blade','bolt','aura','dagger'].map(id=>({id,level:1,cooldown:0}));
  for(let i=0;i<80;i++){
    Object.assign(g.player,{x:e.x,y:e.y});
    tick(g);updateCombat(g,.05);
  }
  assert.equal(g.player.hp,140);
  assert.equal(e.hp,hp);
  assert.equal(e.territory.state,'idle');
  assert.equal(g.projectiles.length+g.effects.length+g.hazards.length,0);
  assert.ok(Math.hypot(e.x-h.x,e.y-h.y)<45);
});
test('agressivo detecta de perto, desfaz perseguição e volta ao território',()=>{
  const h=home('esqueleto-abadia'),g=expedition(h.x,h.y+525);
  tick(g);
  const e=member(g,h.id);
  assert.equal(e.territory.state,'idle');
  Object.assign(g.player,{x:h.x,y:h.y+135});
  tick(g,12);
  assert.equal(e.territory.state,'chase');
  assert.ok(e.y>h.y+35);
  g.weapons=[{id:'blade',level:1,cooldown:0}];updateCombat(g,.05);
  assert.equal(g.effects.some(e=>e.kind==='slash'),true);
  g.player.y=h.y+650;
  tick(g);
  assert.equal(e.territory.state,'return');
  tick(g,120);
  assert.equal(e.territory.state,'idle');
  assert.ok(Math.hypot(e.x-h.x,e.y-h.y)<19);
});
test('a muralha e o rio impedem engate de perseguição mesmo de perto',()=>{
  const g=expedition(1595,-400);
  g.enemies.push({id:99,type:'skeleton',x:1315,y:-400,hp:45,radius:17,
    speed:70,territory:{id:'river-check',x:1315,y:-400,aggressive:true,notice:300,leash:440,state:'idle',quiet:0}});
  tick(g,15);
  assert.equal(g.enemies[0].territory.state,'idle');
  const h=home('esqueleto-abadia');
  const e=member(g,h.id);
  assert.equal(e,undefined);
  Object.assign(g.player,{x:15,y:100});tick(g,30);
  assert.equal(g.enemies.some(e=>e.territory.state==='chase'),false);
});
test('comuns não voltam em frente ao jogador; a espécie reaparece no mesmo abrigo',()=>{
  const h=home('limo-campos'),g=expedition(h.x,h.y);tick(g);
  const e=member(g,h.id);
  recordTerritoryDefeat(g,e);e.hp=0;
  g.worldTime=400;tick(g);
  assert.equal(member(g,h.id),undefined);
  g.player.y+=1200;tick(g);
  const restored=member(g,h.id);
  assert.ok(restored&&restored.id!==e.id);
  assert.equal(restored.territory.y,h.y);
});
test('nível libera chefes nos covis, sem invocar diante do jogador',()=>{
  const g=expedition(15,100);g.player.level=10;g.elapsed=900;
  assert.equal(spawnLevelMilestone(g,10),null);
  tick(g);
  assert.equal(g.enemies.some(e=>(e.boss||e.miniBoss)&&Math.hypot(e.x-g.player.x,e.y-g.player.y)<900),false);
  for(const site of LAIRS){
    Object.assign(g.player,{x:site.x+700,y:site.y});
    tick(g);
    const e=member(g,site.id+':'+site.first);
    assert.ok(e);
    assert.equal(e.territory.x,site.x);
    assert.equal(e.territory.y,site.y);
    assert.ok(Math.hypot(e.x-site.x,e.y-site.y)<14);
    assert.equal(e.territory.state,'idle');
    assert.equal(e.milestoneLevel,site.first);
  }
});
