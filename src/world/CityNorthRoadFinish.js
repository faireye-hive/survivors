// Small stone milestones standing outside the actual Vigia road footprint.
// Static art and collision use the same centres/radii.
export const NORTH_ROAD_MILESTONES=Object.freeze([
 [3.8,-51,'I'],[-3.8,-55,'II'],[3.8,-71,'III'],[-3.8,-79,'IV'],[3.8,-91,'V']
].map(([x,z,label])=>Object.freeze({x,z,label,r:.41})));
export const northMilestoneBlocked=(x,z,r=.28)=>NORTH_ROAD_MILESTONES.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r);
