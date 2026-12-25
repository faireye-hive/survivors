import test from 'node:test';
import assert from 'node:assert/strict';
import {FIRST} from '../src/core/CameraView.js';
import {mapProjection} from '../src/ui/MapProjection.js';
import {paintMinimap} from '../src/ui/WorldMinimap.js';
import {waypointAtPixel,waypointHere,waypointScope,waypointStatus} from '../src/ui/AtlasWaypoint.js';

const game=()=>({player:{x:15,y:100,facing:0},gaze:{yaw:0},viewMode:FIRST,
  campaign:{region:0,fortresses:[{}]},villageActive:true,enemies:[],drops:[],
  world:{biomeAt:()=> 'meadow'}});
test('o toque no mapa reproduz coordenadas reais, sem aceitar a margem vazia',()=>{
  const g=game(),bounds={left:-1200,right:1100,top:-800,bottom:850};
  for(const [w,h] of [[340,210],[215,280],[168,95]]){
    const map=mapProjection(w,h,bounds,13),layout={map,view:{bounds}};
    const point=map.point(433,-210),pin=waypointAtPixel(g,layout,point.x,point.y);
    assert.ok(Math.hypot(pin.x-433,pin.y+210)<1e-8);
    assert.equal(waypointAtPixel(g,layout,0,0),null);
    assert.equal(waypointAtPixel(g,layout,NaN,point.y),null);
  }
});
test('a seta segue a direção direta e distância em metros, com zona de chegada',()=>{
  const g=game(),here=waypointHere(g);
  assert.ok(waypointStatus(g,here).arrived);
  const p={...here,x:here.x+500};
  assert.deepEqual(waypointStatus(g,p),{metres:10,arrived:false,direction:'E',relativeYaw:Math.PI/2});
  g.gaze.yaw=Math.PI/2;
  assert.equal(waypointStatus(g,p).relativeYaw,0);
  g.player.x+=450;
  assert.equal(waypointStatus(g,p).arrived,true);
});
test('marcador de superfície não cruza área ou região, e os interiores usam seu ator local',()=>{
  const g=game(),p=waypointHere(g);
  g.interior={id:'cave',actor:{x:1000,y:-1500}};
  assert.equal(waypointStatus(g,p),null);
  const q=waypointHere(g);
  assert.deepEqual(q,{scope:'cave',x:1000,y:-1500});
  g.player.x=-10000;
  assert.ok(waypointStatus(g,q).arrived);
  g.interior={id:'sewer',actor:{x:1000,y:-1500}};
  assert.equal(waypointStatus(g,q),null);
  g.interior=null;g.campaign.region=1;
  assert.equal(waypointStatus(g,p),null);
});
test('o layout devolvido pela pintura é a mesma projeção da seta',()=>{
  const g=game(),ctx={
    beginPath(){},closePath(){},moveTo(){},lineTo(){},arc(){},ellipse(){},save(){},restore(){},
    rotate(){},translate(){},clearRect(){},fillRect(){},strokeRect(){},fill(){},stroke(){},fillText(){},strokeText(){}
  };
  for(const expanded of [true,false]){
    let layout;const r=paintMinimap(ctx,340,210,g,expanded,{waypoint:waypointHere(g),onLayout:l=>{layout=l;}});
    assert.equal(layout.scope,waypointScope(g));
    const p=waypointAtPixel(g,layout,r.player.x,r.player.y);
    assert.ok(Math.hypot(p.x-g.player.x,p.y-g.player.y)<1e-7);
  }
});
test('o mapa local não envia pontos distantes para o Canvas, e o amplo conserva pontos pertinentes',()=>{
  const g=game();
  g.interior={id:'santuario-ampliado',actor:{x:-90*50,y:-80*50}};
  const arcs=[],shapes=[];
  const ctx={beginPath(){},closePath(){},moveTo(){},lineTo(){},ellipse(){},save(){},restore(){},
    rotate(){},translate(){},clearRect(){},fillRect(...v){shapes.push(v)},strokeRect(){},fill(){},stroke(){},fillText(){},strokeText(){},
    arc(x,y,r){arcs.push({x,y,r})}};
  paintMinimap(ctx,140,140,g,false,{round:true});
  assert.ok(arcs.every(({x,y,r})=>x+r>=0&&x-r<=140&&y+r>=0&&y-r<=140));
  const compact=arcs.length;arcs.length=0;
  paintMinimap(ctx,340,260,g,true);
  assert.ok(arcs.length>compact);
});

test('nomes densos ganham posições sem se sobrepor, sem esconder portões prioritários',async()=>{
  const {placeAtlasLabels}=await import('../src/ui/AtlasMapLabels.js');
  const labels=[
    {x:155,y:80,label:'As estrelas da serra',size:3,priority:1},
    {x:160,y:82,label:'Guilda',size:3,priority:4},
    {x:148,y:80,label:'Galerias dos Sussurros',size:3,priority:4},
    {x:161,y:82,label:'Bosque',size:2,priority:0},
    {x:12,y:12,label:'Margem muito distante e longa',size:3,priority:1}
  ];
  const reserved=[{x:170,y:0,w:40,h:40}];
  const placed=placeAtlasLabels(labels,215,150,s=>s.length*5,reserved);
  assert.ok(placed.some(x=>x.label==='Guilda'));
  assert.ok(placed.some(x=>x.label.startsWith('Galerias')));
  for(const [i,p] of placed.entries()){
    const a=p.box;
    assert.ok(a.x>=3&&a.y>=3&&a.x+a.w<=212&&a.y+a.h<=147);
    for(const b of [...reserved,...placed.slice(i+1).map(x=>x.box)]){
      assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
    }
  }
});
