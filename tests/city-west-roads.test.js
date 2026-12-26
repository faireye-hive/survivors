import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {WEST_ROADS,WEST_ROCKS,WEST_WALLS,WEST_BRAZIER,WEST_DISCOVERY,WEST_WAYSTONES,westRoadBlocked,westRoadReserve} from '../src/world/CityWestRoads.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../src/world/CityRoads.js';
import {cityGround,cityWalkHeight,moveInCity,CITY_UNIT as U,CITY_BOUNDS} from '../src/world/SantuarioCity.js';
import {buildCityWestRoadScene} from '../src/render/three/CityWestRoadScene.js';
const actor=(x,z)=>({x:x*U,y:z*U,h:cityGround(x,z)+.055});
const walk=(a,x,z)=>{const b=moveInCity(a,x*U-a.x,z*U-a.y);assert.ok(Math.hypot(b.x/U-x,b.y/U-z)<.06,[x,z]+' bloqueado');return b;};
test('Poente: circuito liga a estrada oeste à Mina, com mais de 60 m, toda largura transitável e declive suave',()=>{
 let p=actor(-94,1.5),length=0,grade=0;
 for(const r of WEST_ROADS){
  const line=CITY_ROAD_LINES.find(a=>a.id===r.id);assert.ok(line);
  p=actor(...line.points[0]);
  for(let i=0;i<line.points.length;i++){
   const [x,z]=line.points[i],a=line.points[Math.max(0,i-1)],b=line.points[Math.min(line.points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);
   for(const f of [-.5,-.25,0,.25,.5]){
    const off=f*r.width,xx=x-dz/d*off,zz=z+dx/d*off;
    assert.ok(xx>CITY_BOUNDS.left&&xx<CITY_BOUNDS.right&&zz>CITY_BOUNDS.top&&zz<CITY_BOUNDS.bottom);
    assert.ok(westRoadReserve(xx,zz));assert.notEqual(cityWalkHeight(actor(xx,zz),xx,zz),null,[r.id,xx,zz].join(' '));
   }
   p=walk(p,x,z);
   if(i){const prev=line.points[i-1],l=Math.hypot(x-prev[0],z-prev[1]);length+=l;grade=Math.max(grade,Math.abs(cityGround(x,z)-cityGround(...prev))/l);}
  }
 }
 assert.ok(length>60&&length<80,length);assert.ok(grade<.33,grade);assert.ok(cityRoadDistance(WEST_DISCOVERY.x,WEST_DISCOVERY.z)<=0);
 const main=CITY_ROAD_LINES.find(r=>r.id===WEST_ROADS[0].id);
 const join=CITY_ROAD_LINES.find(r=>r.id==='trilha-ambar');
 assert.ok(join.points.some(p=>Math.hypot(p[0]-main.points.at(-1)[0],p[1]-main.points.at(-1)[1])<.25));
});
test('Poente: mirante acessível, rochas, marcos e alvenaria têm colisão e não bloqueiam a circulação',()=>{
 for(const s of [...WEST_ROCKS,...WEST_WALLS,...WEST_WAYSTONES,WEST_BRAZIER]){
  assert.ok(westRoadBlocked(s.x,s.z));assert.equal(cityWalkHeight(actor(s.x,s.z),s.x,s.z),null);
 }
 let p=actor(-86,-38);for(const [x,z] of WEST_ROADS[1].knots)p=walk(p,x,z);
 assert.ok(Math.hypot(p.x/U-WEST_DISCOVERY.x,p.y/U-WEST_DISCOVERY.z)<.06);
 p=walk(p,-87.2,-42.05);p=walk(p,-86.9,-42.7);p=walk(p,-87.2,-41.1);
});
test('Poente: modelos estáticos em lotes delimitados, sem luz ou sombra adicional',()=>{
 const room=new Group(),built=buildCityWestRoadScene(room);
 let tris=0,meshes=0;built.root.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert.equal(o.castShadow,false);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));}assert.ok(!o.isLight);});
 assert.ok(tris<11000,tris);assert.ok(meshes<30,meshes);built.dispose();assert.equal(room.children.length,0);
});
