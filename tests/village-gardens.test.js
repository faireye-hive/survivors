import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {VILLAGE_GARDENS,GARDEN_RISE,STREET_CURB_HEIGHT,villageGardenRise,gardenRamp,onGardenCurb,gardenDistance} from '../src/world/VillageGardens.js';
import {baseVillageElevation,villageElevation} from '../src/world/VillageElevation.js';
import {createVillageGardens} from '../src/render/three/assets/VillageGardens.js';
import {villagePathCoverage,villageStreetDistance} from '../src/render/three/VillageScenery.js';
import {grassReserved} from '../src/render/three/Grass.js';
import {VILLAGE_PLOTS} from '../src/world/Village.js';

test('ruas, portões, canteiros de cultivo e escotilha mantêm as cotas originais',()=>{
  for(const [x,z] of [[0,0],[1.5,7],[11,0],[17.7,0],[7.8,-2.25],[5.55,2.35],[4.45,5.15],[-2.02,1.38],
    ...Object.values(VILLAGE_PLOTS).map(p=>[p.x/50,p.y/50])]){
    assert.equal(villageElevation(x,z),baseVillageElevation(x,z),[x,z]);
  }
  assert.equal(VILLAGE_GARDENS.length,5);
  for(const [x,z] of [[-6.30,-5.12],[2.37,-5.13]])
    assert.equal(VILLAGE_GARDENS.filter(g=>gardenDistance(g,x,z)<0).length,1);
  for(const g of VILLAGE_GARDENS){
    const x=(g.x0+g.x1)*.5,z=(g.z0+g.z1)*.5;
    assert.ok(villagePathCoverage(x,z)<.03);
    const heights=[.24,.76].flatMap(a=>[.24,.76].map(b=>{
      const u=g.x0+a*(g.x1-g.x0),v=g.z0+b*(g.z1-g.z0);
      return villageElevation(u,v)-baseVillageElevation(u,v);
    }));
    assert.ok(Math.abs(Math.max(...heights)-GARDEN_RISE)<.002,[g.id,heights]);
    assert.ok(onGardenCurb(g.x1,z)&&grassReserved(g.x1,z));
  }
});

test('rebaixo no meio-fio conecta a rua ao jardim sem degrau grande',()=>{
  for(const g of VILLAGE_GARDENS){
    const coordinate=i=>g.edge==='west'?[g.x0+i,g.entry]:
      [g.entry,g.edge==='north'?g.z0+i:g.z1-i];
    const [x,z]=coordinate(0);
    assert.equal(gardenRamp(g,x,z),0);
    assert.equal(villageGardenRise(x,z),0);
    let prev=0;
    for(let i=0;i<=1;i+=.025){
      const v=villageGardenRise(...coordinate(i));
      assert.ok(v>=prev-.0001&&v-prev<.022,[g.id,i,v,prev]);prev=v;
    }
    assert.ok(prev>GARDEN_RISE-.001);
  }
});

test('a relva elevada tem altura física no ponto em que o jogador pisa',()=>{
  const scene=createVillageGardens(),ray=new Raycaster(),down=new Vector3(0,-1,0);
  scene.updateMatrixWorld(true);
  assert.equal(scene.children.length,3);
  for(const m of scene.children){
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(m.geometry.attributes.position.count/3<10300);
    assert.ok(m.userData.ownGeometry&&m.userData.ownMaterial);
  }
  for(const g of VILLAGE_GARDENS){
    const x=(g.x0+g.x1)*.5,z=(g.z0+g.z1)*.5;
    ray.set(new Vector3(x,3,z),down);
    const hit=ray.intersectObject(scene,true)[0];
    assert.ok(hit&&Math.abs(hit.point.y-villageElevation(x,z))<.012,[g.id,hit?.point.y]);
  }
  const guide=scene.children[2],v=guide.geometry.attributes.position;
  assert.ok(v.count>500);
  for(let i=0;i<v.count;i+=7){
    const x=v.getX(i),z=v.getZ(i);
    assert.ok(Math.abs(villageStreetDistance(x,z)-.28)<.19,[x,z]);
    assert.ok(v.getY(i)-baseVillageElevation(x,z)<=STREET_CURB_HEIGHT+.002);
    assert.ok(x<10.64&&z<6.57);
  }
  scene.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});
});
