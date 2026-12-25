// Market equipment determines the actual move, not merely the power stat.
// The original class ability is the fallback when the weapon slot is empty.
import {WEAPONS} from './weapons.js';
import {EQUIPMENT,gearQuantity} from './equipment.js';

export const GEAR_ATTACKS=Object.freeze({
 trailblade:Object.freeze({id:'knife',name:EQUIPMENT.trailblade.name,kind:'blade',glyph:'⚔',damage:19,cooldown:.52,reach:65,arc:.70}),
 swords:Object.freeze({id:'sword',name:EQUIPMENT.swords.name,kind:'blade',glyph:'⚔',damage:31,cooldown:.83,reach:112,arc:.98}),
 bows:Object.freeze({id:'bow',name:EQUIPMENT.bows.name,kind:'bow',glyph:'➶',damage:27,cooldown:1.03,reach:610,arc:.16,speed:710,projectileRadius:7})
});
const base=(id,spec)=>({...spec,id,kind:id,reach:id==='blade'?106:id==='aura'?103:id==='bolt'?688:720,arc:id==='blade'?1.03:id==='aura'?0:.18});
export function activeWeapon(game){
 const slot=game?.weapons?.[0];if(!slot||!WEAPONS[slot.id])return null;
 const w=game.town?.wallet,item=w?.equipment?.weapon;
 const spec=GEAR_ATTACKS[item]&&gearQuantity(item,w.stock)>0?GEAR_ATTACKS[item]:base(slot.id,WEAPONS[slot.id]);
 const level=Math.max(1,slot.level||1),reach=spec.reach+(spec.kind==='blade'||spec.kind==='aura'?(level-1)*10:0);
 return {...spec,slot,level,reach,period:spec.cooldown*Math.pow(.88,level-1)};
}
