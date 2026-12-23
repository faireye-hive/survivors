// An authored surface circuit. Never serialize an airborne coordinate: leaving the
// run or reloading returns the player to the normal village start.
export const ROOST=Object.freeze({x:14,z:24});
export const TRACK_SECONDS=37,MARKS=Object.freeze([
  {at:.17,offset:1.8,height:15.5,name:'Vento dos salgueiros'},
  {at:.45,offset:-1.7,height:12,name:'Brisa do rio'},
  {at:.74,offset:1.4,height:16,name:'Sopro do pomar'}
]);
const U=50,K='cronicas_eter_aguia_v1',tau=Math.PI*2;
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),approach=(n,t,d)=>n+clamp(t-n,-d,d);
export function flightMemory(store){
  try{const raw=JSON.parse((store??globalThis.localStorage)?.getItem(K)||'{}');return {invited:raw?.invited===true,best:clamp(Math.floor(Number(raw?.best)||0),0,3)};}catch{return {invited:false,best:0};}
}
function save(mem,store){try{(store??globalThis.localStorage)?.setItem(K,JSON.stringify(mem));}catch{}}
export function trackPoint(at,lane=0){
  const a=at*tau,c=Math.cos(a),s=Math.sin(a),dx=14*s,dz=11.5*c+3.5*s,dist=Math.hypot(dx,dz);
  return {x:ROOST.x+14*(1-c)-dz/dist*lane,z:ROOST.z+11.5*s+3.5*(1-c)+dx/dist*lane,yaw:Math.atan2(dx,dz)};
}
export function roostTarget(game){
  if(game.interior||!game.villageActive)return null;
  const x=ROOST.x*U,y=ROOST.z*U, d=Math.hypot(game.player.x-x,game.player.y-y);
  if(d>125)return null;
  const mem=game.eagleJournal??{invited:false,best:0},can=game.player.classId==='ranger'||mem.invited;
  return {kind:'eagle-roost',x,y,dist:d,label:'E · '+(can?'Montar a Águia do Poente':'Ler o convite da falcoeira')+(mem.best?' · melhor '+mem.best+'/3':'')};
}
// Keep walking players outside the low stone perch; this only affects ~2 m
// around a naturally tree-free spot, never the rest of the farm or village.
export function walkPastRoost(p,next,radius=16){
  if(Math.abs(next.x/50-ROOST.x)>2.4||Math.abs(next.y/50-ROOST.z)>1.9)return next;
  const hx=1.48+radius/50,hz=.94+radius/50,dx=(next.x/50-ROOST.x)/hx,dz=(next.y/50-ROOST.z)/hz,dist=Math.hypot(dx,dz);
  if(dist>=1||!dist)return next;
  const d0=Math.hypot((p.x/50-ROOST.x)/hx,(p.y/50-ROOST.z)/hz);
  if(d0<1&&dist>=d0)return next;
  return {x:(ROOST.x+dx*hx/dist)*50,y:(ROOST.z+dz*hz/dist)*50};
}
export function flightHint(f){
  if(f.phase==='return'||f.phase==='land')return 'Retorno ao poleiro · pouso automático';
  if(f.phase==='launch')return 'E · Pedir pouso · decolando';
  const m=MARKS.find((_,i)=>!(f.crossed&(1<<i))),guide=m?m.name+' '+String(m.height).replace('.',',')+' m '+(m.offset>0?'à direita':'à esquerda'):'Circuito concluído';
  return 'E · Pousar · '+Math.round(f.height)+' m · '+guide+' · '+f.seals+'/3';
}
function targets(g){
  g.interactionHint=flightHint(g.eagleFlight);g.nearbyInteraction={kind:'eagle-land',label:g.interactionHint,dist:0};
}
export function eagleAction(g,store){
  if(g.interior||!g.villageActive||g.safeZoneOpen||g.paused||g.state!=='playing')return false;
  if(g.eagleFlight){
    const f=g.eagleFlight;if(f.phase==='return'||f.phase==='land')return false;
    f.phase='return';targets(g);g.ui.update(g,true);return true;
  }
  if(!roostTarget(g))return false;
  const j=g.eagleJournal??=flightMemory(store);
  if(g.player.classId!=='ranger'&&!j.invited){
    j.invited=true;save(j,store);g.interactionMessage='A falcoeira deixou a sela para os visitantes. Aproxime a mão e monte quando quiser.';g.interactionMessageTime=7;
    g.updateInteractionTarget();g.ui.update(g,true);return true;
  }
  g.eagleFlight={phase:'launch',at:0,x:ROOST.x,z:ROOST.z,height:.78,lane:0,yaw:0,bank:0,time:0,seals:0,crossed:0,claimed:0,
    outsideGaze:{...g.gaze},homeX:g.player.x,homeY:g.player.y};
  g.player.vx=g.player.vy=0;g.gaze={yaw:Math.PI,pitch:-.14};g.input.reset();
  g.interactionMessage='Voo do Poente · W/S ou joystick: altura. A/D: desviar. Atravesse as 3 correntes douradas. E/toque para voltar; V muda a vista.';g.interactionMessageTime=14;
  targets(g);g.ui.closeInfo?.();g.ui.update(g,true);return true;
}
export function advanceFlight(f,dt,v={x:0,y:0}){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const vx=clamp(Number.isFinite(v.x)?v.x:0,-1,1),vy=clamp(Number.isFinite(v.y)?v.y:0,-1,1);
  f.time+=dt;
  if(f.phase==='launch'){f.height=approach(f.height,13,4.25*dt);if(f.height>=13)f.phase='cruise';}
  else if(f.phase==='cruise'){
    f.lane=clamp(f.lane+vx*3.6*dt,-3.3,3.3);f.height=clamp(f.height-vy*4.75*dt,10,20);
    f.at=Math.min(1,f.at+dt/TRACK_SECONDS);Object.assign(f,trackPoint(f.at,f.lane));
    f.bank=approach(f.bank,-vx*.28,dt*.9);
    MARKS.forEach((m,i)=>{
      if(f.at>=m.at&&!(f.crossed&(1<<i))){f.crossed|=1<<i;
        if(Math.hypot(f.height-m.height,f.lane-m.offset)<2.05){f.seals++;f.claimed|=1<<i;}
      }
    });
    if(f.at>=1)f.phase='return';
  }else if(f.phase==='return'){
    const dx=ROOST.x-f.x,dz=ROOST.z-f.z,dist=Math.hypot(dx,dz),d=Math.min(8.5*dt,dist);
    if(dist>.04){const desired=Math.atan2(dx,dz),angle=Math.atan2(Math.sin(desired-f.yaw),Math.cos(desired-f.yaw));f.yaw+=clamp(angle,-2.6*dt,2.6*dt);f.x+=dx/dist*d;f.z+=dz/dist*d;f.height=approach(f.height,13,3*dt);}
    else{f.x=ROOST.x;f.z=ROOST.z;f.phase='land';}
    f.bank=approach(f.bank,0,dt);
  }else if(f.phase==='land'){f.height=approach(f.height,.78,4.4*dt);if(f.height<=.78)return true;}
  return false;
}
export function tickFlight(g,dt,store){
  const f=g.eagleFlight,angle=f.yaw,prior=f.seals;
  if(g.input.consumeKey('KeyE'))eagleAction(g,store);
  const ended=advanceFlight(f,dt,g.input.vector());
  // Preserve free look relative to the bird as it rounds the circuit.
  g.gaze.yaw-=Math.atan2(Math.sin(f.yaw-angle),Math.cos(f.yaw-angle));
  g.worldTime+=dt;g.interactionMessageTime=Math.max(0,g.interactionMessageTime-dt);
  if(ended){
    const j=g.eagleJournal??=flightMemory(store);j.best=Math.max(j.best,f.seals);save(j,store);
    g.player.x=f.homeX;g.player.y=f.homeY;g.player.vx=g.player.vy=0;g.gaze=f.outsideGaze;g.eagleFlight=null;
    g.player.inv=Math.max(g.player.inv||0,1);g.input.reset();g.syncLook();g.interactionMessage='Pouso no poleiro. Correntes: '+f.seals+'/3 · melhor '+j.best+'/3.';g.interactionMessageTime=7;
    g.updateInteractionTarget();g.ui.update(g,true);return;
  }
  g.player.x=f.x*U;g.player.y=f.z*U;g.player.vx=g.player.vy=0;g.player.facing=Math.PI/2-f.yaw;
  if(prior!==f.seals){g.interactionMessage='Corrente registrada: '+f.seals+'/3';g.interactionMessageTime=3;}
  targets(g);g.ui.update(g);
}

