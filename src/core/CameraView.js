export const CAMERA_PREF_KEY='cronicas_eter_camera_v1';
export const FIRST='first',OVERHEAD='overhead';
const PI=Math.PI,MAX_PITCH=1.22;
export const DEFAULT_GAZE=Object.freeze({yaw:.51,pitch:-.045});
export function cameraPreference(storage){
  try{return (storage??globalThis.localStorage)?.getItem(CAMERA_PREF_KEY)===OVERHEAD?OVERHEAD:FIRST;}
  catch{return FIRST;}
}
export function rememberCamera(mode,storage){
  try{(storage??globalThis.localStorage)?.setItem(CAMERA_PREF_KEY,mode===OVERHEAD?OVERHEAD:FIRST);}catch{}
}
export function rotateGaze(gaze,dx,dy,sensitivity=.0032){
  const a=gaze.yaw+(Number.isFinite(dx)?dx:0)*sensitivity;
  const b=gaze.pitch-(Number.isFinite(dy)?dy:0)*sensitivity;
  return {yaw:((a+PI)%(2*PI)+2*PI)%(2*PI)-PI,pitch:Math.min(MAX_PITCH,Math.max(-MAX_PITCH,b))};
}
export function cameraRelativeMove(vector,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  return {x:vector.x*c-vector.y*s,y:vector.x*s+vector.y*c};
}
export function lookDirection({yaw,pitch}){
  const horizontal=Math.cos(pitch);
  return {x:Math.sin(yaw)*horizontal,y:Math.sin(pitch),z:-Math.cos(yaw)*horizontal};
}
export function facingScore(origin,target,yaw){
  const distance=target.dist??Math.hypot(target.x-origin.x,target.y-origin.y);
  const facing=distance>1?((target.x-origin.x)*Math.sin(yaw)-(target.y-origin.y)*Math.cos(yaw))/distance:1;
  // Don't act through your back, except within arm's reach of the interaction.
  if(distance>32&&facing<-.08)return Infinity;
  return distance+34*(1-facing);
}
