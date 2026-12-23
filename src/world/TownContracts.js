// Quests are not timers. An accepted letter keeps its author, destination and
// evidence after the noticeboard turns. No daily/real-time dependency.
import {BY_CONTRACT,CONTRACTS,FAMILIES,optionalStamp} from './ContractCatalog.js';
import {TOWN_GOODS} from './TownEconomy.js';
const TURN_TICKS=32,MAX=10_000_000;
const nonneg=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX;
const period=e=>Math.floor((nonneg(e?.tick)?e.tick:0)/TURN_TICKS);
const key=(cycle,id)=>cycle+':'+id;
export const letterKey=a=>a?key(a.cycle,a.id):'';
export const clockOrigin=(board,economy)=>({cycle:board?.cycle??0,period:period(economy)});
export function offersFor(cycle,economy,seed=29){
 return FAMILIES.map((kind,k)=>{
   const pool=CONTRACTS.filter(c=>c.kind===kind);
   // Alternate source within the family; stock pressure picks the dispatch when
   // two are due. Naturalists rotate biomes even when prices never change.
   const i=(Math.max(0,cycle)+Math.abs(seed)+k)%pool.length;
   const a=pool[i],b=pool[(i+1)%pool.length],deficit=c=>(TOWN_GOODS[c.good].target-(economy?.market?.stock?.[c.good]??TOWN_GOODS[c.good].stock))/TOWN_GOODS[c.good].target;
   const pick=kind==='Malote'&&cycle%3===2&&deficit(b)>deficit(a)+.20?b:a;
   return {id:pick.id,need:deficit(pick)>=.35};
 });
}
export function cleanContracts(raw){
 if(raw?.v>1&&Number.isSafeInteger(raw.v))return raw;
 if(raw?.v!==1||!nonneg(raw.cycle)||!Array.isArray(raw.offers)||raw.offers.length!==FAMILIES.length)return null;
 const offers=raw.offers.map((a,i)=>BY_CONTRACT.get(a?.id)?.kind===FAMILIES[i]?{id:a.id,need:a.need===true}:null);
 if(offers.some(a=>!a))return null;
 const checked=a=>{const s=BY_CONTRACT.get(a?.id);return s&&nonneg(a.cycle)&&a.cycle<=raw.cycle&&nonneg(a.step)&&a.step<=s.steps.length?{cycle:a.cycle,id:a.id,need:a.need===true,step:a.step,extraDone:a.extraDone===true}:null;};
 return {v:1,cycle:raw.cycle,offers,used:(Number.isInteger(raw.used)?raw.used:0)&7,active:checked(raw.active),last:checked(raw.last)};
}
export function syncBoard(w,e,origin,seed=29){
 if(w.contracts?.v>1)return false;
 const cycle=Math.min(MAX,Math.max(w.contracts?.cycle??0,origin.cycle+Math.max(0,period(e)-origin.period)));
 if(w.contracts?.v===1&&w.contracts.cycle===cycle)return false;
 w.contracts={v:1,cycle,offers:offersFor(cycle,e,seed),used:0,active:w.contracts?.active??null,last:w.contracts?.last??null};return true;
}
export function takeLetter(b,id){
 if(b?.v!==1||b.active)return false;
 const i=b.offers.findIndex(o=>key(b.cycle,o.id)===id);
 if(i<0||b.used&(1<<i))return false;
 const o=b.offers[i];b.used|=1<<i;b.active={cycle:b.cycle,id:o.id,need:o.need,step:0,extraDone:false};return true;
}
export function advanceLetter(b,event){
 if(b?.v!==1||!b.active)return false;
 const a=b.active,s=BY_CONTRACT.get(a.id);
 if(s?.steps[a.step]?.event===event){a.step++;return true;}
 if(!a.extraDone&&optionalStamp(a)?.event===event){a.extraDone=true;return true;}
 return false;
}
export function cancelLetter(b,id){if(b?.v!==1||!b.active||letterKey(b.active)!==id)return false;b.active=null;return true;}
export const payout=a=>(BY_CONTRACT.get(a?.id)?.reward??0)+(a?.need?2:0)+(a?.extraDone?3:0);
export function settleLetter(w,id){
 const b=w.contracts,a=b?.active,s=BY_CONTRACT.get(a?.id);
 if(b?.v!==1||!s||letterKey(a)!==id||a.step!==s.steps.length||!Number.isSafeInteger(w.coins)||w.coins<0||!Number.isSafeInteger(w.coins+payout(a)))return false;
 w.coins+=payout(a);b.last={...a};b.active=null;return true;
}
