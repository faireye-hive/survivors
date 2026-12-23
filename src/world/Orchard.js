// World coordinates are in game units (50 per metre). This strip is inside
// the southern fence, clear of the centre path and the last row of beds.
export const ORCHARD_TREES=Object.freeze([
  {id:'pear',name:'Pereira do Mel',fruit:'peras',x:-310,y:1201,cycle:90000,yield:3,after:0,price:0,grain:2,roots:0},
  {id:'plum',name:'Ameixeira da Serra',fruit:'ameixas',x:-85,y:1197,cycle:120000,yield:3,after:1,price:12,grain:0,roots:2},
  {id:'apple',name:'Macieira Rubra',fruit:'maçãs',x:438,y:1197,cycle:150000,yield:3,after:3,price:24,grain:4,roots:0}
].map(Object.freeze));
export const ORCHARD_STALL=Object.freeze({id:'banca',name:'Banca do Pomar',x:222,y:1199});
export const ORCHARD_ORDERS=Object.freeze([
  {name:'Cesta do moinho',need:{pear:2,wheat:1},coins:18},
  {name:'Cesta da serra',need:{pear:1,plum:2},coins:32},
  {name:'Cesta das três cores',need:{pear:1,plum:1,apple:2},coins:52}
].map(x=>Object.freeze({...x,need:Object.freeze(x.need)})));
export const PRODUCT_NAMES={pear:'peras',plum:'ameixas',apple:'maçãs',wheat:'trigo',carrot:'cenouras'};
export const ORCHARD_RANGE=84;
export const graftCost=t=>[t.grain&&t.grain+' trigo',t.roots&&t.roots+' cenouras',t.price&&t.price+' moedas'].filter(Boolean).join(' + ');
const timeLeft=(t)=>Math.ceil(Math.max(0,t)/1000)+' s';
export function orchardTreeHint(tree,now){
  if(tree.stage==='bare'){
    if(!tree.unlocked)return 'Entregue '+tree.after+' cestas para liberar a enxertia';
    return 'Enxertar · '+graftCost(tree);
  }
  if(tree.stage==='ripe')return 'Colher '+tree.fruit;
  return (tree.stage==='bloom'?'Em flor':'Brotando')+' · colheita em '+timeLeft(tree.readyAt-now);
}
export function orchardRequirements(need){return Object.entries(need).map(([id,n])=>n+' '+PRODUCT_NAMES[id]).join(' + ');}
export function nearbyOrchardTargets(farm,player){
  const orchard=farm?.orchard;
  if(!orchard||Math.abs(player.y-1200)>ORCHARD_RANGE+8)return [];
  const targets=[];
  for(const spot of [...orchard.trees,ORCHARD_STALL]){
    const dist=Math.hypot(spot.x-player.x,spot.y-player.y);
    if(dist>ORCHARD_RANGE)continue;
    const tree=spot.id!==ORCHARD_STALL.id, action=tree?(spot.stage==='bare'?'graft':'pick'):'basket';
    const hint=tree?orchardTreeHint(spot,farm.now):orchard.order.name+' · '+orchardRequirements(orchard.order.need)+' → '+orchard.order.coins+' moedas';
    targets.push({kind:'farm',farmAction:'orchard:'+action,key:spot.id,x:spot.x,y:spot.y,dist,label:'E · '+spot.name+' · '+hint});
  }
  return targets;
}
