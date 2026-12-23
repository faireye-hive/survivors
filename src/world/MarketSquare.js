// The same surveyed furniture plan feeds the map, scenery and movement.
// World coordinates for the simulation are 50 units/metre; scenery uses metres.
const stall=(x,z)=>Object.freeze({x,z,width:1.67,depth:.86});
export const MARKET_STALLS=Object.freeze([stall(3.15,-1.74),stall(5.46,-1.77)]);
export const SQUARE_WELL=Object.freeze({x:-.82,z:.12,r:.74});
export const MARKET_COUNTER=Object.freeze({x:MARKET_STALLS[0].x*50,y:(MARKET_STALLS[0].z+.97)*50});
const bounds=(x,z,w,d)=>Object.freeze({left:(x-w/2)*50,right:(x+w/2)*50,top:(z-d/2)*50,bottom:(z+d/2)*50});
const w=SQUARE_WELL;
export const SQUARE_BOUNDS=Object.freeze([
  // Three narrow strips approximate the round well without square invisible corners.
  bounds(w.x,w.z,w.r*2,w.r),bounds(w.x,w.z,w.r*1.60,w.r*1.60),bounds(w.x,w.z,w.r,w.r*2),
  ...MARKET_STALLS.flatMap(b=>[bounds(b.x,b.z,b.width,b.depth),
    bounds(b.x+b.width*.61,b.z+.19,.40,.32),bounds(b.x-b.width*.63,b.z+.04,.4,.4)])
]);
