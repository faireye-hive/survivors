import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_ID,CITY_LOTS,CITY_FIELDS,CITY_RETURN,CITY_ART,cityRoom,moveInCity,cityGround,cityWalkHeight,nearCityReturn,cityInteraction,stepCityPeople} from '../src/world/SantuarioCity.js';
import {createTownLife} from '../src/world/TownLife.js';
import {getFarm} from '../src/storage/Farm.js';
const U=50, step=.2;
function walk(p,x,z){
 const dx=x*U-p.x,dy=z*U-p.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5));
 for(let i=0;i<n;i++)Object.assign(p,moveInCity(p,dx/n,dy/n));
 return p;
}
function search(start,bounds,goal){
 const ix=Math.round(start.x/U/step),iz=Math.round(start.y/U/step),startKey=ix+','+iz+','+Math.round(start.h*4),q=[start],seen=new Set([startKey]);
 for(let i=0;i<q.length;i++){
  const p=q[i];if(goal(p))return true;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=Math.round(p.x/U/step)+dx,z=Math.round(p.y/U/step)+dz;
   if(x*step<bounds[0]||x*step>bounds[2]||z*step<bounds[1]||z*step>bounds[3])continue;
   const n=moveInCity(p,x*step*U-p.x,z*step*U-p.y);
   if(Math.abs(n.x-x*step*U)>.5||Math.abs(n.y-z*step*U)>.5)continue;
   const k=x+','+z+','+Math.round(n.h*4);if(seen.has(k))continue;seen.add(k);q.push(n);
  }
 }
 return false;
}
test('planta contém todos os lotes, campos e geometria reutilizada sem escala fictícia',()=>{
 assert.equal(CITY_LOTS.length,16);assert.equal(CITY_FIELDS.length,12);
 assert.equal(new Set(CITY_FIELDS.map(f=>f.id)).size,12);
 for(const l of CITY_LOTS)assert.deepEqual(CITY_ART.instances.find(a=>a.name===l.id).scale,[1,1,1]);
 assert.ok(Object.values(CITY_ART.assets).every(a=>a.far<a.near));
});
test('travessia natural entra por portão e atravessa ponte, sem atravessar muro ou rio',()=>{
 const a=cityRoom({yaw:0}).actor;assert.ok(nearCityReturn(a));
 walk(a,0,0);assert.ok(Math.abs(a.y)<1);walk(a,85,0);assert.ok(Math.abs(a.x-85*U)<1);
 const b={x:30*U,y:4*U,h:cityGround(30,4)};walk(b,55,4);assert.ok(b.x/U<48);
 const c={x:58*U,y:10*U,h:cityGround(58,10)};walk(c,85,10);assert.ok(c.x/U<64);
});
test('entradas reais levam ao interior em todos os 16 lotes',()=>{
 for(const l of CITY_LOTS){
  const a={x:l.doorX*U,y:l.doorZ*U,h:cityGround(l.doorX,l.doorZ)};
  const ok=search(a,[l.left-.8,l.top-.8,l.right+.8,l.bottom+.8],p=>Math.hypot(p.x/U-l.x,p.y/U-l.z)<1.6);
  assert.ok(ok,l.id);
 }
});
test('escada do sobrado leva ao nível superior sem atravessar paredes',()=>{
 const l=CITY_LOTS.find(o=>o.tipo==='sobrado'&&o.rotacao_graus===0);
 const a={x:l.doorX*U,y:l.doorZ*U,h:cityGround(l.doorX,l.doorZ)};
 assert.ok(search(a,[l.left-.8,l.top-.8,l.right+.8,l.bottom+.8],p=>p.h>l.h+3&&Math.hypot(p.x/U-(l.x+.5),p.y/U-(l.z-3.5))<.6));
});
test('cidade mantém moradores e ações da fazenda ligada ao estado existente',()=>{
 const room=cityRoom({yaw:0}),town=createTownLife();stepCityPeople(room,town,.1);
 assert.equal(room.id,CITY_ID);assert.equal(room.people.length,13);
 const farm=getFarm();assert.equal(cityInteraction(room,{farm,farmSeed:'wheat'}).kind,'room-exit');
 const f=CITY_FIELDS[0];room.actor.x=f.x*U;room.actor.y=f.z*U;assert.equal(cityInteraction(room,{farm,farmSeed:'wheat'}).key,f.id);
});

test('nascimento na praça principal caminha ao portão sul e à entrada das galerias',()=>{
 const room=cityRoom({yaw:.4},{home:true}),a=room.actor;
 assert.equal(a.x,0);assert.equal(a.y,8*U);
 assert.ok(Number.isFinite(cityWalkHeight(a,a.x/U,a.y/U)));
 assert.equal(nearCityReturn(a),false);
 const farm=getFarm();
 walk(a,0,-11);walk(a,10,-11);walk(a,10,-8);
 assert.equal(cityInteraction(room,{farm,farmSeed:'wheat'}).kind,'city-sewer');
 walk(a,10,-11);walk(a,0,-11);walk(a,0,43);
 assert.equal(nearCityReturn(a),true);
 assert.equal(cityInteraction(room,{farm,farmSeed:'wheat'}).kind,'room-exit');
});
