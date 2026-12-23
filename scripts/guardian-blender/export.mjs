// Offline bridge for the artist. Exports the actual articulated rest mesh,
// not a reconstruction from the concept sheet. The game has no Blender dependency.
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {humanoid} from '../../src/render/three/Models.js';
const output = resolve(process.argv[2] || 'guardian-model.json');
const root = humanoid('guardian');
function meshData(mesh) {
  const geo = mesh.geometry, a = geo.attributes, mat = mesh.material;
  if (Array.isArray(mat)) throw new Error('Multi-material mesh is not supported by this bridge.');
  return {
    positions: Array.from(a.position.array),
    normals: a.normal ? Array.from(a.normal.array) : null,
    colors: a.color ? Array.from(a.color.array) : null,
    uvs: a.uv ? Array.from(a.uv.array) : null,
    indices: geo.index ? Array.from(geo.index.array) : null,
    material: {
      color: mat.color.toArray(), vertexColors: mat.vertexColors,
      flatShading: mat.flatShading, roughness: mat.roughness, metalness: mat.metalness,
      emissive: mat.emissive.toArray(), emissiveIntensity: mat.emissiveIntensity
    }
  };
}
function nodeData(node) {
  return {
    name: node.name || (node.isMesh ? 'Surface' : 'Group'),
    position: node.position.toArray(), quaternion: node.quaternion.toArray(),
    scale: node.scale.toArray(), visible: node.visible,
    ...(node.isMesh ? {mesh: meshData(node)} : {}),
    children: node.children.map(nodeData)
  };
}
mkdirSync(dirname(output), {recursive:true});
writeFileSync(output, JSON.stringify({schema:1, source: root.userData.edition, root: nodeData(root)}));
console.log(output);
