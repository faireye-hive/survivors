// Permanent adventure progression, independent of each expedition's combat XP.
export const ADVENTURE_SKILLS = Object.freeze([
  Object.freeze({id:'trail', name:'Passo de trilha', description:'+4% de velocidade ao caminhar por grau.', maxRank:3}),
  Object.freeze({id:'harvest', name:'Mãos da horta', description:'+1 unidade em cada colheita manual por grau. Não afeta o ajudante.', maxRank:3}),
  Object.freeze({id:'guard', name:'Guarda firme', description:'−8% do dano de criaturas após a armadura por grau. Dano mínimo: 1.', maxRank:3}),
  Object.freeze({id:'technique', name:'Domínio da técnica', description:'+10% de dano da técnica ativa da sua classe por grau.', maxRank:3}),
]);
export const MAX_ADVENTURE_LEVEL = 1 + ADVENTURE_SKILLS.reduce((n,s)=>n+s.maxRank,0);
export const ADVENTURE_REWARDS = Object.freeze({discovery:24, quest:36, harvest:12, defeat:4});
const count = n => Number.isSafeInteger(n) ? Math.max(0,Math.min(n,1_000_000_000)) : 0;
export function adventureStatus({discoveries,quests,harvests,defeats},ranks={},writable=true){
  const totalXp=count(discoveries)*ADVENTURE_REWARDS.discovery + count(quests)*ADVENTURE_REWARDS.quest
    + count(harvests)*ADVENTURE_REWARDS.harvest + count(defeats)*ADVENTURE_REWARDS.defeat;
  let xp=totalXp,level=1,nextLevelXp=24;
  while(level<MAX_ADVENTURE_LEVEL && xp>=nextLevelXp){
    xp-=nextLevelXp;level++;nextLevelXp+=12;
  }
  let points=level-1;
  const skills=ADVENTURE_SKILLS.map(s=>{
    const rank=Math.min(count(ranks?.[s.id]),s.maxRank,points);
    points-=rank;
    return {...s,rank};
  });
  for(const s of skills)s.canUpgrade=writable&&points>0&&s.rank<s.maxRank;
  const capped=level===MAX_ADVENTURE_LEVEL;
  return {level,maxLevel:MAX_ADVENTURE_LEVEL,xp:capped?0:xp,nextLevelXp:capped?0:nextLevelXp,
    totalXp,skillPoints:points,skills};
}
export function skillRank(status,id){return status?.skills.find(s=>s.id===id)?.rank??0;}
export function applyAdventureSkills(player,status){
  // Preserve the effects of previously applied expedition upgrades when learning mid-run.
  const next=1+.04*skillRank(status,'trail');
  player.speed=player.speed/(player.adventurePace||1)*next;
  player.adventurePace=next;
  player.adventureGuard=skillRank(status,'guard');
  player.techniqueRank=skillRank(status,'technique');
}
export function incomingCreatureDamage(player,damage){
  const net=Math.max(1,damage-player.armor);
  return player.adventureGuard ? Math.max(1, Math.round(net*(1-.08*player.adventureGuard))) : net;
}
