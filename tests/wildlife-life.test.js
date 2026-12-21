import test from 'node:test';
import assert from 'node:assert/strict';
import {ADVENTURE,TERRITORIES} from '../src/data/territories.js';
import {createWildlifeLife,restWindow,wildlifeActivityLabel,wildlifeGoal} from '../src/world/WildlifeLife.js';
import {updateTerritoryIntent,moveTerritorialEnemy} from '../src/systems/TerritorialEnemies.js';
import {updateEnemies} from '../src/systems/Enemies.js';
import {insideFortress} from '../src/world/FortressBounds.js';
import {inValleyWater} from '../src/world/ValleyRiver.js';
import {getCampaign} from '../src/storage/Campaign.js';
const pick=id=>TERRITORIES.find(h=>h.id===id);
function game(x,y,now=50){
  return {mode:ADVENTURE,villageActive:true,state:'playing',campaign:getCampaign(),worldTime:now,
    player:{x,y,hp:140,level:1,radius:16,armor:0,inv:0,might:1,facing:0},
    elapsed:0,width:1280,height:720,spawnTimer:0,
    enemies:[],hazards:[],enemyShots:[],effects:[],floatTexts:[],projectiles:[],weapons:[],drops:[],
    audio:{play(){}},addText(){},burst(){},finish(){this.state='lost';}};
}
function resident(id){
  const h=pick(id),g=game(h.x+520,h.y);
  updateEnemies(g,.05);
  const e=g.enemies.find(e=>e.territory.id===id);
  assert.ok(e,id);
  return {g,e,home:e.territory,life:e.territory.life};
}
function advance(g,e,ticks){
  const seen=new Set();
  for(let i=0;i<ticks;i++){
    g.worldTime+=.05;
    if(!updateTerritoryIntent(g,e,.05,false))moveTerritorialEnemy(g,e,.05);
    seen.add(e.territory.life.activity);
    assert.ok(!insideFortress(g,e),'outside the walls');
    assert.ok(!inValleyWater(e.x/50,e.y/50,e.radius/50),'dry footing');
  }
  return seen;
}
test('moradores têm horários estáveis e noturnos trocam o período de sono',()=>{
  const den={id:'exemplo',x:0,y:0};
  const bat=createWildlifeLife(den,'bat',0,()=>true),slime=createWildlifeLife(den,'slime',0,()=>true);
  assert.deepEqual(bat,createWildlifeLife(den,'bat',0,()=>true));
  assert.notEqual(bat.sleepingFrom,slime.sleepingFrom);
  assert.ok(restWindow(bat,bat.sleepingFrom+1)&&!restWindow(bat,slime.sleepingFrom+1));
  assert.ok(restWindow(slime,slime.sleepingFrom+361));
  const sibling=createWildlifeLife({...den,id:'outra-toca'},'slime',0,()=>true);
  assert.notEqual(slime.sleepingFrom,sibling.sleepingFrom);
});
test('um limo caminha, bebe, come e de fato volta à toca quando chega a hora de dormir',()=>{
  const {g,e,home,life}=resident('limo-lago');
  g.worldTime=80;
  life.hunger=.91;life.thirst=.92;
  assert.ok(Math.hypot(life.water.x-home.x,life.water.y-home.y)>15);
  assert.ok(Math.hypot(life.food.x-home.x,life.food.y-home.y)>15);
  const seen=advance(g,e,500);
  for(const a of ['seekWater','drinking','seekFood','eating'])assert.ok(seen.has(a),a);
  assert.ok(life.hunger<.72&&life.thirst<.75);
  Object.assign(e,{x:life.food.x,y:life.food.y});
  g.worldTime=life.sleepingFrom;
  const sleep=advance(g,e,240);
  assert.ok(sleep.has('seekDen')&&sleep.has('sleeping'));
  assert.ok(Math.hypot(e.x-home.x,e.y-home.y)<=1.5);
  assert.equal(e.vx,0);assert.equal(e.vy,0);
  assert.equal(wildlifeActivityLabel(e),'Dormindo na toca');
});
test('a margem do rio é usada se estiver ao alcance; a água real nunca é pisada',()=>{
  const {g,e,life}=resident('limo-rio');
  // The authored bank at this bend is close to its den.
  assert.equal(life.water.source,'river');
  assert.equal(inValleyWater(life.water.x/50,life.water.y/50,e.radius/50),false);
  g.worldTime=76;life.thirst=.93;
  const seen=advance(g,e,230);
  assert.ok(seen.has('drinking'));
  assert.equal(wildlifeActivityLabel({...e,territory:undefined}),null);
});
test('um agressivo acorda para defender o território e volta à sua própria toca',()=>{
  const {g,e,home,life}=resident('esqueleto-abadia');
  g.worldTime=life.sleepingFrom+2;
  advance(g,e,3);
  assert.equal(life.activity,'sleeping');
  g.player.x=home.x;g.player.y=home.y+100;
  updateEnemies(g,.05);
  assert.equal(home.state,'chase');
  assert.equal(life.activity,'alert');
  g.player.y=home.y+580;
  updateEnemies(g,.05);
  assert.equal(home.state,'return');
  assert.equal(life.activity,'seekDen');
});
test('um ponto cortado por uma muralha não prende o monstro atrás dela',()=>{
  const home={id:'vizinho',x:24,y:-16,aggressive:false};
  const life=createWildlifeLife(home,'slime',60,()=>false);
  assert.equal(life.water.source,'den');assert.equal(life.food.source,'den');
  life.thirst=.91;
  const first=wildlifeGoal(life,home,home,60,.05,()=>false);
  assert.equal(first.pace,0);
  assert.equal(life.activity,'drinking');
});

test('a cidade ampliada fica livre de tocas, mas não apaga a vida depois do portão norte',()=>{
  const g=game(-500,-1350);
  g.campaign.farm??={};g.campaign.farm.unlocked=['plot-5','plot-6'];
  updateEnemies(g,.05);
  assert.ok(g.enemies.some(e=>e.territory.id==='morcego-pedreira'));
  for(const id of ['morcego-bosque','limo-mirante','esporo-mirante'])
    assert.ok(!g.enemies.some(e=>e.territory.id===id),id);
  for(const e of g.enemies)assert.equal(insideFortress(g,e.territory),false,e.territory.id);
});
test('só as sentinelas orcs defendem a vila; portão e paliçada limitam a reação',()=>{
  const g=game(63*50,9*50,80);
  updateEnemies(g,.05);
  const sentinels=g.enemies.filter(e=>e.territory.faction==='orc');
  assert.equal(sentinels.length,2);
  assert.ok(sentinels.every(e=>e.territory.state==='idle'&&e.name==='Sentinela orc'));
  const guard=sentinels.find(e=>e.territory.id==='sentinela-orc-oeste');
  // The western wall hides a nearby player unless the line is through the gate.
  Object.assign(g.player,{x:62.75*50,y:3.15*50});updateEnemies(g,.05);
  assert.equal(guard.territory.state,'idle');
  Object.assign(g.player,{x:65.4*50,y:5.35*50});updateEnemies(g,.05);
  assert.equal(guard.territory.state,'chase');
  for(let i=0;i<9;i++)updateEnemies(g,.05);
  Object.assign(g.player,{x:55*50,y:2*50});updateEnemies(g,.05);
  assert.equal(guard.territory.state,'return');
  for(let i=0;i<120;i++)updateEnemies(g,.05);
  assert.equal(guard.territory.state,'idle');
  assert.ok(Math.hypot(guard.x-guard.territory.x,guard.y-guard.territory.y)<15);
  assert.equal(g.enemies.filter(e=>e.territory.faction==='orc').length,2);
});
