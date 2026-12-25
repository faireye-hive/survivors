import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PLAZA_DETAILS,buildSantuarioPlazaDetails} from '../src/render/three/SantuarioPlazaDetails.js';
import {cityGround,cityWalkHeight,CITY_UNIT,CITY_STORY_WELL,CITY_STATIONS,nearCityStoryWell} from '../src/world/SantuarioCity.js';

test('market detail batches remain grounded, bounded and inside existing navigation footprints',()=>{
  const room=new T.Group(),details=buildSantuarioPlazaDetails(room);
  assert.equal(details.entries.length,6);
  assert.equal(room.children.length,1);
  assert.equal(details.group.children.length,6);
  assert.equal(new Set(details.entries.map(e=>e.mesh.material)).size,1);
  assert.ok(details.entries.reduce((n,e)=>n+e.triangles,0)<27_000);
  for(const {mesh,p,triangles} of details.entries){
    const geom=mesh.geometry,pos=geom.getAttribute('position'),color=geom.getAttribute('color');
    assert.equal(pos.count/3,triangles);
    assert.equal(pos.count,color.count);assert.ok(geom.boundingSphere.radius<2.0);
    assert.equal(mesh.position.y,cityGround(p.x,p.z));
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      assert.ok(Number.isFinite(x+y+z)&&y>=.005&&y<=2.86);
      if(y<2.10){
        // The slight overhang at stall post corners is already covered by
        // the actor's 28cm collision radius; this validates the actual grid.
        const xx=x+p.x,zz=z+p.z;
        const actor={x:xx*CITY_UNIT,y:zz*CITY_UNIT,h:cityGround(xx,zz)+.055};
        assert.equal(cityWalkHeight(actor,xx,zz),null);
      }
    }
  }
  details.update(0,0);
  assert.ok(details.entries.every(e=>e.mesh.visible&&e.mesh.castShadow));
  details.update(39,0);
  assert.ok(details.entries.every(e=>e.mesh.visible&&!e.mesh.castShadow));
  details.update(100,0);
  assert.ok(details.entries.every(e=>!e.mesh.visible&&!e.mesh.castShadow));
  details.dispose();assert.equal(room.children.length,0);
});
test('plaza interaction coordinates and axial walking corridor are preserved',()=>{
  for(let z=-16;z<=16;z+=.5)for(const x of [-2,-1,0,1,2]){
    assert.notEqual(cityWalkHeight({x:x*CITY_UNIT,y:z*CITY_UNIT,h:cityGround(x,z)+.055},x,z),null);
  }
  const story={x:CITY_STORY_WELL.x*CITY_UNIT,y:CITY_STORY_WELL.z*CITY_UNIT,h:cityGround(CITY_STORY_WELL.x,CITY_STORY_WELL.z)+.055};
  assert.equal(nearCityStoryWell(story),true);
  assert.notEqual(cityWalkHeight(story,CITY_STORY_WELL.x,CITY_STORY_WELL.z),null);
  const {x,z}=CITY_STATIONS.market;assert.notEqual(cityWalkHeight({x:x*CITY_UNIT,y:z*CITY_UNIT,h:cityGround(x,z)+.055},x,z),null);
});
