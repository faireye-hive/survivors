import test from 'node:test';
import assert from 'node:assert/strict';
import {CELESTIAL_LAYOUT,CELESTIAL_SPEED,celestialStart,celestialSurface,nearCelestialExit,stepCelestial} from '../src/world/Celestial.js';

const stop={x:0,y:0},north={x:0,y:-1};
const dt=1/60;
const advance=(a,seconds,v)=>{
  for(let t=0;t<seconds-1e-7;t+=dt)assert.equal(stepCelestial(a,Math.min(dt,seconds-t),v),false);
};
test('the entire route can be traversed at normal speed by jumping from each edge',()=>{
  const a=celestialStart();
  for(let i=1;i<CELESTIAL_LAYOUT.length;i++){
    const from=CELESTIAL_LAYOUT[i-1],to=CELESTIAL_LAYOUT[i];
    const dx=to.x-a.x/50,dz=to.z-a.y/50,len=Math.hypot(dx,dz),v={x:dx/len,y:dz/len};
    const toEdge=(a.y/50-(from.z-from.depth/2))/(-v.y);
    advance(a,(toEdge-.35)/CELESTIAL_SPEED,v);
    assert.equal(a.grounded,true,from.id);
    stepCelestial(a,dt,v,true);
    advance(a,.71,v);
    advance(a,.15,stop);
    assert.equal(a.grounded,true,to.id);
    assert.equal(celestialSurface(a.x/50,a.y/50)?.id,to.id);
  }
  advance(a,(CELESTIAL_LAYOUT.at(-1).z-a.y/50)/-CELESTIAL_SPEED,north);
  assert.equal(nearCelestialExit(a),true);
});
test('walking into the void or missing the next rock ends the attempt',()=>{
  const a=celestialStart();
  advance(a,2.8,north);
  let fell=false;
  for(let i=0;i<100&&!fell;i++)fell=stepCelestial(a,dt,north);
  assert.equal(fell,true);
  const b=celestialStart();
  advance(b,2.8,north);
  stepCelestial(b,dt,stop,true);
  advance(b,.5,stop);
  assert.equal(b.grounded,false);
  const vy=b.vertical;
  stepCelestial(b,dt,stop,true);
  assert.ok(b.vertical<vy,'airborne jump cannot reset falling speed');
});
test('temple side walls stop the player and the front arch is open',()=>{
  const a=celestialStart();
  advance(a,2.5,{x:1,y:0});
  assert.ok(a.x/50<14);
  const b=celestialStart();
  advance(b,2.7,north);
  assert.ok(b.y/50< -15);
  assert.equal(b.grounded,true);
});
