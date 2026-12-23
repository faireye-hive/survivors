import { Color } from 'three';
import catalogue from './catalogue.js';

const colors = catalogue.colors.map(hex => new Color(hex));
const bytes = base64 => {
  const text = atob(base64), array = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) array[i] = text.charCodeAt(i);
  return new DataView(array.buffer);
};

// Positions are signed little-endian millimetres in Three coordinates. Faces
// carry palette indices, so no textures, material splits or new draw calls.
export function appendMarketProp([positions, normals, colours], name, x, y, z) {
  if (!['Poco', 'Hortalicas', 'Herbolaria'].includes(name)) throw new Error('Unknown market prop: ' + name);
  const asset = catalogue[name], vertices = bytes(asset.p), faces = bytes(asset.f);
  const xyz = new Float32Array(vertices.byteLength / 2);
  for (let i = 0; i < xyz.length; i++) xyz[i] = vertices.getInt16(2 * i, true) / 1000;
  for (let i = 0; i < faces.byteLength; i += 7) {
    const a = 3 * faces.getUint16(i, true), b = 3 * faces.getUint16(i + 2, true), c = 3 * faces.getUint16(i + 4, true);
    const ux = xyz[b] - xyz[a], uy = xyz[b+1] - xyz[a+1], uz = xyz[b+2] - xyz[a+2];
    const vx = xyz[c] - xyz[a], vy = xyz[c+1] - xyz[a+1], vz = xyz[c+2] - xyz[a+2];
    const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) continue;
    const col = colors[faces.getUint8(i + 6)];
    for (let j = 0; j < 3; j++) {
      const k = j === 0 ? a : j === 1 ? b : c;
      positions.push(xyz[k] + x, xyz[k+1] + y, xyz[k+2] + z);
      normals.push(nx / len, ny / len, nz / len);
      colours.push(col.r, col.g, col.b);
    }
  }
}
