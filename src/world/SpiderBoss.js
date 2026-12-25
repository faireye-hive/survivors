// Matriarca das Teias: a bounded, deterministic two-phase encounter. Distances
// are simulation units (50/m), and warnings are frozen at windup start.
import {moveInExplorationRoom} from './ExplorationRooms.js';

export const SPIDER_MATRIARCH=Object.freeze({
 threshold:.5,leash:145,engage:175,defenseRadius:29,coreRadius:48,
 strikes:Object.freeze({
  claw:Object.freeze({radius:67,windup:1.24,recovery:1.18,damage:12,trigger:96,color:'#ff624d',ground:false,label:'Investida'}),
  frenzy:Object.freeze({radius:76,windup:1.02,recovery:1.05,damage:16,trigger:103,color:'#ff624d',ground:false,label:'Garras ferozes'}),
  web:Object.freeze({radius:112,windup:1.65,recovery:1.35,damage:19,trigger:135,color:'#e084ff',ground:true,label:'Onda de teias'})
 })
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function enterSpiderFrenzy(e){
 if(!e.boss||e.bossStage===2||e.hp<=0||e.hp>e.maxHp*e.boss.threshold)return false;
 e.bossStage=2;e.bossCycle=0;e.phase='recover';e.timer=1.15;e.bossPattern=null;
 return true;
}
export function spiderWarning(e){
 const pattern=e.boss?.strikes[e.bossPattern];
 if(!pattern||e.phase!=='windup')return null;
 return {x:e.aimX,y:e.aimY,radius:pattern.radius,color:pattern.color,ground:pattern.ground,
  progress:Math.max(0,Math.min(1,1-e.timer/pattern.windup))};
}
// Runs after the shared countdown in CaveCombat. Return an impact description;
// the caller owns the player's HP, retreat, guard and save state.
export function stepSpiderBoss(e,p,dt,{clear,move}){
 if(!e.boss||e.hp<=0)return null;
 const b=e.boss,home={x:e.homeX,y:e.homeY};
 if(enterSpiderFrenzy(e))return {notice:'A carapaça da Matriarca rachou! A fase dois começa.',duration:2.4};
 if(e.phase==='windup'){
  if(e.timer>0)return null;
  const pattern=b.strikes[e.bossPattern];
  e.phase='recover';e.timer=pattern?.recovery??1;e.bossPattern=null;
  if(!pattern||distance(p,{x:e.aimX,y:e.aimY})>pattern.radius||!clear(e,p))return null;
  return {damage:pattern.damage,ground:pattern.ground,label:pattern.label};
 }
 if(e.phase==='recover'&&e.timer>0)return null;
 const engaged=distance(p,home)<b.engage&&clear(e,p);
 const dist=distance(p,e),stage=e.bossStage===2?2:1;
 const patternId=stage===1?'claw':((e.bossCycle||0)%2===0?'web':'frenzy');
 const pattern=b.strikes[patternId];
 if(engaged&&dist<pattern.trigger){
  e.phase='windup';e.timer=pattern.windup;e.bossPattern=patternId;
  e.bossCycle=(e.bossCycle||0)+1;e.aimX=pattern.ground?e.x:p.x;e.aimY=pattern.ground?e.y:p.y;
  e.yaw=Math.atan2(p.x-e.x,p.y-e.y);
  return {notice:pattern.ground?'Onda de teias · saia do círculo violeta! A guarda não bloqueia.':pattern.label+' · recue ou prepare a guarda!',duration:pattern.windup};
 }
 e.phase=engaged?'hunt':'idle';
 const target=engaged?p:home,remaining=distance(target,e);
 if(remaining<3)return null;
 const step=Math.min(remaining,(stage===2?65:45)*dt);
 const next=move(e,(target.x-e.x)*step/remaining,(target.y-e.y)*step/remaining,e.radius);
 if(distance(next,home)<b.leash){
  e.yaw=Math.atan2(target.x-e.x,target.y-e.y);e.x=next.x;e.y=next.y;
 }
 return null;
}

// Resolve the permitted map movement against only the giant creature's solid
// body (legs are not walls). Never push a player into a wall or prevent escape
// if the creature wound up overlapping them. Works for walk or dodge deltas.
export function avoidSpiderCore(room,from,next,playerRadius){
 const e=room?.caveCombat?.enemies?.find(e=>e.hp>0&&e.boss?.coreRadius>0);
 if(!e||!from||!next)return next;
 const radius=e.boss.coreRadius+(Number.isFinite(playerRadius)?Math.max(0,playerRadius):16);
 const dx=next.x-from.x,dy=next.y-from.y,start=distance(from,e),end=distance(next,e);
 if(start<radius-1e-5)return end>=start-1e-5?next:{...next,x:from.x,y:from.y};
 const segmentClear=(p)=>{
  const vx=p.x-from.x,vy=p.y-from.y,len=vx*vx+vy*vy;
  if(len<1e-8)return true;
  const t=Math.max(0,Math.min(1,((e.x-from.x)*vx+(e.y-from.y)*vy)/len));
  return Math.hypot(from.x+vx*t-e.x,from.y+vy*t-e.y)>=radius-1e-5;
 };
 if(segmentClear(next))return next;
 // Slide sideways along the body when the full diagonal hits the core.
 const options=[moveInExplorationRoom(room.id,from,dx,0,playerRadius),moveInExplorationRoom(room.id,from,0,dy,playerRadius)]
  .filter(p=>segmentClear(p));
 // Also take the last safe prefix toward contact. Map collisions are
 // respected using the same authoritative mover, never by teleport.
 let lo=0,hi=1;
 for(let i=0;i<16;i++){
  const mid=(lo+hi)/2,candidate=moveInExplorationRoom(room.id,from,dx*mid,dy*mid,playerRadius);
  if(segmentClear(candidate))lo=mid;else hi=mid;
 }
 const contact=moveInExplorationRoom(room.id,from,dx*lo,dy*lo,playerRadius);
 if(segmentClear(contact))options.push(contact);
 const progress=p=>(p.x-from.x)*dx+(p.y-from.y)*dy;
 const allowed=options.sort((a,b)=>progress(b)-progress(a))[0]??from;
 return {...next,x:allowed.x,y:allowed.y};
}
