// The town economy owns time. A quarter-hour is one economic tick; carry is
// simulated (not real) time since the last tick. No second timer/Date.now().
export const VALLEY_HOUR_SECONDS=15;
export const VALLEY_DAY_SECONDS=24*VALLEY_HOUR_SECONDS;
export const VALLEY_TICK_SECONDS=VALLEY_HOUR_SECONDS/4;
const DAWN_TICK=24;
const KEY='cronicas_eter_calendario_v1';
export function valleyElapsed(e,fallback=0){
  if(!Number.isSafeInteger(e?.tick)||e.tick<DAWN_TICK)return Number.isFinite(fallback)?fallback:0;
  const carry=Number.isFinite(e.carry)?Math.max(0,Math.min(VALLEY_TICK_SECONDS,e.carry)):0;
  return (e.tick-DAWN_TICK)*VALLEY_TICK_SECONDS+carry;
}
export const valleyHour=(economy,fallback=0)=>((6+valleyElapsed(economy,fallback)/VALLEY_HOUR_SECONDS)%24+24)%24;
export function validCalendar(s){
  return s?.v===1&&Number.isSafeInteger(s.tick)&&s.tick>DAWN_TICK&&s.tick<1e9&&
    Number.isFinite(s.carry)&&s.carry>=0&&s.carry<VALLEY_TICK_SECONDS;
}
export function readCalendar(storage){
  try{const s=JSON.parse((storage??globalThis.localStorage)?.getItem(KEY)??'null');return validCalendar(s)?s:null;}catch{return null;}
}
export function writeCalendar(e,storage){
  if(!e)return false;
  const s={v:1,tick:e.tick,carry:e.carry};if(!validCalendar(s))return false;
  try{
    const out=storage??globalThis.localStorage;if(!out)return false;
    let prev;try{prev=JSON.parse(out.getItem(KEY)??'null');}catch{}
    if(Number.isInteger(prev?.v)&&prev.v>1)return false;
    out.setItem(KEY,JSON.stringify(s));return true;
  }catch{return false;}
}
