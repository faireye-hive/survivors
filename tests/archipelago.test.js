import test from 'node:test';
import assert from 'node:assert/strict';
import {FERRY,ISLES,SEA_LIMIT,boatOK,footOK,berth,pierEnd,notePoint,landing,newSeaRoom,tickSea,seaAction,seaTarget,
  readSeaBook,recordSea,seaXPDiscoveries,habitat} from '../src/world/Archipelago.js';
import {riverAllowsFoot} from '../src/world/ValleyRiver.js';
import {buildArchipelago} from '../src/render/three/assets/ArchipelagoScenery.js';
import {getAdventureStatus} from '../src/storage/AdventureRpg.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const stick=(r,x=0,y=0,steps=1)=>{for(let j=0;j<steps;j++)tickSea(r,1/60,{x,y},{x,y});};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function sail(r,p){
  for(let t=0;t<1700;t++){const b=r.boat,d=Math.hypot(b.x-p.x,b.z-p.z);
    if(d<.85){stick(r,0,0,75);return;}
    const angle=wrap(Math.atan2(p.x-b.x,-(p.z-b.z))-b.yaw);
    stick(r,Math.min(1,Math.max(-1,angle*4)),Math.abs(angle)>.38?0:-Math.min(1,d/6));}
  assert.fail('route did not reach its destination');
}
function walk(r,p){
  for(let t=0;t<500;t++){const dx=p.x-r.actor.x/50,dz=p.z-r.actor.y/50,d=Math.hypot(dx,dz);
    if(d<.20)return;stick(r,dx/d,dz/d);}
  assert.fail('footpath did not reach its destination');
}
test('o atracadouro fica em margem transitável e cada ilha tem praia, convés e habitat próprios',()=>{
  assert.ok(riverAllowsFoot(FERRY.x/50,FERRY.y/50,.32));
  for(const i of ISLES){const p=berth(i),l=landing(i);assert.ok(boatOK(p.x,p.z));assert.ok(footOK(i,l.x,l.z));
    assert.equal(boatOK(i.x,i.z),false);assert.equal(footOK(i,i.x+20,i.z),false);assert.equal(habitat(i.x,i.z),i);}
});
test('roteiro completo no leme: porto, duas ilhas a pé, retorno e uma recompensa por descoberta',()=>{
  const s=memory(),r=newSeaRoom(readSeaBook(s));assert.equal(seaTarget(r).key,'board');
  assert.equal(seaAction(r,'cast'),null);seaAction(r,'board');
  for(const island of [ISLES[1],ISLES[2],ISLES[0]]){
    // Sail around the southern sides of the islands; never teleport across sand.
    if(island.id==='farol')sail(r,{x:10,z:1});
    if(island.id==='porto')sail(r,{x:2,z:1});
    const dock=berth(island),approach={x:dock.x,z:dock.z+island.side*5.2};
    sail(r,approach);assert.equal(seaTarget(r).key,'cast');seaAction(r,'cast',()=>0);
    stick(r,0,0,90);seaAction(r,'reel',()=>0,s);
    sail(r,dock);assert.equal(seaTarget(r).key,'land');seaAction(r,'land');assert.equal(r.ashore,island.id);
    walk(r,{x:island.x,z:island.z+island.side*5.5});walk(r,notePoint(island));assert.equal(seaTarget(r).key,'study');
    seaAction(r,'study',()=>0,s);const xp=seaXPDiscoveries(r.book);seaAction(r,'study',()=>0,s);assert.equal(seaXPDiscoveries(r.book),xp);
    if(island.id==='porto'){walk(r,{x:3.1,z:island.z-2});assert.equal(seaAction(r,'home').leave,true);break;}
    walk(r,{x:island.x,z:island.z+island.side*5.5});walk(r,landing(island));seaAction(r,'board');
  }
  assert.equal(r.book.secret,true);assert.equal(r.book.fish.length,3);assert.equal(r.book.notes.length,3);assert.deepEqual(readSeaBook(s),r.book);
});
test('limites e cais bloqueiam, a linha é manual, interrompê-la ou atrasar não registra espécie',()=>{
  const r=newSeaRoom(),dock=ISLES[0];seaAction(r,'board');stick(r,0,1,600);
  assert.ok(boatOK(r.boat.x,r.boat.z));assert.ok(r.boat.z<pierEnd(dock).z);stick(r,0,-1,1500);
  assert.ok(r.boat.z>-SEA_LIMIT);assert.ok(r.boat.z<-SEA_LIMIT+1);stick(r,0,0,120);
  seaAction(r,'cast',()=>0);assert.match(seaAction(r,'reel').text,/vazia/);assert.equal(r.book.fish.length,0);
  seaAction(r,'cast',()=>0);stick(r,0,0,250);assert.equal(r.cast,null);assert.equal(r.book.fish.length,0);
});
test('rascunho de pescaria não persiste e a carta não sobrescreve formatos futuros',()=>{
  const s=memory();s.setItem('cronicas_eter_carta_nautica_v1','{"v":5}');const b=readSeaBook(s);
  assert.ok(recordSea(b,'notes','coral',s));assert.deepEqual(readSeaBook(s),{notes:[],fish:[],secret:false});
  assert.equal(s.getItem('cronicas_eter_carta_nautica_v1'),'{"v":5}');
  const good=memory();Object.defineProperty(globalThis,'localStorage',{value:good,configurable:true});
  try {const xp=getAdventureStatus().totalXp;recordSea(b,'fish',ISLES[0].fish,good);
    const after=getAdventureStatus().totalXp;assert.ok(after>xp);recordSea(b,'fish',ISLES[0].fish,good);assert.equal(getAdventureStatus().totalXp,after);}
  finally{delete globalThis.localStorage;}
});
test('cena sem WebGL compila a mesma frota e não cria objetos a cada quadro',()=>{
  const a=buildArchipelago(),r=newSeaRoom(),nodes=[];
  a.room.traverse(o=>{if(o.isMesh)nodes.push(o);});
  assert.ok(nodes.length<48);assert.ok(nodes.some(o=>o.name.includes('Marola')));
  a.update(r,false);a.update(r,true);let n=0;a.room.traverse(o=>{if(o.isMesh)n++;});assert.equal(n,nodes.length);
});

test('polimento costeiro permanece agrupado e abaixo de 35 mil triângulos estáticos',()=>{
  const a=buildArchipelago();let meshes=0,triangles=0;
  a.room.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});
  assert.ok(meshes<30);assert.ok(triangles<35000);
  assert.ok(triangles>10000);
});
