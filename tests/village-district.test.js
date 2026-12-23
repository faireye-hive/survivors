import test from 'node:test';
import assert from 'node:assert/strict';
import {WEST_HOMES,WEST_FACADES,WEST_FOUNTAIN,WEST_STREETS,districtReserved} from '../src/world/VillageDistrict.js';
import {VILLAGE_BASE,moveAtVillageWall,villageFootprint} from '../src/world/Village.js';
import {VILLAGE_GARDENS,gardenRamp} from '../src/world/VillageGardens.js';
import {moveAtFacades} from '../src/world/Interiors.js';
import {insideFortress} from '../src/world/FortressBounds.js';
import {surfaceMapView} from '../src/ui/MapProjection.js';
import {TRAIL_ROUTES,trailElevation,trailBlocked} from '../src/world/ValleyTrails.js';
import {villagePathCoverage} from '../src/render/three/VillageScenery.js';
import {villageElevation} from '../src/world/VillageElevation.js';

const game={villageActive:true,campaign:{fortresses:[{}],farm:{unlocked:[]}},player:{x:-1000,y:28}};

test('western block belongs to the protected city and the accurate city map',()=>{
  const f=villageFootprint(game),map=surfaceMapView(game,true);
  assert.equal((VILLAGE_BASE.right-VILLAGE_BASE.left)/50,32.5);
  assert.equal((f.right-f.left)/50,44.5);
  assert.equal(f.bottom,350);
  assert.equal(map.mode,'village');
  assert.ok(map.bounds.left<f.left&&insideFortress(game,game.player));
  assert.equal(moveAtVillageWall(game,game.player,VILLAGE_BASE.left-5,28).x,game.player.x);
  for(const [j,h] of WEST_HOMES.entries()){
    const b=WEST_FACADES[j],g=VILLAGE_GARDENS.find(g=>g.id===h.id);
    assert.ok(g&&g.x0*50>f.left&&g.z0*50>f.top&&g.z1*50<f.bottom);
    assert.equal(gardenRamp(g,h.x,h.turn?g.z0:g.z1),0);
    assert.ok(districtReserved(h.x,h.z)&&insideFortress(game,{x:h.x*50,y:h.z*50}));
    const start={x:h.x*50,y:h.turn?b.top-35:b.bottom+35};
    const stopped=moveAtFacades(start,{x:start.x,y:h.z*50});
    assert.ok(h.turn?stopped.y<b.top:stopped.y>b.bottom);
    assert.ok(trailElevation(h.x,h.z)<villageElevation(h.x,h.z));
  }
});

test('new lane and branches remain walkable and the valley path bypasses the wall',()=>{
  for(const {points} of WEST_STREETS)for(const [x,z] of points)
    assert.ok(villagePathCoverage(x,z)>.8&& !trailBlocked(x,z,.32));
  for(const [a,b] of TRAIL_ROUTES.west.slice(1).map((b,i)=>[TRAIL_ROUTES.west[i],b])){
    for(let j=0;j<=20;j++){
      const x=a[0]+(b[0]-a[0])*j/20,z=a[1]+(b[1]-a[1])*j/20;
      assert.ok(x<VILLAGE_BASE.left/50-1||z>VILLAGE_BASE.bottom/50+1);
    }
  }
  const {x,z}=WEST_FOUNTAIN;
  const p={x:x*50,y:(z+1.25)*50};
  assert.ok(moveAtFacades(p,{x:p.x,y:z*50}).y>z*50);
});
