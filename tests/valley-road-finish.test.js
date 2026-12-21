import test from 'node:test';
import assert from 'node:assert/strict';
import {VALLEY_PATHS,distanceToPathEdge} from '../src/render/three/ValleyPaths.js';
import {paintRoadAt,valleyRoadAtlas,ROAD_ATLAS} from '../src/render/three/assets/RoadFinish.js';
import {createValleyRoadDetails,roadDetailSites} from '../src/render/three/assets/ValleyRoadDetails.js';
import {moveAtValleySurface} from '../src/world/Valley.js';
import {moveAtVillageWall} from '../src/world/Village.js';
import {RIVER,riverX,riverFordHeight} from '../src/world/ValleyRiver.js';
import {moveOnVolcano,volcanoTrail,volcanoWalkable,surfaceElevation} from '../src/world/Volcano.js';
import {TRAIL_SHAPES,trailRatio,trailBlocked} from '../src/world/ValleyTrails.js';

const g={villageActive:true,farm:{plots:[]}};
const world=([x,z])=>({x:x*50,y:z*50});
test('acabamento segue a rota e o relevo sem cobrir água, fendas ou campo distante',()=>{
  const points=[[-22.7,8.35],[37.5,-9.1],[43.66,39.02],[-29.2,.2]];
  const looks=points.map(([x,z])=>{
    const p=paintRoadAt(x,z);
    assert.ok(p?.alpha>.8,[x,z,p]);
    return [p.r,p.g,p.b].map(v=>Math.round(v)).join(',');
  });
  assert.equal(new Set(looks).size,4);
  for(const z of [RIVER.bridgeZ,RIVER.fordZ])assert.equal(paintRoadAt(riverX(z),z),null);
  for(const {kind,x,z} of TRAIL_SHAPES)
    if(kind==='pool'||kind==='pit')assert.equal(paintRoadAt(x,z),null);
  assert.equal(paintRoadAt(-5,40),null);
  assert.strictEqual(valleyRoadAtlas(),valleyRoadAtlas());
});
test('rotas visuais mantêm largura útil, obstáculos e acesso ao vulcão',()=>{
  for(const {id,width,points} of VALLEY_PATHS){
    let p=world(points[0]);
    for(const pt of points.slice(1)){
      const n=world(pt),wall=moveAtVillageWall(g,p,n.x,n.y);
      p=moveAtValleySurface(p,moveOnVolcano(p,wall,16),16);
      assert.ok(Math.hypot(p.x-n.x,p.y-n.y)<.12,[id,pt,p]);
      assert.ok(TRAIL_SHAPES.every(f=>trailRatio(f,...pt,width)>1),[id,pt]);
    }
    if(id==='volcano'){
      const q=volcanoTrail(.015);
      assert.ok(volcanoWalkable(q.x,q.z)&&Math.hypot(p.x-q.x*50,p.y-q.z*50)<.12);
    }
  }
});
test('vau mantém a superfície acima da água e reduz a inclinação na entrada',()=>{
  const z=RIVER.fordZ,c=riverX(z);
  assert.equal(surfaceElevation(c,z),RIVER.fordY);
  let grade=0;
  for(let x=c-4.25;x<c+4.25;x+=.05)
    grade=Math.max(grade,Math.abs(riverFordHeight(x+.05,z)-riverFordHeight(x,z))/.05);
  assert.ok(grade<.42);
});
test('marcos são discretos e agrupados, fora da pista e dos obstáculos',()=>{
  const sites=roadDetailSites();
  assert.equal(sites.length,14);
  for(const {x,z} of sites){
    assert.ok(distanceToPathEdge(x,z)>.73&&!trailBlocked(x,z,.69));
  }
  const decor=createValleyRoadDetails();
  let meshes=0;decor.traverse(n=>{if(n.isMesh){meshes++;assert.ok(n.geometry.attributes.position.array.every(Number.isFinite));}});
  assert.ok(meshes>0&&meshes<=3);
});
test('a estrada nova cobre o vale oeste inteiro, com pintura contínua e sem rampas bruscas',()=>{
  const road=VALLEY_PATHS.find(({id})=>id==='volcano').points;
  const texture=valleyRoadAtlas(),{data,width}=texture.image;
  let distance=0;
  for(let i=1;i<road.length;i++){
    const [x,z]=road[i],[px,pz]=road[i-1],segment=Math.hypot(x-px,z-pz);
    distance+=segment;
    assert.ok(Math.abs(surfaceElevation(x,z)-surfaceElevation(px,pz))/segment<.30,[x,z]);
    if(x> -33)continue; // The old shared fork can use the adjoining road palette.
    const u=Math.floor((x-ROAD_ATLAS.x)*ROAD_ATLAS.scale);
    const v=Math.floor((z-ROAD_ATLAS.z)*ROAD_ATLAS.scale);
    assert.ok(data[(v*width+u)*4+3]>200,[x,z]);
  }
  assert.ok(distance>60);
});
