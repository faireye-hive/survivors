import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_LOTS,CITY_ID,cityRoom,cityGround,moveInCity,cityWalkHeight} from '../src/world/SantuarioCity.js';
import {CELLAR_ID,CELLAR_STAIRS,houseHatch,houseBathTarget,houseLocalPoint,supportsHousing,cityCellarTarget,cellarSession,nearCellarExit,moveInCellar,cellarWalkable} from '../src/world/CityHousing.js';
import {Game} from '../src/engine/Game.js';
import {createTownLife} from '../src/world/TownLife.js';
import {getFarm} from '../src/storage/Farm.js';
const U=50,step=.2;
function search(l,goal){
 const a={x:l.doorX*U,y:l.doorZ*U,h:cityGround(l.doorX,l.doorZ)},key=p=>[Math.round(p.x/U/step),Math.round(p.y/U/step),Math.round(p.h*4)].join(',');
 const queue=[a],seen=new Set([key(a)]);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(Math.hypot(p.x/U-goal.x,p.y/U-goal.z)<.25&&Math.abs(p.h-goal.h)<.18)return p;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=(Math.round(p.x/U/step)+dx)*step,z=(Math.round(p.y/U/step)+dz)*step;
   if(x<l.left-.8||x>l.right+.8||z<l.top-.8||z>l.bottom+.8)continue;
   const n=moveInCity(p,x*U-p.x,z*U-p.y);
   if(Math.abs(n.x-x*U)>.5||Math.abs(n.y-z*U)>.5)continue;
   const k=key(n);if(seen.has(k))continue;seen.add(k);queue.push(n);
  }
 }
 return null;
}
const houses=CITY_LOTS.filter(supportsHousing);
test('os 13 imóveis habitáveis têm banheiro e escotilha alcançáveis pela porta real (guilda e oficinas preservadas)',()=>{
 assert.equal(houses.length,13);
 for(const l of houses){
  const bath=houseBathTarget(l),hatch=houseHatch(l);
  assert.ok(search(l,bath),l.id+' banho');assert.ok(search(l,hatch),l.id+' porão');
  assert.notEqual(cityWalkHeight({x:bath.x*U,y:bath.z*U,h:bath.h},bath.x,bath.z),null);
 }
});
test('banheira, lavatório e sanitário têm colisão física, inclusive em casas viradas para norte e sul',()=>{
 for(const l of houses){
  const res=l.asset==='residencia';
  for(const [x,y] of [[res?-3.52:-5.01,res?2.10:2.27],[res?-1.57:-2.33,4.27],[res?-3.52:-5.01,4.13]]){
   const q=houseLocalPoint(l,x,y),p={x:q.x*U,y:q.z*U,h:l.h+.035};
   assert.equal(cityWalkHeight(p,q.x,q.z),null,l.id+' mobília');
  }
 }
});
test('escotilha exige estar no térreo da própria casa, não em outra casa ou no andar superior',()=>{
 const l=houses[0],h=houseHatch(l),city=cityRoom({yaw:0});
 Object.assign(city.actor,{x:h.x*U,y:h.z*U,h:h.h});
 assert.equal(cityCellarTarget(city,l)?.key,l.id);assert.equal(cityCellarTarget(city,l,'casa-outra'),null);
 city.actor.h+=3.12;assert.equal(cityCellarTarget(city,l),null);city.actor.h-=3.12;city.actor.x+=U;assert.equal(cityCellarTarget(city,l),null);
});
function walk(p,x,z){
 const a=moveInCellar(p,x*U-p.x,z*U-p.y);Object.assign(p,a);return p;
}
test('descer a escada atravessável do porão até o piso e voltar para a altura original',()=>{
 const city=cityRoom({yaw:0}),room=cellarSession(city,houses[0],{yaw:0}),p=room.actor;
 assert.ok(nearCellarExit(p));assert.ok(p.h>1.95);
 walk(p,0,.4);assert.ok(Math.abs(p.h)<1e-6);assert.ok(p.y/U<.5);assert.equal(nearCellarExit(p),false);
 walk(p,0,-1.6);assert.ok(p.y/U< -1.5);
 walk(p,-3,-1.6);assert.ok(p.x/U>-2.05);assert.ok(cellarWalkable(p.x/U,p.y/U));
 walk(p,0,-1.6);walk(p,0,3.45);assert.ok(nearCellarExit(p));assert.ok(p.h<CELLAR_STAIRS.height);
 walk(p,2,3.45);assert.ok(p.x/U<.55,'corrimão impede atravessar as laterais');
});
test('Game entra por E e retorna à mesma casa sem alterar carteira nem duplicar objetos de progresso',()=>{
 const l=houses[0],city=cityRoom({yaw:0},{home:true}),h=houseHatch(l);Object.assign(city.actor,{x:h.x*U,y:h.z*U,h:h.h});
 const town=createTownLife(),g=Object.assign(Object.create(Game.prototype),{state:'playing',paused:false,safeZoneOpen:false,villageActive:true,interior:city,town,gaze:{yaw:.8,pitch:.06},farm:getFarm(),farmSeed:'wheat',player:{radius:14,hp:140},input:{reset(){}},syncLook(){},ui:{update(){}},renderer:{isCityAnimalVisible(){return false;}}});
 const coins=town.wallet.coins,pos={...city.actor};
 g.updateRoomTarget();assert.equal(g.nearbyInteraction.kind,'city-cellar');assert.ok(g.interact());assert.equal(g.interior.id,CELLAR_ID);
 walk(g.interior.actor,0,.3);g.updateRoomTarget();assert.equal(g.leaveRoom(),false);
 walk(g.interior.actor,0,3.45);g.updateRoomTarget();assert.equal(g.nearbyInteraction.kind,'room-exit');assert.ok(g.interact());
 assert.equal(g.interior,city);assert.equal(city.id,CITY_ID);assert.deepEqual(city.actor,pos);assert.equal(g.gaze.yaw,.8);assert.equal(town.wallet.coins,coins);
});

test('o cenário do porão agrega caixas, cilindros e sacos sem falhas de geometria',async()=>{
 const {createCityCellar}=await import('../src/render/three/assets/CityCellar.js');
 const setting=createCityCellar(),meshes=setting.room.children.filter(o=>o.isMesh);
 assert.ok(meshes.length>5&&meshes.length<30);assert.ok(setting.cutaway.length>0);
 assert.ok(meshes.every(o=>o.geometry.getAttribute('position').count>0));
});
