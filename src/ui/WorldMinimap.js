import {CINDER_ID,CINDER_NAME,CINDER_LAND,CINDER_BUILDINGS,CINDER_MAP,CINDER_POINTS} from '../world/Cinder.js';
import {METEOR,meteorDistance} from '../world/Meteor.js';
import {EXPLORATION_SITES} from '../world/Exploration.js';
import {EXPLORATION_ROOMS,hasExplorationRoom} from '../world/ExplorationRooms.js';
import {mapProjection,mapActor,mapYaw,surfaceMapView} from './MapProjection.js';
import {VALLEY_PATHS} from '../render/three/ValleyPaths.js';
import {WEST_FOUNTAIN,westSquare} from '../world/VillageDistrict.js';
import {VILLAGE_STREET_PATHS} from '../render/three/VillageScenery.js';
import {curtainPlan} from '../render/three/VillageCurtain.js';
import {VILLAGE_GARDENS} from '../world/VillageGardens.js';
import {villageGateX,villageFootprint,VILLAGE_PLOTS,ownsPlot} from '../world/Village.js';
import {FARM_PADDOCK,FARM_ENTRY,FARM_FIELDS} from '../world/Farmland.js';
import {RIVER,riverX,riverHalfWidth} from '../world/ValleyRiver.js';
import {TRAIL_WATERS,TRAIL_PITS} from '../world/ValleyTrails.js';
import {VALLEY_SITES,VALLEY_NAMES,RUIN_EXIT,isValleyRoom,ruinWalkable} from '../world/Valley.js';
import {VOLCANO,VOLCANO_ENTRANCE,volcanoTrail,volcanicDistance} from '../world/Volcano.js';
import {SEWER_ID,SEWER_TILES,SEWER_CELL,SEWER_EXITS,SEWER_CAVE_LINK,SEWER_HATCHES} from '../world/Sewer.js';
import {CAVE_ID,CAVE_NAMES,caveBoundary,waterBoundary,BRIDGE,CAVE_LINKS,approachWidth,approachX} from '../world/Cave.js';
import {ROOM_BOUNDS,ROOM_EXIT,DOORS,VILLAGE_FACADES} from '../world/Interiors.js';
import {CELESTIAL_ID,CELESTIAL_MAP,CELESTIAL_GATES,VOLCANO_RETURN,isPlanet} from '../world/Celestial.js';
import {PLANET_RETURN,PLANETS} from '../world/CelestialRoutes.js';

const U=50,TAU=2*Math.PI;
const rect=(left,top,right,bottom)=>({left,top,right,bottom});
const metric=(l,t,r,b)=>rect(l*U,t*U,r*U,b*U);
const box=(x,y,width,depth)=>rect(x-width*.5,y-depth*.5,x+width*.5,y+depth*.5);
const tileColors={sanctuary:'#305249',meadow:'#2e4d3c',grove:'#204538',blight:'#3a3d53',ruins:'#4b4d40'};
function shapes(ctx,map){
  const {point,scale}=map;
  function path(knots,color='#b69a77',width=1,fill=null){
    if(!knots.length)return;
    ctx.beginPath();
    for(let i=0;i<knots.length;i++){
      const q=point(...knots[i]);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);
    }
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  }
  return {path,
    box:(b,fill,stroke,line=1)=>{
      const p=point(b.left,b.top),w=(b.right-b.left)*scale,h=(b.bottom-b.top)*scale;
      if(fill){ctx.fillStyle=fill;ctx.fillRect(p.x,p.y,w,h);}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.strokeRect(p.x,p.y,w,h);}
    },
    dot:(x,y,color,size=2.5,label)=>{
      const q=point(x,y);
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(q.x,q.y,size,0,TAU);ctx.fill();
      if(label){
        ctx.font='600 9px system-ui,sans-serif';ctx.textAlign='left';
        ctx.lineWidth=2.5;ctx.strokeStyle='#152322';
        ctx.strokeText(label,q.x+5,q.y-4);ctx.fillText(label,q.x+5,q.y-4);
      }
    },
    oval:(x,y,a,b,angle,fill,stroke)=>{
      const q=point(x,y);ctx.beginPath();ctx.ellipse(q.x,q.y,a*scale,b*scale,angle,0,TAU);
      ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
    }
  };
}
function surface(ctx,map,game,view){
  const m=shapes(ctx,map),{viewport:b,scale}=map;
  // The cells are snapped to the real world grid, instead of screen-sized
  // samples that shift the apparent position of features as the player moves.
  const cell=96,step=Math.max(1,Math.ceil(4/(cell*scale)));
  for(let j=Math.floor(b.top/cell/step)*step;j<b.bottom/cell;j+=step){
    for(let i=Math.floor(b.left/cell/step)*step;i<b.right/cell;i+=step){
      const kind=game.world.biomeAt(i,j),x=i*cell,y=j*cell;
      const ash=game.villageActive&&volcanicDistance((x+cell*.5)/U,(y+cell*.5)/U)<VOLCANO.mantle;
      m.box(rect(x,y,x+cell*step+.06,y+cell*step+.06),ash?'#574137':tileColors[kind]||tileColors.meadow);
    }
  }
  if(game.villageActive){
    m.box(villageFootprint(game),'#253d30bf');
    m.box(FARM_PADDOCK,'#53563fbd');
    const z0=Math.max(RIVER.start,b.top/U),z1=Math.min(RIVER.end,b.bottom/U);
    if(z1>z0){
      const n=Math.max(1,Math.ceil((z1-z0)*1.5)),outline=[];
      for(const side of [-1,1])for(let i=0;i<=n;i++){
        const z=z0+(z1-z0)*(side===-1?i:n-i)/n;
        outline.push([(riverX(z)+side*riverHalfWidth(z,side))*U,z*U]);
      }
      m.path(outline,'#689a94',.9,'#2d646a');
    }
    for(const {id,points,width} of VALLEY_PATHS){
      const small=EXPLORATION_SITES.some(s=>s.id===id);
      m.path(points.map(([x,z])=>[x*U,z*U]),small?'#a18e6b99':'#8b8066',Math.max(small?.6:.8,2*width*U*scale));
    }
    if(game.meteorKnown||meteorDistance(game.player.x/U,game.player.y/U)<METEOR.outer+4){
      m.oval(METEOR.x*U,METEOR.z*U,METEOR.outer*U,METEOR.outer*U,0,'#5a494a','#a28779');
      m.dot(METEOR.x*U,METEOR.z*U,'#bdc6fc',2.7,view.mode==='valley'&&scale>.024?'Cratera':null);
    }
    for(const site of EXPLORATION_SITES)if(game.discoveries?.has(site.id))
      m.dot(site.x,site.y,site.room?'#b8d6cd':'#edd49d',2.8,view.mode==='valley'&&map.scale>.024?site.name:null);
    for(const [z,half] of [[RIVER.bridgeZ,4.30],[RIVER.fordZ,3.72]]){
      m.path([[(riverX(z)-half)*U,z*U],[(riverX(z)+half)*U,z*U]],'#dec39a',z===RIVER.bridgeZ?2.5:1.7);
    }
    for(const {points,width} of VILLAGE_STREET_PATHS)m.path(points.map(([x,z])=>[x*U,z*U]),'#a58a66',Math.max(1,2*width*U*scale));
    m.oval(.48*U,-.19*U,3.56*U,1.71*U,0,'#9e8462');
    m.oval(westSquare.x*U,westSquare.z*U,westSquare.rx*U,westSquare.rz*U,0,'#9e8462');
    m.oval(WEST_FOUNTAIN.x*U,WEST_FOUNTAIN.z*U,WEST_FOUNTAIN.r*U,WEST_FOUNTAIN.r*U,0,'#69a3a2','#d3bba4');
    for(const o of VILLAGE_GARDENS)m.box(metric(o.x0,o.z0,o.x1,o.z1),'#4c6348','#95856d',.75);
    // Exact closed wall runs, with the real east and south openings.
    const f=curtainPlan(game);
    for(const [x,z,u,v] of f.runs)m.path([[x*U,z*U],[u*U,v*U]],'#dfcaa1',1.5);
    for(const gate of f.gates){
      const c=Math.cos(gate.turn)*gate.half,s=Math.sin(gate.turn)*gate.half;
      m.path([[(gate.x-c)*U,(gate.z+s)*U],[(gate.x+c)*U,(gate.z-s)*U]],'#75ead3',2);
    }
    const {left,right,top,bottom}=FARM_PADDOCK;
    m.path([[left,top],[left,bottom],[FARM_ENTRY.x-FARM_ENTRY.half,bottom]],'#9b9274');
    m.path([[FARM_ENTRY.x+FARM_ENTRY.half,bottom],[right,bottom],[right,top]],'#9b9274');
    for(const plot of [...FARM_FIELDS,...['plot-5','plot-6'].filter(id=>ownsPlot(game,id)).map(id=>VILLAGE_PLOTS[id])])
      m.box(box(plot.x,plot.y,plot.width*U,plot.depth*U),'#887353','#b3a17a',.55);
    for(const h of VILLAGE_FACADES)m.box(h,'#bc9d7d','#e5cab0',.75);
    for(const h of SEWER_HATCHES)m.dot(h.x,h.y,'#94caca',2);
    m.dot(villageGateX(game),0,'#b4eee6',2.4);
    if(view.mode==='village'){
      m.dot(DOORS.house.x,DOORS.house.y,'#fff0c5',2,scale>.10?'Casa':null);
      m.dot(DOORS.workshop.x,DOORS.workshop.y,'#fff0c5',2,scale>.10?'Oficina':null);
    }
    for(const o of [...TRAIL_WATERS,...TRAIL_PITS])m.oval(o.x*U,o.z*U,o.rx*U,o.rz*U,o.angle,o.kind==='pool'?'#498782':'#232528','#987a61');
    for(const s of Object.values(VALLEY_SITES))m.dot(s.x,s.y,'#ffe0ab',3,view.mode==='valley'&&map.scale>.024?s.name:null);
    m.path(Array.from({length:55},(_,i)=>{const p=volcanoTrail(i/54);return [p.x*U,p.z*U];}),'#d29c72',1.6);
    m.dot(VOLCANO_ENTRANCE.x*U,VOLCANO_ENTRANCE.z*U,'#ffc78c',2.3);
    if(view.mode==='valley')m.dot(VOLCANO.x*U,VOLCANO.z*U,'#ffc78c',3,map.scale>.024?'Vulcão':null);
  }
  for(const e of game.enemies)if(e.hp>0&&e.x>=b.left&&e.x<=b.right&&e.y>=b.top&&e.y<=b.bottom)
    m.dot(e.x,e.y,e.boss?'#ffe0a2':e.miniBoss?'#84dfd3':e.territory&&!e.territory.aggressive?'#9dd397':'#ef8184',e.boss?4:2);
  for(const d of game.drops)if(d.life>0&&d.x>=b.left&&d.x<=b.right&&d.y>=b.top&&d.y<=b.bottom)
    m.dot(d.x,d.y,d.relic?'#ffdfa0':'#c0cb8b',d.relic?2.7:1.3);
}
const ruinGrids=new Map();
function ruinGrid(room,state){
  const key=room.id+':'+Boolean(state?.[room.id]);
  if(ruinGrids.has(key))return ruinGrids.get(key);
  const cells=[],s=.5;
  for(let y=-14.75;y<10;y+=s)for(let x=-7.75;x<8;x+=s)
    if(ruinWalkable(x*U,y*U,0,room.id,state??{}))cells.push(box(x*U,y*U,s*U+.1,s*U+.1));
  ruinGrids.set(key,cells);return cells;
}
function interiorView(room){
  const id=room.id;
  if(id===CINDER_ID){
    const b=CINDER_MAP;return {name:CINDER_NAME.toUpperCase(),bounds:metric(b.left,b.top,b.right,b.bottom)};
  }
  if(hasExplorationRoom(id)){
    const {name,bounds:b}=EXPLORATION_ROOMS[id];return {name:name.toUpperCase(),bounds:metric(b.left,b.top,b.right,b.bottom)};
  }
  if(id===SEWER_ID)return {name:'GALERIAS',bounds:metric(-22.1,-18.7,22.1,18.7)};
  if(id===CAVE_ID)return {name:'GRUTA DO LAGO',bounds:metric(-30,-32,30,35)};
  if(isValleyRoom(id))return {name:VALLEY_NAMES[id].toUpperCase(),bounds:metric(-8,-15,8,10)};
  if(id===CELESTIAL_ID)return {name:'TEMPLOS DO FIRMAMENTO',bounds:metric(-90,-91,94,20)};
  if(isPlanet(id))return {name:PLANETS[id].name.toUpperCase(),bounds:metric(-24,-24,24,24)};
  return {name:(DOORS[id]?.name??CAVE_NAMES[id]??'Interior').toUpperCase(),bounds:metric(ROOM_BOUNDS.left,ROOM_BOUNDS.top,ROOM_BOUNDS.right,ROOM_BOUNDS.bottom)};
}
function interior(ctx,map,game){
  const room=game.interior,id=room.id,m=shapes(ctx,map);
  if(id===CINDER_ID){
    m.box(interiorView(room).bounds,'#4f282a');
    for(const p of CINDER_LAND){
      if(p.kind==='rect')m.box(metric(p.left,p.top,p.right,p.bottom),'#655761','#b38b7e',.65);
      else m.oval(p.x*U,p.z*U,p.rx*U,p.rz*U,0,'#655761','#b38b7e');
    }
    for(const o of CINDER_BUILDINGS)m.box(metric(o.left,o.top,o.right,o.bottom),'#312e37','#966852',.55);
    for(const q of CINDER_POINTS)m.dot(q.x*U,q.z*U,q.id==='lift'||q.id==='archive'?'#ace1d4':'#e3b783',2.75);
  }else if(hasExplorationRoom(id)){
    const r=EXPLORATION_ROOMS[id];
    for(const q of r.tiles)m.box(box(q.x*U,q.z*U,r.cell*U+.1,r.cell*U+.1),'#52685d');
    for(const q of r.water??[])m.box(box(q.x*U,q.z*U,r.cell*U+.1,r.cell*U+.1),'#315f68');
    for(const q of r.exits)m.dot(q.x*U,q.z*U,'#f4ca86',3);
  }else if(id===SEWER_ID){
    for(const q of SEWER_TILES)m.box(box(q.x,q.y,SEWER_CELL+.1,SEWER_CELL+.1),'#527469');
    for(const q of [...SEWER_EXITS,SEWER_CAVE_LINK])m.dot(q.x,q.y,q.tint,2.9);
  }else if(id===CAVE_ID){
    m.path(Array.from({length:41},(_,i)=>{const z=15+19.25*i/40;return [(approachX(z)-approachWidth(z))*U,z*U];})
      .concat(Array.from({length:41},(_,i)=>{const z=34.25-19.25*i/40;return [(approachX(z)+approachWidth(z))*U,z*U];})),
      '#8d8766',1,'#53604b');
    const loop=(fn)=>Array.from({length:100},(_,i)=>fn(i/100*TAU).map(p=>p*U));
    m.path(loop(caveBoundary),'#93926f',1,'#53604b');
    m.path(loop(waterBoundary),'#75a49b',.8,'#30656a');
    m.oval(0,-5*U,4.35*U,4.05*U,0,'#606d51','#a6a27e');
    m.box(metric(-BRIDGE.half,BRIDGE.from,BRIDGE.half,BRIDGE.to),'#b59b76');
    for(const q of Object.values(CAVE_LINKS))m.dot(q.x,q.y,'#efcc96',2.8);
  }else if(isValleyRoom(id)){
    for(const cell of ruinGrid(room,game.valley))m.box(cell,'#54746a');
    m.dot(RUIN_EXIT.x,RUIN_EXIT.y,'#ffdbab',2.5);
  }else if(id===CELESTIAL_ID){
    for(const s of CELESTIAL_MAP)m.box(box(s.x*U,s.z*U,s.width*U,s.depth*U),'#697492','#aca8c9',.65);
    for(const [id,s] of Object.entries(CELESTIAL_GATES))m.dot(s.x*U,s.z*U,PLANETS[id].tone,2.6);
    m.dot(VOLCANO_RETURN.x*U,VOLCANO_RETURN.z*U,'#ffcd93',2.5);
  }else if(isPlanet(id)){
    m.box(metric(-23.55,-23.55,23.55,23.55),'#535e6e','#a0a6bb');
    m.dot(PLANET_RETURN.x*U,PLANET_RETURN.z*U,'#ffdda0',3);
  }else{
    m.box(interiorView(room).bounds,'#58654e','#bca485');
    for(const o of room.obstacles??[])m.box(o,'#3b3d36','#8c826c',.65);
    m.dot(ROOM_EXIT.x,ROOM_EXIT.y,'#eccc93',3);
  }
}
export function paintMinimap(ctx,w,h,game,expanded){
  const view=game.interior?{...interiorView(game.interior),mode:'interior',pad:13}:surfaceMapView(game,expanded);
  const map=mapProjection(w,h,view.bounds,view.pad);
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#182b2a';ctx.fillRect(0,0,w,h);
  if(game.interior)interior(ctx,map,game);else surface(ctx,map,game,view);
  const a=mapActor(game),q=map.point(a.x,a.y),yaw=mapYaw(game,a);
  ctx.fillStyle='#102422df';ctx.fillRect(w-23,5,18,19);
  ctx.fillStyle='#eee0bc';ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';
  ctx.fillText('N',w-14,18);
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(yaw);
  ctx.fillStyle='#ffe2a0';ctx.strokeStyle='#211e1a';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5.8,5.7);ctx.lineTo(0,2.9);
  ctx.lineTo(-5.8,5.7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  return {...view,player:{...q,yaw}};
}
