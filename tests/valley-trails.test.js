import test from 'node:test';
import assert from 'node:assert/strict';
import {CatmullRomCurve3,Vector3} from 'three';
import {VALLEY_SITES,moveAtValleySurface,nearValleyPoint} from '../src/world/Valley.js';
import {moveAtVillageWall} from '../src/world/Village.js';
import {TRAIL_ROUTES,TRAIL_SHAPES,trailElevation,trailRatio} from '../src/world/ValleyTrails.js';
import {surfaceElevation} from '../src/world/Volcano.js';
import {createTrailCuts} from '../src/render/three/assets/TrailCuts.js';

const world=(x,z)=>({x:x*50,y:z*50}),game={villageActive:true,farm:{plots:[]}};
const entries={west:'abbey',east:'cistern',southeast:'estelas'};
for(const [name,points] of Object.entries(TRAIL_ROUTES)){
  test('trilha '+name+' acompanha o relevo e chega à ruína sem atravessar obstáculos',()=>{
    const c=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)));
    const positions=c.getSpacedPoints(Math.ceil(c.getLength()*10));
    let p=world(positions[0].x,positions[0].z),high=0;
    for(const n of positions.slice(1)){
      const next=world(n.x,n.z),gate=moveAtVillageWall(game,p,next.x,next.y);
      p=moveAtValleySurface(p,gate,16);
      assert.ok(Math.hypot(p.x-next.x,p.y-next.y)<.1,name+' at '+n.x+','+n.z);
      const h=surfaceElevation(n.x,n.z);assert.ok(Number.isFinite(h));
      high=Math.max(high,h);
    }
    assert.ok(high>.75);
    assert.ok(nearValleyPoint(p,VALLEY_SITES[entries[name]]));
  });
}
test('lagos, troncos, escombros e bordas de fendas bloqueiam o movimento',()=>{
  for(const f of TRAIL_SHAPES){
    const dist=Math.max(f.rx,f.rz)+1.8;
    const p=world(f.x,f.z+dist),next=world(f.x,f.z);
    const q=moveAtValleySurface(p,next,16);
    assert.ok(trailRatio(f,q.x/50,q.y/50,.319)>=1,f.id);
  }
});
test('interpolação acompanha os triângulos do terreno sem afetar praça, ponte ou fazenda',()=>{
  for(const [x,z] of [[0,0],[0,12],[8,18],[31,0],[29,34],[-53,-27]]){
    assert.equal(trailElevation(x,z),0);
  }
});
test('as fendas têm profundidade e as lagoas respeitam o modo de movimento reduzido',()=>{
  const group=createTrailCuts();
  const deepest=Math.min(...group.children.map(m=>{
    m.geometry.computeBoundingBox();
    return m.geometry.boundingBox.min.y;
  }));
  assert.ok(deepest< -5);
  const water=group.children.find(m=>m.material.uniforms?.phase);
  group.userData.update(6,false);assert.equal(water.material.uniforms.phase.value,6);
  group.userData.update(6,true);assert.equal(water.material.uniforms.phase.value,0);
});
