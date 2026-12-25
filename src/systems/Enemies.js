import {guardedDamage} from './AdventureDefense.js';
import {impactFraction,blockedShot,atFraction} from './CombatTrace.js';
import {incomingCreatureDamage} from '../data/adventureSkills.js';
import {isAdventure} from '../data/territories.js';
import {populateTerritories,updateTerritoryIntent,moveTerritorialEnemy,isEngaged} from './TerritorialEnemies.js';
import {onVolcanicTrail,crossesVolcano,keepEnemyOffVolcano} from '../world/Volcano.js';
import {nearVillageFrontier} from '../world/Village.js';
import { ENEMIES } from '../data/enemies.js';
import {ENCOUNTERS,chooseEncounterType} from '../data/encounters.js';
import { distanceSquared } from '../core/math.js';
import {threatAt} from '../data/difficulty.js';
import {milestoneForLevel,miniBossType,enemyLevelScaling,levelHordePressure} from '../data/levelMilestones.js';
import {insideFortress,crossesFortress,excludeEnemyFromFortresses,fortressRects} from '../world/FortressBounds.js';
import {BOSS_STANDOFF_DISTANCE,PERIMETER_LIMIT,perimeterIndex,perimeterCounts,nearestPerimeter,peelAway,steerPatrol,updatePatrolSpawns,moveWithPerimeterCap} from './Patrols.js';

const MAX_ENEMIES=170;
const MAX_HAZARDS=24;
let enemyId=0;

export function randomEnemyType(t,random=Math.random){
  const pool=['slime','slime','bat','slime','bat'];
  if(t>35)pool.push('skeleton','skeleton');
  if(t>60)pool.push('spore');
  if(t>110)pool.push('spider','spore');
  if(t>135)pool.push('wraith','skeleton','bat');
  if(t>260)pool.push('wraith','spider','spore','wraith','skeleton');
  return pool[Math.floor(random()*pool.length)];
}

export function spawnEnemy(g,type=randomEnemyType(g.elapsed),options={}){
  const spec=ENEMIES[type];
  if(!spec||g.enemies.length>=MAX_ENEMIES)return null;
  const angle=options.angle??Math.random()*Math.PI*2;
  const threat=threatAt(isAdventure(g)?0:g.elapsed);
  const pressure=levelHordePressure(g.player.level,threat.pack,threat.interval);
  const radius=options.radius??(Math.max(190,Math.max(g.width,g.height)*
    pressure.radiusFactor+100));
  const miniBoss=!!options.miniBoss;
  const boss=!!spec.boss||!!options.mainBoss;
  const elite=!!options.elite&&!boss&&!miniBoss;
  const levelScale=enemyLevelScaling(g.player.level);
  const milestone=options.milestoneLevel||0;
  // Ordinary monsters scale ONLY with hero level: +5% HP each level.
  // Elites share the same base curve; milestone bosses retain their
  // separate larger HP multipliers and extra time-based difficulty.
  const healthRaw=spec.hp*levelScale.health*
    (boss?threat.health*(1.75+milestone*.045):
      miniBoss?threat.health*(4.5+milestone*.1):elite?3.6:1);
  // Fractional HP on common enemies preserves exactly +5% per level.
  const health=(boss||miniBoss)?Math.ceil(healthRaw):healthRaw;
  const enemy={
    id:++enemyId,type,boss,miniBoss,elite,
    milestoneLevel:milestone,bountyGold:options.bountyGold||0,
    name:boss?'Soberano do Eclipse':miniBoss?'Caçador de Elite · '+spec.name:spec.name,
    x:options.position?.x??(g.player.x+Math.cos(angle)*radius),
    y:options.position?.y??(g.player.y+Math.sin(angle)*radius),
    radius:spec.radius*(boss?1.35:miniBoss?1.75:elite?1.2:1),
    hp:health,maxHp:health,
    speed:spec.speed*threat.speed*levelScale.speed*(miniBoss?1.13:elite?1.12:1),
    damage:spec.damage+threat.damage+levelScale.damage+(boss?10:miniBoss?6:elite?4:0),
    xp:Math.ceil(spec.xp*(boss?15:miniBoss?9:elite?3:1)),
    hit:0,vx:0,vy:0,
    sporeTimer:2.3+(enemyId%4)*.47,
    rushCooldown:4.1+(enemyId%3)*.6,rushWarmup:0,rushTime:0,
    rushVx:0,rushVy:0,
    novaCooldown:2.3,novaWarmup:0,novaAngle:0
  };
  excludeEnemyFromFortresses(g,enemy);keepEnemyOffVolcano(g,enemy);
  if(options.admit&&!options.admit(enemy))return null;
  g.enemies.push(enemy);
  return enemy;
}

/**
 * Scale enemies already on-screen while preserving their HP percentage.
 * Main/mini bosses use separate scaling and are not updated here.
 */
export function rescaleCommonEnemies(g,level){
  const scale=enemyLevelScaling(level).health;
  for(const e of g.enemies||[]){
    if(e.hp<=0||e.boss||e.miniBoss||!ENEMIES[e.type])continue;
    const newMax=ENEMIES[e.type].hp*scale*(e.elite?3.6:1);
    if(newMax===e.maxHp)continue;
    const fraction=e.maxHp>0?Math.max(0,Math.min(1,e.hp/e.maxHp)):1;
    e.maxHp=newMax;
    e.hp=Math.max(0,Math.min(newMax,newMax*fraction));
  }
}

export function triggerEncounters(g,admit){
  g.encountersSeen??=new Set();
  for(const event of ENCOUNTERS){
    if(g.elapsed<event.at||g.encountersSeen.has(event.id))continue;
    g.encountersSeen.add(event.id);
    const radius=Math.max(g.width,g.height)*.55+125;
    for(let i=0;i<event.count&&g.enemies.length<MAX_ENEMIES;i++){
      spawnEnemy(g,chooseEncounterType(event,i),{
        angle:(i/event.count)*Math.PI*2+Math.PI/9,
        radius,
        elite:i<event.elite,admit
      });
    }
    g.eventBanner={title:event.title,subtitle:event.subtitle,remaining:4};
    // Notify at the HUD rather than spawning a blocking modal in combat.
    g.addText('✦ '+event.title,g.player.x,g.player.y-83,'#f6db9d');
  }
}

/**
 * Spawn one milestone monster for each qualifying level. If the field
 * is full, make room by removing an ordinary creature, never a reward boss.
 */
export function spawnLevelMilestone(g,level){
  const milestone=milestoneForLevel(level);
  if(!milestone||isAdventure(g))return null; // adventure bosses wait at their own lairs
  g.levelMilestones??=new Set();
  if(g.levelMilestones.has(level))return null;
  if(g.enemies.length>=MAX_ENEMIES){
    const free=g.enemies.findIndex(e=>!e.boss&&!e.miniBoss);
    if(free<0)return null;
    g.enemies.splice(free,1);
  }
  const type=milestone.kind==='boss'?'colossus':miniBossType(level);
  const e=spawnEnemy(g,type,{
    miniBoss:milestone.kind==='mini',
    mainBoss:milestone.kind==='boss',
    milestoneLevel:level,bountyGold:milestone.bonusGold,
    radius:Math.max(g.width,g.height)*.51+95,
    angle:Math.PI*.65
  });
  if(!e)return null;
  g.levelMilestones.add(level);
  g.eventBanner={title:milestone.title+' · Nv. '+level,
    subtitle:milestone.subtitle,remaining:4.5};
  g.addText('✦ '+milestone.title,g.player.x,g.player.y-86,'#f5c987');
  return e;
}

const MAX_BOSS_SHOTS=100;
/** A radial wave telegraphed by a pulsing amber ring. */
export function fireBossNova(g,e){
  g.enemyShots??=[];
  const enrage=e.hp<=e.maxHp*.5;
  const count=enrage?16:10;
  if(g.enemyShots.length+count>MAX_BOSS_SHOTS)return 0;
  const speed=(enrage?190:155)+Math.min(40,(e.milestoneLevel||10)*2);
  const offset=e.novaAngle||0;
  for(let i=0;i<count;i++){
    const a=offset+i*Math.PI*2/count;
    g.enemyShots.push({
      x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
      radius:7,life:3.8,damage:Math.ceil(e.damage*.62),
      kind:'nova',owner:e.id
    });
  }
  e.novaAngle=offset+Math.PI/count;
  g.burst(e.x,e.y,'#eeabdb',Math.min(count,18));
  return count;
}
/** Player-collision updates for enemy bullets, separated from hero weapons. */
export function updateEnemyShots(g,dt){
  g.enemyShots??=[];
  const p=g.player;
  for(const shot of g.enemyShots){
    if(shot.life<=0)continue;
    const from={x:shot.x,y:shot.y},move=Math.min(dt,shot.life),radius=shot.radius||0;
    shot.x+=shot.vx*move;shot.y+=shot.vy*move;shot.life-=dt;
    const t=p.inv>0?Infinity:impactFraction(from,shot,p,radius+p.radius*.65);
    // Check cover up to the contact, not beyond it to the end of this frame.
    const end=Number.isFinite(t)?atFraction(from,shot,t):shot;
    if(blockedShot(g,from,end,radius)){shot.life=0;continue;}
    if(!Number.isFinite(t))continue;
    shot.life=0;
    const {damage,blocked,dodged}=guardedDamage(p,shot.damage,from);
    if(dodged){g.addText('ESQUIVA',p.x,p.y-55,'#a8e6dc');continue;}
    p.hp=Math.max(0,p.hp-damage);p.inv=.7;
    g.addText((blocked?'GUARDA · ':'')+'-'+damage,p.x,p.y-55,blocked?'#8ee6cf':'#faa6d5');
    g.audio.play('hit');g.burst(p.x,p.y,'#f2b6dc',7);
    if(p.hp<=0){g.finish(false);break;}
  }
  g.enemyShots=g.enemyShots.filter(s=>s.life>0);
}

export function updateHazards(g,dt){
  g.hazards??=[];
  const p=g.player,protectedPlayer=insideFortress(g,p)||onVolcanicTrail(g,p);
  for(const h of g.hazards){
    h.life-=dt;
    h.warmup-=dt;
    if(insideFortress(g,h)||onVolcanicTrail(g,h)){h.life=0;continue;}
    if(h.life<=0||h.warmup>0||p.inv>0||protectedPlayer)continue;
    // Collision matches the elliptical warning drawn on the ground.
    const rx=h.radius+p.radius*.35,ry=h.radius*.65+p.radius*.35;
    if(((p.x-h.x)/rx)**2+((p.y-h.y)/ry)**2<1){
      const damage=incomingCreatureDamage(p,h.damage);
      p.hp=Math.max(0,p.hp-damage);
      p.inv=.78;
      g.addText('-'+damage+' • ESPOROS',p.x,p.y-52,'#d5e995');
      g.audio.play('hit');
      g.burst(p.x,p.y,'#a7be78',6);
      if(p.hp<=0){g.finish(false);break;}
    }
  }
  g.hazards=g.hazards.filter(h=>h.life>0);
}

export function updateEnemies(g,dt){
  const p=g.player,volcanic=onVolcanicTrail(g,p),protectedPlayer=insideFortress(g,p)||volcanic;
  const adventure=isAdventure(g),rects=adventure?[]:fortressRects(g),counts=adventure?[]:perimeterCounts(g,rects);
  if(adventure)populateTerritories(g,spawnEnemy);
  else{
    const allowHordes=!protectedPlayer&&!nearVillageFrontier(g,p);
    const admit=e=>{
      const index=perimeterIndex(rects,e);
      if(index===-1||e.boss||e.miniBoss)return true;
      if(counts[index]>=PERIMETER_LIMIT)return false;
      counts[index]++;return true;
    };
    if(allowHordes){
      g.spawnTimer-=dt;
      if(g.spawnTimer<=0){
        const threat=threatAt(g.elapsed),pressure=levelHordePressure(p.level,threat.pack,threat.interval);
        g.spawnTimer=pressure.interval;
        const start=Math.random()*Math.PI*2;
        for(let i=0;i<pressure.pack&&g.enemies.length<MAX_ENEMIES;i++)
          spawnEnemy(g,undefined,{angle:start+(i/pressure.pack)*Math.PI*2,admit});
      }
      triggerEncounters(g,admit);
    }
    updatePatrolSpawns(g,dt,rects,counts,(type,position)=>spawnEnemy(g,type,{position}));
  }
  // Bosses are now triggered by levels 5, 10, 15, ... — not timers.

  for(const e of g.enemies){
    if(e.hp<=0)continue;
    excludeEnemyFromFortresses(g,e);
    const dx=p.x-e.x,dy=p.y-e.y,dist=Math.hypot(dx,dy)||1;
    const forward=dist>0?e.speed/dist:0;
    const engaged=!adventure||updateTerritoryIntent(g,e,dt,protectedPlayer);
    if(!engaged){
      e.novaWarmup=0;e.rushWarmup=0;e.rushTime=0;e.meleeWindup=0;e.meleeRecovery=0;
    }else if(e.patrol){
      steerPatrol(g,e,dt,rects);
    }else if(protectedPlayer){
      e.novaWarmup=0;e.rushWarmup=0;e.rushTime=0;
      const edge=volcanic?null:nearestPerimeter(rects,e);
      if(volcanic){e.vx=0;e.vy=0;}
      else if((e.boss||e.miniBoss)&&edge?.distance>=BOSS_STANDOFF_DISTANCE){e.vx=0;e.vy=0;}
      else peelAway(e,edge);
    }else{
      const orbit=e.type==='spider'
        ?Math.sin(g.elapsed*3.2+e.id*.9)*e.speed*.43:0;
      const slow=e.type==='spore'&&dist<135?.52:1;
      e.vx=(dx*forward-dy/dist*orbit)*slow;
      e.vy=(dy*forward+dx/dist*orbit)*slow;
      if(e.boss||e.miniBoss){
        // Fast lunge for minibosses; mains alternate lunge and radial nova.
        if(e.boss&&e.novaWarmup>0){
          e.novaWarmup-=dt;e.vx=0;e.vy=0;
          if(e.novaWarmup<=0){
            fireBossNova(g,e);
            e.novaCooldown=4.8;
          }
        }else if(e.rushWarmup>0){
          e.rushWarmup-=dt;e.vx=0;e.vy=0;
          if(e.rushWarmup<=0){
            e.rushTime=.72;
            e.rushVx=dx/dist*e.speed*4;
            e.rushVy=dy/dist*e.speed*4;
          }
        }else if(e.rushTime>0){
          e.rushTime-=dt;e.vx=e.rushVx;e.vy=e.rushVy;
        }else{
          e.rushCooldown-=dt;
          if(e.boss)e.novaCooldown-=dt;
          if(e.boss&&e.novaCooldown<=0&&dist<570){
            e.novaWarmup=.85;
            e.rushCooldown=Math.max(e.rushCooldown,1.5);
            e.vx=0;e.vy=0;
          }else if(e.rushCooldown<=0&&dist<470){
            e.rushWarmup=e.miniBoss?.55:.7;
            e.rushCooldown=e.miniBoss?4.4:5.6;
            e.vx=0;e.vy=0;
          }
        }
      }
    }
    // Ordinary territorial creatures announce and commit to a swing.
    // Unlike the legacy survival contact damage, the hero can step away
    // or time a frontal guard. Boss charge/nova logic remains independent.
    const deliberate=adventure&&!e.boss&&!e.miniBoss;
    let swing=false;
    const meleeReach=e.radius+p.radius+18;
    if(deliberate&&engaged&&!protectedPlayer){
      e.meleeRecovery=Math.max(0,(e.meleeRecovery||0)-dt);
      if(e.meleeWindup>0){
        e.vx=e.vy=0;e.meleeWindup-=dt;
        if(e.meleeWindup<=0){e.meleeWindup=0;e.meleeRecovery=.65;swing=true;}
      }else if(e.meleeRecovery>0){e.vx=e.vy=0;}
      else if(dist<=meleeReach){e.meleeWindup=e.type==='spider'?.48:.62;e.vx=e.vy=0;}
    }
    if(adventure)moveTerritorialEnemy(g,e,dt);
    else moveWithPerimeterCap(e,dt,rects,counts,(enemy,from)=>excludeEnemyFromFortresses(g,enemy,from)||keepEnemyOffVolcano(g,enemy));

    if(e.type==='spore'&&!e.patrol&&engaged){
      e.sporeTimer-=dt;
      if(e.sporeTimer<=0&&dist<290&&!protectedPlayer&&(g.hazards?.length||0)<MAX_HAZARDS){
        g.hazards??=[];
        g.hazards.push({
          x:p.x,y:p.y,radius:e.elite?69:55,
          damage:e.elite?18:12,life:3.6,warmup:.9,source:e.id
        });
        e.sporeTimer=4.9+(e.id%3)*.4;
      }
    }
    if(e.hit>0)e.hit=Math.max(0,e.hit-dt);
    if(!e.retired&&engaged&&!protectedPlayer&&(deliberate?swing&&Math.hypot(e.x-p.x,e.y-p.y)<=meleeReach&&!blockedShot(g,e,p):Math.hypot(e.x-p.x,e.y-p.y)<(e.radius+p.radius)*.8)&&p.inv<=0){
      const {damage,blocked,dodged}=guardedDamage(p,e.damage,e);
      if(dodged){g.addText('ESQUIVA',p.x,p.y-55,'#a8e6dc');continue;}
      p.hp=Math.max(0,p.hp-damage);p.inv=.7;
      g.addText((blocked?'GUARDA · ':'')+'-'+damage,p.x,p.y-55,blocked?'#8ee6cf':'#ff8a9b');
      g.audio.play('hit');g.burst(p.x,p.y,'#ed9baa',7);
      if(p.hp<=0){g.finish(false);break;}
    }
  }
  if(g.state!=='playing')return;
  if(adventure){
    const engagedIds=new Set(g.enemies.filter(isEngaged).map(e=>e.id));
    g.hazards=(g.hazards??[]).filter(h=>engagedIds.has(h.source));
    g.enemyShots=(g.enemyShots??[]).filter(s=>engagedIds.has(s.owner));
  }
  updateHazards(g,dt);
  if(g.state!=='playing')return;
  updateEnemyShots(g,dt);
  if(g.state!=='playing')return;
  if(g.eventBanner){
    g.eventBanner.remaining-=dt;
    if(g.eventBanner.remaining<=0)g.eventBanner=null;
  }
  const limit=(Math.max(g.width,g.height)*1.8+600)**2;
  g.enemies=g.enemies.filter(e=>!e.retired&&e.hp>0&&(adventure||e.boss||e.miniBoss||distanceSquared(e,p)<limit));
}
