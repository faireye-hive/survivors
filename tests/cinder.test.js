import test from 'node:test';
import assert from 'node:assert/strict';
import {CINDER_LAND,CINDER_BUILDINGS,CINDER_START,CINDER_POINTS,CINDER_FALL_SECONDS,cinderFallHeight,cinderHeight,cinderPointNear,moveInCinder} from '../src/world/Cinder.js';
import {METEOR,meteorTerrain,crossesMeteor,rememberMeteor,knowsMeteor} from '../src/world/Meteor.js';
import {surfaceElevation} from '../src/world/Volcano.js';
import {createMeteorCrater} from '../src/render/three/assets/MeteorCrater.js';
import {createCinderWorld} from '../src/render/three/assets/CinderWorld.js';

const w=(x,z)=>({x:x*50,y:z*50});
test('cratera abaixo do terreno tem rampa sul e cruzar o núcleo dispara a queda',()=>{
  assert.equal(surfaceElevation(METEOR.x,METEOR.z),-METEOR.depth);
  assert.equal(meteorTerrain(METEOR.x,METEOR.z+METEOR.outer+.15),0);
  let last=-METEOR.depth;
  for(let i=2;i<=8;i+=.08){
    const h=meteorTerrain(METEOR.x,METEOR.z+i);
    assert.ok(h>=last-.027,[i,h,last]);last=h;
  }
  assert.equal(crossesMeteor(w(18,-31),w(18,-38)),true);
  assert.equal(crossesMeteor(w(20,-31),w(20,-38)),false);
  const map=new Map,storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  assert.equal(knowsMeteor(storage),false);rememberMeteor(storage);assert.equal(knowsMeteor(storage),true);
  assert.ok(cinderFallHeight(CINDER_FALL_SECONDS)>20);
  assert.equal(cinderFallHeight(0),0);
});
test('avenida e três passarelas ligam todas as ilhas sem andar na lava',()=>{
  assert.equal(CINDER_LAND.length,9);assert.equal(CINDER_BUILDINGS.length,14);
  const follow=points=>{
    let p=w(...points[0]);
    for(const [x,z] of points.slice(1)){
      const q=w(x,z),n=moveInCinder(p,q.x-p.x,q.y-p.y);
      assert.ok(!n.lava&&Math.hypot(q.x-n.x,q.y-n.y)<.02,[x,z,n]);
      p=n;
    }
    return p;
  };
  const start=[CINDER_START.x,CINDER_START.z];
  const dock=follow([start,[0,7.8],[-50.8,7.8]]);
  const garden=follow([start,[0,-11.85],[49.4,-11.85]]);
  assert.equal(cinderPointNear(dock).id,'dock');assert.equal(cinderPointNear(garden).id,'garden');
  assert.equal(cinderPointNear(follow([start,[0,-56.6]])).id,'archive');
  assert.equal(cinderPointNear(follow([start,[6.8,62.2]])).id,'lift');
  assert.ok(cinderHeight(0,62)>4&&cinderHeight(0,25)===0);
});
test('um edifício bloqueia a caminhada e sair da ilha toca a lava',()=>{
  const p=w(0,17.5),wall=moveInCinder(p,10*50,0);
  assert.ok(!wall.lava&&wall.x/50<7);
  assert.ok(moveInCinder(w(0,63),0,13*50).lava);
  for(const s of CINDER_POINTS)assert.ok(cinderHeight(s.x,s.z)!==null);
});
test('geometria é finita e a animação de lava respeita movimento reduzido',()=>{
  const crater=createMeteorCrater(),world=createCinderWorld();
  crater.userData.update(10,true);world.userData.update(10,false);
  let clock;
  for(const root of [crater,world]){
    let count=0;
    root.traverse(o=>{
      if(o.geometry){
        count++;
        assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);
      }
      if(o.material?.uniforms?.clock&&o.name==='Mar de magma')clock=o.material.uniforms.clock;
    });
    assert.ok(count>2&&count<34);
  }
  assert.equal(clock.value,10);world.userData.update(10,true);assert.equal(clock.value,0);
});
