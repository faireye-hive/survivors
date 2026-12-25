// One table for the new lunar scenery and its circular collision footprints.
// Coordinates in metres, away from the portal, mirrors and active dust ring.
export const SELENE_LANDMARKS=Object.freeze([
  [-6.0,4.0,1.34,'crystal'],[6.2,1.4,1.42,'crystal'],
  [-7.4,-8.6,1.35,'rock'],[7.9,-11.8,1.44,'crystal'],
  [-4.6,-19.2,1.25,'pillar'],[4.8,-19.4,1.3,'pillar'],
  [-9.9,-20.8,1.85,'arch'],[10.1,-21.2,1.85,'arch'],
  [-16.7,2.9,1.4,'rock'],[17.2,4.2,1.42,'rock'],
].map(([x,z,r,kind])=>Object.freeze({x,z,r,kind})));
export const seleneLandmarkSolid=(x,z)=>SELENE_LANDMARKS.some(p=>Math.hypot(x-p.x,z-p.z)<p.r);
