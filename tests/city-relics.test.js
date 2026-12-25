import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {CITY_RELICS, normalizeCityRelics, relicStatus, carriedCityRelics, cityRelicTarget, visitCityRelic, visitCityRelicArchive} from '../src/world/CityRelics.js';
import {CITY_ID,CITY_UNIT as U,CITY_SPAWN,CITY_BOUNDS,CITY_FIELDS,CITY_LOTS,CITY_STATIONS,cityGround,cityRoom,cityWalkHeight,moveInCity,cityRiverX} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS} from '../src/world/CityFauna.js';
import {CITY_TRAIL_SITES} from '../src/world/CityTrailWorks.js';
import {GUILD_LOT,GUILD_POINTS,guildTarget} from '../src/world/Guild.js';
import {buildCityRelics} from '../src/render/three/CityRelicsScene.js';

const actor=(x,z)=>({x:x*U,y:z*U,h:cityGround(x,z)+.055});
const at=s=>({id:CITY_ID,actor:actor(s.x,s.z)});
const archive=()=>({id:CITY_ID,actor:{x:GUILD_POINTS.archive.x*U,y:GUILD_POINTS.archive.z*U,h:3.67}});
const walk=(p,x,z)=>{const dx=x*U-p.x,dy=z*U-p.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));for(let i=0;i<n;i++)p=moveInCity(p,dx/n,dy/n);return p;};
test('três relíquias alcançáveis a pé, sem invadir habitats ou outras missões',()=>{
 const {left,right,top,bottom}=CITY_BOUNDS,width=right-left+1,idx=(x,z)=>(z-top)*width+x-left,xy=i=>[i%width+left,Math.floor(i/width)+top];
 const start=idx(CITY_SPAWN.x,CITY_SPAWN.z),queue=[start],parent=new Map([[start,-1]]),goals=new Map();
 for(let i=0;i<queue.length&&goals.size<CITY_RELICS.length;i++){
  const k=queue[i],[x,z]=xy(k);
  for(const s of CITY_RELICS)if(!goals.has(s.id)&&cityRelicTarget(at({x,z}),{},s.id))goals.set(s.id,k);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,j=idx(nx,nz);
   if(nx<left||nx>right||nz<top||nz>bottom||parent.has(j))continue;
   if(CITY_LOTS.some(l=>nx>l.left-.3&&nx<l.right+.3&&nz>l.top-.3&&nz<l.bottom+.3))continue;
   const p=moveInCity(actor(x,z),dx*U,dz*U);
   if(Math.hypot(p.x-nx*U,p.y-nz*U)>1e-6)continue;
   parent.set(j,k);queue.push(j);
  }
 }
 assert.equal(goals.size,3);
 for(const s of CITY_RELICS){
  for(let dx=-1.5;dx<=1.5;dx+=.5)for(let dz=-1.5;dz<=1.5;dz+=.5)assert.notEqual(cityWalkHeight(actor(s.x+dx,s.z+dz),s.x+dx,s.z+dz),null,s.id);
  for(const h of CITY_FAUNA_HABITATS)assert.ok(Math.hypot(h.x-s.x,h.z-s.z)>h.range+8,s.id);
  for(const t of CITY_TRAIL_SITES)assert.ok(Math.hypot(t.x-s.x,t.z-s.z)>12,s.id);
  for(const f of CITY_FIELDS)assert.ok(Math.abs(f.x-s.x)>f.w/2+4||Math.abs(f.z-s.z)>f.d/2+4,s.id);
  for(const v of Object.values(CITY_STATIONS))assert.ok(Math.hypot(v.x-s.x,v.z-s.z)>5,s.id);
  assert.ok(Math.abs(s.x-cityRiverX(s.z))>12);
  const path=[];let k=goals.get(s.id);while(k!==start){path.push(xy(k));k=parent.get(k);}path.reverse();
  let p=actor(CITY_SPAWN.x,CITY_SPAWN.z);
  for(const [x,z] of path){p=moveInCity(p,x*U-p.x,z*U-p.y);assert.ok(Math.hypot(p.x-x*U,p.y-z*U)<1e-6,s.id);}
  assert.equal(cityRelicTarget({id:CITY_ID,actor:p},{},s.id)?.key,s.id);assert.ok(path.length>50&&path.length<240,s.id);
 }
});
test('a entrega é uma interação alcançável pelo trajeto físico e escada da guilda',()=>{
 const l=CITY_LOTS.find(l=>l.id===GUILD_LOT),w={coins:32};
 w.cityRelics={version:1,collected:CITY_RELICS.map(s=>s.id),delivered:[]};
 let p=cityRoom({yaw:0},{home:true}).actor;
 p=walk(p,0,0);p=walk(p,l.doorX,0);p=walk(p,l.doorX,l.doorZ);
 assert.ok(Math.hypot(p.x/U-l.doorX,p.y/U-l.doorZ)<.1);
 const key=p=>[Math.round(p.x/U/.2),Math.round(p.y/U/.2),Math.round(p.h*4)].join(':'),queue=[p],parents=new Map([[key(p),null]]),positions=new Map([[key(p),p]]);
 let end=null;
 for(let i=0;i<queue.length;i++){
  const point=queue[i],k=key(point);
  if(guildTarget({id:CITY_ID,actor:point},{wallet:w,economy:{tick:32}},'archive')){end=k;break;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=(Math.round(point.x/U/.2)+dx)*.2,z=(Math.round(point.y/U/.2)+dz)*.2;
   if(x<l.left-.8||z<l.top-.8||x>l.right+.8||z>l.bottom+.8)continue;
   const a=moveInCity(point,x*U-point.x,z*U-point.y),j=key(a);
   if(Math.abs(a.x-x*U)>.8||Math.abs(a.y-z*U)>.8||parents.has(j))continue;
   parents.set(j,k);positions.set(j,a);queue.push(a);
  }
 }
 assert.ok(end,'arquivo inalcançável');
 const path=[];for(let k=end;parents.get(k)!==null;k=parents.get(k))path.push(positions.get(k));path.reverse();
 for(const a of path){p=moveInCity(p,a.x-p.x,a.y-p.y);assert.ok(Math.hypot(p.x-a.x,p.y-a.y)<1e-6);}
 const game={state:'playing',town:{wallet:w,economy:{tick:32}},interior:{id:CITY_ID,actor:p}};
 assert.equal(visitCityRelicArchive(game,()=>true).reward,32);assert.equal(w.coins,64);
});
test('bolsa real, persistência atômica, recompensa só na entrega e sem duplicidade',()=>{
 const w={coins:32,stock:{herbs:2},quests:{guild:{mask:1}},unrelated:{a:1}},game={state:'playing',town:{wallet:w,economy:{tick:32}}};
 let saved,initial=JSON.stringify(w),writes=0;
 const persist=x=>{saved=JSON.stringify(x);writes++;return true;};
 game.interior=at(CITY_RELICS[0]);
 for(const store of [()=>false,()=>{throw Error('fail');}]){assert.equal(visitCityRelic(game,CITY_RELICS[0].id,store).ok,false);assert.equal(JSON.stringify(w),initial);}
 for(const s of CITY_RELICS){game.interior=at(s);assert.ok(cityRelicTarget(game.interior,w,s.id));assert.equal(visitCityRelic(game,s.id,persist).ok,true);assert.equal(relicStatus(w,s.id),'carried');assert.equal(w.coins,32);assert.equal(visitCityRelic(game,s.id,persist).ok,false);assert.equal(cityRelicTarget(game.interior,w,s.id),null);}
 assert.deepEqual(carriedCityRelics(w).map(s=>s.item),CITY_RELICS.map(s=>s.item));
 game.town.wallet=JSON.parse(saved);let r=game.town.wallet;r.cityRelics=normalizeCityRelics(r.cityRelics);
 game.interior=archive();game.interior.actor.h=.585;assert.equal(visitCityRelicArchive(game,persist).ok,false);
 game.interior=archive();initial=JSON.stringify(r);assert.equal(visitCityRelicArchive(game,()=>false).ok,false);assert.equal(JSON.stringify(r),initial);
 const result=visitCityRelicArchive(game,persist);assert.equal(result.reward,32);assert.equal(r.coins,64);
 assert.deepEqual(result.delivered,CITY_RELICS.map(s=>s.id));assert.equal(carriedCityRelics(r).length,0);
 assert.equal(visitCityRelicArchive(game,persist),null);assert.equal(writes,4);
 r=JSON.parse(saved);game.town.wallet=r;assert.equal(visitCityRelicArchive(game,persist),null);
 assert.deepEqual(r.stock,{herbs:2});assert.deepEqual(r.quests,{guild:{mask:1}});assert.deepEqual(r.unrelated,{a:1});
 assert.deepEqual(normalizeCityRelics({version:1,collected:[CITY_RELICS[0].id,CITY_RELICS[0].id,'unknown'],delivered:[CITY_RELICS[1].id]}),{version:1,collected:[CITY_RELICS[0].id],delivered:[]});
});
test('ativação remota, outra sala, pausa, futuro ou interação velha não alteram registro',()=>{
 const s=CITY_RELICS[0],game={state:'playing',town:{wallet:{coins:32}},interior:at(s)};
 let writes=0;const persist=()=>{writes++;return true;};
 for(const changes of [{paused:true},{safeZoneOpen:true},{state:'menu'},{ui:{currentPanel:'records'}},{interior:{id:'sewer',actor:game.interior.actor}},{interior:at({x:0,z:0})},{interior:{id:CITY_ID,actor:{...game.interior.actor,h:game.interior.actor.h+2}}},{town:{wallet:{coins:32,cityRelics:{version:2,unknown:true}}}}]){
  assert.equal(visitCityRelic({...game,...changes},s.id,persist).ok,false);
 }
 assert.equal(visitCityRelic(game,CITY_RELICS[1].id,persist).ok,false);assert.equal(writes,0);
});
test('prop separado do contexto e removível, geometria leve suportada no terreno',()=>{
 const root=new Group(),sys=buildCityRelics(root);let tris=0;
 for(const e of sys.entries){
  for(const m of e.meshes){assert.ok(m.geometry.boundingSphere.radius<4);tris+=m.geometry.attributes.position.count/3;}
  for(const m of [e.context,e.object]){
   const p=m.geometry.attributes.position;
   for(let i=0;i<p.count;i++){const x=p.getX(i)+e.s.x,z=p.getZ(i)+e.s.z,h=cityGround(x,z);assert.ok(p.getY(i)-h<.8&&p.getY(i)-h>-.3,e.s.id);assert.notEqual(cityWalkHeight(actor(x,z),x,z),null,e.s.id);}
  }
  const {s}=e;sys.update(s.x,s.z,{});assert.ok(e.context.visible&&e.object.visible&&e.hint.visible);
  sys.update(s.x,s.z,{cityRelics:{version:1,collected:[s.id],delivered:[]}});assert.ok(e.context.visible&&!e.object.visible&&!e.hint.visible);
  sys.update(s.x,s.z,{cityRelics:{version:1,collected:[s.id],delivered:[s.id]}});assert.ok(e.context.visible&&!e.object.visible&&!e.hint.visible);
 }
 assert.ok(tris<5000);sys.update(0,0,{});assert.ok(sys.entries.every(e=>e.meshes.every(m=>!m.visible)));sys.dispose();assert.equal(root.children.length,0);
});
