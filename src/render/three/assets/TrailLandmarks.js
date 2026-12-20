import * as T from 'three';

const palettes = {
  bark: [0x584034, 0x614836, 0x72513a, 0x46352b],
  sap: [0x9c7247, 0x836045, 0xa08057],
  moss: [0x495e36, 0x697a45, 0x567445],
  stone: [0x797b6e, 0x959178, 0xa39a80, 0x716f65],
  old: [0x7f745a, 0x97866a, 0xa19173, 0x625d4b],
  iron: [0x545a50, 0x68735e, 0x817a63, 0x927d63],
  lichen: [0x878954, 0xada071, 0x62684a],
};

const color = new T.Color();
const Y = new T.Vector3(0, 1, 0);
function prng(label) {
  let state = 83939;
  for (const char of String(label)) state = (Math.imul(state, 16777619) ^ char.charCodeAt(0)) >>> 0;
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function angularStone(variant) {
  const random = prng(variant);
  const rings = [
    { y: -.47, radius: .39, rotation: -.18 },
    { y: -.27, radius: .97, rotation: .09 },
    { y: .16, radius: .83, rotation: .23 },
    { y: .50, radius: .51, rotation: .38 },
  ];
  const n = 6;
  const pts = rings.flatMap(({ y, radius, rotation }) => Array.from({ length: n }, (_, i) => {
    const angle = i * Math.PI * 2 / n + rotation;
    const r = radius * (.78 + .27 * random());
    return [Math.cos(angle) * r, y + (random() - .5) * .11, Math.sin(angle) * r];
  }));
  const positions = [];
  const tri = (...ids) => ids.forEach(i => positions.push(...pts[i]));
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n;
      tri(a, a + n, b);
      tri(b, a + n, b + n);
    }
  }
  for (let i = 1; i < n - 1; i++) {
    tri(0, i, i + 1);
    const o = (rings.length - 1) * n;
    tri(o, o + i + 1, o + i);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Procedural marks confined to the separate terrain system's obstacle footprints. */
export function createTrailLandmarks(features, height = () => 0) {
  const group = new T.Group();
  group.name = 'Marcos nas trilhas';
  const cursor = new T.Object3D();
  const batches = new Map();
  const geometry = {
    wood: () => new T.CylinderGeometry(.82, 1, 1, 11),
    end: () => new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2),
    cube: () => new T.BoxGeometry(1, 1, 1),
    stone0: () => angularStone('thin shale'),
    stone1: () => angularStone('basalt'),
    stone2: () => angularStone('granite'),
  };
  const write = (shape, tint) => {
    if (!batches.has(shape)) batches.set(shape, []);
    cursor.updateMatrix();
    batches.get(shape).push([cursor.matrix.clone(), tint]);
  };
  const piece = (shape, tint, x, y, z, sx, sy, sz, yaw = 0, tilt = 0, lean = 0) => {
    cursor.position.set(x, y, z);
    cursor.rotation.set(tilt, yaw, lean, 'YXZ');
    cursor.scale.set(sx, sy, sz);
    write(shape, tint);
  };
  const vector = new T.Vector3();
  const segment = (shape, tint, a, b, radius, depth = radius) => {
    cursor.position.addVectors(a, b).multiplyScalar(.5);
    vector.subVectors(b, a);
    const len = vector.length();
    if (len < .0001) return;
    cursor.quaternion.setFromUnitVectors(Y, vector.multiplyScalar(1 / len));
    cursor.scale.set(radius, len, depth);
    write(shape, tint);
  };
  const disc = (tint, point, normal, radius, depth = radius) => {
    cursor.position.copy(point);
    cursor.quaternion.setFromUnitVectors(Y, normal);
    cursor.scale.set(radius, 1, depth);
    write('end', tint);
  };

  for (const { id, kind, x, z, rx, rz, angle = 0 } of features) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !(rx > 0 && rz > 0)) continue;
    const rand = prng(id ?? kind + x + z);
    const pick = pal => pal[Math.floor(rand() * pal.length)];
    const c = Math.cos(angle), s = Math.sin(angle);
    const local = (u, v, offset = 0) => {
      const wx = x + c * u - s * v, wz = z + s * u + c * v;
      return new T.Vector3(wx, height(wx, wz) + offset, wz);
    };
    const scatter = (shape, tint, u, v, heightOffset, sx, sy, sz, yaw, pitch = 0, lean = 0) => {
      const at = local(u, v, heightOffset);
      piece(shape, tint, at.x, at.y, at.z, sx, sy, sz, yaw - angle, pitch, lean);
    };

    if (kind === 'log') {
      // Both ends settle onto the hillside. Furrows and bark facets follow the
      // same axis, even when a fallen trunk crosses a sloped forest floor.
      const radius = Math.min(.50, rz * .70, rx * .19);
      const length = rx * 1.84;
      const start = local(-length / 2, 0, radius * .93);
      const finish = local(length / 2, .10 * rz, radius * .86);
      segment('wood', palettes.bark[0], start, finish, radius, radius * .92);
      const axis = new T.Vector3().subVectors(finish, start).normalize();
      const axisN = new T.Vector3(-axis.x, -axis.y, -axis.z);
      const across = new T.Vector3(-s, 0, c);
      const up = new T.Vector3().crossVectors(across, axis).normalize();
      for (const [p, n, k] of [[start, axisN, .99], [finish, axis, .82]]) {
        for (const [i, tint] of [palettes.sap[1], palettes.sap[0], palettes.sap[2], palettes.sap[0], palettes.bark[1]].entries()) {
          const cut = p.clone().addScaledVector(n, .004 + .003 * i);
          cut.addScaledVector(up, .003 * i).addScaledVector(across, .007 * i);
          disc(tint, cut, n, radius * k * (1 - i * .185), radius * .92 * k * (1 - i * .185));
        }
      }
      for (let j = 0; j < 17; j++) {
        const q = j / 17 * 2 * Math.PI;
        const low = .022 + rand() * .11, high = .82 + rand() * .16;
        const a = start.clone().lerp(finish, low), b = start.clone().lerp(finish, high);
        a.addScaledVector(up, Math.cos(q) * radius * .95).addScaledVector(across, Math.sin(q) * radius * .88);
        b.addScaledVector(up, Math.cos(q) * radius * .80).addScaledVector(across, Math.sin(q) * radius * .75);
        segment('wood', pick(palettes.bark), a, b, radius * (.045 + rand() * .045));
      }
      for (const [u, side] of [[.21, -1], [.59, 1], [.74, -1]]) {
        const branchRadius = radius * (.27 + rand() * .19);
        const origin = start.clone().lerp(finish, u);
        origin.addScaledVector(across, side * radius * .46).addScaledVector(up, radius * .32);
        const outer = origin.clone().addScaledVector(across, side * radius * .72)
          .addScaledVector(up, radius * (.61 + rand() * .6)).addScaledVector(axis, radius * .60);
        segment('wood', pick(palettes.bark), origin, outer, branchRadius);
        const n = outer.clone().sub(origin).normalize();
        disc(palettes.sap[0], outer.clone().addScaledVector(n, .008), n, branchRadius * .80);
      }
      for (let i = 0; i < 16; i++) {
        const pos = start.clone().lerp(finish, .09 + rand() * .78);
        pos.addScaledVector(across, (rand() - .5) * radius * 1.1)
          .addScaledVector(up, radius * (.78 + rand() * .13));
        piece('stone0', pick(palettes.moss), pos.x, pos.y, pos.z,
          radius * (.24 + rand() * .65), radius * .21, radius * (.16 + rand() * .33), -angle + rand() * .6);
      }
    }

    if (kind === 'rubble') {
      // Collapsed dressed stone in front of the aqueduct; aligned blocks at
      // the base give way to fracture, sag, and lichen higher up.
      const tiers = [[0, -.21, .32, .22, .38], [-.38, .11, .35, .24, .35], [.39, .08, .36, .29, .40]];
      const k = Math.min(rx, rz), h = Math.min(.85, k * .65);
      for (const [j, [u, v, w, d, hi]] of tiers.entries()) {
        const sx = w * rx * 1.27, sz = d * rz * 1.58, baseHeight = (hi + .30) * h;
        const baseY = baseHeight * .22; // Seat tilted blocks even on the terrace slope.
        scatter('cube', pick(palettes.old), u * rx, v * rz, baseY,
          sx, baseHeight, sz, (rand() - .5) * .41, (rand() - .5) * .19, (rand() - .5) * .22);
        if (j < 2) scatter('cube', pick(palettes.stone), u * rx, (v + .018) * rz,
          baseY + baseHeight * .39 + .135 * h, sx * .64, .41 * h, sz * .68, (rand() - .5) * .5, .18, .18);
      }
      for (let i = 0; i < 22; i++) {
        const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * .74;
        const sx = rx * (.065 + rand() * .10), sz = rz * (.065 + rand() * .11);
        const h = k * (.10 + rand() * .20);
        scatter(i % 3 === 0 ? 'cube' : 'stone1', pick(i % 7 === 0 ? palettes.lichen : palettes.stone),
          Math.cos(a) * rx * d, Math.sin(a) * rz * d, h * .37, sx, h, sz, a);
      }
    }

    if (kind === 'rock') {
      // Dark eroded seam at the canyon rim; offset tiers and angular
      // silhouettes cluster about the same collision footprint.
      const k = Math.min(rx, rz);
      const maxHeight = Math.min(2.6, .8 + k * 1.15);
      for (const [i, [u, v, inX, inZ, inY]] of [
        [-.24, -.18, .40, .37, 1], [.28, .08, .39, .35, .68],
        [-.26, .29, .36, .42, .43], [.10, -.38, .36, .18, .22], [.53, .23, .21, .21, .27],
      ].entries()) {
        const h = maxHeight * inY;
        scatter('stone' + i % 3, pick(palettes.iron), u * rx, v * rz, h * .46,
          rx * inX, h, rz * inZ, (rand() - .5) * .42, (rand() - .5) * .19, (rand() - .5) * .28);
        if (i < 3) scatter('stone2', pick(palettes.lichen), (u - .035) * rx, v * rz, h * .93,
          rx * inX * .40, h * .078, rz * inZ * .44, -.23);
      }
    }
  }

  for (const [shape, instances] of batches) {
    const material = new T.MeshStandardMaterial({
      color: '#ffffff', roughness: shape === 'end' ? .89 : 1, flatShading: true,
    });
    const batch = new T.InstancedMesh(geometry[shape](), material, instances.length);
    batch.name = 'Trilhas · ' + shape;
    instances.forEach(([matrix, tint], i) => {
      batch.setMatrixAt(i, matrix);
      batch.setColorAt(i, color.setHex(tint));
    });
    batch.instanceMatrix.needsUpdate = true;
    batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
    batch.castShadow = shape !== 'end';
    batch.receiveShadow = true;
    batch.userData.ownGeometry = batch.userData.ownMaterial = true;
    group.add(batch);
  }
  return group;
}
