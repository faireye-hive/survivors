// Optional finite encounters in exploration dungeons.
// Distances are normal game units (50/m). Nothing here uses the exterior
// enemy spawn loop, which keeps these territories independent of the town.
import {explorationRoomWalkable,moveInExplorationRoom,explorationRoomSpawn} from './ExplorationRooms.js';
import {activeWeapon} from '../data/activeWeapon.js';
import {guardedDamage} from '../systems/AdventureDefense.js';
import {artFor} from '../data/combatArts.js';
import {incomingCreatureDamage} from '../data/adventureSkills.js';
import {AMBER_MINE_ID,AMBER_MINE_NAME,AMBER_MINE_GUARDS,AMBER_MINE_CACHE,AMBER_MINE_RELIC,AMBER_MINE_REWARD} from './AmberMine.js';
import {SPIDER_MATRIARCH,enterSpiderFrenzy,stepSpiderBoss} from './SpiderBoss.js';

const enemy=(id,name,x,z,hp,damage,kind,windup,reach)=>Object.freeze({id,name,x:x*50,y:z*50,hp,damage,kind,windup,reach,radius:21});
const cave=(name,relic,coins,x,z,enemies)=>Object.freeze({name,relic,coins,cache:Object.freeze({x:x*50,y:z*50}),enemies:Object.freeze(enemies)});
export const CAVE_ENCOUNTERS=Object.freeze({
 eco:cave('Gruta do Eco','Prisma das Águas',12,2.65,-6.625,[
  enemy('prismatic','Sentinela de cristal',2.65,1.325,70,10,'crystal',1.15,59)]),
 teia:cave('Covil das Teias','Medalhão da Expedição Perdida',30,5.3,-6.625,[
  enemy('weaver','Tecelã das sombras',-2.65,1.325,56,8,'spider',.88,52),
  Object.freeze({...enemy('warden','Matriarca das Teias',2.65,-3.975,196,12,'spider',1.24,67),radius:SPIDER_MATRIARCH.defenseRadius,boss:SPIDER_MATRIARCH})]),
 [AMBER_MINE_ID]:cave(AMBER_MINE_NAME,AMBER_MINE_RELIC,AMBER_MINE_REWARD,AMBER_MINE_CACHE.x,AMBER_MINE_CACHE.z,
  AMBER_MINE_GUARDS.map(q=>Object.freeze({...enemy(q.id,q.name,q.x,q.z,q.hp,q.damage,'amber',q.windup,q.reach),radius:q.radius??21})))
});
const valid=(id)=>Object.hasOwn(CAVE_ENCOUNTERS,id);
export function cleanCaveCombat(raw){
 if(raw?.version!==1)return null;
 const records={};
 for(const [id,c] of Object.entries(CAVE_ENCOUNTERS)){
  const r=raw.records?.[id],full=(1<<c.enemies.length)-1;
  if(!r||!Number.isInteger(r.defeated)||r.defeated<0||r.defeated>full)continue;
  records[id]={defeated:r.defeated,recovered:r.recovered===true&&r.defeated===full};
 }
 return {version:1,records};
}
export function caveRecord(wallet,id){return cleanCaveCombat(wallet?.quests?.caveCombat)?.records[id]??{defeated:0,recovered:false};}
export function caveProgress(wallet){
 return Object.entries(CAVE_ENCOUNTERS).map(([id,c])=>{
  const r=caveRecord(wallet,id);
  return {id,name:c.name,relic:c.relic,coins:c.coins,total:c.enemies.length,defeated:c.enemies.filter((_,i)=>r.defeated&(1<<i)).length,recovered:r.recovered};
 });
}
function saveCave(wallet,id,record,reward,write){
 if(!Number.isSafeInteger(wallet.coins)||wallet.coins<0||!Number.isSafeInteger(wallet.coins+reward)||wallet.quests?.caveCombat?.version>1)return false;
 const ledger=cleanCaveCombat(wallet.quests?.caveCombat)??{version:1,records:{}};
 const next={...wallet,coins:wallet.coins+reward,quests:{...wallet.quests,caveCombat:{version:1,records:{...ledger.records,[id]:record}}}};
 try{if(!write(next))return false;}catch{return false;}
 wallet.coins=next.coins;wallet.quests=next.quests;return true;
}
export function beginCaveCombat(room,wallet){
 if(!valid(room?.id)||wallet?.quests?.caveCombat?.version>1)return null;
 if(room.caveCombat)return room.caveCombat;
 const r=caveRecord(wallet,room.id),c=CAVE_ENCOUNTERS[room.id];
 return room.caveCombat={enemies:c.enemies.map((e,i)=>({...e,hp:r.defeated&(1<<i)?0:e.hp,maxHp:e.hp,homeX:e.x,homeY:e.y,phase:'idle',timer:0,hit:0,yaw:0,aimX:e.x,aimY:e.y,...(e.boss?{bossStage:1,bossCycle:0,bossPattern:null}:{})})),attackCooldown:0,flash:0,trace:null};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function clearLine(id,a,b){
 const n=Math.max(1,Math.ceil(distance(a,b)/9));
 for(let i=0;i<=n;i++)if(!explorationRoomWalkable(id,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,0))return false;
 return true;
}
export function caveTarget(room,wallet){
 if(!valid(room?.id)||wallet?.quests?.caveCombat?.version>1)return null;
 const c=CAVE_ENCOUNTERS[room.id],p=room.actor,r=caveRecord(wallet,room.id),d=distance(p,c.cache);
 if(d>72||!clearLine(room.id,p,c.cache))return null;
 const full=(1<<c.enemies.length)-1;
 return {kind:'cave-relic',key:room.id,label:'E · '+(r.recovered?'Reler: '+c.relic:r.defeated===full?'Recuperar '+c.relic:'Relicário selado · derrote os guardiões')};
}
export function collectCaveRelic(g,key,write){
 const room=g.interior,w=g.town?.wallet,t=caveTarget(room,w),c=CAVE_ENCOUNTERS[key];
 if(g.state!=='playing'||g.paused||g.safeZoneOpen||!w||t?.key!==key||!c)return {ok:false};
 const r=caveRecord(w,key),full=(1<<c.enemies.length)-1;
 if(r.recovered)return {ok:true,message:'Relíquia já recuperada: '+c.relic+'.'};
 if(r.defeated!==full)return {ok:false,message:'O relicário permanece selado. Derrote os guardiões primeiro.'};
 if(!saveCave(w,key,{...r,recovered:true},c.coins,write))return {ok:false,message:'Não foi possível salvar; tente novamente.'};
 return {ok:true,message:'Relíquia recuperada: '+c.relic+' · +'+c.coins+' moedas.'};
}
export function canUseCaveCombat(g){
 return Boolean(valid(g?.interior?.id)&&g.state==='playing'&&!g.paused&&!g.safeZoneOpen&&!g.ui?.currentPanel&&!g.ui?.miniExpanded&&g.player?.hp>0&&!(g.town?.wallet?.quests?.caveCombat?.version>1)&&g.interior.caveCombat?.enemies.some(e=>e.hp>0));
}
function choose(g,c,range,arc,auto){
 const p=g.interior.actor,a=g.viewMode==='first'?(g.gaze?.yaw??0)-Math.PI/2:p.facing;
 return c.enemies.filter(e=>e.hp>0&&distance(e,p)<=range+e.radius&&clearLine(g.interior.id,p,e)&&
  (auto||!arc||Math.abs(Math.atan2(Math.sin(Math.atan2(e.y-p.y,e.x-p.x)-a),Math.cos(Math.atan2(e.y-p.y,e.x-p.x)-a)))<=arc))
 .sort((a,b)=>distance(a,p)-distance(b,p));
}
export function caveAttack(g,action,write,auto=false){
 if(!canUseCaveCombat(g)||g.player.guardPose>0||g.player.dodgePose>0)return false;
 const room=g.interior,c=room.caveCombat,p=room.actor,me=g.player,w=g.town.wallet;
 const technique=action==='art',spec=activeWeapon(g);if(!technique&&!spec)return false;
 if(!technique&&action!=='attack'||technique&&g.artCooldown>0||!technique&&(c.attackCooldown>0||!auto&&g.attackMode!=='manual'))return false;
 const art=artFor(me),kind=technique?art.kind:spec.kind,lvl=spec?.level??1;
 const range=technique?(art.reach??235):spec.id==='bow'?spec.reach:spec.kind==='blade'?spec.reach:spec.kind==='aura'?spec.reach:Math.min(spec.reach,360);
 const arc=kind==='aura'?0:technique?art.arc??.62:spec.arc;
 const damage=Math.max(1,Math.round((technique?art.damage*(1+.10*(me.techniqueRank||0)):spec.damage*(1+.50*(lvl-1)))*(me.might||1)));
 const targets=choose(g,c,range,arc,auto),hits=(kind==='bolt'||kind==='bow'||kind==='dagger'&&!technique)?targets.slice(0,1):targets;
 if(technique)g.artCooldown=art.cooldown;else {c.attackCooldown=spec.period;spec.slot.cooldown=spec.period;}
 p.attackPose=.27;p.visualAttack={kind,weapon:technique?kind:spec.id,facing:g.viewMode==='first'?(g.gaze?.yaw??0)-Math.PI/2:p.facing};
 c.flash=.22;
 const target=targets[0];
 c.trace={x:p.x,y:p.y,tx:target?.x??p.x+Math.cos(p.visualAttack.facing)*Math.min(range,75),ty:target?.y??p.y+Math.sin(p.visualAttack.facing)*Math.min(range,75),kind};
 let notice='O golpe não encontrou um guardião ao alcance.';
 for(const e of hits){
  e.hit=.22;
  if(e.hp>damage){e.hp-=damage;const frenzy=enterSpiderFrenzy(e);notice=e.name+' · '+e.hp+'/'+e.maxHp+' PV.'+(frenzy?' A carapaça rachou! Fase dois.':'');continue;}
  const i=c.enemies.indexOf(e),r=caveRecord(w,room.id);
  if(!saveCave(w,room.id,{...r,defeated:r.defeated|(1<<i)},0,write)){e.hp=Math.max(1,e.hp);notice='Falha ao salvar a derrota; tente novamente.';continue;}
  e.hp=0;notice=e.name+' · derrotado! '+(c.enemies.every(e=>e.hp===0)?'O relicário foi aberto.':'');
 }
 g.interactionMessage=notice;g.interactionMessageTime=2.1;g.audio?.play(kind==='blade'?'slash':'bolt');return true;
}
// Boss area attacks are ground hazards; a frontal guard (or an invulnerable
// direct-hit dodge) must not negate them. Direct claws use the same defense
// contract as ordinary cave creatures.
function resolveSpiderImpact(g,state,e,impact){
 const room=g.interior,p=room.actor,hero=g.player;
 if(!impact)return false;
 if(impact.notice){g.interactionMessage=impact.notice;g.interactionMessageTime=impact.duration;return false;}
 const pose={...hero,x:p.x,y:p.y,armor:hero.armor||0};
 const result=impact.ground?{damage:incomingCreatureDamage(pose,impact.damage),blocked:false}:guardedDamage(pose,impact.damage,e);
 if(result.blocked){hero.guardPose=0;hero.guardFlash=.25;}
 if(result.dodged)hero.dodgeFlash=.22;
 const loss=result.damage;
 hero.hp=Math.max(1,hero.hp-loss);
 g.interactionMessage=result.dodged?'Esquiva! '+e.name+' não acertou você.':(result.blocked?'Guarda! ':'')+impact.label+' · −'+loss+' PV.';
 g.interactionMessageTime=2;
 if(hero.hp!==1||loss<=0)return false;
 const spawn=explorationRoomSpawn(room.id);Object.assign(p,{x:spawn.x,y:spawn.y,vx:0,vy:0});
 for(const other of state.enemies){other.x=other.homeX;other.y=other.homeY;other.phase='idle';other.timer=0;if(other.boss)other.bossPattern=null;}
 g.interactionMessage='Você recuou à entrada com 1 PV. Pode sair em segurança.';g.interactionMessageTime=6;
 return true;
}
export function stepCaveCombat(g,dt,write){
 const room=g.interior;if(!valid(room?.id))return;
 const state=beginCaveCombat(room,g.town?.wallet);if(!state||(g.ui?.currentPanel||g.ui?.miniExpanded))return;
 const d=Math.max(0,Math.min(.1,dt)),p=room.actor,hero=g.player;
 state.attackCooldown=Math.max(0,state.attackCooldown-d);if(g.weapons?.[0])g.weapons[0].cooldown=state.attackCooldown;state.flash=Math.max(0,state.flash-d);
 p.attackPose=Math.max(0,(p.attackPose||0)-d);
 for(const e of state.enemies){
  e.hit=Math.max(0,e.hit-d);if(e.hp<=0)continue;
  e.timer=Math.max(0,e.timer-d);
  if(e.boss){
   const impact=stepSpiderBoss(e,p,d,{clear:(a,b)=>clearLine(room.id,a,b),move:(a,dx,dy,r)=>moveInExplorationRoom(room.id,a,dx,dy,r)});
   if(resolveSpiderImpact(g,state,e,impact))break;
   continue;
  }
  if(e.phase==='windup'){
   if(e.timer>0)continue;
   e.phase='recover';e.timer=.95;
   if(distance(p,{x:e.aimX,y:e.aimY})<=e.reach&&clearLine(room.id,e,p)){
    const result=guardedDamage({...hero,x:p.x,y:p.y,armor:hero.armor||0},e.damage,e);
    if(result.dodged){
     hero.dodgeFlash=.22;g.interactionMessage='Esquiva! '+e.name+' errou o golpe.';g.interactionMessageTime=1.5;continue;
    }
    if(result.blocked){hero.guardPose=0;hero.guardFlash=.25;}
    const loss=result.damage;
    hero.hp=Math.max(1,hero.hp-loss);
    g.interactionMessage=(result.blocked?'Guarda! ':'')+e.name+' atingiu você · −'+loss+' PV.';g.interactionMessageTime=2;
    if(hero.hp===1){
     const spawn=explorationRoomSpawn(room.id);Object.assign(p,{x:spawn.x,y:spawn.y,vx:0,vy:0});
     for(const other of state.enemies){other.x=other.homeX;other.y=other.homeY;other.phase='idle';other.timer=0;}
     g.interactionMessage='Você recuou à entrada com 1 PV. Pode sair em segurança.';g.interactionMessageTime=6;
     break;
    }
   }
   continue;
  }
  if(e.phase==='recover'&&e.timer>0)continue;
  const pd=distance(p,e),hd=distance(p,{x:e.homeX,y:e.homeY});
  const engaged=hd<160&&clearLine(room.id,e,p);
  if(engaged&&pd<92){
   e.phase='windup';e.timer=e.windup;e.aimX=p.x;e.aimY=p.y;
   e.yaw=Math.atan2(p.x-e.x,p.y-e.y);
   g.interactionMessage=e.name+' prepara um golpe. Saia do círculo marcado!';g.interactionMessageTime=e.windup;
  }else{
   const target=engaged?p:{x:e.homeX,y:e.homeY},dist=distance(target,e);
   e.phase=engaged?'hunt':'idle';
   if(dist<2)continue;
   const speed=e.kind==='crystal'?39:e.kind==='amber'?44:57,step=Math.min(dist,speed*d);
   const n=moveInExplorationRoom(room.id,e,(target.x-e.x)*step/dist,(target.y-e.y)*step/dist,e.radius);
   if(distance(n,{x:e.homeX,y:e.homeY})<130){e.x=n.x;e.y=n.y;e.yaw=Math.atan2(target.x-e.x,target.y-e.y);}
  }
 }
 if(g.attackMode==='auto'&&state.attackCooldown<=0&&choose(g,state,activeWeapon(g)?.reach??100,0,true).length)caveAttack(g,'attack',write,true);
}
