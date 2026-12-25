import {AMBER_MINE_ID,AMBER_MINE_NAME,AMBER_MINE_GRID,AMBER_MINE_ENTRY} from './AmberMine.js';
import {WHISPER_ID,WHISPER_NAME,WHISPER_GRID} from './WhisperDungeon.js';
import {AERIE_ID,AERIE_NAME,AERIE_GRID,aerieBodyBlocks} from './DragonAerie.js';
// Tile centers, map bounds and exits are in metres; actors move at 50 units/m.
export const EXPLORATION_ROOM_UNIT=50;
const CELL=2.65;
const make=(name,grid,entrance,far=null)=>{
  const h=grid.length,w=grid[0].length;
  const point=(col,row)=>({x:(col-(w-1)/2)*CELL,z:(row-(h-1)/2)*CELL});
  const door=(id,at,yaw)=>Object.freeze({id,...point(...at),yaw,range:1.13});
  const exits=[door('entry',entrance,0)];
  if(far)exits.push(door('far',far,Math.PI));
  return Object.freeze({
    name,grid:Object.freeze(grid),cell:CELL,
    bounds:Object.freeze({left:-w*CELL/2,right:w*CELL/2,top:-h*CELL/2,bottom:h*CELL/2}),
    start:Object.freeze({x:exits[0].x,z:exits[0].z-.66}),exits:Object.freeze(exits),
    water:Object.freeze(grid.flatMap((row,j)=>[...row].flatMap((tile,i)=>tile==='l'?[Object.freeze({...point(i,j),col:i,row:j})]:[]))),
    tiles:Object.freeze(grid.flatMap((row,j)=>[...row].flatMap((tile,i)=>
      tile==='.'||tile==='l'?[]:[Object.freeze({...point(i,j),col:i,row:j,tile})])))
  });
};
export const EXPLORATION_ROOMS=Object.freeze({
  [AERIE_ID]:make(AERIE_NAME,AERIE_GRID,[7,12]),
  [WHISPER_ID]:make(WHISPER_NAME,WHISPER_GRID,[5,12]),
  [AMBER_MINE_ID]:make(AMBER_MINE_NAME,AMBER_MINE_GRID,AMBER_MINE_ENTRY),
  eco:make('Gruta do Eco',[
    '.........','...###...','..##l##..','..#ll##..','..###k#..','....##...','....#....','....#....'
  ],[4,7]),
  teia:make('Covil das Teias',[
    '.........','..##s##..','..##g##..','..##.##..','..#####..','....##...','....#....','....#....'
  ],[4,7]),
  atalho:make('Galeria do Contrabandista',[
    '......#..','......#..','...####..','...#.....','...###...','.....#...','....b#...','....##...','....#....','....#....'
  ],[4,9],[6,0])
});
export const hasExplorationRoom=id=>Object.hasOwn(EXPLORATION_ROOMS,id);
export const explorationRoomCell=(room,col,row)=>Boolean(room.grid[row]?.[col]&&room.grid[row][col]!=='.'&&room.grid[row][col]!=='l');
export function explorationRoomSpawn(id,from='entry'){
  const room=EXPLORATION_ROOMS[id],exit=room?.exits.find(e=>e.id===from)??room?.exits[0];
  return exit?{x:exit.x*EXPLORATION_ROOM_UNIT,y:(exit.z+(exit.id==='far' ? .66 : -.66))*EXPLORATION_ROOM_UNIT,yaw:exit.yaw}:null;
}
export function explorationRoomWalkable(id,x,y,radius=0){
  const room=EXPLORATION_ROOMS[id];
  if(!room||id===AERIE_ID&&aerieBodyBlocks(x/EXPLORATION_ROOM_UNIT,y/EXPLORATION_ROOM_UNIT,radius/EXPLORATION_ROOM_UNIT))return false;
  for(const ox of [-radius,radius])for(const oy of [-radius,radius]){
    const col=Math.floor(((x+ox)/EXPLORATION_ROOM_UNIT-room.bounds.left)/room.cell);
    const row=Math.floor(((y+oy)/EXPLORATION_ROOM_UNIT-room.bounds.top)/room.cell);
    if(!explorationRoomCell(room,col,row))return false;
  }
  return true;
}
export function moveInExplorationRoom(id,actor,dx,dy,radius=16){
  let {x,y}=actor;
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/10));
  for(let i=0;i<n;i++){
    if(explorationRoomWalkable(id,x+dx/n,y,radius))x+=dx/n;
    if(explorationRoomWalkable(id,x,y+dy/n,radius))y+=dy/n;
  }
  return {x,y};
}
export function explorationExitNear(id,actor){
  return EXPLORATION_ROOMS[id]?.exits.find(e=>Math.hypot(actor.x/EXPLORATION_ROOM_UNIT-e.x,actor.y/EXPLORATION_ROOM_UNIT-e.z)<=e.range)??null;
}
