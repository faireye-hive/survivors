// Trades share the existing town wallet, stock, opening hours and market prices:
// no duplicate purse, new save slot, or buy/sell arbitrage at the western shop.
import {POTTERY_COUNTER,POTTERY_PLAQUE} from './PotteryQuarter.js';
import {marketOpen,townPrice,tradeTownGood} from './TownEconomy.js';
export function potteryTargets(player,town){
 if(!town?.economy || !player||player.x> -1180||player.x< -1700||player.y> -440||player.y< -1100)return [];
 const result=[];
 for(const p of [POTTERY_COUNTER,POTTERY_PLAQUE]){
  const dist=Math.hypot(player.x-p.x,player.y-p.y);
  if(dist<=p.range)result.push({...p,dist,label:p===POTTERY_PLAQUE?'E · Ler o selo do forno':marketOpen(town.economy)?'E · Encher moringa · '+townPrice(town.economy,'water').buy+' moedas':'E · Ver horário da olaria'});
 }
 return result;
}
export function usePottery(g,kind,save){
 if(!g?.villageActive||g.interior||!potteryTargets(g.player,g.town).some(p=>p.kind===kind))return null;
 if(kind===POTTERY_PLAQUE.kind)return 'No barro, o selo de três folhas: a marca dos oleiros que trouxeram água à primeira horta do Santuário.';
 const r=tradeTownGood(g.town.economy,g.town.wallet,{side:'buy',good:'water',quantity:1});
 if(!r.ok)return ({closed:'O balcão de moringas abre das 7h às 20h.',stock:'A talha esvaziou; volte quando o aguadeiro repuser a água.',gold:'Faltam moedas para encher a moringa.',capacity:'Sua reserva de água está cheia.'}[r.reason]??'Não foi possível encher a moringa.');
 return save(g.town.wallet)===false?'Moringa cheia: +1 água. Não foi possível salvar neste navegador.':'Moringa cheia: +1 água por '+r.coins+' moedas.';
}
