import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {CITY_TRAIL_SITES,normalizeCityTrail,trailCompleted,cityTrailRecords,cityTrailTarget,visitCityTrail} from '../src/world/CityTrailWorks.js';
import {CITY_ID,CITY_UNIT,CITY_SPAWN,CITY_BOUNDS,CITY_FIELDS,CITY_LOTS,CITY_STATIONS,cityGround,cityWalkHeight,moveInCity,cityRiverX} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS} from '../src/world/CityFauna.js';
import {buildCityTrailWorks} from '../src/render/three/CityTrailWorksScene.js';

const actor=(x,z)=>({x:x*CITY_UNIT,y:z*CITY_UNIT,h:cityGround(x,z)+.055});
const at=s=>({id:CITY_ID,actor:actor(s.x,s.z)});
const store=()=>{let saved=null;return {persist(w){saved=JSON.stringify(w);return true;},reload(){const wallet=JSON.parse(saved);wallet.cityTrail=normalizeCityTrail(wallet.cityTrail);return wallet;}};};

test('os três pontos têm trajetos caminháveis desde o nascimento e não invadem habitats, talhões ou estações',()=>{
 const {left,right,top,bottom}=CITY_BOUNDS,w=right-left+1,next=(x,z)=>(z-top)*w+x-left,xy=i=>[i%w+left,Math.floor(i/w)+top];
 const start=next(CITY_SPAWN.x,CITY_SPAWN.z),queue=[start],parent=new Map([[start,-1]]),goals=new Map();
 const sites=CITY_TRAIL_SITES;
 for(let i=0;i<queue.length&&goals.size<sites.length;i++){
  const k=queue[i],[x,z]=xy(k);
  for(const s of sites)if(!goals.has(s.id)&&cityTrailTarget({id:CITY_ID,actor:actor(x,z)},null,s.id))goals.set(s.id,k);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,j=next(nx,nz);
   if(nx<left||nx>right||nz<top||nz>bottom||parent.has(j))continue;
   // Ignore house interiors; search the exterior that the player actually
   // walks, using the identical swept collision movement function.
   if(CITY_LOTS.some(l=>nx>l.left-.3&&nx<l.right+.3&&nz>l.top-.3&&nz<l.bottom+.3))continue;
   const moved=moveInCity(actor(x,z),dx*CITY_UNIT,dz*CITY_UNIT);
   if(Math.hypot(moved.x-nx*CITY_UNIT,moved.y-nz*CITY_UNIT)>1e-6)continue;
   parent.set(j,k);queue.push(j);
  }
 }
 assert.equal(goals.size,sites.length,'todos os pontos alcançáveis');
 for(const s of sites){
  const p=actor(s.x,s.z);
  for(const h of CITY_FAUNA_HABITATS)assert.ok(Math.hypot(h.x-s.x,h.z-s.z)>h.range+4,s.id);
  for(const f of CITY_FIELDS)assert.ok(Math.abs(f.x-s.x)>f.w/2+4||Math.abs(f.z-s.z)>f.d/2+4,s.id);
  for(const v of Object.values(CITY_STATIONS))assert.ok(Math.hypot(v.x-s.x,v.z-s.z)>5,s.id);
  assert.ok(Math.abs(s.x-cityRiverX(s.z))>12);
  assert.notEqual(cityWalkHeight(p,s.x,s.z),null);
  const path=[];let k=goals.get(s.id);while(k!==start){path.push(xy(k));k=parent.get(k);}path.reverse();
  let p2=actor(CITY_SPAWN.x,CITY_SPAWN.z);
  for(const [x,z] of path){
   p2=moveInCity(p2,x*CITY_UNIT-p2.x,z*CITY_UNIT-p2.y);
   assert.ok(Math.hypot(p2.x-x*CITY_UNIT,p2.y-z*CITY_UNIT)<1e-6,s.id);
  }
  assert.equal(cityTrailTarget({id:CITY_ID,actor:p2},null,s.id)?.key,s.id);
  assert.ok(path.length>50&&path.length<240,s.id);
 }
});

test('recompensas e registros são transacionais, permanentes e não duplicam ao reler ou recarregar',()=>{
 const s=store(),wallet={coins:32,stock:{herbs:2},quests:{guild:{mask:1}},unrelated:{a:1}},game={state:'playing',town:{wallet}},initial=JSON.stringify(wallet);
 game.interior=at(CITY_TRAIL_SITES[0]);
 assert.equal(visitCityTrail(game,'carvoeiros',()=>false).ok,false);
 assert.equal(JSON.stringify(wallet),initial);
 assert.equal(visitCityTrail(game,'carvoeiros',()=>{throw Error('falhou')}).ok,false);
 assert.equal(JSON.stringify(wallet),initial);
 let coins=32;
 for(const site of CITY_TRAIL_SITES){
  game.interior=at(site);
  const result=visitCityTrail(game,site.id,s.persist);
  coins+=site.coins;assert.equal(result.changed,true);assert.equal(wallet.coins,coins);
  assert.equal(trailCompleted(wallet,site.id),true);assert.match(cityTrailTarget(game.interior,wallet,site.id).label,/Reler/);
  assert.equal(visitCityTrail(game,site.id,s.persist).changed,false);assert.equal(wallet.coins,coins);
  const restored=s.reload();
  assert.equal(restored.coins,coins);assert.equal(trailCompleted(restored,site.id),true);
  assert.equal(visitCityTrail({...game,town:{wallet:restored}},site.id,s.persist).changed,false);
  assert.deepEqual(restored.stock,{herbs:2});assert.deepEqual(restored.quests,{guild:{mask:1}});assert.deepEqual(restored.unrelated,{a:1});
 }
 assert.equal(coins,47);assert.ok(cityTrailRecords(wallet).every(r=>r.completed));
 assert.deepEqual(normalizeCityTrail({version:1,done:['carvoeiros','carvoeiros','inexistente']}),{version:1,done:['carvoeiros']});
});

test('não é possível ativar pelo alvo velho, à distância, em outra sala, pausado ou sobre o chão',()=>{
 const site=CITY_TRAIL_SITES[0],w={coins:0};let writes=0;const persist=()=>{writes++;return true;};
 const g={state:'playing',town:{wallet:w},interior:at(site)};
 for(const changes of [{paused:true},{safeZoneOpen:true},{state:'menu'},{ui:{currentPanel:'records'}},{interior:{id:'sewer',actor:g.interior.actor}},{interior:{id:CITY_ID,actor:actor(0,0)}},{interior:{id:CITY_ID,actor:{...g.interior.actor,h:g.interior.actor.h+2}}}]){
  assert.equal(visitCityTrail({...g,...changes},site.id,persist).ok,false);
 }
 assert.equal(visitCityTrail(g,'malote-travessia',persist).ok,false);
 assert.equal(visitCityTrail({...g,town:{wallet:{coins:Number.MAX_SAFE_INTEGER}}},site.id,persist).ok,false);
 const future={coins:32,cityTrail:{version:2,done:[]}};
 assert.equal(cityTrailTarget(g.interior,future),null);
 assert.equal(visitCityTrail({...g,town:{wallet:future}},site.id,persist).ok,false);
 assert.equal(writes,0);
});

test('malhas de cada paragem são baixas, têm apoio no terreno e trocam de estado sem mover a câmera',()=>{
 const root=new Group(),sys=buildCityTrailWorks(root);
 let triangles=0;
 for(const e of sys.entries){
  for(const m of e.meshes){assert.ok(m.geometry.boundingSphere.radius<4);triangles+=m.geometry.attributes.position.count/3;}
  for(const m of [e.old,e.restored]){
   const p=m.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i)+e.s.x,z=p.getZ(i)+e.s.z,h=cityGround(x,z);
    assert.ok(p.getY(i)-h<.32&&p.getY(i)-h>-.15,e.s.id);
    assert.notEqual(cityWalkHeight(actor(x,z),x,z),null,e.s.id);
   }
  }
  const {s}=e;
  sys.update(s.x,s.z,{});assert.ok(e.old.visible&&e.pending.visible&&!e.restored.visible);
  sys.update(s.x,s.z,{cityTrail:{version:1,done:[s.id]}});assert.ok(!e.old.visible&&e.restored.visible&&e.complete.visible&&!e.pending.visible);
 }
 assert.ok(triangles<5000);
 sys.update(0,0,{});assert.ok(sys.entries.every(e=>e.meshes.every(m=>!m.visible)));
 sys.dispose();assert.equal(root.children.length,0);
});
