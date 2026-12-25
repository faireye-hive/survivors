import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {CITY_SUPPLY_SITES,CITY_PROVISIONS,normalizeCitySupply,supplyReady,supplyWait,visitCitySupply,citySupplyTarget} from '../src/world/CitySupply.js';
import {CITY_ID,CITY_UNIT,CITY_BOUNDS,CITY_SPAWN,CITY_LOTS,cityGround,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {createTownEconomy,tradeTownGood} from '../src/world/TownEconomy.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {prepareKitchenAction} from '../src/world/CommunityKitchen.js';
import {mayUseTravelSupply,useTravelSupply} from '../src/world/TravelSupplies.js';
import {buildCitySupply} from '../src/render/three/CitySupplyScene.js';
const actor=(x,z)=>({x:x*CITY_UNIT,y:z*CITY_UNIT,h:cityGround(x,z)+.055});
const at=s=>({id:CITY_ID,actor:actor(s.x,s.z)});
const makeStorage=()=>{const entries=new Map();return {setItem:(k,v)=>entries.set(k,v),getItem:k=>entries.get(k)??null};};
const makeGame=site=>({state:'playing',town:{wallet:{coins:0,stock:{},unrelated:{ok:true}},economy:createTownEconomy()},interior:at(site)});

test('todos os sete pontos de coleta/conversão são alcançáveis por movimento físico a partir da cidade',()=>{
 const {left,right,top,bottom}=CITY_BOUNDS,w=right-left+1,next=(x,z)=>(z-top)*w+x-left,xy=i=>[i%w+left,Math.floor(i/w)+top];
 const start=next(CITY_SPAWN.x,CITY_SPAWN.z),queue=[start],parent=new Map([[start,-1]]),goals=new Map();
 const sites=[...CITY_SUPPLY_SITES,CITY_PROVISIONS],town=makeGame(sites[0]).town;
 for(let i=0;i<queue.length&&goals.size<sites.length;i++){
  const k=queue[i],[x,z]=xy(k);
  for(const s of sites)if(!goals.has(s.id)&&citySupplyTarget({id:CITY_ID,actor:actor(x,z)},town,s.id))goals.set(s.id,k);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,nz=z+dz,j=next(nx,nz);
   if(nx<left||nx>right||nz<top||nz>bottom||parent.has(j)||CITY_LOTS.some(l=>nx>l.left-.3&&nx<l.right+.3&&nz>l.top-.3&&nz<l.bottom+.3))continue;
   const moved=moveInCity(actor(x,z),dx*CITY_UNIT,dz*CITY_UNIT);
   if(Math.hypot(moved.x-nx*CITY_UNIT,moved.y-nz*CITY_UNIT)>1e-6)continue;
   parent.set(j,k);queue.push(j);
  }
 }
 assert.equal(goals.size,sites.length,'todos os pontos alcançáveis');
 for(const s of sites){
  const path=[];let k=goals.get(s.id);while(k!==start){path.push(xy(k));k=parent.get(k);}path.reverse();
  let p=actor(CITY_SPAWN.x,CITY_SPAWN.z);
  for(const [x,z] of path){p=moveInCity(p,x*CITY_UNIT-p.x,z*CITY_UNIT-p.y);assert.ok(Math.hypot(p.x-x*CITY_UNIT,p.y-z*CITY_UNIT)<1e-6,s.id);}
  assert.equal(citySupplyTarget({id:CITY_ID,actor:p},town,s.id)?.key,s.id);
 }
});

test('coleta renovável é persistente, limitada, sem duplicação ao recarregar, retroceder calendário ou falhar salvar',()=>{
 const store=makeStorage(),s=CITY_SUPPLY_SITES[0],g=makeGame(s),w=g.town.wallet,e=g.town.economy,save=w=>saveTownWallet(w,store);
 const pristine=JSON.stringify(w);
 assert.equal(visitCitySupply(g,s.id,()=>false).ok,false);assert.equal(JSON.stringify(w),pristine);
 assert.equal(visitCitySupply(g,s.id,()=>{throw Error('falhou')}).ok,false);assert.equal(JSON.stringify(w),pristine);
 assert.equal(visitCitySupply(g,s.id,save).ok,true);assert.equal(w.stock.wood,3);
 assert.equal(supplyWait(w,e,s.id),s.wait);assert.equal(visitCitySupply(g,s.id,save).ok,false);
 g.town.wallet=loadTownWallet(store);assert.deepEqual(g.town.wallet.citySupply,w.citySupply);
 assert.equal(g.town.wallet.stock.wood,3);assert.equal(visitCitySupply(g,s.id,save).ok,false);
 e.tick--;assert.equal(visitCitySupply(g,s.id,save).ok,false);e.tick+=s.wait+1;
 assert.equal(supplyReady(g.town.wallet,e,s.id),true);
 g.town.wallet.stock.wood=98;assert.equal(visitCitySupply(g,s.id,save).ok,false);
 assert.equal(supplyReady(g.town.wallet,e,s.id),true);
 g.town.wallet.stock.wood=3;assert.ok(visitCitySupply(g,s.id,save).ok);
 assert.equal(g.town.wallet.stock.wood,6);
 assert.deepEqual(normalizeCitySupply({version:1,next:{lenha:123,minerio:-1,fake:123,ervas:'100'}}),{version:1,next:{lenha:123}});
 const future={coins:32,stock:{},citySupply:{version:2,opaque:true}};
 save(future);assert.deepEqual(loadTownWallet(store).citySupply,future.citySupply);
 assert.equal(citySupplyTarget(g.interior,{wallet:future,economy:e}),null);
});

test('rota gratuita abastece feira, cozinha e medicamento disponível sem empréstimo ou dinheiro inicial',()=>{
 const store=makeStorage(),g=makeGame(CITY_SUPPLY_SITES[0]),save=w=>saveTownWallet(w,store);
 const {wallet:w,economy:e}=g.town;w.kitchen={version:1,served:1,menu:0,pot:null};
 for(const s of CITY_SUPPLY_SITES){g.interior=at(s);assert.ok(visitCitySupply(g,s.id,save).ok);assert.equal(w.stock[s.good],3);}
 g.interior=at(CITY_PROVISIONS);assert.ok(visitCitySupply(g,'botica',save).ok);
 assert.equal(w.stock.herbs,1);assert.equal(w.stock.water,2);assert.equal(w.stock.medicine,1);
 assert.equal(visitCitySupply(g,'botica',save).ok,false);
 const made=prepareKitchenAction(w,'prepare','grain');
 assert.equal(made.ok,true);assert.equal(made.wallet.stock.grain,1);assert.equal(made.wallet.stock.water,1);
 const packed=prepareKitchenAction(made.wallet,'pack');assert.equal(packed.wallet.stock.meals,3);
 e.tick=36;e.onsite={lia:'market'};const sold=tradeTownGood(e,w,{side:'sell',good:'ore',quantity:1});
 assert.equal(sold.ok,true);assert.equal(w.stock.ore,2);assert.equal(w.coins,sold.coins);
 const current=JSON.stringify(w);assert.equal(visitCitySupply(g,'botica',()=>false).ok,false);assert.equal(JSON.stringify(w),current);
});

test('ações validam alvo, sala, altura, pausa, diário e capacidade antes de mutar a carteira',()=>{
 const s=CITY_SUPPLY_SITES[0],g=makeGame(s);let writes=0;const save=()=>{writes++;return true;};
 for(const changes of [{state:'menu'},{paused:true},{safeZoneOpen:true},{ui:{currentPanel:'records'}},{interior:{id:'sewer',actor:g.interior.actor}},{interior:{id:CITY_ID,actor:actor(0,0)}},{interior:{id:CITY_ID,actor:{...g.interior.actor,h:g.interior.actor.h+2}}}]){
  assert.equal(visitCitySupply({...g,...changes},s.id,save).ok,false);
 }
 assert.equal(visitCitySupply(g,'agua',save).ok,false);
 assert.equal(writes,0);
});

test('suprimentos curam sem ultrapassar vida máxima; sem vida cheia/voo/morte/dupla utilização/erro de persistência',()=>{
 const g=makeGame(CITY_PROVISIONS),w=g.town.wallet;Object.assign(w.stock,{medicine:1,meals:2});g.player={hp:52,maxHp:100};g.safeZoneOpen=true;
 const initial=JSON.stringify(w);assert.equal(useTravelSupply(g,'medicine',()=>false).ok,false);assert.equal(JSON.stringify(w),initial);assert.equal(g.player.hp,52);
 assert.ok(useTravelSupply(g,'medicine',()=>true).ok);assert.equal(g.player.hp,77);assert.equal(w.stock.medicine,0);assert.equal(useTravelSupply(g,'medicine',()=>true).ok,false);
 assert.ok(useTravelSupply(g,'meals',()=>true).ok);assert.equal(g.player.hp,89);
 assert.ok(useTravelSupply(g,'meals',()=>true).ok);assert.equal(g.player.hp,100);assert.equal(useTravelSupply(g,'meals',()=>true).ok,false);
 w.stock.meals=2;g.player.hp=50;g.eagleFlight={};assert.equal(mayUseTravelSupply(g,'meals'),false);
 delete g.eagleFlight;g.player.hp=0;assert.equal(mayUseTravelSupply(g,'meals'),false);
});

test('malhas leves mudam após coleta e reposição e liberam recursos ao sair da sala',()=>{
 const root=new Group(),visual=buildCitySupply(root),g=makeGame(CITY_SUPPLY_SITES[0]);let tris=0;
 for(const e of visual.entries){
  const {s,meshes}=e;for(const m of meshes){assert.ok(m.geometry.boundingSphere.radius<3.5);tris+=m.geometry.attributes.position.count/3;}
  visual.update(s.x,s.z,g.town);assert.ok(meshes[0].visible&&meshes[1].visible&&meshes[2].visible);const readyMaterial=meshes[2].material;assert.ok(readyMaterial);
  if(s===CITY_PROVISIONS)continue;
  g.interior=at(s);assert.ok(visitCitySupply(g,s.id,()=>true).ok);visual.update(s.x,s.z,g.town);
  assert.ok(meshes[0].visible&&!meshes[1].visible&&meshes[2].visible&&meshes[2].material!==readyMaterial);
  g.town.economy.tick+=s.wait;visual.update(s.x,s.z,g.town);assert.ok(meshes[1].visible&&meshes[2].visible);
 }
 assert.ok(tris<6500);visual.dispose();assert.equal(root.children.length,0);
});
