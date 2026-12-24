import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4, Scene, Vector3} from 'three';
import {createTownActors} from '../src/render/three/TownActors.js';
import {surfaceElevation} from '../src/world/Volcano.js';

const viewer={x:0,z:0};
const people=[
  {id:'marina',role:'water',x:5.5,z:-8,yaw:0,moving:true},
  {id:'iara',role:'smith',x:-7,z:-6.5,yaw:Math.PI/2,moving:true},
  {id:'rosa',role:'farmer',x:2,z:3,yaw:0},
  {id:'longe',role:'teacher',x:100,z:0},
  {id:'dentro da câmera',role:'cook',x:0,z:.1},
  {id:'dormindo',role:'hunter',x:3.2,z:3,activity:'dormindo'},
  {id:'inválido',role:'fletcher',x:NaN,z:0},
];

test('moradores usam lotes instanciados, cota do solo e profissões diferentes',()=>{
  const scene=new Scene(),actors=createTownActors(scene);
  assert.equal(actors.update(people,1,viewer),3);
  assert.equal(actors.root.parent,scene);
  const {children}=actors.root;
  assert.equal(children.length,4);
  assert.ok(children.every(m=>m.isInstancedMesh&&!m.castShadow));
  assert.equal(new Set(children.map(o=>o.geometry)).size,4);
  const m=children.find(c=>c.name.endsWith('water')),matrix=new Matrix4();
  m.getMatrixAt(0,matrix);
  const pos=new Vector3().setFromMatrixPosition(matrix);
  // Body height can move a few centimetres to plant the lower foot.
  assert.ok(Math.abs(pos.y-surfaceElevation(people[0].x,people[0].z))<.10);
  assert.equal(pos.x,5.5);assert.equal(pos.z,-8);
  const facing=new Vector3(0,0,1).transformDirection(matrix);
  assert.ok(Math.abs(facing.x)<1e-6&&facing.z<-.999);
  assert.ok(children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)));
  actors.update([people[0]],1,viewer);
  const leg=children[0],vertices=leg.geometry.attributes.position,v=new Vector3();
  let bottom=Infinity;
  for(let i=0;i<2;i++){leg.getMatrixAt(i,matrix);for(let j=0;j<vertices.count;j++)bottom=Math.min(bottom,v.fromBufferAttribute(vertices,j).applyMatrix4(matrix).y);}
  assert.ok(Math.abs(bottom-surfaceElevation(people[0].x,people[0].z))<.005);
  assert.equal(actors.update(people,1,{x:99,z:0}),1);
  assert.equal(m.count,0);
  actors.dispose();assert.equal(scene.children.length,0);
  assert.equal(actors.update(people,0,viewer),0);
});

test('o passo anima sem reconstruir geometria e respeita movimento reduzido',()=>{
  const a=createTownActors(new Scene()),p=people[0],mat=new Matrix4();
  a.update([p],.1,viewer);
  const legs=a.root.children[0],geo=legs.geometry;
  legs.getMatrixAt(0,mat);
  const frame=mat.toArray();
  a.update([p],.4,viewer);legs.getMatrixAt(0,mat);
  assert.notDeepEqual(mat.toArray(),frame);assert.equal(legs.geometry,geo);
  a.update([p],1,viewer,true);legs.getMatrixAt(0,mat);
  const rest=mat.toArray();
  a.update([p],2,viewer,true);legs.getMatrixAt(0,mat);
  assert.deepEqual(mat.toArray(),rest);
  a.dispose();
});

test('muitos moradores não aumentam o custo acima do limite de lotes e figuras',()=>{
  const a=createTownActors(new Scene()),p=Array.from({length:140},(_,i)=>({id:i,role:'constructor',x:3+i*.12,z:2}));
  assert.equal(a.update(p,0,viewer),16);
  assert.equal(a.root.children.length,2);
  const tris=a.root.children.reduce((sum,m)=>sum+m.count*m.geometry.attributes.position.count/3,0);
  assert.ok(tris<7000,tris);
  a.dispose();
});

test('orcs e goblins preservam os ofícios e têm silhuetas de escalas diferentes',()=>{
  const a=createTownActors(new Scene());
  a.update(['smith','orc-smith','goblin-smith','orc-guard'].map(role=>({id:'same',role,x:2,z:3})),0,viewer);
  const mat=new Matrix4();
  const scale=role=>{
    const mesh=a.root.children.find(m=>m.name.endsWith(' · '+role));
    assert.ok(mesh);
    mesh.getMatrixAt(0,mat);
    return {y:new Vector3().setFromMatrixScale(mat).y,vertices:mesh.geometry.attributes.position.count};
  };
  const human=scale('smith'),orc=scale('orc-smith'),goblin=scale('goblin-smith');
  assert.ok(orc.y>human.y&&human.y>goblin.y);
  assert.ok(orc.vertices>human.vertices&&goblin.vertices>human.vertices);
  assert.ok(scale('orc-guard').vertices>0);
  a.dispose();
});
