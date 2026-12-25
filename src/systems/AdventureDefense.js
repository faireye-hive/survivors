import {incomingCreatureDamage} from '../data/adventureSkills.js';
// A deliberate stance absorbs one frontal strike. A dodge avoids a short
// window of direct creature attacks, but neither ignores ground hazards.
export const GUARD_WINDOW=.62, GUARD_RECOVERY=1.45;
export const STAMINA_MAX=100, GUARD_COST=16, DODGE_COST=34;
export const DODGE_WINDOW=.30, DODGE_RECOVERY=.72, DODGE_SPEED=2.3;
export const STAMINA_REGEN=24, STAMINA_DELAY=.8;
export const staminaOf=p=>Number.isFinite(p?.stamina)?Math.max(0,Math.min(STAMINA_MAX,p.stamina)):STAMINA_MAX;
function spend(p,cost){
 const available=staminaOf(p);
 if(available<cost)return false;
 p.stamina=available-cost;p.staminaDelay=STAMINA_DELAY;return true;
}
export function stepGuard(p,dt){
 if(!p||!Number.isFinite(dt)||dt<=0)return;
 for(const key of ['guardPose','guardCooldown','guardFlash','dodgePose','dodgeCooldown','dodgeFlash'])if(Number.isFinite(p[key])&&p[key]>0)p[key]=Math.max(0,p[key]-dt);
 // Old saves/heroes without a meter start full; allocate it on first use.
 if(Number.isFinite(p.stamina)){
  const delay=Math.max(0,p.staminaDelay||0);
  p.staminaDelay=Math.max(0,delay-dt);
  p.stamina=Math.min(STAMINA_MAX,staminaOf(p)+Math.max(0,dt-delay)*STAMINA_REGEN);
 }
}
export function beginGuard(p,facing){
 if(!p||p.guardPose>0||p.guardCooldown>0||p.attackPose>0||p.dodgePose>0||!spend(p,GUARD_COST))return false;
 p.guardPose=GUARD_WINDOW;p.guardCooldown=GUARD_RECOVERY;p.guardFacing=Number.isFinite(facing)?facing:0;
 return true;
}
export function beginDodge(p,movement,facing){
 if(!p||p.dodgePose>0||p.dodgeCooldown>0||p.guardPose>0||p.attackPose>0||!spend(p,DODGE_COST))return false;
 const x=movement?.x,y=movement?.y,d=Math.hypot(x,y);
 const a=Number.isFinite(facing)?facing:0;
 // Stick/key direction in world space; without input, step back from the
 // direction of the current view. Ignore tiny joystick noise.
 p.dodgeX=Number.isFinite(d)&&d>.12?x/d:-Math.cos(a);
 p.dodgeY=Number.isFinite(d)&&d>.12?y/d:-Math.sin(a);
 p.dodgePose=DODGE_WINDOW;p.dodgeCooldown=DODGE_RECOVERY;
 return true;
}
export function dodgeVector(p){
 return p?.dodgePose>0?{x:p.dodgeX*DODGE_SPEED,y:p.dodgeY*DODGE_SPEED}:null;
}
export function cancelDodge(p){if(p?.dodgePose>0)p.dodgePose=0;}
export function guardedDamage(p,damage,source){
 const net=incomingCreatureDamage(p,damage);
 if(!source||!Number.isFinite(source.x)||!Number.isFinite(source.y))return {damage:net,blocked:false};
 if(p.dodgePose>0){p.dodgeFlash=.22;return {damage:0,blocked:false,dodged:true};}
 if(!(p.guardPose>0))return {damage:net,blocked:false};
 const dx=source.x-p.x,dy=source.y-p.y;
 if(Math.hypot(dx,dy)<1e-6)return {damage:net,blocked:false};
 const facing=Math.atan2(dy,dx)-p.guardFacing;
 if(Math.cos(facing)<.35)return {damage:net,blocked:false};
 p.guardPose=0;p.guardFlash=.25;
 return {damage:Math.max(1,Math.ceil(net*.35)),blocked:true};
}
