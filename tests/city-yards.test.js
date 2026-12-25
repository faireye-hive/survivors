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
test('six complete enclosures surround actual house footprints with open aligned gateways',()=>{
 assert.equal(CITY_YARDS.length,6);assert.equal(new Set(CITY_YARDS.map(y=>y.lot)).size,6);
 assert.deepEqual(new Set(CITY_YARDS.map(y=>y.style)),new Set(['picket','rail','stone']));
 for(const y of CITY_YARDS){
  const l=CITY_LOTS.find(l=>l.id===y.lot);assert.ok(l);
  assert.ok(y.left<l.left&&y.right>l.right&&y.low<l.top&&y.high>l.bottom,y.lot+' surrounds the complete footprint');
  assert.equal(y.gates.find(g=>g.role==='main').x,l.doorX);
  for(const f of y.fences){
   const x=(f.ax+f.bx)/2,z=(f.az+f.bz)/2;
   assert.ok(cityYardBlocked(x,z,.28));
   assert.equal(cityWalkHeight(close(x,z),x,z),null,'actual city fence collider');
   assert.ok(cityYardBlocked(f.ax,f.az,.35));assert.ok(cityYardReserve(f.bx,f.bz,.03));
  }
  // A complete continuous rear wall and both side walls are collision checked.
  for(let x=y.left;x<y.right;x+=.2)assert.equal(cityYardBlocked(x,y.back),true,y.lot);
  for(let z=y.low;z<y.high;z+=.2)for(const x of [y.left,y.right])assert.equal(cityYardBlocked(x,z),true,y.lot);
  for(let x=y.left;x<y.right;x+=.15){
   const g=y.gates.find(g=>Math.abs(g.x-x)<g.width/2-y.half-.28);
   assert.equal(cityYardBlocked(x,y.front),!g,y.lot+' continuous frontage '+x);
  }
  for(const g of y.gates){
   assert.ok(g.clearWidth>1.4);
   const a=close(g.entrance.x,g.entrance.z);
   traverse(a,g.x,y.front);traverse(a,g.inside.x,g.inside.z);
   // A garden has a dedicated gate, traversable alongside, not through a house.
   if(g.role==='garden'){
    traverse(a,y.path[0].x,a.y/50);traverse(a,y.path.at(-1).x,y.path.at(-1).z);
    traverse(a,y.path[0].x,g.inside.z);traverse(a,g.inside.x,g.inside.z);
   }
   traverse(a,g.x,y.front);traverse(a,g.entrance.x,g.entrance.z);
  }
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
   assert.ok(h>=-.18&&h<1.20,[m.name,x,z,h]);
  }
 }
 assert.ok(triangles<88000,triangles);yards.update(900,900);assert.ok(root.children.every(m=>!m.visible));
 yards.update(13,28);assert.ok(root.children.some(m=>m.visible));yards.dispose();assert.equal(root.children.length,0);
});
