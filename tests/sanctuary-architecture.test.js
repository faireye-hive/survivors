import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureTriangles as budget,stampSanctuaryBuilding as stamp} from '../src/render/three/assets/SanctuaryBuildings.js';
import {DOORS,moveAtFacades} from '../src/world/Interiors.js';
const parts=()=>({structure:[[],[],[]],glow:[[],[],[]]});

test('Blender façades emit finite flat-normal triangles without individual object draws',()=>{
  for(const name of ['cottage','academy']){
    let batches=parts();
    stamp(batches,name,{x:0,z:0});
    let n=0;
    for(const [verts,normals,colors] of Object.values(batches)){
      assert.ok(verts.length>0);assert.equal(verts.length,normals.length);assert.equal(verts.length,colors.length);
      assert.ok([...verts,...colors].every(Number.isFinite));
      for(let i=0;i<normals.length;i+=3)assert.ok(Math.abs(Math.hypot(normals[i],normals[i+1],normals[i+2])-1)<1e-5);
      n+=verts.length/9;
    }
    assert.equal(n,budget[name]);assert.ok(n<2200);
  }
});
test('west lot orientation rotates all geometry; model scaling does not mirror the winding',()=>{
  let a=parts(),b=parts();stamp(a,'cottage',{x:0,z:0});stamp(b,'cottage',{x:2,z:3,y:1,turn:true});
  for(const type of Object.keys(a)){
    for(let i=0;i<a[type][0].length;i+=3){
      const av=a[type][0],bv=b[type][0],n=a[type][1],q=b[type][1];
      assert.ok(Math.abs(av[i]+bv[i]-2)<1e-8&&Math.abs(bv[i+1]-av[i+1]-1)<1e-8&&Math.abs(av[i+2]+bv[i+2]-3)<1e-8);
      assert.ok(Math.abs(n[i]+q[i])<1e-8&&Math.abs(n[i+1]-q[i+1])<1e-8&&Math.abs(n[i+2]+q[i+2])<1e-8);
    }
  }
});
test('the cottage doorstep remains within reach at the original solid façade',()=>{
  const stop=moveAtFacades({x:119,y:-130},{x:119,y:-290},16);
  assert.ok(Math.hypot(stop.x-DOORS.house.x,stop.y-DOORS.house.y)<DOORS.house.range);
  const step={x:2.37*50,z:(-5.13+2.41/2+.14)*50};
  assert.ok(Math.abs(step.x-DOORS.house.x)<1&&Math.abs(step.z-DOORS.house.y)<4);
});
