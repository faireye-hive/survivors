import test from 'node:test';
import assert from 'node:assert/strict';
import {GATEWALK_ROWS,GATEWALK_FURNITURE,NORTH_GALLERY,gatewalkSpan,gatewalkDistance} from '../src/world/Gatewalk.js';
import {createGatewalkSurface,addGatewalkDetails,gatewalkDecorationTriangles} from '../src/render/three/assets/alameda/GatewalkArt.js';
import {villagePathCoverage} from '../src/render/three/VillageScenery.js';
import {moveAtVillageWall} from '../src/world/Village.js';
import {moveAtFacades} from '../src/world/Interiors.js';
import {villageElevation} from '../src/world/VillageElevation.js';
import {STORY_WELL} from '../src/world/MainStory.js';
import {northReserved} from '../src/world/NorthDistrict.js';
const U=50,xy=(x,z)=>({x:x*U,y:z*U});
function pass(g,route){
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[u,v]=route[i],n=Math.ceil(Math.hypot(u-x,v-z)/.12);let p=xy(x,z);
  for(let j=1;j<=n;j++){
   const q=xy(x+(u-x)*j/n,z+(v-z)*j/n),bounded=moveAtVillageWall(g,p,q.x,q.y);
   assert.deepEqual(moveAtFacades(p,bounded,16,true),q,'bloqueio entre '+[x,z,u,v]);p=q;
  }
 }
}
test('alameda realmente larga tem espelho único para solo e circulação, sem aumentar o portão',()=>{
 let area=0;
 for(let i=1;i<GATEWALK_ROWS.length;i++){
  const [z,l,r]=GATEWALK_ROWS[i-1],[b,bl,br]=GATEWALK_ROWS[i];
  assert.ok(b>z && r>l && br>bl); area+=(b-z)*(r-l+br-bl)/2;
 }
 assert.ok(area>107 && area<108);
 const width=z=>{const [l,r]=gatewalkSpan(z);return r-l};
 assert.ok(width(-15.5)>10 && Math.abs(width(-9)-4.7)<.01 && width(-24.14)<2.73);
 assert.equal(gatewalkSpan(-25),null);assert.equal(gatewalkDistance(-6.7,-26),Infinity);
 assert.ok(gatewalkDistance(-12.15,-10)<-.5 && villagePathCoverage(-12.15,-10)>.98);
});
test('jogador atravessa modos de expansão, chega ao poço e passa nos dois arcos, não pelos pilares',()=>{
 const {x,z}=NORTH_GALLERY;
 for(const unlocked of [[],['plot-5'],['plot-6'],['plot-5','plot-6']]){
  const g={villageActive:true,campaign:{fortresses:[{}],farm:{unlocked}}};
  pass(g,[[-10.43,-10.22],[-10.48,-15.05],[-12.2,-22],[-10,-24.8]]);
  pass(g,[[-10.35,-9.5],[-10.47,-14.10],[STORY_WELL.x/U,STORY_WELL.y/U]]);
  for(const dx of [-.95,.95])pass(g,[[x+dx,z+1.54],[x+dx,z+.1]]);
 }
 for(const dx of [-1.90,0,1.90]){
  const blocked=moveAtFacades(xy(x+dx,z+1.6),xy(x+dx,z),16);
  assert.ok(blocked.y/U>z+.8 && blocked.y/U<z+1.6);
 }
 for(const p of GATEWALK_FURNITURE)assert.ok(northReserved(p.x,p.z),'círculo livre de árvores e relva');
 assert.ok(northReserved(x,z));
});
test('malha de piso acompanha altura e usa um só material; Rosa dos Ofícios voltada para cima',()=>{
 const mesh=createGatewalkSurface(),g=mesh.geometry,ps=g.attributes.position,norm=g.attributes.normal;
 assert.ok(g.index.count/3<=680 && !Array.isArray(mesh.material));
 for(let i=0;i<ps.count;i++){
  assert.ok(Math.abs(ps.getY(i)-villageElevation(ps.getX(i),ps.getZ(i))-.028)<.0001);
  assert.ok(norm.getY(i)>.9 && Number.isFinite(g.attributes.uv.getX(i)));
 }
 const parts={ground:[[],[],[]],structure:[[],[],[]]};addGatewalkDetails(parts);
 assert.equal(parts.ground[0].length/9,80);
 for(let i=1;i<parts.ground[1].length;i+=3)assert.ok(parts.ground[1][i]>.98);
 assert.equal((parts.ground[0].length+parts.structure[0].length)/9,gatewalkDecorationTriangles());
 g.dispose();mesh.material.dispose();
});
