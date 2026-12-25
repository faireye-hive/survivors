// All dimensions are metres. The layout drives meshes, player collision and reading.
const freeze=items=>Object.freeze(items.map(Object.freeze));
export const DAO_RUINS=Object.freeze({id:'pico-sem-nome',x:-5,z:-45,unit:50,name:'Ruínas do Pico Sem Nome'});
export const DAO_PANELS=freeze([
  {id:'immortality',x:-4.55,z:-3.92,title:'Os que voltaram',sigil:'bowl',
    lines:Object.freeze(['… os que voltaram','não haviam envelhecido.','Mas nenhum se lembrava','do próprio …'])},
  {id:'mountain',x:0,z:-6.2,title:'A morada na montanha',sigil:'peak',
    lines:Object.freeze(['… sob a sombra da montanha','fica a morada dos que não morrem.','Quando a sombra tocar o …'])},
  {id:'dao',x:4.55,z:-3.92,title:'O Dao da pedra',sigil:'circle',
    lines:Object.freeze(['… o Dao não abre a passagem.','Ele ensina a ouvir','o que a pedra …'])}
]);
export const DAO_STATUES=freeze([
  {kind:'immortality',x:-2.62,z:-1.25,w:1.76,d:1.55},
  {kind:'dao',x:2.62,z:-1.67,w:1.76,d:1.55}
]);
export const DAO_COLUMNS=freeze([
  {x:-3.1,z:3.05,w:1.12,d:1.12,h:3.64},{x:3.1,z:3.05,w:1.12,d:1.12,h:2.42},
  {x:-6.23,z:-1.1,w:1.02,d:1.02,h:2.12},{x:6.23,z:-.88,w:1.02,d:1.02,h:1.32},
  {x:-2.65,z:-6.41,w:.98,d:.98,h:2.6},{x:2.71,z:-6.29,w:.98,d:.98,h:1.65}
]);
export const DAO_WALLS=freeze([
  {x:0,z:-6.62,w:4.4,d:.82,h:3.65},{x:-4.55,z:-4.35,w:3.4,d:.86,h:3.09},
  {x:4.55,z:-4.35,w:3.4,d:.86,h:3.2}
]);
export const RAIN_DEVICES=Object.freeze([
  {id:'source',name:'Nascente',x:-3.48,z:.80,sigil:0},
  {id:'basin',name:'Cisterna',x:-3.03,z:-3.30,sigil:1},
  {id:'vent',name:'Respiradouro',x:3.53,z:.72,sigil:2},
  {id:'archive',name:'Arquivo da Chuva',x:0,z:-2.63}
].map(Object.freeze));
const SOLIDS=[...DAO_WALLS,...DAO_COLUMNS,...DAO_STATUES,...RAIN_DEVICES.map(q=>({...q,w:q.id==='archive'?1.64:.72,d:q.id==='archive'?1.20:.72}))];
export function daoReserve(x,z,pad=0,origin=DAO_RUINS){
  return Math.abs(x-origin.x)<7+pad&&z-origin.z>-7.3-pad&&z-origin.z<4.1+pad;
}
export function daoBlocked(x,z,r=0,origin=DAO_RUINS){
  if(!daoReserve(x,z,r,origin))return false;
  const a=x-origin.x,b=z-origin.z;
  return SOLIDS.some(o=>
    Math.abs(a-o.x)<o.w/2+r&&Math.abs(b-o.z)<o.d/2+r);
}
export function daoReadTarget(p,panel,origin=DAO_RUINS){
  const {x,z,unit}=origin;
  const px=(x+panel.x)*unit,py=(z+panel.z)*unit;
  // Face of the stone only; a traveler behind the wall cannot inspect the text.
  const dist=Math.hypot(p.x-px,p.y-py);
  return p.y>py&&dist<=92?{x:px,y:py,dist}:null;
}
