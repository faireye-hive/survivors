// Optional field archaeology. These rings are independent valves, not an
// ordered button sequence: checking the circuit never discards progress.
import {DAO_RUINS,RAIN_DEVICES} from './DaoRuins.js';

export {RAIN_DEVICES};
export const RAIN_SIGILS=Object.freeze(['Pico','Taça','Espiral']);
export const RAIN_HINT='A gravura mostra três canais: a Nascente brota de um pico; a Cisterna se enche por uma taça; no Respiradouro, a névoa sobe em espiral. Gire cada disco até sua figura ficar diante do dente de cobre e volte à pedra.';
export const RAIN_NOTE='Sinete das Duas Margens · No verso: “Hoje ninguém precisou dar o nome para beber.” As marcas no sinete não contam anos de vida. São medidas de água entregues na seca.';
export const RAIN_COINS=12;
const initial=()=>({version:1,disks:[1,2,0],opened:false,claimed:false});
export function readRain(s){
  if(!s||s.version!==1)return null;
  const d=initial();
  if(Array.isArray(s.disks))d.disks=d.disks.map((v,i)=>Number.isInteger(s.disks[i])&&s.disks[i]>=0&&s.disks[i]<3?s.disks[i]:v);
  d.opened=s.opened===true;d.claimed=d.opened&&s.claimed===true;
  if(d.opened)d.disks=[0,1,2];
  return d;
}
export function rainTarget(p,device,wallet,origin=DAO_RUINS){
  if(!p||!device||wallet?.rainArchive?.version>1)return null;
  const x=(origin.x+device.x)*origin.unit,y=(origin.z+device.z)*origin.unit;
  const dist=Math.hypot(p.x-x,p.y-y);
  if(dist>64)return null;
  const s=wallet?.rainArchive;
  if(s?.opened&&device.id!=='archive')return null;
  const label=device.id==='archive'?(s?.claimed?'Reler o sinete':s?.opened?'Retirar o sinete':s?'Conferir o circuito':'Decifrar a gravura') :device.name+' · '+RAIN_SIGILS[s?.disks?.[device.sigil]??[1,2,0][device.sigil]]+' · Girar disco';
  return {kind:'rain-archive',key:device.id,x,y,dist,label:'E · '+label};
}
export function useRain(w,id){
  const index=RAIN_DEVICES.findIndex(d=>d.id===id);
  if(!w||w.rainArchive?.version>1||index<0)return null;
  const first=!w.rainArchive,s=readRain(w.rainArchive)??initial();
  if(id==='archive'){
    if(s.claimed)return {text:RAIN_NOTE,changed:false};
    if(s.opened){
      if(!Number.isSafeInteger(w.coins)||w.coins<0||!Number.isSafeInteger(w.coins+RAIN_COINS))return null;
      s.claimed=true;w.coins+=RAIN_COINS;w.rainArchive=s;
      return {text:'Você encontra o Sinete das Duas Margens e 12 moedas da feira. A gravação ficou no Diário.',changed:true};
    }
    const matched=s.disks.filter((v,i)=>v===i).length;
    if(matched===3){s.opened=true;w.rainArchive=s;return {text:'Os três canais se encontram. A tampa corre para trás: há um sinete de jade no nicho. Examine-o.',changed:true};}
    w.rainArchive=s;return {text:(first?'':matched+' de 3 canais conduzem água. ')+RAIN_HINT,changed:first};
  }
  if(s.opened)return null;
  s.disks[index]=(s.disks[index]+1)%3;w.rainArchive=s;
  return {text:RAIN_DEVICES[index].name+' aponta para '+RAIN_SIGILS[s.disks[index]]+'. A gravura de referência fica sob a pedra perfurada, no centro do pátio.',changed:true};
}
// Stage just the changed fields. If storage is unavailable, keep the old
// wallet and disk positions so claiming can be retried without a second payout.
export function commitRain(wallet,id,write){
  const candidate={...wallet},r=useRain(candidate,id);
  if(!r||!r.changed)return r;
  if(!write(candidate))return {changed:false,failed:true,text:'O arquivo não pôde ser salvo. Sua carteira e os discos não mudaram; você pode tentar de novo.'};
  wallet.rainArchive=candidate.rainArchive;wallet.coins=candidate.coins;return r;
}
