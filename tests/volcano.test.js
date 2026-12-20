import test from 'node:test';
import assert from 'node:assert/strict';
import {VOLCANO as V,VOLCANO_UNIT,volcanoTrail,moveOnVolcano,volcanoHeight,volcanoWalkable,
  surfaceElevation,VOLCANO_ROAD_LENGTH,onVolcanicTrail,crossesVolcano,keepEnemyOffVolcano,trailDistance} from '../src/world/Volcano.js';
import {createVolcanoScenery} from '../src/render/three/VolcanoScenery.js';

const pos=({x,z})=>({x:x*VOLCANO_UNIT,y:z*VOLCANO_UNIT});
const angle=V.bridgeAngle;
const radial=r=>({x:V.x+r*Math.cos(angle),z:V.z+r*Math.sin(angle)});
test('dá para subir a trilha serpenteante inteira e cruzar a ponte sem degraus grandes',()=>{
  let at=pos(volcanoTrail(0)),last=0,length=0;
  for(let i=1;i<=800;i++){
    const {x,z}=volcanoTrail(i/800),target=pos({x,z});
    length+=Math.hypot(target.x-at.x,target.y-at.y)/VOLCANO_UNIT;
    const next=moveOnVolcano(at,target,16);
    assert.ok(Math.hypot(next.x-target.x,next.y-target.y)<1e-6,[i,x,z,next.x,next.y]);
    const h=volcanoHeight(x,z);assert.ok(Math.abs(h-last)<.31,[i,h,last]);last=h;at=next;
  }
  assert.ok(length>90);
  for(let i=1;i<=104;i++){
    const target=pos(radial(V.trailEndRadius*(1-i/104))),next=moveOnVolcano(at,target,16);
    assert.ok(Math.hypot(next.x-target.x,next.y-target.y)<1e-6,[i,next]);
    at=next;
  }
  assert.ok(Math.hypot(at.x-V.x*50,at.y-V.z*50)<1e-6);
  assert.equal(volcanoHeight(V.x,V.z),V.deck);
  assert.ok(V.deck>V.lava+3);
});

test('estrada sobe sem degraus, tem curvas abertas e termina alinhada à ponte',()=>{
  const length=VOLCANO_ROAD_LENGTH,steps=Math.ceil(length/.25),ds=length/steps;
  const from=volcanoTrail(0),grade=({x,z})=>surfaceElevation(x,z);
  let last=from,heading=null;
  assert.ok(grade(from)<.025);
  for(let i=1;i<=steps;i++){
    const t=i/steps,point=volcanoTrail(t),dx=point.x-last.x,dz=point.z-last.z;
    const angle=Math.atan2(dz,dx),rise=grade(point)-grade(last);
    if(heading!==null){
      const turn=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
      assert.ok(Math.abs(turn)<.05,[i,turn]); // radius > 5 m; no angular corner
    }
    assert.ok(rise>=-.002&&rise/ds<.17,[i,rise/ds]);
    for(const side of [-1,1]){
      const edge=volcanoTrail(t,side*1.8);
      assert.ok(volcanoWalkable(edge.x,edge.z),[i,side]);
      assert.ok(Math.abs(grade(edge)-grade(point))<.035,[i,side]);
    }
    heading=angle;last=point;
  }
  const bridgeHeading=V.bridgeAngle+Math.PI;
  const align=Math.atan2(Math.sin(heading-bridgeHeading),Math.cos(heading-bridgeHeading));
  assert.ok(Math.abs(align)<.027);
  assert.ok(Math.abs(grade(last)-V.deck)<.02);
});

test('a lava e a encosta fora da trilha não podem ser cortadas pelo jogador',()=>{
  const a=angle+Math.PI/2,p=r=>({x:V.x+r*Math.cos(a),z:V.z+r*Math.sin(a)});
  assert.equal(volcanoWalkable(p(5).x,p(5).z),false);
  const start=pos(p(10.99)),end=moveOnVolcano(start,pos(p(3)),16);
  assert.ok(Math.hypot(end.x-V.x*50,end.y-V.z*50)>9.6*50);
  const steep=p(19);
  assert.ok(trailDistance(steep.x,steep.z)>V.trailHalf);
  assert.equal(volcanoWalkable(steep.x,steep.z),false);
  assert.equal(surfaceElevation(0,0),0);
});

test('o passeio não move nem protege a vila; monstros e projéteis não atravessam a encosta',()=>{
  const game={villageActive:true},p=pos(radial(14));
  assert.equal(onVolcanicTrail(game,{x:0,y:0}),false);
  assert.equal(onVolcanicTrail(game,p),true);
  assert.ok(crossesVolcano(game,pos(radial(-35)),pos(radial(35))));
  assert.equal(crossesVolcano({},pos(radial(-35)),pos(radial(35))),false);
  assert.equal(keepEnemyOffVolcano(game,p),true);
  assert.equal(onVolcanicTrail(game,p),false);
});

test('o cenário usa geometria finita e animação opcional sem reiniciar o material',()=>{
  const {group,update}=createVolcanoScenery(),pool=group.getObjectByName('Lava animada da caldeira');
  assert.ok(pool);
  update(5,false);assert.equal(pool.material.uniforms.uTime.value,5);
  update(6,true);assert.equal(pool.material.uniforms.uTime.value,0);
  group.traverse(o=>{
    if(!o.isMesh)return;
    assert.ok(o.userData.ownGeometry&&o.userData.ownMaterial);
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    if(o.isInstancedMesh)o.dispose();
    o.geometry.dispose();o.material.dispose();
  });
});
