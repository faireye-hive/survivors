import {CITY_ID,CITY_CONTRACT_STOPS} from './SantuarioCity.js';
import {STOPS,BY_CONTRACT,optionalStamp} from './ContractCatalog.js';
import {advanceLetter,cancelLetter,clockOrigin,cleanContracts,letterKey,settleLetter,syncBoard,takeLetter} from './TownContracts.js';
import {saveTownWallet,TOWN_WALLET_KEY} from './TownLife.js';

// The journal can be consulted anywhere. Sending a letter or collecting the
// author's money requires being on foot in the inhabited area of the first town.
export function inTown(g){
 const p=g?.player;
 if(!p||g.state!=='playing'||!g.villageActive||g.paused||g.eagleFlight||g.safeZoneOpen)return false;
 if(g.interior?.id===CITY_ID){
   const a=g.interior.actor;return !!a&&Math.abs(a.x)<48*50&&Math.abs(a.y)<40*50;
 }
 return !g.interior&&(g.campaign?.region??0)===0&&p.x>=-21*50&&p.x<=11*50&&p.y>=-24*50&&p.y<=8*50;
}
export function contractStopPoint(g,id){
 const stop=g?.interior?.id===CITY_ID?CITY_CONTRACT_STOPS[id]:STOPS[id];
 return stop??null;
}
// Geometry is shared with the Atlas and interaction; old descriptors remain
// correct for old-town saves, new district steps get explicit local directions.
export function contractStepText(g,step){
 if(!step)return '';
 if(g?.interior?.id!==CITY_ID)return step.text;
 if(step.event.startsWith('stop:')){
   const at=contractStopPoint(g,step.event.slice(5));
   return at?step.text.split(' no local')[0]+' · '+at.name+' ('+at.hint+').':step.text;
 }
 return step.text+' Os locais externos ainda ficam no Vale antigo; saia pelo portão sul.';
}
function transaction(g,change,storage){
 const town=g.town,w=town?.wallet;if(!w)return false;
 try{
   const store=storage??globalThis.localStorage;if(!store)return false;
   const raw=store.getItem(TOWN_WALLET_KEY),latest=raw?JSON.parse(raw):null;
   const base=latest&&Number.isSafeInteger(latest.coins)&&latest.coins>=0?latest:w;
   const next={...base,contracts:cleanContracts(base.contracts)};
   if(next.contracts?.v>1)return false;
   town.contractOrigin??=clockOrigin(next.contracts,town.economy);
   const rotated=syncBoard(next,town.economy,town.contractOrigin),ok=change?.(next)??false;
   // A stale panel cannot pay twice. Bring just the board and wallet balance
   // back to the currently open game even if the old button no longer applies.
   if(ok||rotated){if(!saveTownWallet(next,store))return false;}
   w.contracts=next.contracts;w.coins=next.coins;return !!ok||(!change&&rotated);
 }catch{return false;}
}
export const openBoard=(g,s)=>transaction(g,null,s);
export function boardAction(g,op,id,store){
 if(!inTown(g))return false;
 return transaction(g,w=>op==='accept'?takeLetter(w.contracts,id):op==='cancel'?cancelLetter(w.contracts,id):
   op==='claim'?settleLetter(w,id):false,store);
}
export function registerContractEvent(g,event,store){
 if(g.state!=='playing'||g.paused||g.safeZoneOpen||g.eagleFlight||!g.town?.wallet?.contracts?.active)return false;
 const a=g.town.wallet.contracts.active;
 if(BY_CONTRACT.get(a.id)?.steps[a.step]?.event!==event&&(a.extraDone||optionalStamp(a)?.event!==event))return false;
 return transaction(g,w=>letterKey(w.contracts.active)===letterKey(a)&&advanceLetter(w.contracts,event),store);
}
export function contractStop(g){
 const a=g.town?.wallet?.contracts?.active;if(!a||!inTown(g))return null;
 const s=BY_CONTRACT.get(a.id);if(!s)return null;let closest=null;
 for(const step of [s?.steps[a?.step],a&&!a.extraDone&&optionalStamp(a)]){
   if(!step?.event?.startsWith('stop:'))continue;
   const id=step.event.slice(5),at=contractStopPoint(g,id);if(!at)continue;
   const actor=g.interior?.id===CITY_ID?g.interior.actor:g.player;if(g.interior?.id===CITY_ID&&actor.h>1.5)continue;
   const x=50*at.x,y=50*at.z,dist=Math.hypot(actor.x-x,actor.y-y);
   if(dist<=78&&(!closest||dist<closest.dist))closest={kind:'dispatch-stop',key:id,x,y,dist,label:'E · Correio: '+step.text.split(' no local')[0]};
 }
 return closest;
}
export function completeStop(g,target,store){
 const here=contractStop(g);return !!here&&here.key===target?.key&&registerContractEvent(g,'stop:'+here.key,store);
}
