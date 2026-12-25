import {incomingCreatureDamage} from '../data/adventureSkills.js';
// A short deliberate defensive stance. A successful frontal block consumes
// the stance and reduces damage; damage from the side, back and ground
// hazards remains real. This is a game mechanic, not an invulnerability mode.
export const GUARD_WINDOW=.62, GUARD_RECOVERY=1.45;
export function stepGuard(p,dt){
 if(!p)return;
 for(const key of ['guardPose','guardCooldown','guardFlash'])if(Number.isFinite(p[key])&&p[key]>0)p[key]=Math.max(0,p[key]-dt);
}
export function beginGuard(p,facing){
 if(!p||p.guardCooldown>0||p.attackPose>0)return false;
 p.guardPose=GUARD_WINDOW;p.guardCooldown=GUARD_RECOVERY;p.guardFacing=Number.isFinite(facing)?facing:0;
 return true;
}
export function guardedDamage(p,damage,source){
 const net=incomingCreatureDamage(p,damage);
 if(!(p.guardPose>0)||!source||!Number.isFinite(source.x)||!Number.isFinite(source.y))return {damage:net,blocked:false};
 const dx=source.x-p.x,dy=source.y-p.y;
 if(Math.hypot(dx,dy)<1e-6)return {damage:net,blocked:false};
 const facing=Math.atan2(dy,dx)-p.guardFacing;
 if(Math.cos(facing)<.35)return {damage:net,blocked:false};
 p.guardPose=0;p.guardFlash=.25;
 return {damage:Math.max(1,Math.ceil(net*.35)),blocked:true};
}
