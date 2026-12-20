import test from 'node:test';
import assert from 'node:assert/strict';
import {RIVER as R,riverX,riverHalfWidth,riverBankOuter,riverWaterLevel,riverBed,riverFordHeight,riverAllowsFoot} from '../src/world/ValleyRiver.js';
import {surfaceElevation,undisturbedElevation} from '../src/world/Volcano.js';
import {moveAtValleySurface} from '../src/world/Valley.js';
import {SEWER_EXITS} from '../src/world/Sewer.js';
import {createValleyRiver} from '../src/render/three/assets/ValleyRiver.js';

test('o leito fica abaixo da água e as duas margens sobem até o terreno',()=>{
  for(const z of [-40,-21,-8,8.8,17,30,34,45,56]){
    const x=riverX(z),water=riverWaterLevel(z);
    assert.ok(water<=-1.07);
    assert.ok(riverBed(x,z,0)<water-.89);
    for(const side of [-1,1]){
      const shore=x+side*riverHalfWidth(z,side),lip=x+side*riverBankOuter(z,side);
      assert.ok(Math.abs(riverBed(shore,z,0)-water)<.00001);
      assert.ok(surfaceElevation(lip,z)>water+.96);
      const land=lip+side*.18;
      assert.equal(surfaceElevation(land,z),undisturbedElevation(land,z));
    }
  }
  assert.ok(riverHalfWidth(R.coveAt,1)>riverHalfWidth(R.coveAt,-1)+2);
});

test('a ponte fica seca e o vau desce suavemente sem passar por dentro da água',()=>{
  for(const z of [R.bridgeZ,R.fordZ]){
    let last=0;
    for(let i=0;i<=100;i++){
      const x=riverX(z)-5+i*.1,h=surfaceElevation(x,z);
      assert.ok(i===0||Math.abs(h-last)<.13,[z,x,h,last]);
      assert.ok(h>riverWaterLevel(z)+.28);
      last=h;
    }
    const x=riverX(z),a={x:(x-6)*50,y:z*50},b={x:(x+6)*50,y:z*50};
    assert.ok(Math.abs(moveAtValleySurface(a,b,16).x-b.x)<.00001);
  }
  assert.equal(surfaceElevation(riverX(0),0),.095);
  assert.equal(surfaceElevation(riverX(34),34),riverFordHeight(riverX(34),34));
  for(const z of [-22,4,9,16,31,39,56]){
    const x=riverX(z),a={x:(x-6)*50,y:z*50},b={x:(x+8)*50,y:z*50};
    assert.equal(riverAllowsFoot(x,z,.32),false);
    assert.ok(moveAtValleySurface(a,b,16).x<x*50);
  }
});

test('a malha tem leito, margens, água rebaixada e margem rasa do vau',()=>{
  const scene=createValleyRiver();
  assert.equal(scene.children.length,3);
  const [bed,water,ford]=scene.children.map(mesh=>mesh.geometry.attributes.position);
  assert.ok(Math.min(...bed.array.filter((_,i)=>i%3===1))< -2);
  assert.ok(Math.min(...water.array.filter((_,i)=>i%3===1))< -1.06);
  assert.ok(Math.max(...ford.array.filter((_,i)=>i%3===1))> -1);
  for(const mesh of scene.children){
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
    assert.ok(mesh.userData.ownGeometry&&mesh.userData.ownMaterial);
  }
  scene.userData.update(8,false);assert.equal(scene.children[1].material.uniforms.time.value,8);
  scene.userData.update(9,true);assert.equal(scene.children[1].material.uniforms.time.value,0);
  scene.children.forEach(mesh=>{mesh.geometry.dispose();mesh.material.dispose();});
});

test('a saída sudeste do esgoto está na margem seca em vez de no vau',()=>{
  const {x,y}=SEWER_EXITS.find(e=>e.id==='east').surface;
  const mx=x/50,z=y/50;
  assert.ok(mx<riverX(z)-riverBankOuter(z,-1)-.45);
  assert.ok(surfaceElevation(mx,z)>=0);
});
