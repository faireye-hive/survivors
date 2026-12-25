// Portable kit and town goods are separate: the player's two heirlooms are
// never minted as market stock. The wallet remains the sole source of quantities.
export const EQUIPMENT = Object.freeze({
  trailblade: {name:'Faca de campo',slot:'weapon',kind:'blade',power:5,kit:true,detail:'Ferramenta pessoal da expedição.',materials:['ore','hide']},
  travelcoat: {name:'Casaco de viagem',slot:'armor',kind:'coat',guard:1,kit:true,detail:'Proteção leve do kit inicial.',materials:['fibre','hide']},
  swords: {name:'Espada do ferreiro',slot:'weapon',kind:'sword',power:14,detail:'Forjada no Santuário.',materials:['ore','hide']},
  bows: {name:'Arco de patrulha',slot:'weapon',kind:'bow',power:10,detail:'Feito pelos artesãos da vila.',materials:['wood','fibre']},
  armour: {name:'Couraça do Santuário',slot:'armor',kind:'armor',guard:4,detail:'Placas sobre uma trama de couro.',materials:['ore','hide']},
  clothes: {name:'Gibão tecido',slot:'armor',kind:'coat',guard:2,detail:'Costurado no tear da vila.',materials:['fibre','hide']}
});

// One upgradeable personal copy per model. Extra unmodified copies can be
// sold normally. An improved copy is bound to the explorer (no arbitrage).
export const GEAR_TIERS=Object.freeze([
  Object.freeze({label:'Comum',level:1,power:0,guard:0,coins:0,primary:0,secondary:0}),
  Object.freeze({label:'Refinado',level:2,power:6,guard:1,coins:6,primary:1,secondary:1}),
  Object.freeze({label:'Raro',level:4,power:14,guard:2,coins:12,primary:2,secondary:1}),
  Object.freeze({label:'Obra-prima',level:7,power:25,guard:3,coins:22,primary:3,secondary:2})
]);
export function gearQuantity(id,stock){
  if(!Object.hasOwn(EQUIPMENT,id))return 0;
  if(EQUIPMENT[id].kit)return 1;
  return Number.isSafeInteger(stock?.[id])?Math.max(0,Math.min(100,stock[id])):0;
}
export function cleanGearRanks(raw,stock){
  const result={};
  for(const id of Object.keys(EQUIPMENT)){
    const rank=raw?.[id];
    if(Number.isSafeInteger(rank)&&rank>0&&gearQuantity(id,stock)>0)
      result[id]=Math.min(rank,GEAR_TIERS.length-1);
  }
  return result;
}
export function gearRank(id,ranks){
  return Object.hasOwn(EQUIPMENT,id)&&Number.isSafeInteger(ranks?.[id])?
    Math.max(0,Math.min(GEAR_TIERS.length-1,ranks[id])):0;
}
export function gearStats(id,ranks){
  if(!Object.hasOwn(EQUIPMENT,id))return null;
  const def=EQUIPMENT[id],rank=gearRank(id,ranks),tier=GEAR_TIERS[rank];
  return {...def,rank,tier:tier.label,power:def.slot==='weapon'?def.power+tier.power:0,
    guard:def.slot==='armor'?def.guard+tier.guard:0};
}
export function cleanEquipment(raw,stock){
  const result={weapon:null,armor:null};
  for(const slot of Object.keys(result)){
    const id=raw?.[slot];
    if(typeof id==='string'&&gearQuantity(id,stock)>0&&EQUIPMENT[id].slot===slot)result[slot]=id;
  }
  return result;
}
export function availableForSale(wallet,id){
  const reserved=Object.values(wallet.equipment??{}).includes(id)||gearRank(id,wallet.gearRanks)>0;
  return Math.max(0,(wallet.stock[id]??0)-(reserved?1:0));
}
// Use a ratio, not an absolute base might, so permanent, run and RPG modifiers
// gained between equipment changes survive the swap and the improvement.
export function applyEquipment(player,from,to,beforeRanks={},afterRanks=beforeRanks){
  const factor=(loadout,ranks)=>1+(gearStats(loadout?.weapon,ranks)?.power??0)/100;
  const armor=(loadout,ranks)=>gearStats(loadout?.armor,ranks)?.guard??0;
  const f=factor(from,beforeRanks),t=factor(to,afterRanks);
  if(f!==t)player.might=player.might/f*t;
  const delta=armor(to,afterRanks)-armor(from,beforeRanks);
  if(delta)player.armor+=delta;
}
export function gearChange(player,wallet,id,save){
  if(!Object.hasOwn(EQUIPMENT,id)||!gearQuantity(id,wallet.stock))return {ok:false,message:'Este item não está na mochila.'};
  const def=EQUIPMENT[id],old=cleanEquipment(wallet.equipment,wallet.stock);
  const equipped=old[def.slot]!==id,next={...old,[def.slot]:equipped?id:null};
  const updated={...wallet,equipment:next};
  if(!save(updated))return {ok:false,message:'Não foi possível salvar. O equipamento não mudou.'};
  wallet.equipment=next;applyEquipment(player,old,next,wallet.gearRanks);
  return {ok:true,message:def.name+(equipped?' equipado.':' guardado na mochila.')};
}
// Hugo must actually be at his forge, nearby. Opening the field kit away
// from the forge never allows improvements, even if the clock says work time.
export function nearGearWorkshop(game){
  const hugo=game.nearbyTownResident?.('hugo');
  return game.town?.economy?.onsite?.hugo==='forge'&&hugo?.node==='forge'&&!hugo.moving;
}
export function gearUpgradeOffer(wallet,id,adventureLevel,workshop){
  const stats=gearStats(id,wallet.gearRanks);
  if(!stats||!gearQuantity(id,wallet.stock))return {ok:false,message:'Este item não está na mochila.'};
  const tier=GEAR_TIERS[stats.rank+1];
  if(!tier)return {ok:false,message:'A peça já é uma obra-prima.'};
  const cost={[stats.materials[0]]:tier.primary,[stats.materials[1]]:tier.secondary};
  const offer={tier:tier.label,level:tier.level,coins:tier.coins,cost,rank:stats.rank+1,
    power:stats.slot==='weapon'?stats.power+tier.power-GEAR_TIERS[stats.rank].power:0,
    guard:stats.slot==='armor'?stats.guard+tier.guard-GEAR_TIERS[stats.rank].guard:0};
  const reason=!workshop?'Aproxime-se de Hugo enquanto trabalha na forja.'
    :!(adventureLevel>=tier.level)?'Requer nível de aventura '+tier.level+'.'
    :!Number.isSafeInteger(wallet.coins)||wallet.coins<tier.coins?'Moedas insuficientes.'
    :Object.entries(cost).some(([id,qty])=>!Number.isSafeInteger(wallet.stock?.[id])||wallet.stock[id]<qty)?'Materiais insuficientes.':'';
  return {...offer,ok:!reason,message:reason};
}
export function improveGear(player,wallet,id,adventureLevel,workshop,save){
  const offer=gearUpgradeOffer(wallet,id,adventureLevel,workshop);
  if(!offer.ok)return offer;
  const before=cleanGearRanks(wallet.gearRanks,wallet.stock),next={...before,[id]:offer.rank};
  const stock={...wallet.stock};for(const [material,qty] of Object.entries(offer.cost))stock[material]-=qty;
  const updated={...wallet,coins:wallet.coins-offer.coins,stock,gearRanks:next};
  if(!save(updated))return {ok:false,message:'Não foi possível salvar. Nenhum material foi gasto.'};
  wallet.coins=updated.coins;wallet.stock=stock;wallet.gearRanks=next;
  applyEquipment(player,wallet.equipment,wallet.equipment,before,next);
  return {ok:true,message:EQUIPMENT[id].name+' · '+offer.tier+'! Peça vinculada à mochila.'};
}
