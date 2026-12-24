// Art-authored rig measurements are in metres. Legacy townsfolk keep the
// existing choreography; only validated custom rigs use anatomical joints.
const finite=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h;
export function validateNpcRig(s){
  if(!s||typeof s!=='object')return null;
  const ranges={hipY:[.50,.95],hipX:[.06,.16],torsoPivot:[.55,1.10],shoulderX:[.12,.34],shoulderY:[1.05,1.67],shoulderZ:[-.12,.12],
    upperLength:[.19,.36],forearmLength:[.19,.36],sleeveWidth:[.065,.25],forearmWidth:[.045,.16],restX:[.15,.40],restY:[.75,1.18]};
  for(const [key,range] of Object.entries(ranges))if(!finite(s[key],...range))return null;
  if(!Array.isArray(s.handScale)||s.handScale.length!==3||!s.handScale.every(v=>finite(v,.035,.23)))return null;
  if(s.torsoPivot<s.hipY||s.shoulderY<=s.torsoPivot)return null;
  return Object.freeze({...Object.fromEntries(Object.keys(ranges).map(k=>[k,s[k]])),handScale:Object.freeze([...s.handScale])});
}
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const scaled=(v,s)=>v.map(x=>x*s);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const norm=v=>Math.hypot(...v);
const normalize=v=>scaled(v,1/(norm(v)||1));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function solveNpcArm(rig,o,side,desired){
  const c=Math.cos(o.lean),s=Math.sin(o.lean),pivot=rig.torsoPivot,y=rig.shoulderY-pivot;
  const shoulder=[side*rig.shoulderX,pivot+y*c-rig.shoulderZ*s-o.crouch,y*s+rig.shoulderZ*c];
  if(o.action==='rest'||o.action==='walk')desired=[side*rig.restX,rig.restY,desired[2]];
  const vector=sub(desired,shoulder),len=norm(vector);
  const u=len>1e-6?scaled(vector,1/len):[0,-1,0];
  const a=rig.upperLength,b=rig.forearmLength+rig.handScale[1]*.28,d=clamp(len,Math.abs(a-b)+.001,a+b-.001);
  const hand=add(shoulder,scaled(u,d));
  const along=(a*a+d*d-b*b)/(2*d),h=Math.sqrt(Math.max(0,a*a-along*along));
  const pole=[side*.45,-.28,-.80];
  let fold=sub(pole,scaled(u,dot(u,pole)));
  if(norm(fold)<1e-5)fold=sub([side,0,0],scaled(u,u[0]*side));
  if(norm(fold)<1e-5)fold=sub([0,0,1],scaled(u,u[2]));
  const elbow=add(add(shoulder,scaled(u,along)),scaled(normalize(fold),h));
  // Forearm ends at the wrist, not the middle of the palm.
  const wrist=add(elbow,scaled(sub(hand,elbow),rig.forearmLength/b));
  return {shoulder,elbow,wrist,hand};
}
// Keep at least one rigid authored boot sole planted while the hips alternate.
export function npcGait(rig,sole,phase,moving,{amplitude=.36,crouch=0}={}){
  if(!moving&&!crouch)return {stride:0,bob:0};
  const stride=moving?Math.sin(phase)*amplitude:0;
  const contact=angle=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    return rig.hipY-crouch*.45+sole.y*c-(s>=0?sole.zMax:sole.zMin)*s;
  };
  return {stride,bob:-Math.min(contact(stride-crouch*2),contact(-stride-crouch*2))};
}
