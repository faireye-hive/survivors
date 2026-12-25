// Supplies take effect only if their decrement was saved successfully. This
// is a run-health action, not an increase to permanent maximum health.
export const TRAVEL_SUPPLIES=Object.freeze({meals:Object.freeze({hp:12,label:'Refeição'}),medicine:Object.freeze({hp:25,label:'Remédio'})});
export function mayUseTravelSupply(game,id){
 if(!Object.hasOwn(TRAVEL_SUPPLIES,id)||game?.state!=='playing'||game.paused||game.eagleFlight||game.interior?.fall>0)return false;
 const {player,town}=game,qty=town?.wallet?.stock?.[id];
 return Number.isSafeInteger(qty)&&qty>0&&qty<=100&&Number.isFinite(player?.hp)&&player.hp>0&&Number.isFinite(player.maxHp)&&player.hp<player.maxHp;
}
export function useTravelSupply(game,id,persist){
 if(!game?.safeZoneOpen||!mayUseTravelSupply(game,id))return {ok:false,message:'Suprimento indisponível agora. Não gaste com a vida cheia.'};
 const w=game.town.wallet,p=game.player,s=TRAVEL_SUPPLIES[id],stock={...w.stock,[id]:w.stock[id]-1};
 let saved=false;try{saved=persist({...w,stock})===true;}catch{}
 if(!saved)return {ok:false,message:'Não foi possível salvar. O suprimento não foi usado.'};
 const restored=Math.min(p.maxHp-p.hp,s.hp);
 w.stock=stock;p.hp+=restored;
 return {ok:true,message:'Consumiu: '+s.label+'. +'+Number(restored.toFixed(1))+' PV.',restored};
}
