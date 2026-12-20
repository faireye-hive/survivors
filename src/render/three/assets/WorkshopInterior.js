import * as THREE from 'three';

export const WORKSHOP_OBSTACLES = Object.freeze([
  { left: -1.15, right: 1.15, top: -3.78, bottom: -2.45 }, // hearth
  { left: -4.54, right: -3.52, top: -3.38, bottom: -0.73 }, // bench
  { left: 3.55, right: 4.54, top: -3.56, bottom: -1.3 }, // shelving
  { left: 1.64, right: 2.58, top: -2.4, bottom: -1.48 }, // anvil
  { left: 3.64, right: 4.54, top: 1.75, bottom: 3.52 }, // stock
].map(Object.freeze));

// Static prop parts are batched by material and visibility layer. Each batch
// owns its GPU resources; no global materials or shared disposal state.
export function createWorkshopInterior() {
  const root = new THREE.Group();
  root.name = 'Workshop interior';
  const palette = {
    oak: 0x66452d, oakLight: 0x91643e, oakGold: 0xa57549, beam: 0x402a20,
    slate: 0x565250, mortar: 0x373335, clay: 0x947b62, stone: 0x82756c,
    dark: 0x291f20, soot: 0x211b20, iron: 0x4a525b, steel: 0x929c9e,
    copper: 0xa5633c, rope: 0xc09961, ceramic: 0x68817c, sack: 0xa8966f,
    ember: 0xf15114, fire: 0xff9f37, core: 0xffdc7e,
  };
  const batches = new Map();
  const dummy = new THREE.Object3D();
  function part(shape, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, layer = 'room') {
    if (!palette[color]) throw new Error(`Unrecognized workshop finish: ${color}`);
    const key = [layer, shape, color].join(':');
    if (!batches.has(key)) batches.set(key, { layer, shape, color, matrices: [] });
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(rx, ry, rz);
    dummy.updateMatrix();
    batches.get(key).matrices.push(dummy.matrix.clone());
  }
  const b = (color, x, y, z, w, h, d, ry = 0, rz = 0, layer = 'room') =>
    part('box', color, x, y, z, w, h, d, 0, ry, rz, layer);
  const c = (color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) =>
    part('cylinder', color, x, y, z, w, h, d, rx, ry, rz);

  const boards = ['oak', 'oakLight', 'oakLight', 'oakGold'];
  b('dark', 0, -0.1, 0, 9.5, 0.18, 8);
  for (let i = 0; i < 23; i++) {
    const x = (i - 11) * 0.409;
    const lengths = i % 2 ? [1.55, 2.9, 3.47] : [2.72, 2.88, 2.32];
    let z = -3.96;
    lengths.forEach((len, j) => {
      b(boards[(i * 7 + j * 5) % boards.length], x, -0.014, z + len / 2, 0.4, 0.042, len - 0.015);
      z += len;
    });
  }

  function wall(x, z, w, angle, layer) {
    const px = (along, inset) => x + along * Math.cos(angle) + inset * Math.sin(angle);
    const pz = (along, inset) => z - along * Math.sin(angle) + inset * Math.cos(angle);
    const plank = (color, along, y, inset, width, height, depth) =>
      b(color, px(along, inset), y, pz(along, inset), width, height, depth, angle, 0, layer);
    plank('mortar', 0, 0.35, 0, w, 0.7, 0.22);
    plank('clay', 0, 1.8, 0, w, 2.35, 0.18);
    const count = Math.ceil(w / 0.61);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < count; i++) {
        const n = count + row % 2;
        const size = w / n;
        if (i === count - 1 && row % 2) {
          plank('slate', -w / 2 + (n - 0.5) * size, 0.12 + row * 0.225, 0.045, size - 0.02, 0.2, 0.19);
        }
        plank((i * 5 + row) % 4 ? 'stone' : 'slate', -w / 2 + (i + 0.5) * size, 0.12 + row * 0.225,
          0.045, size - 0.02, 0.2, 0.19);
      }
    }
    for (const y of [0.72, 2.4, 2.9]) plank('beam', 0, y, 0.055, w, 0.125, 0.22);
    const posts = Math.ceil(w / 2.4);
    for (let i = 0; i <= posts; i++) plank('beam', -w / 2 + 0.06 + (w - 0.12) * i / posts, 1.53, 0.05, 0.15, 2.85, 0.24);
  }
  wall(0, -4, 9.5, 0, 'room');
  wall(-4.75, 0, 7.9, Math.PI / 2, 'room');
  wall(4.75, 0, 7.9, -Math.PI / 2, 'room');
  wall(-2.775, 4, 3.95, Math.PI, 'south');
  wall(2.775, 4, 3.95, Math.PI, 'south');
  b('beam', 0, 2.47, 3.92, 1.83, 0.23, 0.23, 0, 0, 'south');
  b('slate', 0, 0.015, 3.9, 1.55, 0.045, 0.32);

  b('beam', 0, 3.17, 0, 9.55, 0.16, 8.1, 0, 0, 'ceiling');
  for (let i = 0; i < 13; i++) b(boards[i % 4], (i - 6) * 0.73, 3.048, 0, 0.712, 0.095, 7.98, 0, 0, 'ceiling');
  for (const z of [-2.7, 0, 2.7]) {
    b('beam', 0, 2.965, z, 9.48, 0.22, 0.17, 0, 0, 'ceiling');
    for (const dir of [-1, 1]) b('oakLight', dir * 4.33, 2.68, z, 0.79, 0.13, 0.15, 0, dir * 0.65, 'ceiling');
  }

  // Recessed masonry hearth: open mouth faces the entrance.
  b('slate', 0, 0.075, -3.16, 2.3, 0.15, 1.38);
  b('soot', 0, 0.61, -3.81, 1.75, 1.23, 0.27);
  b('mortar', 0, 1.33, -3.51, 2.12, 0.42, 1.03);
  for (let row = 0; row < 5; row++) {
    const y = 0.25 + row * 0.22;
    for (const dir of [-1, 1]) {
      b(row % 2 ? 'stone' : 'slate', dir * 0.86, y, -3.39, 0.38, 0.207, 0.75 + row % 2 * 0.08);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const theta = i * 0.24;
    b(i % 2 ? 'stone' : 'slate', Math.sin(theta) * 1.09, 0.42 + Math.cos(theta) * 0.9, -2.972,
      0.245, 0.33, 0.18, 0, -theta);
  }
  b('stone', 0, 1.59, -3.46, 2.23, 0.15, 1.11);
  for (let row = 0; row < 6; row++) {
    for (const x of [-0.245, 0.245]) b((row + (x > 0 ? 1 : 0)) % 3 ? 'stone' : 'slate', x, 1.75 + row * 0.215,
      -3.62, 0.475, 0.203, 0.76);
  }
  b('slate', 0, 3, -3.62, 1.12, 0.15, 0.89, 0, 0, 'ceiling');
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.248;
    c('dark', x, 0.24, -3.28 + Math.sin(i * 5) * 0.12, 0.145, 0.52, 0.145, Math.PI / 2, 0, i * 0.46);
    part('ember', 'ember', x, 0.222, -3.22, 0.25, 0.11, 0.29, 0, i);
    part('flame', i % 2 ? 'fire' : 'ember', x, 0.355 + i % 3 * 0.025, -3.32, 0.24, 0.38 + (i * 3 % 4) * 0.065, 0.2, 0, i, (2-i) * 0.13);
    part('flame', 'core', x + 0.025, 0.33, -3.19, 0.12, 0.27 + i % 3 * 0.032, 0.115, 0, i, (2-i) * 0.12);
  }
  for (let i = 0; i < 7; i++) part('ember', i % 3 ? 'fire' : 'core', Math.sin(i * 5) * 0.58, 0.45 + i * 0.077,
    -3.29 + Math.cos(i * 3) * 0.13, 0.021 + i % 2 * 0.008, 0.034, 0.026);

  // Tool bench, rack and silhouette of hand tools.
  for (const x of [-4.36, -3.68]) for (const z of [-3.19, -0.92]) b('beam', x, 0.44, z, 0.14, 0.86, 0.15);
  for (const y of [0.27, 0.876]) for (let i = 0; i < 4; i++) b(boards[i], -4.36 + i * 0.223, y, -2.05, 0.214, 0.115, 2.64);
  b('oakGold', -4.603, 1.56, -2.04, 0.08, 0.65, 2.59);
  for (let i = 0; i < 7; i++) {
    const z = -3.11 + i * 0.34;
    const tilt = i % 3 * 0.19 - 0.15;
    part('cylinder', i % 2 ? 'oak' : 'beam', -4.49, 1.545, z, 0.047, 0.37 + i % 3 * 0.035, 0.047, tilt);
    b(i % 4 === 0 ? 'copper' : 'iron', -4.48, 1.74, z + tilt * 0.17, 0.1, 0.09 + (i % 2) * 0.04, 0.17);
    if (i % 3 === 0) b('steel', -4.425, 1.74, z + tilt * 0.17, 0.015, 0.052, 0.16);
  }
  b('iron', -3.62, 0.974, -2.92, 0.21, 0.09, 0.3);
  b('iron', -3.62, 1.04, -2.92, 0.14, 0.14, 0.18);
  for (const x of [-3.72, -3.51]) b('steel', x, 1.122, -2.92, 0.09, 0.08, 0.22);

  // Anvil on a timber stump; the walk-through stays clear on the left.
  c('beam', 2.1, 0.27, -1.94, 0.77, 0.53, 0.77);
  c('oakLight', 2.1, 0.535, -1.94, 0.75, 0.055, 0.75);
  for (const y of [0.11, 0.455]) c('iron', 2.1, y, -1.94, 0.779, 0.05, 0.779);
  b('iron', 2.11, 0.61, -1.93, 0.63, 0.13, 0.43);
  b('iron', 2.15, 0.75, -1.93, 0.38, 0.19, 0.3);
  b('steel', 2.18, 0.88, -1.93, 0.63, 0.12, 0.33);
  part('flame', 'iron', 1.78, 0.868, -1.93, 0.27, 0.35, 0.24, 0, 0, Math.PI / 2);

  // Shelf, buckets, ingot blanks, ceramic crocks and timber stock.
  for (const z of [-3.47, -1.43]) for (const x of [3.65, 4.46]) b('beam', x, 1.06, z, 0.125, 2.12, 0.12);
  for (const y of [0.22, 0.85, 1.48, 2.08]) {
    b('oakLight', 4.056, y, -2.45, 0.933, 0.096, 2.21);
    b('beam', 3.61, y - 0.038, -2.45, 0.082, 0.12, 2.21);
  }
  for (let i = 0; i < 5; i++) {
    c(i % 2 ? 'ceramic' : 'copper', 4.07 + i % 2 * 0.22, 1.68 + i % 2 * 0.03, -3.22 + i * 0.38, 0.24, 0.31 + i % 2 * 0.06, 0.24);
    c('iron', 4.07 + i % 2 * 0.22, 1.84 + i % 2 * 0.06, -3.22 + i * 0.38, 0.259, 0.046, 0.259);
    b(i % 2 ? 'steel' : 'iron', 4.02, 0.936 + (i % 2) * 0.07, -2.85 + Math.floor(i / 2) * 0.35, 0.34, 0.072, 0.29, i * 0.16);
    b('oakGold', 4.08, 0.17 + i * 0.145, 2.78, 0.72, 0.13, 1.42 - i % 2 * 0.1, Math.sin(i) * 0.05);
  }
  for (const z of [2.3, 3.18]) b('beam', 4.08, 0.075, z, 0.78, 0.15, 0.13);
  for (const z of [-1.86, -2.89]) {
    c('oak', 4.07, 0.5, z, 0.48, 0.46, 0.48);
    c('oakGold', 4.07, 0.748, z, 0.46, 0.044, 0.46);
    for (const y of [0.35, 0.65]) c('iron', 4.07, y, z, 0.495, 0.053, 0.495);
  }

  const containers = { room: root };
  for (const id of ['south', 'ceiling']) {
    const group = new THREE.Group();
    group.name = id === 'south' ? 'Entry facade' : 'Rafter and ceiling';
    group.userData.hideInOverview = true;
    root.add(group);
    containers[id] = group;
  }
  for (const { layer, shape, color, matrices } of batches.values()) {
    const geometry = shape === 'box' ? new THREE.BoxGeometry(1, 1, 1)
      : shape === 'cylinder' ? new THREE.CylinderGeometry(0.5, 0.5, 1, 8)
      : shape === 'flame' ? new THREE.ConeGeometry(0.54, 1, 5)
      : new THREE.IcosahedronGeometry(0.5, 0);
    const burning = ['ember', 'fire', 'core'].includes(color);
    const material = new THREE.MeshStandardMaterial({
      color: palette[color], roughness: color === 'steel' ? 0.52 : 0.9,
      metalness: ['iron', 'steel', 'copper'].includes(color) ? 0.27 : 0,
      emissive: burning ? palette[color] : 0x000000, emissiveIntensity: burning ? 1.18 : 0,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    mesh.userData.ownGeometry = true;
    mesh.userData.ownMaterial = true;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.receiveShadow = !burning;
    mesh.castShadow = !burning && color !== 'dark' && layer !== 'ceiling';
    containers[layer].add(mesh);
  }
  const glow = new THREE.PointLight(0xff822f, 14, 7, 2);
  glow.position.set(0, 0.72, -2.78);
  root.add(glow);
  return root;
}
