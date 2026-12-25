import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {CITY_LOTS,CITY_UNIT,cityWalkHeight} from '../src/world/SantuarioCity.js';
import {GUILD_LOT} from '../src/world/Guild.js';
import {santuarioFacadePlacements,buildSantuarioFacadeDetails} from '../src/render/three/SantuarioFacadeDetails.js';

test('facade dressing intentionally follows authored walls and avoids guild and front door corridors',()=>{
 const d=santuarioFacadePlacements();
 assert.equal(d.length,61);assert.deepEqual(d,santuarioFacadePlacements());
 assert.equal(new Set(d.map(p=>p.lot)).size,15);assert.ok(!d.some(p=>p.lot===GUILD_LOT));
 assert.deepEqual(d.filter(p=>p.kind==='trade').map(p=>p.name).sort(),['clinic','kitchen','loom','school','wood']);
 for(const p of d){
  const lot=CITY_LOTS.find(l=>l.id===p.lot);assert.ok(lot);
  assert.ok(p.origin.every(Number.isFinite));
  if(p.kind==='trade'){assert.ok(Math.abs(p.local[0])>=1.44-1e-6&&p.local[1]>=2.3);}
  else assert.ok(Math.abs(p.local[0])>=4.14,'side fixture '+p.lot);
 }
});
test('all low facade vertices stay inside existing blocked navigation envelope, no new invisible barriers',()=>{
 const d=buildSantuarioFacadeDetails(new Group());
 for(const m of d.root.children.filter(m=>m.name.endsWith('near'))){
  const lot=CITY_LOTS.find(l=>m.name.startsWith(l.id)),p=m.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(y>lot.h+1.9)continue;
   assert.equal(cityWalkHeight({x:x*CITY_UNIT,y:z*CITY_UNIT,h:lot.h+.035},x,z),null,lot.id+' vertex '+i);
  }
 }
 d.dispose();
});
test('facade decorations are culled and batched, shared night material without outdoor point lights',()=>{
 const room=new Group(),d=buildSantuarioFacadeDetails(room);
 d.update(0,0,{tick:48});let maxTriangles=0,maxDraws=0;
 for(let x=-46;x<=46;x+=8)for(let z=-38;z<=38;z+=8){
  d.update(x,z,{tick:48});maxTriangles=Math.max(maxTriangles,d.stats.triangles);maxDraws=Math.max(maxDraws,d.stats.drawCalls);
 }
 assert.ok(maxTriangles<22000,'near+far geometry budget '+maxTriangles);assert.ok(maxDraws<=28,'draw budget '+maxDraws);
 let lights=0,glow=null;d.root.traverse(o=>{if(o.isLight)lights++;if(o.name.endsWith('glow'))glow=o.material});assert.equal(lights,0);assert.ok(glow);
 d.update(28,8,{tick:48});const day=glow.emissiveIntensity;d.update(28,8,{tick:90});assert.ok(glow.emissiveIntensity>day);
 d.update(400,400,{tick:90});assert.equal(d.stats.triangles,0);
 d.dispose();assert.equal(room.children.length,0);
});
