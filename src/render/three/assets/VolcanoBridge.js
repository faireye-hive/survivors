import * as THREE from 'three';

const TAU = Math.PI * 2;
const styles = {
  basalt: [0x27232a, 0.96, 0], slate: [0x39323b, 0.93, 0], ash: [0x47383c, 0.92, 0],
  obsidian: [0x231f27, 0.56, 0.15], iron: [0x554448, 0.63, 0.58],
  steel: [0x7c6560, 0.55, 0.63], bronze: [0x8b5844, 0.67, 0.43],
  gold: [0x916449, 0.63, 0.38], coal: [0x3b2525, 0.83, 0.1],
  ember: [0xff6d1a, 0.42, 0, 0xff4b09, 1.24],
  rune: [0xffb762, 0.52, 0, 0xf47a20, 1.42],
  glint: [0xffecbb, 0.47, 0, 0xffdb7c, 1.6],
};

function bridgeGeometry(shape) {
  switch (shape) {
    case 'ring': return new THREE.TorusGeometry(0.5, 0.11, 7, 18);
    case 'disk': return new THREE.CylinderGeometry(0.5, 0.5, 1, 48);
    case 'column': return new THREE.CylinderGeometry(0.42, 0.5, 1, 8);
    case 'shard': return new THREE.OctahedronGeometry(0.5, 0);
    case 'rock': return new THREE.DodecahedronGeometry(0.5, 0);
    default: return new THREE.BoxGeometry(1, 1, 1);
  }
}

function beaconVolume(radius, height, color, alpha, rate) {
  const clock = { value: 0 };
  const animate = { value: 1 };
  const geometry = new THREE.CylinderGeometry(radius * 1.4, radius * 0.85, height, 32, 12, true);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { time: clock, animate, glow: { value: new THREE.Color(color) }, strength: { value: alpha }, rate: { value: rate } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 viewDirection;
      varying vec3 viewNormal;
      void main() {
        vUv = uv;
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        viewDirection = -p.xyz;
        viewNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 viewDirection;
      varying vec3 viewNormal;
      uniform float time, animate, strength, rate;
      uniform vec3 glow;
      void main() {
        float angle = abs(dot(normalize(viewNormal), normalize(viewDirection)));
        float diffuse = pow(angle, 0.9);
        float bottom = smoothstep(0.0, 0.105, vUv.y);
        float top = 1.0 - smoothstep(0.58, 1.0, vUv.y);
        float motion = animate * time * rate;
        float streak = 0.84 + 0.1 * sin(31.0 * vUv.y - motion)
                             + 0.06 * cos(70.0 * vUv.y - motion * 2.5);
        gl_FragColor = vec4(glow, strength * diffuse * bottom * top * streak);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = 0.38 + height / 2;
  mesh.renderOrder = 12;
  mesh.userData.ownGeometry = mesh.userData.ownMaterial = true;
  return { mesh, clock, animate };
}

/** Local north is -Z; the bridge exits the caldera along +Z. */
export function createVolcanoBridge() {
  const group = new THREE.Group();
  group.name = 'Chain bridge and Ember Beacon';
  const batches = new Map();
  const temp = new THREE.Object3D();
  function part(shape, finish, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const key = `${shape}:${finish}`;
    if (!batches.has(key)) batches.set(key, { shape, finish, matrices: [] });
    temp.position.set(x, y, z);
    temp.rotation.set(rx, ry, rz);
    temp.scale.set(sx, sy, sz);
    temp.updateMatrix();
    batches.get(key).matrices.push(temp.matrix.clone());
  }

  // Locked horizontal deck, with the visual planking aligned to its y=0 surface.
  const plankCount = 24;
  const step = (10.55 - 2.15) / plankCount;
  part('box', 'obsidian', 0, -0.149, 6.35, 2.15, 0.153, 8.4);
  for (let i = 0; i < plankCount; i++) {
    const z = 2.15 + (i + 0.5) * step;
    part('box', i % 5 === 2 ? 'ash' : i % 2 ? 'slate' : 'basalt', 0, -0.036, z, 2.15, 0.072, step - 0.012);
    part('box', 'iron', 0, -0.187, z + 0.11, 2.21, 0.104, 0.067);
    for (const side of [-1, 1]) {
      part('column', 'steel', side * 0.9, 0.006, z - 0.032, 0.046, 0.018, 0.046);
      if (i % 4 === 2) part('box', 'bronze', side * 1.035, 0.02, z, 0.075, 0.05, 0.19);
    }
  }
  for (const side of [-1, 1]) {
    part('box', 'iron', side * 1.05, -0.072, 6.35, 0.082, 0.15, 8.36);
    for (const z of [2.27, 10.41]) {
      // Anchors outside the walking width, casting a broad silhouette from shore.
      part('column', 'basalt', side * 1.29, 0.04, z, 0.57, 0.28, 0.62, 0, Math.PI / 8);
      part('column', 'obsidian', side * 1.29, 0.61, z, 0.37, 1.14, 0.37, 0, Math.PI / 8);
      part('column', 'steel', side * 1.29, 1.19, z, 0.42, 0.125, 0.42, 0, Math.PI / 8);
      part('ring', 'bronze', side * 1.176, 1.088, z, 0.26, 0.3, 0.25, 0, Math.PI / 2);
      part('shard', 'coal', side * 1.29, 1.29, z, 0.31, 0.38, 0.31);
      part('shard', 'ember', side * 1.29, 1.34, z, 0.135, 0.24, 0.135);
    }
    const length = 8.14;
    const n = 49;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = side * (1.161 - 0.048 * Math.sin(Math.PI * t));
      const y = 1.087 - 0.47 * 4 * t * (1 - t);
      const z = 2.28 + t * length;
      const tilt = (1.88 - 3.76 * t) / length;
      if (i % 2 === 0) part('ring', 'iron', x, y, z, 0.221, 0.345, 0.222, tilt, Math.PI / 2, 0);
      else part('ring', 'steel', x, y, z, 0.215, 0.337, 0.216, Math.PI / 2 + tilt, 0, 0);
      if (i % 8 === 0 && i !== 0 && i !== n - 1) {
        part('column', 'bronze', side * 1.113, 0.055 + y / 2, z, 0.049, y - 0.05, 0.049, 0, 0, side * 0.025);
        part('column', 'iron', side * 1.113, 0.035, z, 0.098, 0.087, 0.098);
      }
    }
  }

  // Basalt island, inlaid runes and the source of the pillar.
  part('disk', 'basalt', 0, -0.26, 0, 4.9, 0.5, 4.9);
  part('disk', 'slate', 0, -0.126, 0, 4.72, 0.24, 4.72);
  part('ring', 'obsidian', 0, -0.026, 0, 4.12, 4.12, 0.244, Math.PI / 2);
  part('ring', 'bronze', 0, 0.009, 0, 3.68, 3.68, 0.12, Math.PI / 2);
  part('ring', 'coal', 0, -0.009, 0, 2.12, 2.12, 0.13, Math.PI / 2);
  part('ring', 'ember', 0, 0.003, 0, 2.11, 2.11, 0.037, Math.PI / 2);
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24;
    if (i !== 6 && i !== 5 && i !== 7) {
      part('rock', i % 3 ? 'ash' : 'basalt', Math.cos(a) * 2.36, -0.23, Math.sin(a) * 2.36,
        0.39 + (i % 4) * 0.03, 0.29 + (i % 3) * 0.16, 0.37, i * 0.31, i * 1.9);
    }
    const c = Math.cos(a);
    const s = Math.sin(a);
    part('box', i % 3 ? 'rune' : 'glint', c * 1.51, 0.008, s * 1.51, 0.27, 0.023, 0.035, -a);
    if (i % 2 === 0) {
      for (const side of [-1, 1]) {
        part('box', 'rune', c * 1.54 - s * 0.048 * side, 0.012, s * 1.54 + c * 0.048 * side,
          0.17, 0.019, 0.027, -a - side * Math.PI / 6);
      }
    }
  }
  part('disk', 'obsidian', 0, 0.023, 0, 1.45, 0.058, 1.45);
  part('ring', 'bronze', 0, 0.05, 0, 1.1, 1.1, 0.15, Math.PI / 2);
  part('disk', 'coal', 0, 0.036, 0, 0.92, 0.06, 0.92);
  part('disk', 'ember', 0, 0.074, 0, 0.58, 0.021, 0.58);
  part('shard', 'glint', 0, 0.183, 0, 0.29, 0.36, 0.29);
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7;
    part('shard', i % 3 ? 'obsidian' : 'bronze', Math.cos(a) * 0.48, 0.09, Math.sin(a) * 0.48,
      0.2, 0.37, 0.19, Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62);
  }

  for (const { shape, finish, matrices } of batches.values()) {
    const [color, roughness, metalness, emissive, emissiveIntensity] = styles[finish];
    const geo = bridgeGeometry(shape);
    const mat = new THREE.MeshStandardMaterial({
      color, roughness, metalness, ...(emissive ? { emissive, emissiveIntensity } : {}),
    });
    const batch = new THREE.InstancedMesh(geo, mat, matrices.length);
    batch.name = `Volcano bridge ${shape} ${finish}`;
    batch.userData.ownGeometry = batch.userData.ownMaterial = true;
    batch.receiveShadow = !emissive;
    batch.castShadow = !emissive && shape !== 'ring';
    matrices.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
    group.add(batch);
  }

  const columns = [
    beaconVolume(0.76, 30.62, 0xff631b, 0.062, 0.94),
    beaconVolume(0.40, 30.62, 0xffa342, 0.098, 1.21),
    beaconVolume(0.15, 30.62, 0xffefba, 0.21, 1.45),
  ];
  for (const column of columns) group.add(column.mesh);
  const point = new THREE.PointLight(0xff9a46, 10, 6, 2);
  point.position.y = 0.68;
  group.add(point);
  group.userData.update = (time, reducedMotion = false) => {
    for (const { clock, animate } of columns) {
      clock.value = Number.isFinite(time) ? time : 0;
      animate.value = reducedMotion ? 0 : 1;
    }
  };
  return group;
}
