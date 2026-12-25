import * as T from 'three';

const PARTICLES = 240;
const SHOTS = 256;
const HITS = 120;
const FIELD_Y = .045;
const FLOOR_ROTATION = -Math.PI / 2;
const clamp = value => T.MathUtils.clamp(value, 0, 1);
const remaining = (life, duration) => clamp(duration > 0 ? life / duration : 0);
const TAU = Math.PI * 2;

function basic(color, opacity = 1) {
  return new T.MeshBasicMaterial({color, opacity, transparent: opacity < 1,
    depthWrite: false, side: T.DoubleSide, toneMapped: false});
}

function segmentedRing(inner, outer, segments, fill) {
  // Three narrow triangles pairs per mark; regular gaps distinguish a warning
  // from an active solid boundary, including when rendered without color.
  const positions = [];
  const polar = (r, angle) => [r * Math.cos(angle), r * Math.sin(angle), 0];
  for (let mark = 0; mark < segments; mark++) {
    for (let section = 0; section < 3; section++) {
      const a = (mark + section / 3 * fill) * TAU / segments;
      const b = (mark + (section + 1) / 3 * fill) * TAU / segments;
      positions.push(...polar(inner,a), ...polar(outer,a), ...polar(outer,b),
        ...polar(inner,a), ...polar(outer,b), ...polar(inner,b));
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  return geom;
}

function floorMesh(geometry, material, height = FIELD_Y) {
  const mesh = new T.Mesh(geometry, material);
  mesh.rotation.x = FLOOR_ROTATION;
  mesh.position.y = height;
  return mesh;
}

function releaseOwnedMaterials(root) {
  root.traverse(child => {
    if (child.userData.effectMaterial) child.material.dispose();
  });
}

function batch(geometry, color, count, opacity = 1) {
  const mesh = new T.InstancedMesh(geometry, basic(color, opacity), count);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}

const flat=()=>0;
function shotMatrices(dummy, core, trail, shots, accept, unit, player, reducedMotion, ground=flat) {
  let count = 0;
  for (const shot of shots) {
    if (count === SHOTS) break;
    if (!(shot.life > 0) || !accept(shot) ||
      Math.abs(shot.x - player.x) > 2000 || Math.abs(shot.y - player.y) > 2000) continue;
    const angle = Math.atan2(shot.vx, shot.vy);
    const x = shot.x / unit, z = shot.y / unit;
    const dagger = shot.kind === 'dagger',arrow=shot.kind==='bow';
    dummy.rotation.set(0, angle, 0);
    const y=.65+ground(x,z);
    dummy.position.set(x,y,z);
    dummy.scale.set(arrow?.027:dagger?.075:.125,arrow?.027:.08+(dagger?0:.045),arrow?.38:dagger?.24:.135);
    dummy.updateMatrix();
    core.setMatrixAt(count, dummy.matrix);
    if (!reducedMotion) {
      dummy.position.set(x - Math.sin(angle) * .15, y, z - Math.cos(angle) * .15);
      dummy.scale.set(arrow?.023:dagger?.045:.07,arrow?.023:dagger?.025:.04,arrow?.22:dagger?.245:.28);
      dummy.updateMatrix();
      trail.setMatrixAt(count, dummy.matrix);
    }
    count++;
  }
  core.count = count;
  trail.count = reducedMotion ? 0 : count;
  if (count) {
    core.instanceMatrix.needsUpdate = true;
    if (!reducedMotion) trail.instanceMatrix.needsUpdate = true;
  }
}

const particleVertex = `
  attribute float diameter;
  attribute float fade;
  uniform float pixelScale;
  uniform float pixelRatio;
  varying vec3 sparkColor;
  varying float sparkFade;
  void main() {
    sparkColor = color;
    sparkFade = fade;
    vec4 point = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(diameter * pixelScale / max(1.0, -point.z), 1.6 * pixelRatio, 8.0 * pixelRatio);
    gl_Position = projectionMatrix * point;
  }
`;
const particleFragment = `
  varying vec3 sparkColor;
  varying float sparkFade;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float diamond = abs(q.x) + abs(q.y);
    float shape = 1.0 - smoothstep(0.66, 1.15, diamond);
    float core = 1.0 - smoothstep(0.0, 0.46, diamond);
    gl_FragColor = vec4(mix(sparkColor, vec3(1.0), core * 0.34), shape * sparkFade);
    #include <colorspace_fragment>
  }
`;

export class CombatEffects {
  constructor(scene, unit, motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')) {
    this.unit = unit;
    this.motion = motion;
    this.root = new T.Group();
    this.root.name = 'Combat feedback';
    scene.add(this.root);
    this.dummy = new T.Object3D();
    this.color = new T.Color();
    this.effects = new Map();
    this.hazards = new Map();
    this.live = new Set();
    this.geometries = {
      disk: new T.CircleGeometry(1, 48),
      edge: new T.RingGeometry(.954, 1, 56),
      warning: segmentedRing(.925, 1, 16, .62),
      hit: segmentedRing(.70, 1, 5, .36),
      slash: new T.RingGeometry(.83, 1, 32, 1, -1.03, 2.06),
      slashGlint: new T.RingGeometry(.949, .995, 28, 1, -.88, 1.72),
      shot: new T.OctahedronGeometry(1, 0), arrow: new T.BoxGeometry(1,1,2),
      hostileOrb: new T.IcosahedronGeometry(1, 0),
    };
    this.shots = {
      bow: [batch(this.geometries.arrow, '#ead2a2', SHOTS), batch(this.geometries.shot, '#bfa573', SHOTS, .40)],
      dagger: [batch(this.geometries.shot, '#fff3ce', SHOTS), batch(this.geometries.shot, '#efb86c', SHOTS, .34)],
      bolt: [batch(this.geometries.shot, '#c9feff', SHOTS), batch(this.geometries.shot, '#58cce8', SHOTS, .38)],
      enemy: [batch(this.geometries.hostileOrb, '#f9a7cb', SHOTS), batch(this.geometries.shot, '#dd559f', SHOTS, .42)],
    };
    this.hits = batch(this.geometries.hit, '#ffdf9e', HITS, .74);
    this.hurt = floorMesh(this.geometries.hit, basic('#ff9fba', .83), FIELD_Y + .016);
    this.hurt.visible = false;
    this.aura = floorMesh(this.geometries.edge, basic('#92e3cb', .30), FIELD_Y);
    this.aura.visible = false;
    this.root.add(...Object.values(this.shots).flat(), this.hits, this.hurt, this.aura);

    this.particleGeometry = new T.BufferGeometry();
    this.particleGeometry.setDrawRange(0, 0);
    for (const [name, dimensions] of [['position',3],['color',3],['diameter',1],['fade',1]]) {
      this.particleGeometry.setAttribute(name, new T.BufferAttribute(
        new Float32Array(PARTICLES * dimensions), dimensions).setUsage(T.DynamicDrawUsage));
    }
    this.particleMaterial = new T.ShaderMaterial({
      uniforms: {pixelScale: {value: 420}, pixelRatio: {value: 1}},
      vertexShader: particleVertex, fragmentShader: particleFragment, vertexColors: true,
      transparent: true, depthWrite: false, toneMapped: false,
    });
    this.particles = new T.Points(this.particleGeometry, this.particleMaterial);
    this.particles.frustumCulled = false;
    this.root.add(this.particles);
  }

  ground=flat;

  get reducedMotion() { return Boolean(this.motion?.matches); }

  makeHazard() {
    const group = new T.Group();
    const disk = floorMesh(this.geometries.disk, basic('#ecad64', .11));
    const warning = floorMesh(this.geometries.warning, basic('#f8c576', .88), FIELD_Y + .008);
    const active = floorMesh(this.geometries.edge, basic('#cbe888', .84), FIELD_Y + .008);
    for (const mesh of [disk, warning, active]) mesh.userData.effectMaterial = true;
    group.add(disk, warning, active);
    group.userData = {disk, warning, active};
    return group;
  }

  updateHazard(node, hazard, time, reducedMotion) {
    const r = hazard.radius / this.unit, warning = hazard.warmup > 0;
    node.position.set(hazard.x / this.unit, this.ground(hazard.x/this.unit,hazard.y/this.unit), hazard.y / this.unit);
    // Matches updateHazards' rx/ry; extra player radius there is a collision tolerance.
    node.scale.set(r, 1, r * .65);
    const parts = node.userData;
    parts.warning.visible = warning;
    parts.active.visible = !warning;
    parts.disk.material.color.set(warning ? '#ecad64' : '#87bf58');
    parts.disk.material.opacity = warning ? .10 : .24;
    parts.warning.material.opacity = reducedMotion ? .91 : .83 + .10 * Math.sin(time * 6.6);
  }

  makeEffect(fx) {
    const group = new T.Group(), slash = fx.kind === 'slash';
    const edge = floorMesh(slash ? this.geometries.slash : this.geometries.edge,
      basic(slash ? '#efb86e' : '#91f2d5', .86), slash ? .67 : FIELD_Y + .013);
    const accent = floorMesh(slash ? this.geometries.slashGlint : this.geometries.edge,
      basic(slash ? '#fff2ca' : '#c7fff0', .94), slash ? .68 : FIELD_Y + .02);
    edge.userData.effectMaterial = accent.userData.effectMaterial = true;
    group.add(edge, accent);
    group.userData = {edge, accent};
    return group;
  }

  updateEffect(node, fx, _time, reducedMotion) {
    const slash = fx.kind === 'slash', life = remaining(fx.life, fx.duration);
    const radius = fx.radius / this.unit;
    // The legacy 2D slash event sits 22 units above the actor's feet.
    const x=fx.x/this.unit,z=(fx.y+(slash?22:0))/this.unit;
    node.position.set(x,this.ground(x,z),z);
    node.rotation.y = slash ? -fx.angle : 0;
    node.scale.set(radius, 1, radius);
    const {edge, accent} = node.userData;
    edge.material.opacity = (slash ? .78 : .74) * life;
    accent.material.opacity = (slash ? .97 : .54) * life;
    if (!slash) {
      const inner = reducedMotion ? .76 : .68 + (1 - life) * .21;
      accent.scale.set(inner, inner, 1);
    }
  }

  sync(collection, items, make, update, time, reducedMotion) {
    this.live.clear();
    for (const item of items) {
      if (!(item.life > 0)) continue;
      this.live.add(item);
      let node = collection.get(item);
      if (!node) {
        node = make.call(this, item);
        collection.set(item, node);
        this.root.add(node);
      }
      update.call(this, node, item, time, reducedMotion);
    }
    for (const [item, node] of collection) {
      if (this.live.has(item)) continue;
      node.removeFromParent();
      releaseOwnedMaterials(node);
      collection.delete(item);
    }
  }

  updateParticles(particles, height, ratio, reducedMotion) {
    const attribs = this.particleGeometry.attributes;
    const count = Math.min(particles.length, reducedMotion ? 42 : PARTICLES);
    for (let i = 0; i < count; i++) {
      const particle = particles[i];
      const life = remaining(particle.life, particle.duration);
      this.color.set(particle.color);
      attribs.position.setXYZ(i, particle.x / this.unit, this.ground(particle.x/this.unit,particle.y/this.unit)+(reducedMotion ? .44 : .27 + (1 - life) * .58), particle.y / this.unit);
      attribs.color.setXYZ(i, this.color.r, this.color.g, this.color.b);
      attribs.diameter.setX(i, ((particle.radius || 2.5) / this.unit) * (reducedMotion ? 1.24 : 1.65));
      attribs.fade.setX(i, Math.min(.88, life * (reducedMotion ? 1.08 : 1.55)));
    }
    this.particleGeometry.setDrawRange(0, count);
    this.particleMaterial.uniforms.pixelScale.value = (height || 540) * (ratio || 1) * 1.28;
    this.particleMaterial.uniforms.pixelRatio.value = ratio || 1;
    if (count) for (const attribute of Object.values(attribs)) attribute.needsUpdate = true;
  }

  updateHits(enemies, player, reducedMotion) {
    let count = 0;
    for (const actor of enemies) {
      if (count === HITS) break;
      if (!(actor.hit > 0 && actor.hp > 0) ||
        Math.abs(actor.x - player.x) > 1350 || Math.abs(actor.y - player.y) > 1350) continue;
      const r = Math.max(.24, (actor.radius || 16) / this.unit)
        * (reducedMotion ? 1.0 : 1.0 + .26 * (1 - clamp(actor.hit / .12)));
      this.dummy.position.set(actor.x / this.unit, .08+this.ground(actor.x/this.unit,actor.y/this.unit), actor.y / this.unit);
      this.dummy.rotation.set(FLOOR_ROTATION, 0, 0);
      this.dummy.scale.set(r, r, 1);
      this.dummy.updateMatrix();
      this.hits.setMatrixAt(count++, this.dummy.matrix);
    }
    this.hits.count = count;
    if (count) this.hits.instanceMatrix.needsUpdate = true;
    this.hurt.visible = player.inv > .44;
    if (this.hurt.visible) {
      const r = Math.max(.50, (player.radius || 20) / this.unit);
      this.hurt.position.set(player.x / this.unit, FIELD_Y + .016+this.ground(player.x/this.unit,player.y/this.unit), player.y / this.unit);
      this.hurt.scale.set(r, r, 1);
      this.hurt.material.opacity = reducedMotion ? .76 : .36 + .54 * clamp((player.inv - .44) / .26);
    }
  }

  update(game, height, ratio, hero,ground=flat) {
    this.ground=ground;
    const {player} = game, reducedMotion = this.reducedMotion;
    const aura = game.weapons.find(weapon => weapon.id === 'aura');
    this.aura.visible = Boolean(aura);
    if (aura) {
      this.aura.position.set(player.x / this.unit, FIELD_Y+this.ground(player.x/this.unit,player.y/this.unit), player.y / this.unit);
      this.aura.scale.setScalar((92 + aura.level * 11) / this.unit);
    }
    shotMatrices(this.dummy, ...this.shots.dagger, game.projectiles, isDagger, this.unit, player, reducedMotion,ground);
    shotMatrices(this.dummy, ...this.shots.bow, game.projectiles, shot=>shot.kind==='bow', this.unit, player, reducedMotion,ground);
    shotMatrices(this.dummy, ...this.shots.bolt, game.projectiles, isBolt, this.unit, player, reducedMotion,ground);
    shotMatrices(this.dummy, ...this.shots.enemy, game.enemyShots || [], anyShot, this.unit, player, reducedMotion,ground);
    this.sync(this.hazards, game.hazards || [], this.makeHazard, this.updateHazard, game.elapsed, reducedMotion);
    this.sync(this.effects, game.effects, this.makeEffect, this.updateEffect, game.elapsed, reducedMotion);
    this.updateParticles(game.particles, height, ratio, reducedMotion);
    this.updateHits(game.enemies, player, reducedMotion);
    // Avoid flickering the whole actor during the existing invulnerability timer.
    if (hero && player.inv > 0) hero.visible = true;
  }

  destroy() {
    for (const group of [...this.effects.values(), ...this.hazards.values()]) releaseOwnedMaterials(group);
    for (const mesh of [...Object.values(this.shots).flat(), this.hits]) {
      mesh.material.dispose();
      mesh.dispose();
    }
    this.aura.material.dispose();
    this.hurt.material.dispose();
    this.particleGeometry.dispose();
    this.particleMaterial.dispose();
    for (const geometry of Object.values(this.geometries)) geometry.dispose();
    this.effects.clear();
    this.hazards.clear();
    this.live.clear();
    this.root.clear();
    this.root.removeFromParent();
  }
}

const isDagger = shot => shot.kind === 'dagger';
const isBolt = shot => shot.kind !== 'dagger'&&shot.kind!=='bow';
const anyShot = () => true;
const screenPoint = new T.Vector3();

export function drawCombatText(context, texts, camera, width, height, unit, reducedMotion,ground=flat) {
  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.strokeStyle = '#121c28';
  for (const text of texts) {
    const life = remaining(text.life, text.duration);
    // Recover the unanimated ground coordinate in reduced-motion mode. The
    // live event is moved by 28 world units/s by the original simulation.
    const groundY = text.y + (reducedMotion ? (text.duration - text.life) * 28 : 0);
    screenPoint.set(text.x / unit, 1.3+ground(text.x/unit,groundY/unit), groundY / unit).project(camera);
    if (Math.abs(screenPoint.z) > 1 || Math.abs(screenPoint.x) > 1.08 || Math.abs(screenPoint.y) > 1.08) continue;
    const value = String(text.text), number = /^-?\d/.test(value);
    const x = (screenPoint.x * .5 + .5) * width;
    const y = (-screenPoint.y * .5 + .5) * height - (reducedMotion ? 3 : 2 + (1-life) * 8);
    context.globalAlpha = Math.min(1, life * 2.6);
    context.lineWidth = number ? 3.5 : 3;
    context.font = number ? '800 15px system-ui, sans-serif' : '700 13px system-ui, sans-serif';
    context.fillStyle = text.color;
    context.strokeText(value, x, y);
    context.fillText(value, x, y);
  }
  context.restore();
}
