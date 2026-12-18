import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

test('direct Pages publication resolves Three.js without Vite or an external CDN', async () => {
  const lock = JSON.parse(await read('package-lock.json'));
  const version = JSON.parse(await read('vendor/three/version.json'));
  assert.equal(version.version, lock.packages['node_modules/three'].version);
  await access(new URL('.nojekyll', root));
  for (const [entry, script] of [['index.html','./src/main.js'],['character.html','./src/render/three/WarriorStudio.js']]) {
    const html = await read(entry);
    const map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
    assert.ok(map, entry);
    const imports = JSON.parse(map[1]).imports;
    assert.ok(imports.three);
    for (const target of Object.values(imports)) {
      assert.match(target, /^\.\/vendor\/three\/[A-Za-z0-9./_-]+\.js$/);
      await access(new URL(target, root));
    }
    assert.ok(html.indexOf('type="importmap"') < html.indexOf(`src="${script}"`), entry);
    await access(new URL(script, root));
  }
});
