import {humanoid} from '../Models.js';

// Model-space pupil height in each neutral rig (metres), not the hat or hood.
// Only the playable world/room instances are calibrated; studio art, attack
// reach, movement, physics and the map remain in their original coordinates.
const measurements={
  guardian:{scale:.83,pupil:2.023},
  ranger:{scale:.86,pupil:1.875},
  mage:{scale:.86,pupil:1.881}
};
const stature=id=>measurements[id]??measurements.guardian;
export function eyeHeight(id){const {scale,pupil}=stature(id);return scale*pupil;}
export function worldHero(id){const mesh=humanoid(id);mesh.scale.setScalar(stature(id).scale);return mesh;}
