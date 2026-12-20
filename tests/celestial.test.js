import {NIMBO_PADS,AMBAR_PADS} from '../src/world/CelestialRoutes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {CELESTIAL_LAYOUT,CELESTIAL_SPEED,celestialStart,celestialSurface,celestialGateNear,nearVolcanoReturn,nearPlanetReturn,planetStart,moveOnPlanet,stepCelestial} from '../src/world/Celestial.js';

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
  assert.equal(celestialGateNear(a),'selene');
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
test('temple side walls stop the player away from the side openings',()=>{
  const a={...celestialStart(),y:250};
  advance(a,2.5,{x:1,y:0});
  assert.ok(a.x/50<14);
  const b=celestialStart();
  advance(b,2.7,north);
  assert.ok(b.y/50< -15);
  assert.equal(b.grounded,true);
});


for(const [id,route] of [['nimbo',NIMBO_PADS],['ambar',AMBAR_PADS]]){
  test(id+' has a complete, jumpable side route with a unique terminal gate',()=>{
    const a=celestialStart();
    for(let i=0;i<route.length;i++){
      const origin=route[i-1]??CELESTIAL_LAYOUT[0],dest=route[i];
      const dx=dest.x-a.x/50,dz=dest.z-a.y/50,len=Math.hypot(dx,dz),v={x:dx/len,y:dz/len};
      const xEdge=origin.x+Math.sign(v.x)*origin.width/2;
      const zEdge=origin.z+Math.sign(v.y)*origin.depth/2;
      const edge=Math.min(v.x?(xEdge-a.x/50)/v.x:Infinity,v.y?(zEdge-a.y/50)/v.y:Infinity);
      advance(a,(edge-.23)/CELESTIAL_SPEED,v);
      assert.equal(a.grounded,true,origin.id);
      stepCelestial(a,dt,v,true);
      advance(a,.715,v);
      advance(a,.15,stop);
      assert.equal(a.grounded,true,dest.id);
      assert.equal(celestialSurface(a.x/50,a.y/50)?.id,dest.id);
      if(i<route.length-1)assert.equal(celestialGateNear(a),undefined);
      // Move to its centre before deciding the direction of the next jump.
      const rx=dest.x-a.x/50,rz=dest.z-a.y/50,d=Math.hypot(rx,rz);
      if(d>1e-4)advance(a,d/CELESTIAL_SPEED,{x:rx/d,y:rz/d});
    }
    assert.equal(celestialGateNear(a),id);
    assert.equal(nearVolcanoReturn(a),false);
  });
}
test('world return activates only at its platform and arrival cannot walk off the map',()=>{
  const a=planetStart();
  assert.equal(nearPlanetReturn(a),true);
  moveOnPlanet(a,10,{x:1,y:0});
  assert.equal(nearPlanetReturn(a),false);
  assert.ok(a.x/50<24);
  assert.equal(nearVolcanoReturn({...celestialStart(),y:500}),true);
});
