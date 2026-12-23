import test from 'node:test';
import assert from 'node:assert/strict';
import {NORTH_HOMES,NORTH_FACADES,NORTH_WELL} from '../src/world/NorthDistrict.js';
import {villageLayout,VILLAGE_BASE,NORTH_GATE,moveAtVillageWall,inVillage} from '../src/world/Village.js';
import {insideFortress} from '../src/world/FortressBounds.js';
import {moveAtFacades} from '../src/world/Interiors.js';
import {createNorthDistrict,villagePathCoverage} from '../src/render/three/VillageScenery.js';
import {gatewalkDecorationTriangles} from '../src/render/three/assets/alameda/GatewalkArt.js';
import {VALLEY_PATHS} from '../src/render/three/ValleyPaths.js';

const game=unlocked=>({villageActive:true,campaign:{fortresses:[{}],farm:{unlocked}}});
test('Santuário tem o dobro da área, portão norte utilizável e muralha fechada fora das aberturas',()=>{
  assert.equal((VILLAGE_BASE.right-VILLAGE_BASE.left)*(VILLAGE_BASE.bottom-VILLAGE_BASE.top),2*1625*775);
  for(const g of [game([]),game(['plot-5','plot-6'])]){
    const {gates}=villageLayout(g),b={top:gates[2].y};
    assert.equal(gates.length,3);
    const at={x:NORTH_GATE.at,y:b.top+15};
    assert.deepEqual(moveAtVillageWall(g,at,at.x,b.top-15),{x:at.x,y:b.top-15});
    assert.deepEqual(moveAtVillageWall(g,{...at,x:at.x+170},at.x+170,b.top-15),{x:at.x+170,y:at.y});
    for(const {points,id} of VALLEY_PATHS.filter(p=>['eco','elfos','dao-ruins'].includes(p.id))){
      let p={x:points[0][0]*50,y:points[0][1]*50};
      for(const [x,z] of points.slice(1)){
        const q=moveAtVillageWall(g,p,x*50,z*50);
        assert.deepEqual(q,{x:x*50,y:z*50},[id,x,z]);p=q;
      }
      assert.equal(inVillage(g,p),false);
    }
  }
  assert.equal(insideFortress(game(['plot-5']),{x:800,y:-970}),false);
});
test('casas e poço norte têm colisão, ruas abertas e setores renderizáveis sob orçamento',()=>{
  const g=game([]);
  for(const [i,h] of NORTH_HOMES.entries()){
    const p={x:h.x*50,y:h.z*50+130};
    assert.ok(insideFortress(g,p));
    assert.ok(moveAtFacades(p,{x:p.x,y:h.z*50},16).y>NORTH_FACADES[i].bottom);
  }
  assert.ok(villagePathCoverage(-10,-22)>.9&&villagePathCoverage(-10.4,-7)>.9);
  assert.ok(moveAtFacades({x:NORTH_WELL.x*50,y:-690},{x:NORTH_WELL.x*50,y:NORTH_WELL.z*50},16).y>NORTH_WELL.z*50);
  const root=createNorthDistrict();let count=0,triangles=0,paving=0;
  assert.equal(root.children.length,3);
  root.traverse(m=>{if(!m.isMesh)return;count++;
    assert.ok(m.geometry.boundingBox);
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    const faces=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;triangles+=faces;
    if(m.name.startsWith('Alameda do Portão'))paving=faces;
    m.geometry.dispose();m.material.dispose();
  });
  assert.ok(paving>0 && paving<=680);
  assert.ok(count-1<=9 && triangles-paving-gatewalkDecorationTriangles()<9500,'orçamento do cenário anterior');
  assert.ok(count<=10 && triangles<=12500,[count,triangles]);
});
