import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {CITY_YARDS,cityYardBlocked,cityYardReserve} from '../src/world/CityYards.js';
import {CITY_LOTS,CITY_STATIONS,CITY_CONTRACT_STOPS,CITY_ART,cityGround,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {buildCityYards} from '../src/render/three/CityYardScene.js';

const close=(x,z)=>({x:x*50,y:z*50,h:cityGround(x,z)+.055});
function traverse(actor,x,z) {
 const from={...actor},distance=Math.hypot(x-from.x/50,z-from.y/50),n=Math.max(1,Math.ceil(distance/.08));
 for(let i=1;i<=n;i++){
  const a=from.x/50+(x-from.x/50)*i/n,b=from.y/50+(z-from.y/50)*i/n;
  assert.equal(cityYardBlocked(a,b,.35),false,'walkable gate '+[a,b]);
  Object.assign(actor,moveInCity(actor,a*50-actor.x,b*50-actor.y));
  assert.ok(Math.hypot(actor.x-a*50,actor.y-b*50)<.01,'city route '+[a,b]);
 }
 return actor;
}
test('selected six actual lots have low enclosures and broad open gates, not closed courtyards',()=>{
 assert.equal(CITY_YARDS.length,6);assert.equal(new Set(CITY_YARDS.map(y=>y.lot)).size,6);
 assert.deepEqual(new Set(CITY_YARDS.map(y=>y.style)),new Set(['picket','rail','stone']));
 for(const y of CITY_YARDS){
  assert.ok(CITY_LOTS.some(l=>l.id===y.lot));assert.ok(Math.abs(y.left)>12&&Math.abs(y.right)>12);
  assert.ok(y.gates[0].clearWidth>1.4);
  for(const f of y.fences){
   const x=(f.ax+f.bx)/2,z=(f.az+f.bz)/2;
   assert.ok(cityYardBlocked(x,z,.28));
   assert.equal(cityWalkHeight(close(x,z),x,z),null,'actual city fence collider');
   assert.ok(cityYardBlocked(f.ax,f.az,.35));assert.ok(cityYardReserve(f.bx,f.bz,.03));
  }
  const a=close(y.entrance.x,y.entrance.z);
  traverse(a,y.x,y.front);traverse(a,y.inside.x,y.inside.z);
  traverse(a,y.path.at(-1).x,y.path.at(-1).z);
  // Exit through the same genuinely open, collision-tested gap.
  traverse(a,y.inside.x,y.inside.z);traverse(a,y.x,y.front);traverse(a,y.entrance.x,y.entrance.z);
 }
});
test('fences preserve streets, station/contract anchors and direct access to all existing house entries',()=>{
 for(const z of [0,-21.5,21.5])for(let x=-46;x<=46;x+=.3)for(const dz of [-2,0,2])assert.equal(cityYardBlocked(x,z+dz,.35),false,[x,z+dz]);
 for(const x of [-44,-28,0,28,44])for(let z=-38;z<=38;z+=.3)for(const dx of [-.76,0,.76])assert.equal(cityYardBlocked(x+dx,z,.35),false,[x+dx,z]);
 for(const p of [...Object.values(CITY_STATIONS),...Object.values(CITY_CONTRACT_STOPS)])assert.equal(cityYardBlocked(p.x,p.z,.35),false);
 for(const l of CITY_LOTS){
  const s=Math.sign(l.doorZ-l.z),road=Math.abs(l.z)>20?s*-21.5:0; // correct street is the nearby transverse axis
  const far=Math.abs(l.z)>20?Math.sign(l.z)*21.5:road;
  const a=close(l.doorX,far);traverse(a,l.doorX,l.doorZ);
 }
 for(const t of CITY_ART.instances.filter(o=>['abeto','betula','carvalho','macieira','rochas-musgosas'].includes(o.asset)))assert.equal(cityYardReserve(t.x,-t.y,.48),false,'existing natural instance overlaps garden '+t.name);
});
test('fence art stays grounded, low and batched; one owned static mesh per yard',()=>{
 const root=new Group(),yards=buildCityYards(root);
 assert.equal(yards.count,6);assert.equal(root.children.length,6);let triangles=0;
 for(const [i,m] of root.children.entries()){
  const y=CITY_YARDS[i],p=m.geometry.attributes.position;triangles+=p.count/3;assert.equal(p.count%3,0);
  assert.ok(m.geometry.attributes.color.count===p.count);
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j),h=p.getY(j)-cityGround(x,z);
   assert.ok(x>=y.left-.23&&x<=y.right+.23&&z>=y.low-.23&&z<=y.high+.23);
   assert.ok(h>=-.18&&h<1.10,[m.name,x,z,h]);
  }
 }
 assert.ok(triangles<25000,triangles);yards.update(900,900);assert.ok(root.children.every(m=>!m.visible));
 yards.update(13,28);assert.ok(root.children.some(m=>m.visible));yards.dispose();assert.equal(root.children.length,0);
});
