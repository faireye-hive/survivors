import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {buildCityCompassMosaic,CITY_MOSAIC} from '../src/render/three/CityCompassMosaic.js';
import {cityGround,cityWalkHeight} from '../src/world/SantuarioCity.js';
test('mosaic is one walkable static stone surface over the existing crossing, not an obstacle',()=>{
 const root=new Group(),built=buildCityCompassMosaic(root),g=built.mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
 assert.equal(root.children.length,1);assert.equal(built.mesh.castShadow,false);assert.ok(p.count/3<300);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),h=cityGround(x,z);
  assert.ok(Math.hypot(x,z)<=CITY_MOSAIC.radius+1e-5);
  assert.ok(Math.abs(p.getY(i)-h-.062)<1e-5);
  assert.ok(n.getY(i)>.99);
  assert.notEqual(cityWalkHeight({x:x*50,y:z*50,h:h+.055},x,z),null);
 }
 built.dispose();assert.equal(root.children.length,0);
});
