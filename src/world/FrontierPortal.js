// World coordinates (50 units/metre), distinct from physical city doors.
// A permanent lay-by outside even the largest eastern wall, on the dry bank.
export const SANCTUARY_PORTAL=Object.freeze({x:1110,y:225,range:108,yaw:Math.PI});
export function frontierPortal(game){
  const region=game.campaign?.region??0;
  return region===0&&game.villageActive?SANCTUARY_PORTAL:
    {x:region*1800+450,y:0,range:108,yaw:0};
}
// The two little stone feet, not the threshold or its approach, are solid.
export const PORTAL_PIERS=Object.freeze([-.83,.83].map(side=>Object.freeze({
  left:SANCTUARY_PORTAL.x+(side-.20)*50,right:SANCTUARY_PORTAL.x+(side+.20)*50,
  top:SANCTUARY_PORTAL.y-.295*50,bottom:SANCTUARY_PORTAL.y+.295*50
})));
