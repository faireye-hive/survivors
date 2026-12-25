import {CITY_ID,CITY_UNIT,cityGround,cityWalkHeight} from './SantuarioCity.js';
import {WEST_DISCOVERY} from './CityWestRoads.js';
import {EAST_DISCOVERY} from './CityEastRoads.js';
import {SOUTH_DISCOVERY} from './CitySouthRoads.js';

// One finite, optional journey across the three new routes; it is not a
// repeatable money loop. Read each physical landmark to stamp a single map.
export const ROAD_DISCOVERIES=Object.freeze([
  WEST_DISCOVERY,EAST_DISCOVERY,SOUTH_DISCOVERY
].map(s=>Object.freeze({...s,range:s.range??1.8})));
export const ROAD_DISCOVERY_REWARD=12;
const knownIds=new Set(ROAD_DISCOVERIES.map(s=>s.id));
export function normalizeRoadDiscoveries(raw){
  if(raw?.version!==1)return null;
  const seen=Array.isArray(raw.seen)?raw.seen:[];
  return {version:1,seen:ROAD_DISCOVERIES.map(s=>s.id).filter(id=>seen.includes(id)),rewarded:raw.rewarded===true};
}
export const roadDiscovered=(wallet,id)=>knownIds.has(id)&&wallet?.roadDiscoveries?.version===1&&
  Array.isArray(wallet.roadDiscoveries.seen)&&wallet.roadDiscoveries.seen.includes(id);
export function roadDiscoveryTarget(room,wallet,id){
  const a=room?.actor;
  if(room?.id!==CITY_ID||wallet?.roadDiscoveries?.version>1||!a||![a.x,a.y,a.h].every(Number.isFinite))return null;
  const x=a.x/CITY_UNIT,z=a.y/CITY_UNIT;
  if(Math.abs(a.h-cityGround(x,z)-.055)>.19)return null;
  let best=null;
  for(const p of ROAD_DISCOVERIES){
    if(id&&p.id!==id)continue;
    const d=Math.hypot(x-p.x,z-p.z);
    if(d>p.range||(best&&d*CITY_UNIT>=best.dist))continue;
    const n=Math.max(1,Math.ceil(d/.2));
    let clear=true;
    for(let i=0;i<=n;i++)if(cityWalkHeight(a,x+(p.x-x)*i/n,z+(p.z-z)*i/n)===null){clear=false;break;}
    if(!clear)continue;
    best={kind:'road-discovery',key:p.id,x:p.x*CITY_UNIT,y:p.z*CITY_UNIT,dist:d*CITY_UNIT,
      label:'E · '+(roadDiscovered(wallet,p.id)?'Reler':'Registrar descoberta')+' · '+p.name};
  }
  return best;
}
export function visitRoadDiscovery(game,id,persist){
  const w=game?.town?.wallet,site=ROAD_DISCOVERIES.find(p=>p.id===id);
  if(!w||!site||game.state!=='playing'||game.paused||game.safeZoneOpen||game.ui?.currentPanel==='records'||
    !roadDiscoveryTarget(game.interior,w,id))return {ok:false};
  if(roadDiscovered(w,id))return {ok:true,changed:false,message:site.description+' · Registro já guardado.'};
  const ledger=normalizeRoadDiscoveries(w.roadDiscoveries)??{version:1,seen:[],rewarded:false};
  ledger.seen.push(id);
  const complete=ROAD_DISCOVERIES.every(s=>ledger.seen.includes(s.id)),reward=complete&&!ledger.rewarded?ROAD_DISCOVERY_REWARD:0;
  if(!Number.isSafeInteger(w.coins)||w.coins<0||!Number.isSafeInteger(w.coins+reward))return {ok:false,message:'A carteira não pôde ser atualizada.'};
  if(complete)ledger.rewarded=true;
  const candidate={...w,coins:w.coins+reward,roadDiscoveries:normalizeRoadDiscoveries(ledger)};
  let saved=false;try{saved=persist(candidate)===true;}catch{}
  if(!saved)return {ok:false,changed:false,message:'Não foi possível salvar a marca. Tente novamente.'};
  w.coins=candidate.coins;w.roadDiscoveries=candidate.roadDiscoveries;
  return {ok:true,changed:true,message:site.description+(reward?' Carta dos Caminhos completa! +'+reward+' moedas.':' Marca registrada na Carta dos Caminhos ('+ledger.seen.length+'/'+ROAD_DISCOVERIES.length+').')};
}
