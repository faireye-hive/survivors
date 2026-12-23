import test from 'node:test';
import assert from 'node:assert/strict';
import {VILLAGE_STREET_PATHS} from '../src/render/three/VillageScenery.js';
import {VILLAGE_FACADES,moveAtFacades,DOORS} from '../src/world/Interiors.js';
import {MARKET_STALLS,SQUARE_WELL,SQUARE_BOUNDS,MARKET_COUNTER} from '../src/world/MarketSquare.js';
import {VILLAGE_MARKET,moveAtVillageWall} from '../src/world/Village.js';
import {NORTH_WELL_BOUNDS} from '../src/world/NorthDistrict.js';
import {WEST_FOUNTAIN_BOUNDS} from '../src/world/VillageDistrict.js';
import {TOWN_ANCHORS,townRoute} from '../src/world/TownLife.js';

const R=16;
const game=unlocked=>({villageActive:true,campaign:{farm:{unlocked}}});
const g=game([]);
const part=(a,b,t,radius)=>({x:(a[0]+(b[0]-a[0])*t)*50,y:(a[1]+(b[1]-a[1])*t)*50,radius});
const expanded=(r,p,rad)=>p.x>r.left-rad&&p.x<r.right+rad&&p.y>r.top-rad&&p.y<r.bottom+rad;
const move=(world,p,q)=>moveAtFacades(p,moveAtVillageWall(world,p,q.x,q.y),p.radius,Boolean(world.table));
const blockers=[...VILLAGE_FACADES,...SQUARE_BOUNDS,NORTH_WELL_BOUNDS,WEST_FOUNTAIN_BOUNDS];
function walk(points,world,r,check){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*20);
    for(let k=0;k<n;k++){
      const p=part(a,b,k/n,r),q=part(a,b,(k+1)/n,r);
      check(p);
      const at=move(world,p,q);assert.ok(Math.hypot(at.x-q.x,at.y-q.y)<.005,'Passagem cortada em '+q.x/50+', '+q.y/50);
    }
  }
}
test('todas as ruas: eixo livre para o herói de raio 16 e passável nas quatro configurações da paliçada',()=>{
  for(const ids of [[],['plot-5'],['plot-6'],['plot-5','plot-6']])
    for(const table of [false,true])for(const route of VILLAGE_STREET_PATHS)walk(route.points,{...game(ids),table},R,p=>{
      assert.ok(!blockers.some(b=>expanded(b,p,R)),'Pavimento dentro da mobília/fachada: '+p.x/50+', '+p.y/50);
    });
});
test('poço e bancas bloqueiam o herói; balcão ainda é alcançável pela praça',()=>{
  for(const s of [...MARKET_STALLS,SQUARE_WELL]){
    const start={x:s.x*50,y:(s.z+1.90)*50,radius:R};
    let p=start;
    for(let k=0;k<50;k++){const q=moveAtVillageWall(g,p,p.x,p.y-3);p={...q,radius:R};}
    assert.ok((p.y-s.z*50)>=R+20,'não atravessa '+s.x);
  }
  assert.deepEqual(VILLAGE_MARKET,MARKET_COUNTER);
  assert.ok(!blockers.some(b=>expanded(b,MARKET_COUNTER,R)));
  assert.ok(Math.hypot(MARKET_COUNTER.x-MARKET_STALLS[0].x*50,MARKET_COUNTER.y-MARKET_STALLS[0].z*50)<85);
  assert.ok(Math.hypot(DOORS.house.x-2.38*50,DOORS.house.y+3.5*50)<DOORS.house.range);
});
test('rota de todos os moradores contorna poço e bancas com folga, inclusive rumo à fazenda',()=>{
  const ids=Object.keys(TOWN_ANCHORS),seen=new Set();
  for(const a of ids)for(const b of ids){
    const path=townRoute(a,b);
    for(let j=1;j<path.length;j++){
      const key=[path[j-1],path[j]].sort().join('/');if(seen.has(key))continue;seen.add(key);
      walk([TOWN_ANCHORS[path[j-1]],TOWN_ANCHORS[path[j]]],g,13,p=>
        assert.ok(!SQUARE_BOUNDS.some(o=>expanded(o,p,13)),'Rota cruza mobília: '+key));
    }
  }
});
