import test from 'node:test';
import assert from 'node:assert/strict';
import {MIRANTE_PATH,villageElevation} from '../src/world/VillageElevation.js';
import {VILLAGE_PLOTS} from '../src/world/Village.js';
const sample=a=>villageElevation(a.x/50,a.y/50);
test('praça, campos, Prado e Mirante têm cotas distintas e estáveis',()=>{
  assert.equal(villageElevation(0,0),0);
  for(const id of ['plot-1','plot-2','plot-3','plot-4'])assert.equal(sample(VILLAGE_PLOTS[id]),.42);
  assert.equal(sample(VILLAGE_PLOTS['plot-5']),.22);
  assert.ok(Math.abs(sample(VILLAGE_PLOTS['plot-6'])-2.1)<.02);
  for(const x of [7-1.85,7+1.85])for(const z of [-9.36-1.05,-9.36+1.05])assert.equal(villageElevation(x,z),2.10);
  assert.equal(villageElevation(36,0),0);
  assert.equal(villageElevation(0,-40),0);
});
test('subida do Mirante tem conexão contínua, sem saltos entre as cenas',()=>{
  const levels=MIRANTE_PATH.map(([x,z])=>villageElevation(x,z));
  assert.ok(levels.every((h,i)=>i===0||h+1e-6>=levels[i-1]));
  assert.ok(levels.at(-1)>=2.07);
  for(let i=1;i<MIRANTE_PATH.length;i++){
    const a=MIRANTE_PATH[i-1],b=MIRANTE_PATH[i];
    let last=villageElevation(a[0],a[1]);
    for(let k=1;k<=36;k++){
      const h=villageElevation(a[0]+(b[0]-a[0])*k/36,a[1]+(b[1]-a[1])*k/36);
      assert.ok(Math.abs(h-last)<.16,`degrau abrupto no ponto ${i}.${k}: ${last} → ${h}`);
      last=h;
    }
  }
});
