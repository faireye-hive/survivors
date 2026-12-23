// Metres here; game actor coordinates are 50 units/metre.
export const AERIE_ID='tres-brasas';
export const AERIE_NAME='Furna das Três Brasas';
export const AERIE_ROUTE=Object.freeze([[-62.6,-12.7],[-61.8,-16],[-59.1,-18.5],[-58,-22.8],[-57.7,-27],[-55.8,-31],[-56.5,-36]]);
export const AERIE_GRID=Object.freeze([
  '.....#####.....',
  '...#########...',
  '..###########..',
  '.#############.',
  '.#############.',
  '.#############.',
  '..############.',
  '..###########..',
  '...#########...',
  '.....#####.....',
  '......###......',
  '.......##......',
  '.......#.......'
]);
export const NEST=Object.freeze({x:3.4,z:-3,radius:4.1});
export const OBSERVATIONS=Object.freeze([
  {id:'shell',x:-2.65,z:5.3,label:'Registrar a casca caída',text:'A casca está vazia. Duas marcas de patas saem dela; uma terceira segue para debaixo da pedra.'},
  {id:'wall',x:-9,z:-2.65,label:'Decifrar a asa de pedra',text:'Há três asas no relevo, mas só duas sombras no ninho. Na pedra mais antiga, a terceira asa está dobrada em volta de uma estrela.'}
]);
export const AERIE_REFUGE=Object.freeze({x:0,z:5.3});
export const observationNear=p=>OBSERVATIONS.find(s=>Math.hypot(p.x/50-s.x,p.y/50-s.z)<1.62);
export function updateNestGuard(room,dt){
  const d=Math.hypot(room.actor.x/50-NEST.x,room.actor.y/50-NEST.z);
  if(d>NEST.radius){
    room.guardTime=0;return null;
  }
  const previous=room.guardTime||0;
  room.guardTime=previous+Math.min(.25,Math.max(0,dt));
  if(room.guardTime>=3){
    room.guardTime=0;
    Object.assign(room.actor,{x:AERIE_REFUGE.x*50,y:AERIE_REFUGE.z*50,vx:0,vy:0});
    return 'gust'; // The adult ushers you out. No HP loss, target lock or pursuit.
  }
  return previous===0?'warning':null;
}

// Solid body of the resting adult. Wings, horns and tail are non-blocking;
// leave space behind the observation stones for a smooth return to the exit.
export const MATRIARCH=Object.freeze({x:-2.1,z:-6.9,yaw:1.04,size:12.8});
export function aerieBodyBlocks(x,z,r=0){
  const dx=x-MATRIARCH.x,dz=z-MATRIARCH.z,c=Math.cos(MATRIARCH.yaw),s=Math.sin(MATRIARCH.yaw);
  return ((dx*c-dz*s)/(.65+r))**2+((dx*s+dz*c)/(1.6+r))**2<1;
}
