import {readSeaBook,seaXPDiscoveries} from '../world/Archipelago.js';
import {adventureStatus} from '../data/adventureSkills.js';
import {getProfile} from './Profile.js';
import {readFarmState} from './Campaign.js';
import {loadDiscoveries} from '../world/Exploration.js';
import {loadTownWallet} from '../world/TownLife.js';

export const SKILL_BOOK_KEY='cronicas_eter_habilidades_v1';
function book(){
  try{
    const store=globalThis.localStorage;if(!store)return {writable:false};
    const text=store.getItem(SKILL_BOOK_KEY);
    if(text==null)return {writable:true};
    const raw=JSON.parse(text);
    if(raw?.version!==1||!raw.ranks||typeof raw.ranks!=='object'||Array.isArray(raw.ranks))return {writable:false};
    return {writable:true,ranks:raw.ranks};
  }catch{return {writable:false};}
}
// Level/XP/available points are derived, never stored twice. Existing discoveries and
// claimed quests count immediately without migration writes or retroactive award loops.
export function getAdventureStatus(){
  const b=book(),wallet=loadTownWallet();
  return adventureStatus({
    discoveries:loadDiscoveries().size+seaXPDiscoveries(readSeaBook()),
    quests:Object.values(wallet.quests).filter(q=>q.claimed).length,
    harvests:readFarmState()?.manualHarvests,
    defeats:getProfile().lifetimeDefeats,
  },b.ranks,b.writable);
}
export function learnAdventureSkill(id){
  const status=getAdventureStatus(),skill=status.skills.find(s=>s.id===id);
  if(!skill?.canUpgrade)return false;
  const ranks=Object.fromEntries(status.skills.map(s=>[s.id,s.rank+(s.id===id?1:0)]));
  try{
    globalThis.localStorage.setItem(SKILL_BOOK_KEY,JSON.stringify({version:1,ranks}));
    return true;
  }catch{return false;}
}
