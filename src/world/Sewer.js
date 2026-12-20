// Walkable cells and both ends of each exit live here. Rendering, collision,
// prompts and the map all use this one layout (50 world units per metre).
export const SEWER_ID='sewer';
export const SEWER_DOOR=Object.freeze({id:SEWER_ID,name:'Esgoto do Santuário',x:-101,y:69,range:72});
export const SEWER_CELL=170;
export const SEWER_W=13,SEWER_H=11;
export const SEWER_CELLS=Object.freeze([
  '......#......',
  '......#......',
  '..#########..',
  '..#.#.#...#..',
  '..#.#.#...#..',
  '..#..########',
  '########..#..',
  '..#...#...#..',
  '..#########..',
  '..#...#......',
  '.##...#......'
]);
export const sewerCell=(col,row)=>SEWER_CELLS[row]?.[col]==='#';
export const SEWER_TILES=Object.freeze(SEWER_CELLS.flatMap((row,y)=>
  [...row].flatMap((cell,x)=>cell==='#'?[Object.freeze({col:x,row:y,x:(x-6)*SEWER_CELL,y:(y-5)*SEWER_CELL})]:[])));
function opening(id,name,mark,tint,col,row,surface,dx,dy){
  const x=(col-6)*SEWER_CELL,y=(row-5)*SEWER_CELL;
  return Object.freeze({id,name,mark,tint,col,row,x,y,dx,dy,surface:surface&&Object.freeze(surface)});
}
export const SEWER_EXITS=Object.freeze([
  opening('village','Praça do Santuário','V','#efbc6d',6,10,null,0,1),
  opening('western','Bosque Oeste','O','#65c6a3',0,6,{x:-1730,y:380,yaw:-Math.PI/2},-1,0),
  opening('north','Pedreiras do Norte','N','#8abdf7',6,0,{x:-345,y:-1870,yaw:0},0,-1),
  opening('east','Trilha do Sudeste','SE','#e6a5d1',12,5,{x:1375,y:1710,yaw:Math.PI*.7},1,0),
]);
export const SEWER_CAVE_LINK=opening('cave','Ramal de terra','C','#c99d6d',1,10,null,0,1);
export const nearSewerCave=p=>Math.hypot(p.x-SEWER_CAVE_LINK.x,p.y-SEWER_CAVE_LINK.y)<=80;
const city=SEWER_EXITS[0];
export const SEWER_START=Object.freeze({x:city.x,y:city.y-23});
const tileCoord=(v,mid)=>Math.floor(v/SEWER_CELL+mid+.5);
export function sewerWalkable(x,y,radius=0){
  for(const ox of [-radius,radius])for(const oy of [-radius,radius]){
    if(!sewerCell(tileCoord(x+ox,6),tileCoord(y+oy,5)))return false;
  }
  return true;
}
export function moveInSewer(p,dx,dy,radius){
  // Small sweep steps keep diagonal corners solid even if the tab stalls.
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/12));
  let {x,y}=p;
  for(let i=0;i<n;i++){
    if(sewerWalkable(x+dx/n,y,radius))x+=dx/n;
    if(sewerWalkable(x,y+dy/n,radius))y+=dy/n;
  }
  return {x,y};
}
export function sewerExitNear(actor){
  return SEWER_EXITS.find(e=>Math.hypot(actor.x-e.x,actor.y-e.y)<=67)??null;
}
export const SEWER_HATCHES=Object.freeze([SEWER_DOOR,...SEWER_EXITS.flatMap(e=>e.surface?[e.surface]:[])]);
export function nearSewerHatch(x,y,range=75){
  return SEWER_HATCHES.some(p=>(x-p.x)**2+(y-p.y)**2<range**2);
}
