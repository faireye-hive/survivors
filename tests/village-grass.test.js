import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Vector3} from 'three';
import {buildGrassBlades,GrassCover,grassAtTile,grassReserved} from '../src/render/three/Grass.js';
import {villageElevation} from '../src/world/VillageElevation.js';
import {VALLEY_PATHS,distanceToPathEdge} from '../src/render/three/ValleyPaths.js';
import {grassHabitat,RELVA,TUFOS,CAPIM} from '../src/render/three/GrassHabitat.js';
import {riverX,riverBankOuter,inValleyWater} from '../src/world/ValleyRiver.js';

test('blade shapes, colors and distance meshes are distinct, grounded and finite',()=>{
  const sizes=[];
  for(let i=0;i<3;i++){
    const near=buildGrassBlades(i),far=buildGrassBlades(i,true);
    assert.ok(near.attributes.position.count/3>=34&&near.attributes.position.count/3<=40);
    assert.equal(far.attributes.position.count/3,9);
    for(const g of [near,far]){
      assert.ok(g.boundingBox.min.y>=0&&g.boundingBox.max.y<.76);
      for(const name of ['color','normal','position']){
        assert.equal(g.attributes[name].count,g.attributes.position.count);
        assert.ok(g.attributes[name].array.every(Number.isFinite));
      }
      g.dispose();
    }
    sizes.push(near.boundingBox.max.y.toFixed(3));
  }
  assert.ok(+sizes[0]<+sizes[1]&&+sizes[1]<+sizes[2]);
});
test('the village scatter keeps doors, paths, buildings and planted beds clear',()=>{
  for(const [x,z] of [[0,0],[1.5,7],[11,0],[17.7,0],[-2.7,10.96],[7,-9.36],[-6.30,-5.12]])assert.equal(grassReserved(x,z),true);
  const generate=()=>{
    const near=[];
    for(let tx=-11;tx<13;tx++)for(let tz=-10;tz<10;tz++){
      const x=1.92*(tx+.5),z=1.92*(tz+.5);
      near.push(...grassAtTile(tx,tz,x,z,tx<0?'grove':'meadow',true,true));
    }
    return near;
  };
  const patches=generate();
  assert.ok(patches.length>1400);
  assert.deepEqual(patches,generate());
  assert.equal(new Set(patches.map(p=>p.type)).size,3);
  assert.ok(patches.every(p=>!grassReserved(p.x,p.z)));
});
test('local grass is anchored, capped, and does not animate with reduced motion',()=>{
  const root=new Group(),cover=new GrassCover(root);
  cover.begin(0,0,villageElevation);
  for(let tx=-21;tx<21;tx++)for(let tz=-21;tz<21;tz++)
    cover.addTile(tx,tz,tx*1.92,tz*1.92,tx<0?'grove':'meadow',true);
  cover.finish();
  assert.equal(root.children.length,6);
  const p=new Vector3(),m=new Matrix4();
  for(const mesh of root.children){
    assert.ok(mesh.count<=mesh.instanceMatrix.count);
    assert.equal(mesh.castShadow,false);
    for(let i=0;i<mesh.count;i+=41){
      mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);
      assert.ok(Math.abs(p.y-(villageElevation(p.x,p.z)-.011))<.001);
    }
  }
  cover.setWind(34,true);assert.equal(cover.motion.value,0);
  cover.setWind(35,false);assert.equal(cover.wind.value,35);assert.equal(cover.motion.value,1);
  cover.destroy();assert.equal(root.children.length,0);
});

test('o material de cada habitat mantém caminhos, água e acessos livres',()=>{
  for(const path of VALLEY_PATHS){
    for(const [x,z] of path.points.filter((_,i)=>i%7===0)){
      assert.ok(distanceToPathEdge(x,z)<=-path.width+.01);
      assert.equal(grassHabitat(x,z,'meadow',true),null);
    }
  }
  assert.equal(grassHabitat(7,3,'meadow',true).type,RELVA);
  const types=new Set();
  for(let z=-42;z<=56;z+=1.25){
    const mid=riverX(z);
    assert.equal(grassHabitat(mid,z,'grove',true),null);
    for(const side of [-1,1]){
      const w=riverBankOuter(z,side);
      for(let d=-1;d<=1;d+=.25){
        const x=mid+side*(w+d);
        const h=grassHabitat(x,z,'grove',true);
        if(h)types.add(h.type);
        if(h?.type===CAPIM){
          assert.equal(inValleyWater(x,z,.44),false);
          assert.ok(Math.min(Math.abs(z),Math.abs(z-34))>2.45);
        }
      }
    }
  }
  assert.ok(types.has(CAPIM)&&types.has(TUFOS));
});

test('mudar a distância conserva os tufos-base e não carrega uma floresta de malhas',()=>{
  const root=new Group(),cover=new GrassCover(root),poses=[[27,8],[-31,12],[36,38]];
  for(const [x,z] of poses){
    cover.begin(x,z,villageElevation);
    const tx=Math.floor(x/1.92),tz=Math.floor(z/1.92);
    for(let i=tx-20;i<=tx+20;i++)for(let j=tz-20;j<=tz+20;j++){
      const a=(i+.5)*1.92,b=(j+.5)*1.92;
      const far=grassAtTile(i,j,a,b,'meadow',true,false);
      const near=grassAtTile(i,j,a,b,'meadow',true,true);
      assert.deepEqual(far,near.slice(0,far.length));
      cover.addTile(i,j,a,b,'meadow',true);
    }
    cover.finish();
    const triangles=root.children.reduce((n,m)=>n+m.count*m.geometry.attributes.position.count/3,0);
    assert.ok(triangles>20000&&triangles<155000,triangles);
  }
  cover.destroy();
});
