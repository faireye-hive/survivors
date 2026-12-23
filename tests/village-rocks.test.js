import test from 'node:test';
import assert from 'node:assert/strict';
import {villageElevation} from '../src/world/VillageElevation.js';
import {createVillageRocks,rockFootprintClear,villageRockSites} from '../src/render/three/VillageRocks.js';

test('rock clusters keep planted beds, ramp, walls and gates clear',()=>{
  const sites=villageRockSites();
  assert.deepEqual(sites,villageRockSites());
  assert.ok(sites.filter(s=>s.kind==='ledge').length>=7);
  assert.ok(sites.filter(s=>s.kind==='boulder').length>=8);
  assert.ok(sites.filter(s=>s.kind==='scree').length>=15);
  assert.ok(sites.every(rockFootprintClear));
  assert.equal(rockFootprintClear({x:11,z:0,sx:.25,sz:.3,angle:0}),false);
  assert.equal(rockFootprintClear({x:7,z:-9.36,sx:.24,sz:.2,angle:0}),false);
  assert.equal(rockFootprintClear({x:7.82,z:-2.28,sx:.28,sz:.29,angle:0}),false);
});
test('stone surfaces have finite geometry, numerous colors and contact the uneven terrain in three batches',()=>{
  const model=createVillageRocks();
  assert.deepEqual(model.children.map(m=>m.name),['Mirante · estratos','Bosque · pedras com musgo','Fragmentos de pedra']);
  const shades=new Set();
  let total=0,buried=0,exposed=0;
  for(const m of model.children){
    const {geometry:g}=m,p=g.attributes.position,c=g.attributes.color,n=g.attributes.normal;
    assert.ok(m.userData.ownGeometry&&m.userData.ownMaterial);
    assert.equal(p.count,c.count);
    assert.equal(p.count,n.count);
    total+=p.count/3;
    for(const attrs of [p,c,n])assert.ok(attrs.array.every(Number.isFinite));
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)-villageElevation(p.getX(i),p.getZ(i));
      if(y<-.06)buried++;
      if(y>.42)exposed++;
      shades.add([c.getX(i),c.getY(i),c.getZ(i)].map(v=>v.toFixed(2)).join(':'));
    }
    g.dispose();m.material.dispose();
  }
  assert.ok(total>2500&&total<5500);
  assert.ok(buried>25&&exposed>25);
  assert.ok(shades.size>45);
});
