import {isAdventure} from '../data/territories.js';
import {canAutoTarget,recordTerritoryDefeat} from './TerritorialEnemies.js';
import { WEAPONS } from '../data/weapons.js';
import { normalize } from '../core/math.js';
import {creditGold} from '../storage/Profile.js';
import {FIRST} from '../core/CameraView.js';
import {impactFraction,blockedShot,atFraction} from './CombatTrace.js';

function nearest(g,range,area=false,includeRadius=false){
  let found=null,best=Infinity;
  const directional=!area&&isAdventure(g)&&g.viewMode===FIRST&&Number.isFinite(g.gaze?.yaw);
  const lookX=directional?Math.sin(g.gaze.yaw):0,lookY=directional?-Math.cos(g.gaze.yaw):0;
  for(const e of g.enemies){
    if(e.hp<=0||!canAutoTarget(g,e))continue;
    const dx=e.x-g.player.x,dy=e.y-g.player.y,d=Math.hypot(dx,dy);
    if(d>range+(includeRadius?e.radius:0))continue;
    const alignment=directional&&d>0?(lookX*dx+lookY*dy)/d:1;
    // In first person directional attacks favour the view, not a pursuer at
    // the player's back. An aura and the overhead mode still cover all sides.
    if(alignment<.34)continue;
    const score=d*(1+.8*(1-alignment));
    if(score<best&&!blockedShot(g,g.player,e)){best=score;found=e;}
  }
  return found;
}
export function defeatEnemy(g,e){
  if(e.rewarded)return;e.rewarded=true;
  recordTerritoryDefeat(g,e);
  g.kills++;g.drops.push({x:e.x,y:e.y,kind:'xp',value:e.xp,life:80});
  const reward=e.boss?35:e.miniBoss?18:e.elite?7:3;
  creditGold(reward,{enemyDefeated:true});g.addText('🪙 +'+reward,e.x,e.y-e.radius*2-12,'#ffe3a1');
  if(Math.random()<((e.elite||e.boss||e.miniBoss)?0.55:0.22))
    g.drops.push({x:e.x+10,y:e.y+8,kind:Math.random()<.58?'wood':'stone',value:e.elite||e.boss?3:1,life:72});
  if(e.elite||e.miniBoss||e.boss)g.drops.push({x:e.x+12,y:e.y-8,kind:'relic',value:1,life:90});
  if(e.bountyGold>0){
    g.bonusGold=(g.bonusGold||0)+e.bountyGold;
    g.addText('🪙 +'+e.bountyGold+' OURO',e.x,e.y-85,'#ffe3a1');
  }
  if(Math.random()<.028)g.drops.push({x:e.x+14,y:e.y,kind:'heal',value:20,life:65});
  g.burst(e.x,e.y,'#bceab5',8);
}
function hurt(g,e,damage){
  if(e.hp<=0)return;
  const amount=Math.max(1,Math.round(damage*g.player.might));
  e.hp-=amount;e.hit=.12;
  if(g.floatTexts.length<50)g.addText(''+amount,e.x,e.y-e.radius*2,'#f9d998');
  g.burst(e.x,e.y,e.boss?'#ebc780':'#a5e2c5',3);
  if(e.hp<=0)defeatEnemy(g,e);
}
function shoot(g,kind,level,target){
  const p=g.player,aim=normalize(target.x-p.x,target.y-p.y);
  p.facing=Math.atan2(aim.y,aim.x);
  const count=kind==='dagger'&&level>=3?2:1;
  for(let i=0;i<count;i++){
    const angle=Math.atan2(aim.y,aim.x)+(count===2?(i===0?-.12:.12):0);
    const speed=kind==='dagger'?610:430;
    g.projectiles.push({kind,x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
      radius:kind==='dagger'?10:12,damage:WEAPONS[kind].damage*(1+(level-1)*.5),
      pierce:kind==='dagger'?1+Math.floor(level/2):0,life:1.6,hitIds:new Set()});
  }
  g.audio.play(kind==='dagger'?'slash':'bolt');
}
function fire(g,w,target){
  const p=g.player,lv=w.level;
  p.attackPose=.27;
  if(w.id==='blade'){
    const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.facing;
    p.facing=angle;
    const r=96+lv*10;
    g.effects.push({kind:'slash',x:p.x,y:p.y-22,angle,radius:r,life:.23,duration:.23});
    g.audio.play('slash');
    for(const e of g.enemies)if(e.hp>0&&canAutoTarget(g,e)&&Math.hypot(e.x-p.x,e.y-p.y)<r+e.radius&&!blockedShot(g,p,e)){
      const a=Math.atan2(e.y-p.y,e.x-p.x),diff=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));
      if(Math.abs(diff)<1.03)hurt(g,e,WEAPONS.blade.damage*(1+(lv-1)*.5));
    }
  }else if(w.id==='aura'){
    const r=92+lv*11;
    g.effects.push({kind:'aura',x:p.x,y:p.y,radius:r,life:.38,duration:.38});
    for(const e of g.enemies)if(e.hp>0&&canAutoTarget(g,e)&&Math.hypot(e.x-p.x,e.y-p.y)<r+e.radius&&!blockedShot(g,p,e))hurt(g,e,WEAPONS.aura.damage*(1+(lv-1)*.55));
    g.audio.play('bolt');
  }else{
    if(target)shoot(g,w.id,lv,target);
  }
  // Game.step updates facing to travel direction on the next frame. Keep
  // the actual fire direction for the renderer without altering either.
  p.visualAttack={kind:w.id,facing:p.facing};
}
export function updateCombat(g,dt){
  for(const w of g.weapons){
    w.cooldown-=dt;
    if(w.cooldown<=0){
      const ranged=w.id==='bolt'||w.id==='dagger',range=w.id==='blade'?96+w.level*10:w.id==='aura'?92+w.level*11:w.id==='bolt'?688:720;
      const target=nearest(g,range,w.id==='aura',!ranged);
      if(!target&&(isAdventure(g)||ranged)){w.cooldown=.14;continue;}
      fire(g,w,target);w.cooldown=WEAPONS[w.id].cooldown*Math.pow(.88,w.level-1);
    }
  }
  for(const pr of g.projectiles){
    if(pr.life<=0)continue;
    const from={x:pr.x,y:pr.y},move=Math.min(dt,pr.life);
    pr.x+=pr.vx*move;pr.y+=pr.vy*move;
    const wall=blockedShot(g,from,pr,pr.radius);
    const hits=[];
    for(const e of g.enemies){
      if(e.hp<=0||!canAutoTarget(g,e)||pr.hitIds.has(e.id))continue;
      const t=impactFraction(from,pr,e,pr.radius+e.radius);
      if(Number.isFinite(t))hits.push({e,t});
    }
    hits.sort((a,b)=>a.t-b.t||a.e.id-b.e.id);
    for(const {e,t} of hits){
      if(wall&&blockedShot(g,from,atFraction(from,pr,t),pr.radius))break;
      pr.hitIds.add(e.id);hurt(g,e,pr.damage);
      if(pr.pierce<=0){pr.life=0;break;}
      pr.pierce--;
    }
    pr.life=wall?0:Math.max(0,pr.life-dt);
  }
  g.projectiles=g.projectiles.filter(p=>p.life>0);
}
