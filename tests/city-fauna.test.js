import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_FAUNA_SPECIES,CITY_FAUNA_HABITATS,CITY_FAUNA_WATER,CITY_FAUNA_LIMIT,CITY_FAUNA_ANIMALS,CITY_FAUNA_SEED,CITY_FAUNA_PLAN,CITY_FAUNA_MAX_ANIMALS,planCityFauna,cityFaunaAffinity,cityFaunaEnvironment,
 createCityFauna,stepCityFauna,cityFaunaPointValid,cityFaunaEdgeValid,cityFaunaTarget,observeCityFauna,loadCityFaunaNotes} from '../src/world/CityFauna.js';
import {CITY_ID,CITY_UNIT,CITY_FIELDS,cityGround,cityWalkHeight} from '../src/world/SantuarioCity.js';
import {VALLEY_DAY_SECONDS,VALLEY_TICK_SECONDS} from '../src/world/ValleyClock.js';

const clock=t=>({tick:24+Math.floor(t/VALLEY_TICK_SECONDS),carry:t%VALLEY_TICK_SECONDS});
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const at=(a,p)=>Math.hypot(a.x-p[0],a.z-p[1])<.001;
const waters=Object.fromEntries(CITY_FAUNA_WATER.map(w=>[w.id,w]));
const storage=()=>{const m=new Map();return {m,getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};

test('quatorze habitats ecológicos, 39 animais distintos, caminhos e bebedouros realmente acessíveis',()=>{
 const state=createCityFauna(clock(0));
 assert.equal(CITY_FAUNA_LIMIT,39);assert.equal(state.animals.length,CITY_FAUNA_LIMIT);assert.equal(new Set(state.animals.map(a=>a.id)).size,CITY_FAUNA_LIMIT);
 assert.equal(CITY_FAUNA_HABITATS.length,14);assert.equal(CITY_FAUNA_WATER.length,14);
 for(const h of CITY_FAUNA_HABITATS){
  assert.equal(h.waters.length,1);
  const w=h.waters[0];
  assert.ok(w.radius>0&&w.surfaceY>w.y&&w.y+w.height>w.surfaceY);
  // Water plane sits above the local terrain and beneath the rim.
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,x=w.x+w.radius*Math.cos(a),z=w.z+w.radius*Math.sin(a);
   assert.ok(w.surfaceY>cityGround(x,z),w.id);
  }
 }
 for(const a of CITY_FAUNA_ANIMALS){
  assert.equal(a.path.length,4);assert.ok(a.scale>=.9&&a.scale<=1.1);
  for(let i=0;i<a.path.length;i++)assert.ok(cityFaunaEdgeValid(a.species,a.path[i],a.path[(i+1)%a.path.length],a.scale),a.id);
  const [x,z]=a.path[a.waterNode],w=waters[a.water],r=CITY_FAUNA_SPECIES[a.species].footprint*a.scale;
  assert.ok(Math.hypot(x-w.x,z-w.z)>w.radius+r, a.id);
  assert.ok(Math.hypot(x-w.x,z-w.z)<w.radius+r+.12,a.id);
 }
 // Four nearby garden flocks, including a pair visible to the north.
 const urban=CITY_FAUNA_HABITATS.filter(h=>h.kind==='jardim');assert.equal(urban.length,4);
 assert.equal(urban.flatMap(h=>h.animals).length,12);
 const atSpawn=state.animals.filter(a=>Math.hypot(a.x,a.z-8)<27);
 assert.equal(atSpawn.length,12);assert.ok(atSpawn.filter(a=>a.z<0).length>=6);
 assert.equal(cityFaunaPointValid('fox',6,-12),false);
 assert.equal(cityFaunaPointValid('duck',0,0),false);
 assert.equal(cityFaunaPointValid('fox',CITY_FIELDS[0].x,CITY_FIELDS[0].z),false);
 assert.equal(cityFaunaPointValid('duck',70,25),false);
 assert.equal(cityFaunaPointValid('constructor',90,-34),false);
 assert.equal(cityFaunaEdgeValid('fox',[NaN,25],[-77,25]),false);
});

test('dois dias completos do mesmo relógio: cada animal anda, come, bebe, dorme e permanece no habitat',()=>{
 const fauna=createCityFauna(clock(0)),ids=fauna.animals.map(a=>a.id),dt=.25;
 const seen=Object.fromEntries(ids.map(id=>[id,new Set()])),quench=Object.fromEntries(ids.map(id=>[id,0])),feed={...quench};
 for(let i=1;i<=2*VALLEY_DAY_SECONDS/dt;i++){
  const before=fauna.animals.map(a=>({...a}));
  stepCityFauna(fauna,dt,clock(i*dt),null);
  assert.equal(fauna.animals.length,CITY_FAUNA_LIMIT);
  fauna.animals.forEach((a,j)=>{
   const s=CITY_FAUNA_SPECIES[a.species],p=before[j];
   assert.equal(a.id,ids[j]);assert.ok(d(a,p)<=s.run*dt+1e-6,a.id);
   assert.ok(cityFaunaPointValid(a.species,a.x,a.z,a.scale),a.id+' saiu do suporte');
   assert.ok(Math.abs(a.ground-cityGround(a.x,a.z)-.055)<1e-7);
   assert.ok(a.speed>=0&&a.speed<=1&&a.phase>=0&&a.phase<2*Math.PI);
   assert.ok(a.hunger>=0&&a.hunger<=1&&a.thirst>=0&&a.thirst<=1);
   if(a.activity==='sleeping'){assert.ok(at(a,a.path[a.denNode]));assert.equal(a.speed,0);assert.equal(a.moving,false);}
   if(a.activity==='eating'){assert.ok(at(a,a.path[a.foodNode]));assert.equal(a.headDown,true);}
   if(a.activity==='drinking'){assert.ok(at(a,a.path[a.waterNode]));assert.equal(a.headDown,true);}
   if(a.hunger<p.hunger-.1){assert.equal(p.activity,'eating');feed[a.id]++;}
   if(a.thirst<p.thirst-.1){assert.equal(p.activity,'drinking');quench[a.id]++;}
   seen[a.id].add(a.activity);
   for(let k=j+1;k<fauna.animals.length;k++){
    const b=fauna.animals[k],sep=s.footprint*a.scale+CITY_FAUNA_SPECIES[b.species].footprint*b.scale+.12;
    assert.ok(d(a,b)>=sep-1e-6,a.id+' '+b.id+' sobrepostos');
   }
  });
 }
 for(const id of ids){
  for(const job of ['roaming','eating','drinking','seekDen','sleeping'])assert.ok(seen[id].has(job),id+' '+job);
  assert.ok(feed[id]>=2,id+' alimentou-se');assert.ok(quench[id]>=2,id+' bebeu');
 }
 assert.equal(fauna.elapsed,2*VALLEY_DAY_SECONDS);
});

test('aproximação provoca fuga para longe, nunca atravessa jogador ou terreno bloqueado',()=>{
 for(const cfg of CITY_FAUNA_ANIMALS){
  const state=createCityFauna(clock(0)),a=state.animals.find(v=>v.id===cfg.id),end=a.path[a.waterNode];
  const dx=end[0]-a.x,dz=end[1]-a.z,L=Math.hypot(dx,dz);
  const player={x:a.x-dx/L*.8,z:a.z-dz/L*.8},initial=d(a,player);let fled=false;
  for(let i=1;i<=40;i++){
   const before=d(a,player);
   stepCityFauna(state,.125,clock(i*.125),{x:player.x*CITY_UNIT,y:player.z*CITY_UNIT});
   if(a.activity==='fleeing'){fled=true;assert.ok(d(a,player)>=before-1e-6,cfg.id);}
   assert.ok(cityFaunaPointValid(a.species,a.x,a.z,a.scale),a.id);
  }
  assert.ok(fled&&d(a,player)>initial+.35,a.id);
 }
});

test('observação exige proximidade e partida ativa, guarda uma ficha por espécie sem recompensa',()=>{
 const fauna=createCityFauna(clock(0)),room={id:CITY_ID,fauna,actor:{}},game={state:'playing',interior:room,town:{wallet:{coins:32}},player:{xp:5}},s=storage();
 const fox=fauna.animals.find(a=>a.id==='city-fox-1'),other=fauna.animals.find(a=>a.id==='city-fox-2');
 function near(a){const x=a.x,z=a.z;room.actor={x:x*CITY_UNIT,y:z*CITY_UNIT,h:a.ground};}
 near(fox);assert.equal(cityFaunaTarget(room).key,fox.id);
 assert.match(observeCityFauna(game,fox.id,s),/Ficha de campo/);
 assert.ok(loadCityFaunaNotes(s).has('fox'));assert.equal(game.cityFaunaNotes.size,1);
 near(other);assert.doesNotMatch(observeCityFauna(game,other.id,s),/Ficha de campo/);
 assert.equal(loadCityFaunaNotes(s).size,1);assert.equal(game.town.wallet.coins,32);assert.equal(game.player.xp,5);
 assert.match(observeCityFauna(game,other.id,s),/Raposa/);
 game.paused=true;assert.equal(observeCityFauna(game,other.id,s),false);game.paused=false;
 room.actor.h+=3;assert.equal(cityFaunaTarget(room),null);assert.equal(observeCityFauna(game,other.id,s),false);
 room.actor={x:0,y:0,h:.32};assert.equal(cityFaunaTarget(room),null);assert.equal(observeCityFauna(game,other.id,s),false);
 const future={getItem:()=>JSON.stringify({v:4,species:['foo']}),setItem(){assert.fail('save futuro sobrescrito');}};
 near(fox);const fresh={state:'playing',interior:room};assert.match(observeCityFauna(fresh,fox.id,future),/Só nesta sessão/);
});

test('sem tempo offline ou teleporte ao carregar relógio noturno; update limitado',()=>{
 const s=createCityFauna(clock(18*15)); // meia-noite
 assert.ok(s.animals.filter(a=>a.species==='sheep').every(a=>a.activity==='sleeping'));
 const snapshot=JSON.stringify(s);stepCityFauna(s,0,clock(60*60));assert.equal(JSON.stringify(s),snapshot);
 const prior=s.animals.map(a=>({...a}));stepCityFauna(s,10000,clock(20*15));
 s.animals.forEach((a,i)=>assert.ok(d(a,prior[i])<=CITY_FAUNA_SPECIES[a.species].run+1e-6));
 assert.equal(s.animals.length,CITY_FAUNA_LIMIT);
});

test('planejamento ecológico determinístico e limitado: zonas, separação, cap e afinidade',()=>{
 const again=planCityFauna(CITY_FAUNA_SEED);
 assert.deepEqual(again,CITY_FAUNA_PLAN);
 assert.deepEqual(createCityFauna(clock(0)),createCityFauna(clock(0)));
 assert.ok(again.stats.candidates<=1000);
 assert.ok(again.stats.layouts<=14*28*6);
 assert.deepEqual(again.stats.omitted,[]);
 assert.equal(CITY_FAUNA_LIMIT,CITY_FAUNA_MAX_ANIMALS);
 const counts={};
 for(const [i,h] of again.habitats.entries()){
  counts[h.species]=(counts[h.species]??0)+h.animals.length;
  assert.ok(h.animals.length<=3);
  assert.deepEqual(h.environment,cityFaunaEnvironment(h.x,h.z));
  if(h.kind!=='jardim')assert.ok(Number.isFinite(cityFaunaAffinity(h.species,h.environment)),h.id);
  for(const q of again.habitats.slice(i+1))assert.ok(d(h,q)>=h.range+q.range+8,h.id+' '+q.id);
 }
 assert.deepEqual(counts,{fox:4,ibex:5,rabbit:12,sheep:6,duck:12});
 assert.equal(cityFaunaAffinity('duck',{height:8,treeCount:2,brushCount:0,slope:.3,riverDistance:120}),-Infinity);
 assert.equal(cityFaunaAffinity('ibex',{height:0,treeCount:0,brushCount:0,slope:.02,riverDistance:12}),-Infinity);
 assert.equal(cityFaunaAffinity('sheep',{height:1,treeCount:7,brushCount:0,slope:.03,riverDistance:50}),-Infinity);
 const alternate=planCityFauna(CITY_FAUNA_SEED+1);
 assert.notDeepEqual(alternate.habitats,again.habitats);
 assert.ok(alternate.habitats.flatMap(h=>h.animals).length<=CITY_FAUNA_MAX_ANIMALS);
});
