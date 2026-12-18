// Generated static fallback for Pages' "Deploy from a branch" mode.
// The normal Vite build still bundles the npm dependency, without these files.
import { createRequire } from 'node:module';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const fromVite = createRequire(require.resolve('vite/package.json'));
const { build, transform } = fromVite('esbuild');
const packagePath = path.resolve(path.dirname(require.resolve('three')), '../package.json');
const { version } = JSON.parse(await readFile(packagePath, 'utf8'));
const three = path.dirname(packagePath);
const output = path.join(root, 'vendor/three');
const addons = {
  BufferGeometryUtils: 'utils/BufferGeometryUtils.js',
  ConvexGeometry: 'geometries/ConvexGeometry.js',
  GLTFLoader: 'loaders/GLTFLoader.js',
  OrbitControls: 'controls/OrbitControls.js',
  RoomEnvironment: 'environments/RoomEnvironment.js',
  SkeletonUtils: 'utils/SkeletonUtils.js',
};
const inputs = Object.entries(addons).map(([out, file]) => ({
  in: path.join(three, 'examples/jsm', file), out,
}));

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['three.module.js', 'three.core.js']) {
  const source = await readFile(path.join(three, 'build', name), 'utf8');
  const { code } = await transform(source, { minify: true, format: 'esm', target: 'es2022', legalComments: 'none' });
  await writeFile(path.join(output, name), code);
}
await build({
  absWorkingDir: root, entryPoints: inputs, outdir: output, bundle: true, splitting: true,
  format: 'esm', minify: true, platform: 'browser', target: 'es2022',
  chunkNames: 'chunks/three-[hash]', legalComments: 'none', external: ['three'],
});
await cp(path.join(three, 'LICENSE'), path.join(output, 'LICENSE'));
const imports = { three: './vendor/three/three.module.js' };
for (const [name, file] of Object.entries(addons)) imports['three/addons/' + file] = './vendor/three/' + name + '.js';
await writeFile(path.join(output, 'version.json'), JSON.stringify({ version }, null, 2) + '\n');
const block = '<!-- static-three:start -->\n  <script type="importmap">\n' +
  JSON.stringify({ imports }, null, 2).split('\n').map(line => '    ' + line).join('\n') +
  '\n  </script>\n  <!-- static-three:end -->';
for (const name of ['index.html', 'character.html']) {
  const file = path.join(root, name);
  let html = await readFile(file, 'utf8');
  const marker = /<!-- static-three:start -->[\s\S]*?<!-- static-three:end -->/;
  html = marker.test(html) ? html.replace(marker, block) : html.replace('</head>', '  ' + block + '\n</head>');
  await writeFile(file, html);
}
console.log('Static Three.js', version, 'published locally in vendor/three.');
