// Render-only motion for the articulated player models. Gameplay still owns
// velocity, facing, attack timing, invulnerability and damage.
const TAU = Math.PI * 2;
const UNIT = 50;
const ATTACK_SECONDS = 0.27;
const STANCE = 0.58;
const STYLES = {
  guardian: {stride: 1.68, lift: .20, arm: .45, lean: .105, cloak: .09},
  mage: {stride: 1.82, lift: .23, arm: .42, lean: .112, cloak: .14},
  ranger: {stride: 1.94, lift: .26, arm: .65, lean: .144, cloak: .115},
};
const FALLBACK_ATTACK = {guardian: 'blade', mage: 'bolt', ranger: 'dagger'};

// Each row contains phase, right shoulder pitch/yaw, elbow pitch, left
// shoulder pitch, and an upper-body lead. Actions start with a readable
// hit/cast posture, then recover within the existing attack window.
const GESTURES = {
  blade: [[0,-.53,.52,-.65,-.15,.08],[.17,-1.25,.11,-.39,-.25,.16],[.45,-.83,-1.01,-.40,-.45,.23],[.75,-.34,-.41,-.38,-.28,.1],[1,0,0,0,0,0]],
  bolt: [[0,-.52,-.19,-.68,-.14,.04],[.20,-1.19,-.12,-.29,-.47,.13],[.47,-.97,-.02,-.43,-.52,.1],[.76,-.33,-.04,-.44,-.18,.055],[1,0,0,0,0,0]],
  dagger: [[0,-.37,-.12,-.83,-.22,.08],[.16,-1.41,-.31,-.12,-.32,.20],[.42,-.77,-.31,-.48,-.34,.13],[.72,-.21,-.14,-.39,-.17,.045],[1,0,0,0,0,0]],
  aura: [[0,-.36,-.16,-.60,-.42,.06],[.22,-.87,-.45,-.47,-.91,.08],[.50,-.70,-.60,-.41,-.75,.055],[.76,-.32,-.22,-.34,-.31,.027],[1,0,0,0,0,0]],
};
const GESTURE_NEUTRAL = [1,0,0,0,0,0];
const DETAIL_KEYS = ['left','right','kneeL','kneeR','footL','footR','armL','armR','forearmL','forearmR','head','torso','cloak','cloakTip','scarf','gear'];

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const mix = (a, b, amount) => a + (b - a) * amount;
const smooth = (t) => t * t * (3 - 2*t);
const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * Phase runs by distance, not by wall time. The contact foot moves back
 * at the same local speed as forward travel during the stance interval;
 * the other foot lifts, returns forward and rolls gently into contact.
 */
export function heroFootTarget(phase, stride, blend, lift, motion) {
  const normalized = (phase % 1 + 1) % 1;
  const span = stride * STANCE * blend;
  if (normalized < STANCE) {
    return {z: (.5 - normalized / STANCE) * span, lift: 0, pitch: 0, planted: true};
  }
  const swing = (normalized - STANCE) / (1 - STANCE);
  const arc = Math.sin(Math.PI * swing);
  // A small ankle roll only in the air keeps the grounded foot flat.
  return {
    z: (smooth(swing) - .5) * span,
    lift: arc * lift * blend * mix(.76, 1, motion),
    pitch: arc * Math.cos(swing * Math.PI) * .27 * blend * motion,
    planted: false,
  };
}

export function solveHeroLeg(upper, lower, y, z) {
  const d = clamp(Math.hypot(y, z), .001, upper + lower - .0001);
  const knee = Math.acos(clamp((d*d - upper*upper - lower*lower) / (2*upper*lower), -1, 1));
  const thigh = -Math.atan2(z, -y) - Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee));
  return {thigh, knee, ankle: -thigh-knee};
}

function profileAt(kind, phase) {
  const keys = GESTURES[kind==='bow'?'bolt':kind];
  if (!keys || phase >= 1) return GESTURE_NEUTRAL;
  let i = 1;
  while (i < keys.length - 1 && phase > keys[i][0]) i++;
  const a = keys[i-1], b = keys[i], u = smooth(clamp((phase-a[0]) / (b[0]-a[0]), 0, 1));
  return [phase, mix(a[1],b[1],u), mix(a[2],b[2],u), mix(a[3],b[3],u), mix(a[4],b[4],u), mix(a[5],b[5],u)];
}

function initialState(rig, model, facing) {
  const rest = {};
  for (const key of DETAIL_KEYS) {
    const node = rig[key];
    if (node) rest[key] = [node.rotation.x, node.rotation.y, node.rotation.z];
  }
  const spans = {};
  for (const side of ['L','R']) {
    const knee = rig['knee'+side], foot = rig['foot'+side];
    const aY = Math.max(.02, -finite(knee?.position.y, -.41));
    const bY = Math.max(.02, -finite(foot?.position.y, -.4));
    const aZ = finite(knee?.position.z), bZ = finite(foot?.position.z);
    spans[side] = {
      upper: Math.hypot(aY,aZ), lower: Math.hypot(bY,bZ),
      neutralY: aY+bY, neutralZ: aZ+bZ,
      aAngle: Math.atan2(aZ,aY), bAngle: Math.atan2(bZ,bY),
    };
  }
  return {rest, spans, phase: .14, blend: 0, yaw: facing, lastTime: null, hp: undefined, hitTime: 1,
    baseY: model.position.y, initialized: false};
}

function setJoint(rig, rest, key, x=0, y=0, z=0) {
  const joint = rig[key], neutral = rest[key];
  if (!joint || !neutral) return;
  joint.rotation.set(neutral[0]+x,neutral[1]+y,neutral[2]+z);
}

/** Call only on authored player rigs, not their old enemies or studio GLB. */
export function animateHero(root, actor, time, {reducedMotion = false} = {}) {
  const {model, rig} = root.userData;
  const style = STYLES[rig.type] || STYLES.guardian;
  const vx = finite(actor.vx), vy = finite(actor.vy);
  const speed = Math.hypot(vx, vy);
  const walking = speed > 4;
  const motion = reducedMotion ? .42 : 1;
  const clock = Math.max(0, finite(time));
  const moveFacing = Math.PI / 2 - (walking ? Math.atan2(vy, vx) : finite(actor.facing));
  let state = root.userData.heroMotion;
  if (!state || clock < state.lastTime) {
    const previous = state;
    state = root.userData.heroMotion = initialState(rig, model, moveFacing);
    if (previous) { state.rest = previous.rest; state.baseY = previous.baseY; }
  }
  const dt = state.lastTime === null ? 1/60 : clamp(clock - state.lastTime, 0, .06);
  state.lastTime = clock;
  const actorHurt = Number.isFinite(state.hp) && Number.isFinite(actor.hp) && actor.hp < state.hp;
  if (Number.isFinite(actor.hp)) state.hp = actor.hp;
  state.hitTime = actorHurt ? 0 : state.hitTime + dt;
  const hurt = state.hitTime < .25 ? Math.pow(1-state.hitTime/.25,2) : 0;

  const targetBlend = walking ? clamp(speed / 120, .12, 1) : 0;
  // New mounted actors can appear while moving (e.g. a live preview).
  state.blend = state.initialized
    ? mix(state.blend, targetBlend, 1 - Math.exp(-dt * (walking ? 12 : 13)))
    : targetBlend;
  state.initialized = true;
  if (walking) state.phase = (state.phase + speed / UNIT / style.stride * dt) % 1;
  const blend = state.blend < .003 ? 0 : state.blend;

  const attackTimer = clamp(finite(actor.attackPose), 0, ATTACK_SECONDS);
  const kind = actor.visualAttack?.kind || FALLBACK_ATTACK[rig.type];
  const attackPhase = 1 - attackTimer / ATTACK_SECONDS;
  if(rig.sheathed){
    // Blade only leaves its scabbard during the combat cue. A different
    // equipped action must not make a second, floating sword appear.
    const drawn=attackTimer>0 && kind==='blade';
    rig.gear.visible=drawn;
    rig.sheathed.visible=!drawn;
  }
  const [, pitch, sweep, elbow, offhand, lead] = profileAt(kind, attackPhase);
  const aim = Math.PI / 2 - finite(actor.visualAttack?.facing, finite(actor.facing));
  const targetYaw = attackTimer > 0 && walking
    ? moveFacing + angleDelta(moveFacing, aim) * Math.min(.44, lead * 2.4)
    : attackTimer > 0 ? aim : moveFacing;
  const turn = reducedMotion ? 26 : 17;
  state.yaw += angleDelta(state.yaw, targetYaw) * (1 - Math.exp(-dt * turn));
  model.rotation.y = state.yaw;

  const left = heroFootTarget(state.phase, style.stride, blend, style.lift, motion);
  const right = heroFootTarget(state.phase + .5, style.stride, blend, style.lift, motion);
  const breath = Math.sin(clock * 2.7) * motion;
  let drop = (.016 + (1 + Math.cos(state.phase * TAU * 2)) * .012) * blend;
  // Lower the hips only as far as needed for the contact foot to reach
  // the floor, even at the furthest extension of a fast stride.
  for (const [side, foot] of [['L',left],['R',right]]) {
    const {upper,lower,neutralZ,neutralY} = state.spans[side];
    const length = upper + lower;
    foot.z = clamp(foot.z + neutralZ, -length * .76, length * .76);
    const reach = Math.sqrt(Math.max(0,(length-.001)**2-foot.z**2));
    drop = Math.max(drop, neutralY - foot.lift - reach);
  }
  model.position.y = state.baseY - drop + breath * .009 * (1 - blend) - hurt * .023;
  for (const [side, foot, key] of [['L',left,'left'],['R',right,'right']]) {
    const {upper,lower,neutralY,aAngle,bAngle} = state.spans[side];
    if (blend < .015 && hurt < .02) {
      setJoint(rig,state.rest,key);setJoint(rig,state.rest,'knee'+side);setJoint(rig,state.rest,'foot'+side);
      continue;
    }
    const displacement = model.position.y - state.baseY;
    const pose = solveHeroLeg(upper, lower, -neutralY + foot.lift - displacement, foot.z);
    setJoint(rig,state.rest,key,pose.thigh + aAngle);
    setJoint(rig,state.rest,'knee'+side,pose.knee + bAngle - aAngle);
    setJoint(rig,state.rest,'foot'+side,pose.ankle - bAngle + foot.pitch);
  }

  const wave = Math.sin(state.phase * TAU);
  const secondary = Math.sin((state.phase - .09) * TAU);
  const gesture = attackTimer > 0 ? clamp(Math.abs(pitch) * .76 + lead, 0, 1) : 0;
  const aimTwist = attackTimer > 0 ? clamp(angleDelta(state.yaw, aim), -.94, .94) * gesture : 0;
  const torsoTurn = wave * .17 * blend * motion + aimTwist;
  setJoint(rig,state.rest,'torso', style.lean * blend * motion + lead * .52 - hurt * .19,
    torsoTurn, secondary * .048 * blend * motion + hurt * .098);
  setJoint(rig,state.rest,'head', -style.lean * blend * motion * .46 - hurt * .07 + breath*.019,
    -torsoTurn*.6 + aimTwist*.34, -secondary*.024*blend*motion);
  setJoint(rig,state.rest,'armL', wave * style.arm * blend * (1-gesture*.55) + offhand - hurt*.52,
    kind==='aura'?gesture*.27:gesture*.14, -.07 - gesture*.05);
  setJoint(rig,state.rest,'armR', -wave * style.arm * blend * (1-gesture*.84) + pitch + hurt*.28,
    sweep, .07 + gesture*.05);
  setJoint(rig,state.rest,'forearmL', -(.10 + blend*.19 + gesture*.25 + hurt*.28));
  setJoint(rig,state.rest,'forearmR', -(.086 + blend*.23*(1-gesture)) + elbow);
  setJoint(rig,state.rest,'gear', kind==='blade' ? -gesture*.16 : gesture*.12,
    kind==='blade' ? -sweep*.42 : gesture*.035, -gesture*.10);
  setJoint(rig,state.rest,'cloak', .14*blend*motion + secondary*style.cloak*blend*motion + breath*.021,
    -torsoTurn*.29, secondary*.055*blend*motion);
  setJoint(rig,state.rest,'cloakTip', secondary*.13*blend*motion + breath*.035, -torsoTurn*.26);
  setJoint(rig,state.rest,'scarf', secondary*.15*blend*motion + breath*.05, -torsoTurn*.36, secondary*.034*blend*motion);

  state.label = hurt > .06 ? 'hit' : attackTimer > 0 ? kind : blend > .10 ? 'run' : 'idle';
  state.impact = hurt;
  // Never blink the entire character out on damage: the pose and ground
  // ring communicate it without making the player lose track of the hero.
  root.visible = true;
  return state;
}
