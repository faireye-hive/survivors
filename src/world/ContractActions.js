import {STOPS,BY_CONTRACT,optionalStamp} from './ContractCatalog.js';
import {advanceLetter,cancelLetter,clockOrigin,cleanContracts,letterKey,settleLetter,syncBoard,takeLetter} from './TownContracts.js';
import {saveTownWallet,TOWN_WALLET_KEY} from './TownLife.js';

// The journal can be consulted anywhere. Sending a letter or collecting the
// author's money requires being on foot in the inhabited area of the first town.
export function inTown(g){
 const p=g?.player;return !!p&&g.state==='playing'&&g.villageActive&&!g.paused&&!g.interior&&!g.eagleFlight&&!g.safeZoneOpen&&
 (g.campaign?.region??0)===0&&p.x>=-21*50&&p.x<=11*50&&p.y>=-24*50&&p.y<=8*50;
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
   const id=step.event.slice(5),at=STOPS[id],x=50*at.x,y=50*at.z,dist=Math.hypot(g.player.x-x,g.player.y-y);
   if(dist<=78&&(!closest||dist<closest.dist))closest={kind:'dispatch-stop',key:id,x,y,dist,label:'E · Correio: '+step.text.split(' no local')[0]};
 }
 return closest;
}
export function completeStop(g,target,store){
 const here=contractStop(g);return !!here&&here.key===target?.key&&registerContractEvent(g,'stop:'+here.key,store);
}
