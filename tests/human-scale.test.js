import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,Color,Raycaster} from 'three';
import {worldHero,eyeHeight} from '../src/render/three/assets/HumanScale.js';
import {stampSanctuaryBuilding} from '../src/render/three/assets/SanctuaryBuildings.js';
import {WEST_HOMES} from '../src/world/VillageDistrict.js';

import {createVillageScenery,createNorthDistrict} from '../src/render/three/VillageScenery.js';
import {createHouseInterior} from '../src/render/three/assets/HouseInterior.js';
import {NORTH_HOMES} from '../src/world/NorthDistrict.js';
import {villageElevation} from '../src/world/VillageElevation.js';

// Sample the exported teal door itself, not a design constant or the building AABB.
function measureDoor(name,placement={}){
  const parts={structure:[[],[],[]],glow:[[],[],[]]};
  stampSanctuaryBuilding(parts,name,{x:0,z:0,...placement});
  const [p,,colors]=parts.structure,tint=new Color('#356f6d'),points=[];
  for(let i=0;i<p.length;i+=3){
    if(Math.abs(colors[i]-tint.r)+Math.abs(colors[i+1]-tint.g)+Math.abs(colors[i+2]-tint.b)<1e-6)
      points.push(new Vector3(p[i],p[i+1],p[i+2]));
  }
  assert.ok(points.length>12);
  return new Box3().setFromPoints(points);
}
test('three playable rigs stand at adult scale; camera matches each neutral face, not headwear',()=>{
  for(const [id,eyeOffset] of [['guardian',.014],['ranger',.026],['mage',.032]]){
    const hero=worldHero(id),body=new Box3().setFromObject(hero,true),
      pupil=hero.userData.rig.head.localToWorld(new Vector3(0,eyeOffset,0));
    assert.ok(body.max.y>1.78&&body.max.y<2.01&&Math.abs(body.min.y)<.015,id);
    assert.ok(Math.abs(pupil.y-eyeHeight(id))<.01&&eyeHeight(id)>=1.60&&eyeHeight(id)<1.75,id);
    assert.ok(body.max.y-pupil.y>.1,id);
  }
});
test('main and western cottage doors keep human headroom, as does the atlas school',()=>{
  for(const [model,lot] of [['academy',{}],['cottage',{}],...WEST_HOMES.map(h=>['cottage',{w:h.w,d:h.d,h:h.h,turn:h.turn}])]){
    const b=measureDoor(model,lot);
    // Real arch centre measured from the top of its 9 cm doorstep.
    assert.ok(b.max.y-.09>2.08&&b.max.y-.09<2.23);
    assert.ok(b.max.x-b.min.x>.94&&b.max.x-b.min.x<1.16);
  }
});

test('real northern lintels and workshop porch clear an adult; dining set matches seated use',()=>{
  const village=createVillageScenery(),north=createNorthDistrict(),house=createHouseInterior();
  const ray=(root,x,y,z,dir)=>new Raycaster(new Vector3(x,y,z),new Vector3(0,dir,0))
    .intersectObject(root,true)[0]?.point.y;
  for(const scene of [village,north,house])scene.updateMatrixWorld(true);
  const x=-6.30,z=-3.804,clearance=ray(village,x,1,z,1)-ray(village,x,1,z,-1);
  assert.ok(clearance>2.08&&clearance<2.18);
  for(const h of NORTH_HOMES.filter(h=>h.id!=='escola')){
    const y=villageElevation(h.x,h.z);
    const top=ray(north,h.x+.06,y+1.21,h.z+h.d/2+.126,1)-y;
    assert.ok(top>2.12&&top<2.23,h.id);
  }
  const table=ray(house,4.14,1.8,-.57,-1),seat=ray(house,2.48,1,-.55,-1);
  assert.ok(table>.73&&table<.80&&seat>.43&&seat<.49);
  assert.ok(table-seat>.27&&table-seat<.34);
});
