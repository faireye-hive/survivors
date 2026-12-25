import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_SPAWN} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS,CITY_FAUNA_ANIMALS,CITY_FAUNA_SPECIES} from '../src/world/CityFauna.js';
import {CITY_ROAD_LINES,cityRoadDistance} from '../src/world/CityRoads.js';

test('new central wildlife is within sight distance and rural paths remain off the authored roads',()=>{
 assert(CITY_ROAD_LINES.length>=12);
 const near=CITY_FAUNA_ANIMALS.filter(a=>a.path.every(([x,z])=>Math.hypot(x-CITY_SPAWN.x,z-CITY_SPAWN.z)<30));
 assert(near.length>=12,'at least four groups near birth area');
 for(const h of CITY_FAUNA_HABITATS)for(const a of h.animals){
  const radius=CITY_FAUNA_SPECIES[a.species].footprint*a.scale;
  for(let i=0;i<a.path.length;i++){
   const p=a.path[i],q=a.path[(i+1)%a.path.length];
   const steps=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.2);
   for(let k=0;k<=steps;k++){const t=k/Math.max(1,steps);
    assert(cityRoadDistance(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)>=radius-.02,
      h.id+' animal '+a.id+' intersects walking road');
   }
  }
 }
});
