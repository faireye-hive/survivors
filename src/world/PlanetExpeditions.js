import {seleneLandmarkSolid} from './SeleneLandmarks.js';
// Metres, with the portal at (0, 8). The same table drives art, collisions,
// interaction, hazard telegraphs and navigation. Do not change site IDs in saves.
const site=(id,name,x,z,shape)=>Object.freeze({id,name,x,z,shape});
const rift=(x,z,r,offset)=>Object.freeze({x,z,r,offset});
export const EXPEDITIONS=Object.freeze({
  selene:{
    title:'Observatório das Marés',item:'Astrolábio de Maré',risk:'Poeira lunar',
    guide:'Os dois espelhos partidos guardam o rumo da Lua. Ajuste ambos e examine o observatório ao norte. Contorne os círculos de poeira.',
    secret:'Dentro do capacete: “A lua que medimos não projeta sombra. É uma porta.”',
    revelation:'O astrolábio aponta para Nimbo, não para uma estrela. O pó lunar já não o arrasta.',
    duration:9,active:1.6,damage:5,
    sites:[site('a','Espelho poente',-10,-3,'mirror'),site('b','Espelho nascente',10,-7,'mirror'),site('altar','Observatório das Marés',0,-17,'orrery'),site('secret','Capacete sem visor',-18,13,'helmet')],
    rifts:[rift(0,-6,2.65,2)]
  },
  nimbo:{
    title:'Coro Submerso',item:'Diapasão do Eco',risk:'Descarga de ressonância',
    guide:'O coro se abre do grave ao agudo. Siga as vozes de uma, duas e três agulhas. As fraturas brilham antes de descarregar.',
    secret:'Uma concha sem mar devolve sua voz antes de você falar. Uma segunda voz sussurra: “Não acenda a forja.”',
    revelation:'O diapasão recolhe uma voz vinda de Âmbar. As fraturas agora reconhecem sua frequência.',
    duration:7.5,active:2.3,damage:10,
    sites:[site('a','Voz grave · uma agulha',-12,0,'chime'),site('b','Voz média · duas agulhas',10,-10,'chime'),site('c','Voz aguda · três agulhas',-9,-16,'chime'),site('altar','Concha do coro',1,-20,'harp'),site('secret','Concha silenciosa',17,7,'shell')],
    rifts:[rift(-4,-5,3.4,2),rift(5,-13,3,4.6)]
  },
  ambar:{
    title:'Forja do Eclipse',item:'Selo do Eclipse',risk:'Exalação de cinzas',
    guide:'Apague os três condutos. A válvula I inverte I; II inverte I e II; III inverte II e III. Na forja, círculos de brasa avisam antes da exalação.',
    secret:'No molde oco falta um rosto. Na parte de dentro, sua própria pegada está gravada no metal.',
    revelation:'O selo revela que os três mundos são partes de uma máquina. A última órbita gravada nela está vazia. A forja se aquieta.',
    duration:6,active:2.6,damage:16,
    sites:[site('a','Válvula I',-13,1,'valve'),site('b','Válvula II',12,-6,'valve'),site('c','Válvula III',-10,-15,'valve'),site('altar','Forja do Eclipse',1,-20,'furnace'),site('secret','Molde esquecido',18,12,'mask')],
    rifts:[rift(-5,-1,3.4,1),rift(5,-7,3.6,3.6),rift(0,-14,3.4,2)]
  }
});
const KEY='cronicas_eter_expedicoes_v1';
export function initialState(id){return {signal:id==='ambar'?4:0,secret:false,relic:false};}
export const solved=(id,s)=>id==='ambar'?s.signal===0:s.signal===3;
function restore(id,raw={}){
  const fallback=initialState(id),num=raw?.signal;
  return {signal:Number.isInteger(num)&&num>=0&&num<=(id==='ambar'?7:3)?num:fallback.signal,
    secret:raw?.secret===true,relic:raw?.relic===true};
}
export function readExpeditions(storage){
  let raw;try{raw=JSON.parse((storage??globalThis.localStorage)?.getItem(KEY)??'null');}catch{}
  return Object.fromEntries(Object.keys(EXPEDITIONS).map(id=>[id,restore(id,raw?.version===1?raw[id]:null)]));
}
export function saveExpedition(id,state,storage){
  if(!Object.hasOwn(EXPEDITIONS,id))return;
  try{
    const dest=storage??globalThis.localStorage;
    let raw;try{raw=JSON.parse(dest?.getItem(KEY)??'null');}catch{/* Replace a damaged journal, never the rest of the campaign. */}
    if(raw?.version>1)return;
    dest?.setItem(KEY,JSON.stringify({...(raw?.version===1?raw:{}),version:1,[id]:restore(id,state)}));
  }catch{} // A disabled or full store does not prevent the expedition.
}
export function describeSignal(id,s){
  if(s.relic)return EXPEDITIONS[id].item+' recuperado';
  if(id==='selene')return 'Espelhos: '+((s.signal&1)+((s.signal>>1)&1))+'/2';
  if(id==='nimbo')return 'Vozes: '+s.signal+'/3';
  const lit=['I','II','III'].filter((_,i)=>s.signal&(1<<i));
  return 'Condutos acesos: '+(lit.join(', ')||'nenhum');
}
export function inspectPlanet(id,key,s){
  const d=EXPEDITIONS[id],o=d?.sites.find(q=>q.id===key);
  if(!o||!s)return null;
  if(key==='secret'){
    const changed=!s.secret;s.secret=true;return {changed,text:d.secret};
  }
  if(s.relic)return {changed:false,text:d.item+' já recuperado. '+d.revelation};
  if(key==='altar'){
    if(!solved(id,s))return {changed:false,text:d.guide+' '+describeSignal(id,s)+'.'};
    s.relic=true;return {changed:true,text:'Relíquia: '+d.item+'. '+d.revelation};
  }
  const i=['a','b','c'].indexOf(key),old=s.signal;
  if(id==='selene')s.signal|=1<<i;
  else if(id==='nimbo'){
    if(i>s.signal)return {changed:false,text:'As notas se desencontram. A próxima voz pede '+(s.signal+1)+' agulha(s).'};
    if(i===s.signal)s.signal++;
  }else s.signal^=[1,3,6][i];
  return {changed:old!==s.signal,text:describeSignal(id,s)+'. '+(solved(id,s)?'O santuário ao norte está aberto.':id==='nimbo'?'Procure a próxima voz.':id==='ambar'?'O metal muda de tom.':'O espelho projeta um arco no horizonte.')};
}
export function planetSiteNear(id,x,z){
  return EXPEDITIONS[id]?.sites.find(q=>Math.hypot(x-q.x,z-q.z)<=2.35);
}
export function planetSolid(id,x,z){
  return (id==='selene'&&seleneLandmarkSolid(x,z)) || (EXPEDITIONS[id]?.sites.some(q=>Math.hypot(x-q.x,z-q.z)<(q.id==='altar'?1.22:q.id==='secret'?.55:.9))??false);
}
export function planetHeight(id,x,z){
  if(!EXPEDITIONS[id])return 0;
  const edge=Math.max(0,Math.min(1,(23.6-Math.max(Math.abs(x),Math.abs(z)))/2));
  const gate=Math.min(1,Math.max(0,(Math.hypot(x,z-8)-2.6)/3));
  const wave=Math.sin(x*.18+z*.12)*Math.cos(z*.24-x*.07);
  return edge*gate*(id==='selene'?.42*wave:id==='nimbo'?.7*wave+.15*Math.sin(z*.56):.53*wave+.18*Math.sin(x*.6-z*.13));
}
export function riftPhase(d,q,t){
  const p=((t+q.offset)%d.duration+d.duration)%d.duration;
  return p<d.active?'active':p>d.duration-1.5?'warning':'quiet';
}
// Continuous exposure (not frame count) and nonlethal return; spawn is never
// in a hazard. Warning is issued even when stepping inside an active pulse.
export function advanceRift(id,state,room,x,z,dt){
  const d=EXPEDITIONS[id];
  if(!d||!(dt>0)||!Number.isFinite(dt))return null;
  const q=!state.relic&&d.rifts.find(h=>Math.hypot(x-h.x,z-h.z)<=h.r);
  const phase=q?riftPhase(d,q,room.time):'quiet';
  if(phase==='quiet'){room.exposure=0;room.warning=false;return null;}
  if(phase==='active')room.exposure=(room.exposure??0)+Math.min(dt,.1);
  else room.exposure=0;
  if(room.exposure>=.95){room.exposure=0;room.warning=false;return 'impact';}
  if(!room.warning){room.warning=true;return 'warning';}
  return null;
}
