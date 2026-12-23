// Portable kit and town goods are separate: the player's two heirlooms are
// never minted as market stock. The wallet remains the sole source of quantities.
export const EQUIPMENT = Object.freeze({
  trailblade: {name:'Faca de campo',slot:'weapon',kind:'blade',power:5,kit:true,detail:'Ferramenta pessoal da expedição.'},
  travelcoat: {name:'Casaco de viagem',slot:'armor',kind:'coat',guard:1,kit:true,detail:'Proteção leve do kit inicial.'},
  swords: {name:'Espada do ferreiro',slot:'weapon',kind:'sword',power:14,detail:'Forjada no Santuário.'},
  bows: {name:'Arco de patrulha',slot:'weapon',kind:'bow',power:10,detail:'Feito pelos artesãos da vila.'},
  armour: {name:'Couraça do Santuário',slot:'armor',kind:'armor',guard:4,detail:'Placas sobre uma trama de couro.'},
  clothes: {name:'Gibão tecido',slot:'armor',kind:'coat',guard:2,detail:'Costurado no tear da vila.'}
});
export function gearQuantity(id,stock){
  if(!Object.hasOwn(EQUIPMENT,id))return 0;
  if(EQUIPMENT[id].kit)return 1;
  return Number.isSafeInteger(stock?.[id])?Math.max(0,Math.min(100,stock[id])):0;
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
  return (wallet.stock[id]??0)-(Object.values(wallet.equipment??{}).includes(id)?1:0);
}
// Use a ratio, not an absolute base might, so permanent, run and RPG modifiers
// gained between equipment changes survive the swap.
export function applyEquipment(player,from,to){
  const factor=loadout=>1+(EQUIPMENT[loadout?.weapon]?.power??0)/100;
  const armor=loadout=>EQUIPMENT[loadout?.armor]?.guard??0;
  if(from?.weapon!==to?.weapon)player.might=player.might/factor(from)*factor(to);
  if(from?.armor!==to?.armor)player.armor+=armor(to)-armor(from);
}
export function gearChange(player,wallet,id,save){
  if(!Object.hasOwn(EQUIPMENT,id)||!gearQuantity(id,wallet.stock))return {ok:false,message:'Este item não está na mochila.'};
  const def=EQUIPMENT[id],old=cleanEquipment(wallet.equipment,wallet.stock);
  const equipped=old[def.slot]!==id,next={...old,[def.slot]:equipped?id:null};
  const updated={...wallet,equipment:next};
  if(!save(updated))return {ok:false,message:'Não foi possível salvar. O equipamento não mudou.'};
  wallet.equipment=next;applyEquipment(player,old,next);
  return {ok:true,message:def.name+(equipped?' equipado.':' guardado na mochila.')};
}
