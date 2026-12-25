import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_DAO,CITY_DAO_ROAD} from '../src/world/CityDaoSite.js';
import {cityDaoTargets} from '../src/world/CityDaoAccess.js';
import {DAO_RUINS,DAO_PANELS,RAIN_DEVICES,DAO_WALLS} from '../src/world/DaoRuins.js';
import {rainTarget,commitRain,RAIN_COINS} from '../src/world/RainArchive.js';
import {cityRoom,cityGround,cityWalkHeight,moveInCity,CITY_UNIT as U} from '../src/world/SantuarioCity.js';
import {Game} from '../src/engine/Game.js';
const actor=(x,z)=>({x:x*U,y:z*U,h:cityGround(x,z)+.055});
const local=(x,z)=>actor(CITY_DAO.x+x,CITY_DAO.z+z);
const check=(room,w,kind,id)=>cityDaoTargets(room,w).some(t=>t.kind===kind&&t.key===id);
test('Pico: terraço e todas as sete estações alcançáveis pelo terreno e colisões reais',()=>{
 let p=actor(...CITY_DAO_ROAD.knots[0]);
 for(const [x,z] of CITY_DAO_ROAD.knots){p=moveInCity(p,x*U-p.x,z*U-p.y);assert.ok(Math.hypot(p.x/U-x,p.y/U-z)<.08);}
 const start=p,seen=new Set(),queue=[start],wallet={coins:32};
 for(let i=0;i<queue.length;i++){
  const a=queue[i];for(const t of cityDaoTargets({id:'santuario-ampliado',actor:a},wallet))seen.add(t.key);
  for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
   const nx=a.x/U+dx,nz=a.y/U+dz;if(Math.abs(nx-CITY_DAO.x)>8||Math.abs(nz-CITY_DAO.z)>8)continue;
   const key=[nx.toFixed(2),nz.toFixed(2)].join(',');if(seen.has('cell'+key))continue;seen.add('cell'+key);
   const b=moveInCity(a,dx*U,dz*U);if(Math.hypot(b.x/U-nx,b.y/U-nz)<.03)queue.push(b);
  }
 }
 for(const q of [...DAO_PANELS,...RAIN_DEVICES])assert(seen.has(q.id),q.id);
 for(const wall of DAO_WALLS){const p=local(wall.x,wall.z);assert.equal(cityWalkHeight(p,p.x/U,p.y/U),null);}
});
test('Pico: leitura frontal real, fora de alcance, atrás da parede e elevado rejeitados',()=>{
 const room=cityRoom({yaw:0},{home:true}),w={coins:32};
 for(const p of DAO_PANELS){
  room.actor=local(p.x,p.z+1.2);assert(check(room,w,'dao-reading',p.id),p.id);
  room.actor.h+=2;assert.equal(check(room,w,'dao-reading',p.id),false);
  room.actor=local(p.x,p.z-.9);assert.equal(check(room,w,'dao-reading',p.id),false);
 }
 room.actor=actor(0,8);assert.equal(cityDaoTargets(room,w).length,0);
});
test('Pico: Runas e Arquivo usam registro e recompensa originais; reentrada não duplica moedas',()=>{
 const storage=new Map(),prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 try{
  const room=cityRoom({yaw:0},{home:true}),w={coins:32};
  const g=Object.assign(Object.create(Game.prototype),{interior:room,player:{},town:{wallet:w},state:'playing',villageActive:true,discoveries:new Set(),ui:{update(){}},audio:{play(){}},updateInteractionTarget(){},updateRoomTarget(){}});
  function interact(kind,key,x,z){room.actor=local(x,z);g.nearbyInteraction={kind,key};assert(check(room,w,kind,key),key);assert(g.interact(),key);}
  interact('dao-reading','immortality',DAO_PANELS[0].x,DAO_PANELS[0].z+1.2);assert(g.discoveries.has(DAO_RUINS.id));
  const archive=RAIN_DEVICES[3];interact('rain-archive','archive',archive.x,archive.z+1.1);
  for(const q of RAIN_DEVICES.slice(0,3))for(let i=0;i<2;i++)interact('rain-archive',q.id,q.x,q.z+.95);
  interact('rain-archive','archive',archive.x,archive.z+1.1);assert(w.rainArchive.opened);
  interact('rain-archive','archive',archive.x,archive.z+1.1);assert(w.rainArchive.claimed);assert.equal(w.coins,32+RAIN_COINS);
  const old={x:(DAO_RUINS.x+archive.x)*U,y:(DAO_RUINS.z+archive.z+1.1)*U};assert(rainTarget(old,archive,w));
  commitRain(w,'archive',()=>true);assert.equal(w.coins,32+RAIN_COINS);
 }finally{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage;}
});

test('Pico: geometry grounded on shared walking height and bounded static draw budget',async()=>{
 const {Group}=await import('three'),{buildCityDao}=await import('../src/render/three/CityDaoScene.js');
 const scene=new Group(),built=buildCityDao(scene),g=built.root.children[0].geometry,p=g.attributes.position;
 let triangles=0,meshes=0;built.root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i)-cityGround(p.getX(i),p.getZ(i))-.012)<.00005);
 assert.ok(triangles<30000);assert.ok(meshes<=11);
 built.update({rainArchive:{version:1,disks:[0,1,2],opened:true,claimed:false}});
 built.dispose();assert.equal(scene.children.length,0);
});
test('Pico: atmosfera florestal estática, determinística e limitada a um lote leve',async()=>{
 const {buildDaoAtmosphere}=await import('../src/render/three/CityDaoAtmosphere.js');
 const a=buildDaoAtmosphere(),b=buildDaoAtmosphere(),p=a.geometry.attributes.position;
 assert.deepEqual(p.array,b.geometry.attributes.position.array);
 assert.equal(p.count,a.geometry.attributes.color.count);
 assert.ok(p.count/3<2400);assert.ok(p.count/3>1000);
 assert.equal(a.castShadow,false);assert.equal(a.receiveShadow,true);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  assert.ok(Number.isFinite(y)&&x>=-34.5&&x<=0&&z>=-59.5&&z<=-43.5);
 }
 for(const m of [a,b]){m.geometry.dispose();m.material.dispose();}
});
