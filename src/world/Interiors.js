import {KITCHEN} from './CommunityKitchen.js';
import {NORTH_FACADES,NORTH_WELL_BOUNDS} from './NorthDistrict.js';
import {WEST_FACADES,WEST_FOUNTAIN_BOUNDS} from './VillageDistrict.js';
import {CAVE_ID,ABANDONED_ID,CAVE_START,moveInCave} from './Cave.js';
import {SEWER_ID,SEWER_DOOR,SEWER_START,moveInSewer} from './Sewer.js';
// All logical coordinates are in existing world pixels, 50 to a render metre.
// Interior coordinates are separate: no exterior object is moved to enter a room.
export const ROOM_METRE=50;
export const ROOM_BOUNDS=Object.freeze({left:-4.55,right:4.55,top:-3.7,bottom:3.7});
export const ROOM_EXIT=Object.freeze({x:0,y:153,range:81});
export const DOORS=Object.freeze({
  [SEWER_ID]:SEWER_DOOR,
  house:Object.freeze({id:'house',name:'Casa do Santuário',x:119,y:-187,range:72}),
  workshop:Object.freeze({id:'workshop',name:'Oficina do Santuário',x:-315,y:-151,range:90}),
});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function roomSession(id,outsideGaze,obstacles=[]){
  if(!Object.hasOwn(DOORS,id)&&id!==CAVE_ID&&id!==ABANDONED_ID)return null;
  const start=id===SEWER_ID?SEWER_START:id===CAVE_ID?CAVE_START:{x:0,y:109};
  return {id,actor:{...start,vx:0,vy:0,facing:-Math.PI/2},time:0,
    outsideGaze:{...outsideGaze},obstacles:obstacles.map(o=>({
      left:o.left*ROOM_METRE,right:o.right*ROOM_METRE,top:o.top*ROOM_METRE,bottom:o.bottom*ROOM_METRE
    }))};
}
export function nearRoomExit(actor){
  return Math.abs(actor.x-ROOM_EXIT.x)<58&&Math.hypot(actor.x-ROOM_EXIT.x,actor.y-ROOM_EXIT.y)<=ROOM_EXIT.range;
}
function slide(p,nx,ny,obstacles,radius){
  const epsilon=.001;
  for(const o of obstacles){
    const l=o.left-radius,r=o.right+radius,t=o.top-radius,z=o.bottom+radius;
    if(p.y>t&&p.y<z){
      if(p.x<=l&&nx>=l)nx=Math.min(nx,l-epsilon);
      if(p.x>=r&&nx<=r)nx=Math.max(nx,r+epsilon);
    }
  }
  for(const o of obstacles){
    const l=o.left-radius,r=o.right+radius,t=o.top-radius,z=o.bottom+radius;
    if(nx>l&&nx<r){
      if(p.y<=t&&ny>=t)ny=Math.min(ny,t-epsilon);
      if(p.y>=z&&ny<=z)ny=Math.max(ny,z+epsilon);
    }
  }
  return {x:nx,y:ny};
}

export function moveInRoom(room,dx,dy,radius=14){
  if(room.id===SEWER_ID)return moveInSewer(room.actor,dx,dy,radius);
  if(room.id===CAVE_ID)return moveInCave(room.actor,dx,dy,radius);
  const p=room.actor,b=ROOM_BOUNDS,u=ROOM_METRE;
  return slide(p,clamp(p.x+dx,b.left*u+radius,b.right*u-radius),
    clamp(p.y+dy,b.top*u+radius,b.bottom*u-radius),room.obstacles,radius);
}
// Solid building footprints; the two playable interiors keep their open porches.
export const VILLAGE_FACADES=Object.freeze([
  {left:39.5,right:197.5,top:-316.75,bottom:-196.25},
  {left:-413.75,right:-216.25,top:-321,bottom:-191},
  ...WEST_FACADES,...NORTH_FACADES
].map(Object.freeze));
const stove={left:KITCHEN.x-22,right:KITCHEN.x+22,top:KITCHEN.y-22,bottom:KITCHEN.y+22};
const table={left:KITCHEN.x+43,right:KITCHEN.x+126,top:KITCHEN.y-21,bottom:KITCHEN.y+8};
const VILLAGE_OBSTACLES=[...VILLAGE_FACADES,WEST_FOUNTAIN_BOUNDS,NORTH_WELL_BOUNDS,stove];
const WITH_TABLE=[...VILLAGE_OBSTACLES,table];
export const moveAtFacades=(p,next,radius=14,hasTable=false)=>slide(p,next.x,next.y,hasTable?WITH_TABLE:VILLAGE_OBSTACLES,radius);
