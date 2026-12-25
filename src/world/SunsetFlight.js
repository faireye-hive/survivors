import {advanceAerialSurvey,aerialSurveyProgress,beginAerialSurvey,finishAerialSurvey,nearestSurveySite,AERIAL_SURVEY_ITEM,SURVEY_HEIGHT_TOLERANCE} from './AerialSurvey.js';
import {saveTownWallet} from './TownLife.js';
// Arcade flight over a bounded surface region. No airborne coordinates are saved:
// return/landing restores the exact point at which the player mounted.
export const ROOST=Object.freeze({x:14,z:24});
export const AIRSPACE=Object.freeze({left:7,right:50,top:5,bottom:49,minHeight:10,maxHeight:23});
export const FLIGHT_SPEED=7.8;
export const MARKS=Object.freeze([
  {at:.17,offset:1.8,height:15.5,name:'Vento dos salgueiros'},
  {at:.45,offset:-1.7,height:12,name:'Brisa do rio'},
  {at:.74,offset:1.4,height:16,name:'Sopro do pomar'}
]);
const U=50,K='cronicas_eter_aguia_v1',tau=Math.PI*2;
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),approach=(n,t,d)=>n+clamp(t-n,-d,d);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const axis=n=>{const v=clamp(Number.isFinite(n)?n:0,-1,1);return Math.abs(v)<.09?0:v;};
export function flightMemory(store){
  try{const raw=JSON.parse((store??globalThis.localStorage)?.getItem(K)||'{}');return {invited:raw?.invited===true,best:clamp(Math.floor(Number(raw?.best)||0),0,3)};}catch{return {invited:false,best:0};}
}
function save(mem,store){try{(store??globalThis.localStorage)?.setItem(K,JSON.stringify(mem));}catch{}}
export function trackPoint(at,lane=0){
  const a=at*tau,c=Math.cos(a),s=Math.sin(a),dx=14*s,dz=11.5*c+3.5*s,dist=Math.hypot(dx,dz);
  return {x:ROOST.x+14*(1-c)-dz/dist*lane,z:ROOST.z+11.5*s+3.5*(1-c)+dx/dist*lane,yaw:Math.atan2(dx,dz)};
}
// Existing landmarks retain their locations, but can now be visited in any order.
export const FLIGHT_MARKS=Object.freeze(MARKS.map(m=>Object.freeze({...m,...trackPoint(m.at,m.offset)})));
export function roostTarget(game){
  if(game.interior||!game.villageActive)return null;
  const x=ROOST.x*U,y=ROOST.z*U, d=Math.hypot(game.player.x-x,game.player.y-y);
  if(d>125)return null;
  const mem=game.eagleJournal??{invited:false,best:0},can=game.player.classId==='ranger'||mem.invited;
  return {kind:'eagle-roost',x,y,dist:d,label:'E · '+(can?'Montar a Águia do Poente':'Ler o convite da falcoeira')+(mem.best?' · melhor '+mem.best+'/3':'')+(aerialSurveyProgress(game.town?.wallet).enabled&&!aerialSurveyProgress(game.town?.wallet).completed?' · Carta Celeste '+aerialSurveyProgress(game.town?.wallet).count+'/3':'')};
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
  if(f.limit)return 'E · Pousar · Limite do vale · vire para dentro';
  const survey=nearestSurveySite(f);
  if(survey){
    const {site,distance}=survey,angle=wrap(Math.atan2(site.x-f.x,site.z-f.z)-f.yaw),relative=Math.abs(angle)<.45?'à frente':Math.abs(angle)>2.5?'atrás':angle>0?'à esquerda':'à direita';
    const count=[1,2,4].filter(bit=>f.surveyMask&bit).length;
    const lift=Math.abs(f.height-site.height)<=SURVEY_HEIGHT_TOLERANCE?'':f.height<site.height?' · suba':' · desça';
    return 'E · Pousar · Carta '+count+'/3 · '+site.name+' · '+Math.round(distance)+' m '+relative+' · alvo '+site.height+' m'+lift+(distance<=2.8?' · solte para mapear':'')+' · alt. '+Math.round(f.height)+' m';
  }
  if(f.surveyEnabled&&f.surveyMask===7)return 'Carta 3/3 · E para retornar e receber o mapa · Correntes '+f.seals+'/3';
  let m=null,distance=Infinity;
  for(let i=0;i<FLIGHT_MARKS.length;i++){
    if(f.claimed&(1<<i))continue;
    const next=FLIGHT_MARKS[i],dist=Math.hypot(next.x-f.x,next.z-f.z);
    if(dist<distance){m=next;distance=dist;}
  }
  const h=Math.round(f.height)+' m';
  if(!m)return 'E · Pousar · '+h+' · 3/3 · explore à vontade';
  const dist=Math.hypot(m.x-f.x,m.z-f.z),angle=wrap(Math.atan2(m.x-f.x,m.z-f.z)-f.yaw);
  const relative=Math.abs(angle)<.45?'à frente':Math.abs(angle)>2.5?'atrás':angle>0?'à esquerda':'à direita';
  const lift=Math.abs(f.height-m.height)<=2?'':f.height<m.height?' · suba':' · desça';
  return 'E · Pousar · '+h+' · '+f.seals+'/3 · '+Math.round(dist)+' m '+relative+lift;
}
export function adjustFlightHeight(g,delta){
  const f=g.eagleFlight;
  if(!f||f.phase!=='cruise'||g.state!=='playing'||g.paused||g.safeZoneOpen||!Number.isFinite(delta))return false;
  f.targetHeight=clamp((f.targetHeight??f.height)+clamp(delta,-3,3),AIRSPACE.minHeight,AIRSPACE.maxHeight);
  return true;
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
  g.eagleFlight={phase:'launch',x:ROOST.x,z:ROOST.z,height:.78,targetHeight:13,speed:0,yaw:0,bank:0,time:0,seals:0,crossed:0,claimed:0,limit:false,
    ...beginAerialSurvey(g.town?.wallet),outsideGaze:{...g.gaze},homeX:g.player.x,homeY:g.player.y};
  g.player.vx=g.player.vy=0;g.gaze={yaw:Math.PI,pitch:-.14};g.input.reset();
  g.interactionMessage=g.eagleFlight.surveyEnabled?'Cartografe três marcos azuis. Solte os comandos no alvo para pairar; E retorna ao poleiro.':'Voo livre no vale · solte para pairar. E retorna ao poleiro; V muda a câmera.';g.interactionMessageTime=7;
  targets(g);g.ui.closeInfo?.();g.ui.update(g,true);return true;
}
export function advanceFlight(f,dt,v={x:0,y:0},lift=0){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const turn=axis(v.x),throttle=-axis(v.y),vertical=axis(lift);
  f.time+=dt;
  if(f.phase==='launch'){
    f.height=approach(f.height,f.targetHeight,8.5*dt);
    if(f.height>=f.targetHeight)f.phase='cruise';
  }else if(f.phase==='cruise'){
    // Direct, low-inertia arcade controls. A/D turn on the spot; W/S advance
    // or back up. Releasing the controls brakes and holds the current altitude.
    f.yaw=wrap(f.yaw-turn*2.9*dt);
    const targetSpeed=throttle>=0?throttle*FLIGHT_SPEED:throttle*3.8;
    f.speed=approach(f.speed,targetSpeed,(throttle===0?42:30)*dt);
    f.targetHeight=clamp(f.targetHeight+vertical*5.5*dt,AIRSPACE.minHeight,AIRSPACE.maxHeight);
    f.height=approach(f.height,f.targetHeight,8*dt);
    const x=f.x+Math.sin(f.yaw)*f.speed*dt,z=f.z+Math.cos(f.yaw)*f.speed*dt;
    f.x=clamp(x,AIRSPACE.left,AIRSPACE.right);f.z=clamp(z,AIRSPACE.top,AIRSPACE.bottom);
    f.limit=Math.abs(f.x-x)+Math.abs(f.z-z)>.0001;
    f.bank=approach(f.bank,-turn*.22,dt*2.4);
    // A missed current can be retried, in any direction. A generous capture
    // volume makes the sightseeing challenge accessible on touch as well.
    FLIGHT_MARKS.forEach((m,i)=>{
      if(!(f.claimed&(1<<i))&&Math.hypot(f.x-m.x,f.z-m.z)<=3&&Math.abs(f.height-m.height)<=3){
        f.seals++;f.claimed|=1<<i;f.crossed=f.claimed;
      }
    });
    advanceAerialSurvey(f,dt);
  }else if(f.phase==='return'){
    f.speed=0;f.limit=false;
    const dx=ROOST.x-f.x,dz=ROOST.z-f.z,dist=Math.hypot(dx,dz),d=Math.min(10*dt,dist);
    if(dist>.04){const desired=Math.atan2(dx,dz),angle=wrap(desired-f.yaw);f.yaw=wrap(f.yaw+clamp(angle,-4*dt,4*dt));f.x+=dx/dist*d;f.z+=dz/dist*d;f.height=approach(f.height,13,6*dt);}
    else{f.x=ROOST.x;f.z=ROOST.z;f.phase='land';}
    f.bank=approach(f.bank,0,dt*2.4);
  }else if(f.phase==='land'){f.height=approach(f.height,.78,8*dt);if(f.height<=.78)return true;}
  return false;
}
export function tickFlight(g,dt,store){
  const f=g.eagleFlight,angle=f.yaw,prior=f.seals,priorSurvey=f.surveyMask;
  if(g.input.consumeKey('KeyE'))eagleAction(g,store);
  const held=g.input.held;
  const lift=Number(Boolean(held?.has('Space')||held?.has('KeyQ')))-Number(Boolean(held?.has('ShiftLeft')||held?.has('ShiftRight')||held?.has('KeyC')));
  const ended=advanceFlight(f,dt,g.input.vector(),lift);
  // Keyboard steering and the first-person view stay aligned.
  g.gaze.yaw=wrap(g.gaze.yaw-wrap(f.yaw-angle));
  g.worldTime+=dt;g.interactionMessageTime=Math.max(0,g.interactionMessageTime-dt);
  if(ended){
    const j=g.eagleJournal??=flightMemory(store);j.best=Math.max(j.best,f.seals);save(j,store);
    const survey=finishAerialSurvey(g.town?.wallet,f,wallet=>saveTownWallet(wallet,store));
    if(survey?.saved)g.town.wallet=survey.wallet;
    g.player.x=f.homeX;g.player.y=f.homeY;g.player.vx=g.player.vy=0;g.gaze=f.outsideGaze;g.eagleFlight=null;
    g.player.inv=Math.max(g.player.inv||0,1);g.input.reset();g.syncLook();g.interactionMessage='Pouso no poleiro. Correntes: '+f.seals+'/3 · melhor '+j.best+'/3.';g.interactionMessageTime=7;
    if(survey?.saved)g.interactionMessage=survey.completed?'Cartografia concluída: '+AERIAL_SURVEY_ITEM+' e 16 moedas.':'Anotações salvas: '+survey.count+'/3 marcos. Volte para completar a carta.';
    else if(survey&&!survey.saved)g.interactionMessage='Não foi possível salvar as anotações. Retorne aos marcos para tentar novamente.';
    g.updateInteractionTarget();g.ui.update(g,true);return;
  }
  g.player.x=f.x*U;g.player.y=f.z*U;g.player.vx=g.player.vy=0;g.player.facing=Math.PI/2-f.yaw;
  if(prior!==f.seals){g.interactionMessage='Corrente registrada: '+f.seals+'/3';g.interactionMessageTime=3;}
  if(priorSurvey!==f.surveyMask){const count=aerialSurveyProgress(g.town?.wallet,f).count;g.interactionMessage=count===3?'Os três marcos foram mapeados. Retorne ao poleiro (E).':'Marco cartografado: '+count+'/3';g.interactionMessageTime=4;}
  targets(g);g.ui.update(g);
}

