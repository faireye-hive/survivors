import test from 'node:test';
import assert from 'node:assert/strict';
import {FIRST,OVERHEAD,lookDirection} from '../src/core/CameraView.js';
import {mapProjection,mapActor,mapYaw,surfaceMapView} from '../src/ui/MapProjection.js';
import {paintMinimap} from '../src/ui/WorldMinimap.js';
import {VOLCANO,VOLCANO_ENTRANCE} from '../src/world/Volcano.js';
import {villageFootprint} from '../src/world/Village.js';
import {SEWER_START,SEWER_EXITS} from '../src/world/Sewer.js';
import {CAVE_START,BRIDGE} from '../src/world/Cave.js';
import {RUIN_START} from '../src/world/Valley.js';
import {planetStart,celestialStart} from '../src/world/Celestial.js';

const fake=()=>({
  player:{x:15,y:100,facing:0},gaze:{yaw:0,pitch:0},viewMode:FIRST,villageActive:true,
  enemies:[],drops:[],valley:{},campaign:{fortresses:[{}]},
  world:{biomeAt:()=> 'meadow'}
});
const ctx={
  beginPath(){},closePath(){},moveTo(){},lineTo(){},arc(){},ellipse(){},save(){},restore(){},
  rotate(){},translate(){},clearRect(){},fillRect(){},strokeRect(){},fill(){},stroke(){},fillText(){},strokeText(){}
};
test('o mesmo metro tem a mesma escala nos dois eixos, inclusive em tela estreita',()=>{
  const b={left:-825,top:-425,right:550,bottom:350};
  for(const [w,h] of [[196,143],[304,245],[112,96],[250,166]]){
    const {point,scale}=mapProjection(w,h,b);
    const a=point(0,0),east=point(50,0),north=point(0,-50);
    assert.ok(Math.abs(east.x-a.x-50*scale)<1e-8);
    assert.ok(Math.abs(a.y-north.y-50*scale)<1e-8);
  }
});
test('no mapa expandido da vila os portões não se movem junto com o herói',()=>{
  const g=fake(),f=villageFootprint(g);
  const first=surfaceMapView(g,true);
  const p=paintMinimap(ctx,304,245,g,true).player,native=mapProjection(304,245,first.bounds,first.pad);
  const expected=native.point(g.player.x,g.player.y);
  assert.deepEqual([p.x,p.y],[expected.x,expected.y]);
  const gate=native.point(f.right,0);
  g.player.x+=200;g.player.y-=30;
  const second=surfaceMapView(g,true),q=paintMinimap(ctx,304,245,g,true).player;
  assert.deepEqual(first.bounds,second.bounds);
  assert.deepEqual(gate,mapProjection(304,245,second.bounds,second.pad).point(f.right,0));
  assert.ok(q.x>p.x&&q.y<p.y);
  const compact=paintMinimap(ctx,196,142,g,false).player;
  assert.deepEqual([compact.x,compact.y],[98,71]);
});
test('a seta usa o norte, leste, sul e oeste reais da câmera e do herói',()=>{
  const g=fake();
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    g.gaze.yaw=yaw;
    const d=lookDirection(g.gaze),actual=mapYaw(g);
    assert.ok(Math.abs(d.x-Math.sin(actual))+Math.abs(d.z+Math.cos(actual))<1e-8);
  }
  g.viewMode=OVERHEAD;g.player.facing=Math.PI;
  assert.ok(Math.sin(mapYaw(g))<-.99);
});
test('interiores projetam o ator local, sem depender de onde ficou o corpo na superfície',()=>{
  const g=fake();
  const rooms=[
    ['sewer',SEWER_START,SEWER_EXITS.find(q=>q.id==='north')],
    ['cave',CAVE_START,{x:0,y:(BRIDGE.to-2)*50}],
    ['house',{x:0,y:130},{x:35,y:80}],
    ['workshop',{x:0,y:130},{x:-30,y:80}],
    ['abbey',RUIN_START,{x:25,y:-30}],
    ['celestial',celestialStart(),{x:0,y:-22*50}],
    ['nimbo',planetStart(),{x:150,y:380}]
  ];
  for(const [id,a,b] of rooms){
    g.interior={id,actor:a};
    assert.equal(mapActor(g),a);
    const p=paintMinimap(ctx,250,166,g,true);
    assert.equal(p.mode,'interior');
    g.player.x+=8000;g.player.y-=5200;
    assert.deepEqual(p.player,paintMinimap(ctx,250,166,g,true).player);
    g.interior.actor=b;
    assert.ok(Math.hypot(p.player.x-paintMinimap(ctx,250,166,g,true).player.x,
      p.player.y-paintMinimap(ctx,250,166,g,true).player.y)>3,id);
  }
});
test('o selo de norte externo não altera a projeção nem a rotação da seta',()=>{
  const g=fake(),labels=[];
  g.gaze.yaw=-Math.PI/2;
  const canvas={...ctx,fillText(label){labels.push(label);}};
  for(const expanded of [false,true]){
    labels.length=0;
    const internal=paintMinimap(canvas,196,196,g,expanded);
    assert.ok(labels.includes('N'));
    labels.length=0;
    const external=paintMinimap(canvas,196,196,g,expanded,{showNorth:false});
    assert.ok(!labels.includes('N'));
    assert.deepEqual(internal,external);
  }
});
test('o aro redondo não recorta a seta nos cantos de um mapa interior',()=>{
  const game=fake(), size=110;
  for(const x of [-1150,1150])for(const y of [-1150,1150]){
    game.interior={id:'nimbo',actor:{x,y}};
    const round=paintMinimap(ctx,size,size,game,false,{showNorth:false,round:true});
    assert.ok(Math.hypot(round.player.x-size/2,round.player.y-size/2)+9<size/2);
    const open=paintMinimap(ctx,size,size,game,true);
    assert.equal(round.player.yaw,open.player.yaw);
    assert.equal(Math.sign(round.player.x-size/2),Math.sign(open.player.x-size/2));
    assert.equal(Math.sign(round.player.y-size/2),Math.sign(open.player.y-size/2));
  }
});
test('o mapa regional inclui a nova subida e toda a borda oeste do vulcão',()=>{
  const g=fake(),toPlayer=(x,z)=>Object.assign(g.player,{x:x*50,y:z*50});
  toPlayer(VOLCANO_ENTRANCE.x,VOLCANO_ENTRANCE.z);
  const view=surfaceMapView(g,true),bounds=view.bounds;
  assert.equal(view.mode,'valley');
  assert.ok(bounds.left<(VOLCANO.x-VOLCANO.mantle)*50);
  assert.ok(bounds.top<(VOLCANO.z-VOLCANO.mantle)*50);
  toPlayer(VOLCANO.x,VOLCANO.z);
  assert.deepEqual(surfaceMapView(g,true).bounds,bounds);
  const large=paintMinimap(ctx,330,224,g,true);
  const projected=mapProjection(330,224,bounds,view.pad).point(g.player.x,g.player.y);
  assert.deepEqual([large.player.x,large.player.y],[projected.x,projected.y]);
});
