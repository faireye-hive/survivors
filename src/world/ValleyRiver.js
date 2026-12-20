// Shared cross-section (metres) for terrain, collision and the river meshes.
// 0 and 34 are the only crossings: the high bridge and the shallow ford.
export const RIVER=Object.freeze({
  start:-45,end:60,axis:31,curve:2,frequency:.145,
  waterHalf:2.3,waterY:-1.08,shoulder:1.5,taper:3.2,
  coveAt:8.8,coveRadius:4.5,coveWidth:2.45,
  bridgeZ:0,bridgeHalf:1.6,fordZ:34,fordHalf:1.7,fordY:-.73
});
const R=RIVER;
const clamp=t=>Math.max(0,Math.min(t,1));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;

export const riverX=z=>R.axis+R.curve*Math.sin(z*R.frequency);
export const riverTaper=z=>smooth(Math.min(z-R.start,R.end-z)/R.taper);
export const riverWaterLevel=z=>R.waterY*riverTaper(z);
export function riverHalfWidth(z,side){
  const cove=side>0?R.coveWidth*smooth(1-Math.abs(z-R.coveAt)/R.coveRadius):0;
  return (R.waterHalf+cove)*riverTaper(z);
}
export const riverBankOuter=(z,side)=>riverHalfWidth(z,side)+R.shoulder*riverTaper(z);
export const riverNear=(x,z,pad=0)=>z>=R.start-pad&&z<=R.end+pad&&
  Math.abs(x-R.axis)<R.curve+R.waterHalf+R.coveWidth+R.shoulder+pad;
export function inValleyWater(x,z,pad=0){
  if(z<=R.start||z>=R.end)return false;
  const cross=x-riverX(z);
  return Math.abs(cross)<riverHalfWidth(z,Math.sign(cross))+pad;
}
export function riverAllowsFoot(x,z,pad=0){
  return !inValleyWater(x,z,pad)||
    Math.abs(z-R.bridgeZ)<=R.bridgeHalf-pad||Math.abs(z-R.fordZ)<=R.fordHalf-pad;
}

// The river mesh uses these breakpoints at every cross-section. The inner
// shelf is gravel, the verge uses the original undisturbed terrain height.
export const RIVER_PROFILE=Object.freeze([
  [0,-2.06],[.35,-1.96],[.72,-1.53],[1,R.waterY],[1.25,-.57],[1.54,-.14],[1.72,null]
].map(Object.freeze));
export function riverProfileOffset(z,side,t){
  const w=riverHalfWidth(z,side);
  return t<=1?w*t:w+(t-1)/.72*R.shoulder*riverTaper(z);
}
export function riverBed(x,z,ground){
  if(!riverNear(x,z)||z<=R.start||z>=R.end)return ground;
  const d=x-riverX(z),side=Math.sign(d),w=riverHalfWidth(z,side);
  const along=riverTaper(z),outer=R.shoulder*along;
  const t=Math.abs(d)<=w?Math.abs(d)/w:1+.72*(Math.abs(d)-w)/outer;
  if(t>=1.72)return ground;
  for(let i=1;i<RIVER_PROFILE.length;i++){
    const [b,hb]=RIVER_PROFILE[i];
    if(t>b)continue;
    const [a,ha]=RIVER_PROFILE[i-1];
    return mix(ha*along,hb===null?ground:hb*along,(t-a)/(b-a));
  }
  return ground;
}
export function riverFordHeight(x,z){
  const d=x-riverX(z),w=riverHalfWidth(z,Math.sign(d)),outer=riverBankOuter(z,Math.sign(d));
  return R.fordY*smooth((outer-Math.abs(d))/Math.max(.01,outer-w*.83));
}
export function riverWalkingSurface(x,z,ground){
  if(!riverNear(x,z))return ground;
  const bed=riverBed(x,z,ground);
  if(Math.abs(z-R.bridgeZ)<=R.bridgeHalf&&Math.abs(x-riverX(z))<4.05)return .095;
  if(Math.abs(z-R.fordZ)<=R.fordHalf&&Math.abs(x-riverX(z))<riverBankOuter(z,Math.sign(x-riverX(z))))
    return Math.max(bed,riverFordHeight(x,z));
  return bed;
}
