// On the same map, just beyond the southern village gate (50 units/metre).
export const FARM_PADDOCK=Object.freeze({left:-460,right:600,top:344,bottom:1260});
export const FARM_ENTRY=Object.freeze({x:75,half:60});
export const FIELD_OBSTACLES=Object.freeze({
  brush:'Capim alto',rocks:'Pedras',stump:'Toco'
});
export const FARM_FIELDS=Object.freeze(Array.from({length:12},(_,i)=>Object.freeze({
  id:'plot-'+(i<4?i+1:i+3),
  label:i===0?'Canteiro inicial':'Talhão '+(i+1),
  unlockCost:0,
  obstacle:i===0?null:['brush','rocks','stump'][(i-1)%3],
  x:[-350,-135,280,495][[1,2,0,3][i%4]],y:548+271*Math.floor(i/4),width:3.65,depth:2.8,
  farmland:true
})));
export function inFarmland(x,y,margin=0){
  return x>FARM_PADDOCK.left-margin&&x<FARM_PADDOCK.right+margin
    &&y>FARM_PADDOCK.top-margin&&y<FARM_PADDOCK.bottom+margin;
}
