import test from 'node:test';
import assert from 'node:assert/strict';
import {frontierPortal,SANCTUARY_PORTAL,PORTAL_PIERS} from '../src/world/FrontierPortal.js';
import {moveAtVillageWall,villageFootprint} from '../src/world/Village.js';
import {REGIONS} from '../src/storage/Campaign.js';
import {VILLAGE_TREES} from '../src/render/three/Forest.js';
import {surfaceMapView} from '../src/ui/MapProjection.js';
import {TRAIL_ROUTES,trailBlocked} from '../src/world/ValleyTrails.js';
import {inValleyWater} from '../src/world/ValleyRiver.js';
import {TOWN_ANCHORS} from '../src/world/TownLife.js';

const game=(unlocked=[],region=0)=>({villageActive:true,player:{x:0,y:0},campaign:{region,farm:{unlocked}}});
const hit=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y)<p.range;
const radius=16;
function trace(g,from,to){
  let p={x:from[0],y:from[1],radius};const n=Math.ceil(Math.hypot(to[0]-p.x,to[1]-p.y)/2);
  for(let i=1;i<=n;i++){
    const pos=moveAtVillageWall(g,p,from[0]+(to[0]-from[0])*i/n,from[1]+(to[1]-from[1])*i/n);
    p={...pos,radius};
  }
  return [p.x,p.y];
}
test('o mesmo recuo fica fora da estrada, das expansões, do rio e das rotas dos moradores',()=>{
  const portal=SANCTUARY_PORTAL;
  for(const ids of [[],['plot-5'],['plot-6'],['plot-5','plot-6']]){
    const g=game(ids),wall=villageFootprint(g).right;assert.equal(frontierPortal(g),portal);
    assert.ok(wall+100<portal.x);
    for(const y of [-.8,0,.8]){
      assert.deepEqual(trace(g,[wall-90,y*50],[portal.x+100,y*50]),[portal.x+100,y*50]);
      assert.equal(hit(portal,{x:portal.x,y:y*50}),false);
    }
  }
  for(const [x,z] of Object.values(TOWN_ANCHORS))assert.equal(hit(portal,{x:x*50,y:z*50}),false);
  for(const [x,z] of TRAIL_ROUTES.east)assert.equal(hit(portal,{x:x*50,y:z*50}),false);
  for(const {x,z} of VILLAGE_TREES)assert.ok(Math.hypot(x-portal.x/50,z-portal.y/50)>2.25);
  assert.equal(inValleyWater(portal.x/50,portal.y/50,1),false);assert.equal(trailBlocked(portal.x/50,portal.y/50,.8),false);
});
test('pode caminhar até a soleira; os pilares não invadem a pista e só ficam sólidos enquanto o portal está lá',()=>{
  const p=SANCTUARY_PORTAL;
  assert.deepEqual(trace(game(),[p.x,0],[p.x,p.y+40]),[p.x,p.y+40]);
  for(const pier of PORTAL_PIERS){
    const x=(pier.left+pier.right)/2;
    assert.ok(trace(game(),[x,p.y-90],[x,p.y+90])[1]<pier.top-radius+.02);
    assert.deepEqual(trace(game([],1),[x,p.y-90],[x,p.y+90]),[x,p.y+90]);
  }
});
test('o Atlas expandido inclui a passagem mesmo no primeiro save; outros destinos não mudam',()=>{
  const g=game(),p=SANCTUARY_PORTAL;
  for(const player of [{x:0,y:0},{x:p.x,y:p.y-30}]){
    g.player=player;const view=surfaceMapView(g,true);
    assert.equal(view.mode,'village');assert.ok(p.x<view.bounds.right&&p.y<view.bounds.bottom);
  }
  for(let n=1;n<REGIONS.length-1;n++)assert.deepEqual(frontierPortal(game([],n)),{x:n*1800+450,y:0,range:108,yaw:0});
});
