import test from 'node:test';
import assert from 'node:assert/strict';
import {EXPEDITIONS,initialState,inspectPlanet,describeSignal,readExpeditions,saveExpedition,planetHeight,planetSiteNear,planetSolid,riftPhase,advanceRift} from '../src/world/PlanetExpeditions.js';
import {moveOnPlanet,planetStart,nearPlanetReturn} from '../src/world/Celestial.js';
import {createPlanetScenery} from '../src/render/three/assets/CelestialPlanets.js';

const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}};
const solutions={selene:['b','a'],nimbo:['a','b','c'],ambar:['c','b','a']};
for(const [id,sequence] of Object.entries(solutions)){
  test(id+': solve, discover optional secret, claim relic once, save and revisit',()=>{
    const st=initialState(id),storage=memory(),pre=st.signal;
    assert.equal(inspectPlanet(id,'altar',st).changed,false);
    if(id==='nimbo'){assert.equal(inspectPlanet(id,'b',st).changed,false);assert.equal(st.signal,pre);}
    if(id==='ambar'){inspectPlanet(id,'a',st);assert.notEqual(st.signal,pre);inspectPlanet(id,'a',st);assert.equal(st.signal,pre);}
    assert.equal(inspectPlanet(id,'secret',st).changed,true);assert.equal(inspectPlanet(id,'secret',st).changed,false);
    sequence.forEach(key=>inspectPlanet(id,key,st));assert.equal(inspectPlanet(id,'altar',st).changed,true);
    assert.equal(st.relic,true);assert.equal(inspectPlanet(id,'altar',st).changed,false);
    saveExpedition(id,st,storage);assert.deepEqual(readExpeditions(storage)[id],st);
    assert.ok(describeSignal(id,st).includes(EXPEDITIONS[id].item));
  });
  test(id+': a safe route reaches every site and returns without stepping into a hazard',()=>{
    const d=EXPEDITIONS[id],seen=new Set(['0:8']),queue=[[0,8]];
    const blocked=(x,z)=>Math.abs(x)>23||Math.abs(z)>23||planetSolid(id,x,z)||d.rifts.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+.75);
    for(let i=0;i<queue.length;i++){
      const [x,z]=queue[i];
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=x+dx,nz=z+dz,key=nx+':'+nz;
        if(!seen.has(key)&&!blocked(nx,nz)){seen.add(key);queue.push([nx,nz]);}
      }
    }
    for(const q of d.sites){
      assert.ok(queue.some(([x,z])=>planetSiteNear(id,x,z)===q),q.name);
      assert.ok(planetSolid(id,q.x,q.z));assert.ok(!planetSolid(id,q.x+1.5,q.z));
    }
    const a=planetStart();moveOnPlanet(a,.05,{x:1,y:0},id);
    assert.ok(nearPlanetReturn(a));assert.equal(a.h,planetHeight(id,a.x/50,a.y/50));
  });
  test(id+': non-flashing warnings precede impact; relic makes a return safe',()=>{
    const d=EXPEDITIONS[id],q=d.rifts[0],s=initialState(id);
    const t=d.duration-q.offset;
    assert.equal(riftPhase(d,q,t-.5),'warning');assert.equal(riftPhase(d,q,t+.1),'active');
    const room={time:t-.5};assert.equal(advanceRift(id,s,room,q.x,q.z,.05),'warning');
    let hits=0;for(let n=0;n<26;n++){room.time=t+n/24;hits+=Number(advanceRift(id,s,room,q.x,q.z,1/24)==='impact');}
    assert.equal(hits,1);
    s.relic=true;assert.equal(advanceRift(id,s,room,q.x,q.z,.05),null);
  });
  test(id+': shared relief matches real render geometry and visuals are batched',()=>{
    const {room}=createPlanetScenery(id);
    const floor=room.getObjectByName('Walkable 48m level platform').geometry.attributes.position;
    for(let i=0;i<floor.count;i+=43)assert.ok(Math.abs(floor.getY(i)-planetHeight(id,floor.getX(i),floor.getZ(i)))<1e-6);
    const batches=room.children.filter(o=>o.name.startsWith('Expedição '));
    assert.ok(batches.length>0&&batches.length<=27);assert.ok(batches.every(o=>o.isInstancedMesh));
    room.userData.update(4,true,{expedition:initialState(id)});
  });
}
test('invalid/older storage falls back per planet; future schemas are not overwritten',()=>{
  const s=memory(),key='cronicas_eter_expedicoes_v1';s.setItem(key,'{invalid');
  assert.deepEqual(readExpeditions(s).ambar,initialState('ambar'));
  const next=initialState('selene');next.secret=true;saveExpedition('selene',next,s);assert.equal(readExpeditions(s).selene.secret,true);
  s.setItem(key,JSON.stringify({version:1,ambar:{signal:300},nimbo:null}));
  assert.deepEqual(readExpeditions(s).ambar,initialState('ambar'));
  s.setItem(key,JSON.stringify({version:4,stuff:true}));saveExpedition('selene',initialState('selene'),s);
  assert.equal(JSON.parse(s.getItem(key)).version,4);
});

test('three increasing danger tiers without adding an enemy spawn loop',()=>{
  const d=[EXPEDITIONS.selene,EXPEDITIONS.nimbo,EXPEDITIONS.ambar];
  for(let i=1;i<d.length;i++){
    assert.ok(d[i].damage>d[i-1].damage);
    assert.ok(d[i].rifts.length>d[i-1].rifts.length);
    assert.ok(d[i].active/d[i].duration>d[i-1].active/d[i-1].duration);
  }
});
