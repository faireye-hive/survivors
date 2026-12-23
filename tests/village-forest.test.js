import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene,Matrix4,Vector3 } from 'three';
import { Terrain } from '../src/render/three/Environment.js';
import { treeAtTile,VILLAGE_TREES } from '../src/render/three/Forest.js';
import { surfaceElevation } from '../src/world/Volcano.js';
import { villagePathCoverage } from '../src/render/three/VillageScenery.js';
import { World } from '../src/world/World.js';

test('four distinct grounded tree models with finite color/normal data and lighter far silhouettes',()=>{
  const scene=new Scene(),world=new Terrain(scene),forest=world.forest;
  assert.deepEqual(forest.detailed.map(a=>a.id),['cedar','fir','oak','birch']);
  const dims=forest.detailed.map(({geometry},i)=>{
    const pos=geometry.attributes.position;
    const tris=(geometry.index?.count??pos.count)/3;
    const coarse=forest.batches[i].far.mesh.geometry;
    const farTris=(coarse.index?.count??coarse.attributes.position.count)/3;
    assert.ok(farTris<=100&&farTris<tris*.18);
    assert.ok(Math.abs(geometry.boundingBox.max.y-coarse.boundingBox.max.y)<.28);
    assert.ok(tris>160&&tris<=925);
    assert.ok(geometry.boundingBox.min.y>=-.10&&geometry.boundingBox.min.y<.08);
    assert.ok(geometry.boundingBox.max.y>=2.5&&geometry.boundingBox.max.y<=5.6);
    for(const name of ['normal','color']){
      assert.equal(geometry.attributes[name].count,pos.count);
      assert.ok(geometry.attributes[name].array.every(Number.isFinite));
    }
    return geometry.boundingBox.getSize(new Vector3()).toArray();
  });
  assert.equal(new Set(dims.map(v=>v.map(x=>x.toFixed(1)).join(':'))).size,4);
  world.destroy();assert.equal(scene.children.length,0);
});

test('forest choices are deterministic and keep village doors and paths free of trunks',()=>{
  const scene=new Scene(),terrain=new Terrain(scene);
  const g={player:{x:30,y:70},villageActive:true,world:new World(173),campaign:{region:0,fortresses:[{}]}};
  const s=new Set();let near=0,far=0;
  terrain.update(g);
  const m=new Matrix4(),at=new Vector3();
  for(const [i,levels] of terrain.forest.batches.entries())for(const [type,{mesh}] of Object.entries(levels)){
    (type==='near'?near+=mesh.count:far+=mesh.count);
    if(mesh.count)s.add(i);
    assert.ok(mesh.count<=mesh.instanceMatrix.count);
    assert.equal(mesh.castShadow,type==='near');
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,m);at.setFromMatrixPosition(m);
      assert.ok(Math.abs(at.y-surfaceElevation(at.x,at.z))<.001);
      assert.ok(villagePathCoverage(at.x,at.z)<.16);
      assert.equal(Math.hypot(at.x-terrain.forest.x,at.z-terrain.forest.z)<=20,type==='near');
    }
  }
  assert.equal(s.size,4);
  // Seed 173: building the protected western block replaces 16 wilderness roots
  // with two courtyard trees, without increasing the 33,050-triangle budget.
  assert.equal(near+far,140);assert.ok(near>0&&far>0);
  const tris=terrain.forest.batches.flatMap(b=>[b.near.mesh,b.far.mesh])
    .reduce((n,m)=>n+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
  assert.ok(tris<=33050); // previous forest: 33,050 triangles at this pose
  assert.ok(VILLAGE_TREES.every(p=>villagePathCoverage(p.x,p.z)<.15));
  const one=Array.from({length:20},(_,i)=>treeAtTile(i,-12,i*1.92,-23.04,true));
  assert.deepEqual(one,Array.from({length:20},(_,i)=>treeAtTile(i,-12,i*1.92,-23.04,true)));
  assert.ok(new Set(one.filter(Boolean).map(p=>p.angle)).size>4);
  terrain.destroy();
});

test('painted crowns keep Blender smooth normals while trunks and firs retain hard facets',()=>{
  const world=new Terrain(new Scene());
  try{
    const smoothCount=geometry=>{
      const n=geometry.getAttribute('normal');let smooth=0;
      const a=new Vector3(),b=new Vector3();
      for(let i=0;i<n.count;i+=3){
        a.fromBufferAttribute(n,i);b.fromBufferAttribute(n,i+1);
        assert.ok(a.lengthSq()>.90&&b.lengthSq()>.90,'no invalid baked normal');
        if(a.distanceToSquared(b)>.005)smooth++;
      }
      return smooth;
    };
    assert.equal(smoothCount(world.forest.detailed[0].geometry),0);
    assert.equal(smoothCount(world.forest.detailed[1].geometry),0);
    for(const {geometry} of world.forest.detailed.slice(2))assert.ok(smoothCount(geometry)>100);
  }finally{world.destroy();}
});

test('a single small alpha-tested brush supplies the silhouette; no blended per-tree draw batches',()=>{
  const world=new Terrain(new Scene());
  try{
    const forest=world.forest,{material}=forest,{data,width,height}=material.map.image;
    assert.equal(material.transparent,false);assert.ok(material.alphaTest>0);
    assert.equal(width,96);assert.equal(height,96);
    const alpha=Array.from(data.filter((_,i)=>i%4===3));
    assert.ok(alpha.includes(0)&&alpha.includes(255));
    assert.equal(data[(4+4*width)*4+3],255,'wood samples the reserved opaque texel');
    for(const [i,{near,far}] of forest.batches.entries()){
      assert.equal(near.mesh.material,material);assert.equal(far.mesh.material,material);
      const uv=near.mesh.geometry.attributes.uv;
      assert.equal(uv.count,near.mesh.geometry.attributes.position.count);
      assert.equal(uv.array.some(n=>n>.20),i>1,'only near broadleaf crowns use textured sprays');
      assert.equal(far.mesh.geometry.attributes.uv.array.some(n=>n>.20),false);
    }
  }finally{world.destroy();}
});
