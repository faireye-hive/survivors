import {CITY_FERRY} from '../world/CityFerry.js';
import {ROAD_DISCOVERIES,roadDiscovered} from '../world/CityRoadDiscoveries.js';
import {NORTH_VOLCANO_ID,NORTH_VOLCANO_NAME,NORTH_VOLCANO_BOUNDS,NORTH_VOLCANO_EXIT,NORTH_VOLCANO_APPROACH} from '../world/NorthVolcano.js';
import {NORTH_VOLCANO_PASS} from '../world/NorthVolcanoRoad.js';
import {CELLAR_ID,CELLAR_NAME,CELLAR_BOUNDS,CELLAR_STAIRS} from '../world/CityHousing.js';
import {CITY_DAO} from '../world/CityDaoSite.js';
import {CITY_METEOR} from '../world/CityMeteor.js';
import {CITY_ADVENTURE_SITES} from '../world/CityAdventureSites.js';
import {CITY_ROAD_LINES} from '../world/CityRoads.js';
import {CITY_SUPPLY_SITES,CITY_PROVISIONS,supplyReady} from '../world/CitySupply.js';
import {CAVE_ENCOUNTERS,caveRecord} from '../world/CaveCombat.js';
import {CITY_RELICS,relicStatus} from '../world/CityRelics.js';
import {AERIAL_SURVEY_SITES,aerialSurveyProgress} from '../world/AerialSurvey.js';
import {ROOST} from '../world/SunsetFlight.js';
import {WHISPER_ID,WHISPER_LINK,WHISPER_JOBS,WHISPER_CREATURES,WHISPER_ARCHIVE,whisperState,whisperCreaturePosition} from '../world/WhisperDungeon.js';
import {CITY_ID,CITY_NAME,CITY_BOUNDS,CITY_LOTS,CITY_FIELDS,CITY_RETURN,CITY_ENTRY,CITY_SEWER,CITY_STORY_WELL,cityRiverX} from '../world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS} from '../world/CityFauna.js';
import {CITY_TRAIL_SITES,trailCompleted} from '../world/CityTrailWorks.js';
import {GUILD_CENTRE,GUILD_LOT} from '../world/Guild.js';
import {contractStopPoint} from '../world/ContractActions.js';
import {BY_CONTRACT,STOPS} from '../world/ContractCatalog.js';
import {AERIE_ID,NEST,OBSERVATIONS} from '../world/DragonAerie.js';
import {frontierPortal} from '../world/FrontierPortal.js';
import {REGIONS} from '../storage/Campaign.js';
import {MARKET_STALLS,SQUARE_WELL} from '../world/MarketSquare.js';
import {ORC_VILLAGE,ORC_FARM,ORC_TRAILS,ORC_PALISADE,ORC_STRUCTURES} from '../world/OrcVillage.js';
import {POTTERY_ROAD,POTTERY_HOUSE,POTTERY_KILN,POTTERY_STALL} from '../world/PotteryQuarter.js';
import {NORTH_WELL} from '../world/NorthDistrict.js';
import {CINDER_ID,CINDER_NAME,CINDER_LAND,CINDER_BUILDINGS,CINDER_MAP,CINDER_POINTS} from '../world/Cinder.js';
import {METEOR,meteorDistance} from '../world/Meteor.js';
import {EXPLORATION_SITES} from '../world/Exploration.js';
import {EXPLORATION_ROOMS,hasExplorationRoom} from '../world/ExplorationRooms.js';
import {mapProjection,mapActor,mapYaw,surfaceMapView} from './MapProjection.js';
import {waypointScope} from './AtlasWaypoint.js';
import {placeAtlasLabels} from './AtlasMapLabels.js';
import {VALLEY_PATHS} from '../render/three/ValleyPaths.js';
import {WEST_FOUNTAIN,westSquare} from '../world/VillageDistrict.js';
import {VILLAGE_STREET_PATHS} from '../render/three/VillageScenery.js';
import {curtainPlan} from '../render/three/VillageCurtain.js';
import {VILLAGE_GARDENS} from '../world/VillageGardens.js';
import {villageLayout,VILLAGE_PLOTS,ownsPlot} from '../world/Village.js';
import {ORCHARD_STALL,ORCHARD_TREES} from '../world/Orchard.js';
import {FARM_PADDOCK,FARM_ENTRY,FARM_FIELDS} from '../world/Farmland.js';
import {RIVER,riverX,riverHalfWidth} from '../world/ValleyRiver.js';
import {TRAIL_WATERS,TRAIL_PITS} from '../world/ValleyTrails.js';
import {VALLEY_SITES,VALLEY_NAMES,RUIN_EXIT,isValleyRoom,ruinWalkable} from '../world/Valley.js';
import {VOLCANO,VOLCANO_ENTRANCE,volcanoTrail,volcanicDistance} from '../world/Volcano.js';
import {SEWER_ID,SEWER_TILES,SEWER_CELL,SEWER_EXITS,SEWER_CAVE_LINK,SEWER_HATCHES} from '../world/Sewer.js';
import {ISLES,FERRY,SEA_ID,SEA_NAME,SEA_LIMIT,berth} from '../world/Archipelago.js';
import {CAVE_ID,CAVE_NAMES,caveBoundary,waterBoundary,BRIDGE,CAVE_LINKS,approachWidth,approachX} from '../world/Cave.js';
import {ROOM_BOUNDS,ROOM_EXIT,DOORS,VILLAGE_FACADES} from '../world/Interiors.js';
import {CELESTIAL_ID,CELESTIAL_MAP,CELESTIAL_GATES,VOLCANO_RETURN,isPlanet} from '../world/Celestial.js';
import {EXPEDITIONS} from '../world/PlanetExpeditions.js';
import {PLANET_RETURN,PLANETS} from '../world/CelestialRoutes.js';

import {GATEWALK_ROWS,NORTH_GALLERY} from '../world/Gatewalk.js';

const U=50,TAU=2*Math.PI;
const gatewalkMap=[...GATEWALK_ROWS.map(([z,l])=>[l*U,z*U]),
  ...GATEWALK_ROWS.slice().reverse().map(([z,,r])=>[r*U,z*U])];
const clayMap=[...POTTERY_ROAD.map(([x,n])=>[x*U,n*U]),...POTTERY_ROAD.slice().reverse().map(([x,,s])=>[x*U,s*U])];
const rect=(left,top,right,bottom)=>({left,top,right,bottom});
const metric=(l,t,r,b)=>rect(l*U,t*U,r*U,b*U);
const box=(x,y,width,depth)=>rect(x-width*.5,y-depth*.5,x+width*.5,y+depth*.5);
const tileColors={sanctuary:'#c0c59d',meadow:'#acb58b',grove:'#82956e',blight:'#a79b9c',ruins:'#beb18a'};
function shapes(ctx,map,labels){
  const {point,scale,viewport:v}=map;
  // Avoid canvas commands for distant geometry, especially the dense
  // city/valley on a small local map. Include stroke/radius at the edge.
  const visible=(left,top,right,bottom,pad=0)=>left-pad<=v.right&&right+pad>=v.left&&top-pad<=v.bottom&&bottom+pad>=v.top;
  function path(knots,color='#8c6950',width=1,fill=null){
    if(!knots.length)return;
    const margin=Math.max(1,width)/scale;
    if(!knots.some(([x])=>x+margin>=v.left)||!knots.some(([x])=>x-margin<=v.right)||
       !knots.some(([,y])=>y+margin>=v.top)||!knots.some(([,y])=>y-margin<=v.bottom))return;
    ctx.beginPath();
    for(let i=0;i<knots.length;i++){
      const q=point(...knots[i]);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);
    }
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  }
  return {path,
    box:(b,fill,stroke,line=1)=>{
      if(!visible(b.left,b.top,b.right,b.bottom,(stroke?line:0)/scale))return;
      const p=point(b.left,b.top),w=(b.right-b.left)*scale,h=(b.bottom-b.top)*scale;
      if(fill){ctx.fillStyle=fill;ctx.fillRect(p.x,p.y,w,h);}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.strokeRect(p.x,p.y,w,h);}
    },
    dot:(x,y,color,size=2.5,label,priority=0)=>{
      if(!visible(x,y,x,y,size/scale))return;
      const q=point(x,y);
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(q.x,q.y,size,0,TAU);ctx.fill();
      if(label&&q.x>=0&&q.y>=0)labels.push({...q,label,size,priority});
    },
    oval:(x,y,a,b,angle,fill,stroke)=>{
      const r=Math.max(a,b);
      if(!visible(x-r,y-r,x+r,y+r,stroke?1/scale:0))return;
      const q=point(x,y);ctx.beginPath();ctx.ellipse(q.x,q.y,a*scale,b*scale,angle,0,TAU);
      ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
    }
  };
}
function surface(ctx,map,game,view,labels){
  const m=shapes(ctx,map,labels),{viewport:b,scale}=map;
  // The cells are snapped to the real world grid, instead of screen-sized
  // samples that shift the apparent position of features as the player moves.
  const cell=96,step=Math.max(1,Math.ceil(4/(cell*scale)));
  for(let j=Math.floor(b.top/cell/step)*step;j<b.bottom/cell;j+=step){
    for(let i=Math.floor(b.left/cell/step)*step;i<b.right/cell;i+=step){
      const kind=game.world.biomeAt(i,j),x=i*cell,y=j*cell;
      const ash=game.villageActive&&volcanicDistance((x+cell*.5)/U,(y+cell*.5)/U)<VOLCANO.mantle;
      m.box(rect(x,y,x+cell*step+.06,y+cell*step+.06),ash?'#b89979':tileColors[kind]||tileColors.meadow);
    }
  }
  if(game.villageActive){
    m.dot(CITY_ENTRY.x,CITY_ENTRY.y,'#285c4b',3,view.mode==='village'?'Novo Santuário':null);
    m.path(villageLayout(game).outline,null,0,'#907b574f');
    m.dot(ROOST.x*U,ROOST.z*U,'#864c99',3.2,view.mode!=='local'?'Águia do Poente':null);
    const flight=aerialSurveyProgress(game.town?.wallet,game.eagleFlight);
    for(const [i,site] of AERIAL_SURVEY_SITES.entries()){
      const x=site.x*U,y=site.z*U;
      if(game.eagleFlight||view.mode==='valley')m.dot(x,y,flight.mask&(1<<i)?'#61846b':'#9952a8',3.2,view.mode!=='local'?site.name:null);
    }
    m.box(FARM_PADDOCK,'#b7a071bd');
    const z0=Math.max(RIVER.start,b.top/U),z1=Math.min(RIVER.end,b.bottom/U);
    if(z1>z0){
      const n=Math.max(1,Math.ceil((z1-z0)*1.5)),outline=[];
      for(const side of [-1,1])for(let i=0;i<=n;i++){
        const z=z0+(z1-z0)*(side===-1?i:n-i)/n;
        outline.push([(riverX(z)+side*riverHalfWidth(z,side))*U,z*U]);
      }
      m.path(outline,'#40666b',.9,'#78a9a8');
    }
    for(const {id,points,width} of VALLEY_PATHS){
      const small=EXPLORATION_SITES.some(s=>s.id===id);
      const knots=points.map(([x,z])=>[x*U,z*U]), ink=Math.max(small?.6:.8,2*width*U*scale);
      if(!small)m.path(knots,'#795b46ac',ink+.65);
      m.path(knots,small?'#82644ecc':'#f0d6a3',ink);
    }
    if(game.meteorKnown||meteorDistance(game.player.x/U,game.player.y/U)<METEOR.outer+4){
      m.oval(METEOR.x*U,METEOR.z*U,METEOR.outer*U,METEOR.outer*U,0,'#b49b86','#79584c');
      m.dot(METEOR.x*U,METEOR.z*U,'#594981',2.7,view.mode==='valley'&&scale>.024?'Cratera':null);
    }
    for(const site of EXPLORATION_SITES)if(game.discoveries?.has(site.id)||Object.hasOwn(CAVE_ENCOUNTERS,site.id)){
      const guarded=Object.hasOwn(CAVE_ENCOUNTERS,site.id),done=guarded&&caveRecord(game.town?.wallet,site.id).recovered;
      m.dot(site.x,site.y,guarded?(done?'#52745b':'#963d48'):site.room?'#245856':'#8a4f2c',guarded?3.6:2.8,view.mode==='valley'&&map.scale>.024?site.name:null);
    }
    for(const [z,half] of [[RIVER.bridgeZ,4.30],[RIVER.fordZ,3.72]]){
      m.path([[(riverX(z)-half)*U,z*U],[(riverX(z)+half)*U,z*U]],'#f7dfa9',z===RIVER.bridgeZ?2.5:1.7);
    }
    for(const {points,width} of VILLAGE_STREET_PATHS)m.path(points.map(([x,z])=>[x*U,z*U]),'#f3dbb0',Math.max(1,2*width*U*scale));
    m.oval(.48*U,-.19*U,3.56*U,1.71*U,0,'#d4b582');
    m.oval(westSquare.x*U,westSquare.z*U,westSquare.rx*U,westSquare.rz*U,0,'#d4b582');
    m.oval(WEST_FOUNTAIN.x*U,WEST_FOUNTAIN.z*U,WEST_FOUNTAIN.r*U,WEST_FOUNTAIN.r*U,0,'#578783','#775547');
    for(const o of VILLAGE_GARDENS)m.box(metric(o.x0,o.z0,o.x1,o.z1),'#9aac76','#796443',.75);
    // Exact closed wall runs, with the real east and south openings.
    if(game.discoveries?.has('orcs')||game.player.x>58*U){
      const o=ORC_VILLAGE.bounds;
      m.box(metric(o.left,o.top,o.right,o.bottom),'#a8826e97');
      m.box(metric(ORC_FARM.left,ORC_FARM.top,ORC_FARM.right,ORC_FARM.bottom),'#9a8f59');
      for(const t of ORC_TRAILS)m.path(t.points.map(({x,z})=>[x*U,z*U]),'#d6b685',1.1);
      for(const w of ORC_PALISADE)m.path([[w.x*U,w.z*U],[w.nx*U,w.nz*U]],'#654336',1.45);
      for(const h of ORC_STRUCTURES)m.box(box(h.x*U,h.z*U,h.w*U,h.d*U),'#94644e','#684536',.6);
      m.dot(ORC_VILLAGE.center.x*U,ORC_VILLAGE.center.z*U,'#8e442d',2.7,view.mode==='valley'&&map.scale>.024?'Vila dos Orcs':null);
    }
    const f=curtainPlan(game);
    for(const [x,z,u,v] of f.runs)m.path([[x*U,z*U],[u*U,v*U]],'#6b4b37',1.5);
    for(const gate of f.gates){
      const c=Math.cos(gate.turn)*gate.half,s=Math.sin(gate.turn)*gate.half;
      m.path([[(gate.x-c)*U,(gate.z+s)*U],[(gate.x+c)*U,(gate.z-s)*U]],'#2b665b',2);
    }
    const {left,right,top,bottom}=FARM_PADDOCK;
    m.path([[left,top],[left,bottom],[FARM_ENTRY.x-FARM_ENTRY.half,bottom]],'#705b44');
    m.path([[FARM_ENTRY.x+FARM_ENTRY.half,bottom],[right,bottom],[right,top]],'#705b44');
    for(const plot of [...FARM_FIELDS,...['plot-5','plot-6'].filter(id=>ownsPlot(game,id)).map(id=>VILLAGE_PLOTS[id])])
      m.box(box(plot.x,plot.y,plot.width*U,plot.depth*U),'#a17855','#e0cca2',.55);
    if(view.mode==='village'){
      for(const t of ORCHARD_TREES)m.dot(t.x,t.y,'#547443',1.4);
      m.dot(ORCHARD_STALL.x,ORCHARD_STALL.y,'#805739',1.7,scale>.05?'Pomar':null);
    }
    m.path(gatewalkMap,null,0,'#d4b582');
    if(view.mode==='village'||view.mode==='local'){
      m.path(clayMap,null,0,'#be916a');
      for(const p of [POTTERY_HOUSE,POTTERY_STALL])m.box(box(p.x*U,p.z*U,p.w*U,p.d*U),'#b98c6d','#775547',.65);
      m.dot(POTTERY_KILN.x*U,POTTERY_KILN.z*U,'#925a40',2.15,view.mode==='village'?'Olaria':null);
    }
    if(view.mode==='village')m.box(box(NORTH_GALLERY.x*U,NORTH_GALLERY.z*U,NORTH_GALLERY.width*U,NORTH_GALLERY.depth*U),'#8a735b','#76543b',.6);
    m.oval(NORTH_WELL.x*U,NORTH_WELL.z*U,NORTH_WELL.r*U,NORTH_WELL.r*U,0,'#578783','#775547');
    for(const h of VILLAGE_FACADES)m.box(h,'#c3976f','#734c3c',.75);
    for(const h of SEWER_HATCHES)m.dot(h.x,h.y,'#2e6867',2);
    if(REGIONS[(game.campaign.region??0)+1]){
      const p=frontierPortal(game);m.dot(p.x,p.y,'#286e69',2.8,view.mode==='village'?'Éter':null);
    }
    if(view.mode==='village'){
      m.oval(SQUARE_WELL.x*U,SQUARE_WELL.z*U,SQUARE_WELL.r*U,SQUARE_WELL.r*U,0,'#578783','#775547');
      for(const s of MARKET_STALLS)m.box(box(s.x*U,s.z*U,s.width*U,s.depth*U),'#ae785a','#76543b',.6);
      m.dot(DOORS.house.x,DOORS.house.y,'#754d37',2,scale>.10?'Casa':null);
      m.dot(DOORS.workshop.x,DOORS.workshop.y,'#754d37',2,scale>.10?'Oficina':null);
    }
    for(const o of [...TRAIL_WATERS,...TRAIL_PITS])m.oval(o.x*U,o.z*U,o.rx*U,o.rz*U,o.angle,o.kind==='pool'?'#77a9a3':'#44423b','#745942');
    m.dot(FERRY.x,FERRY.y,'#2b7081',3,view.mode==='valley'?'Barca do mar':null);
    for(const s of Object.values(VALLEY_SITES))m.dot(s.x,s.y,'#875425',3,view.mode==='valley'&&map.scale>.024?s.name:null);
    m.path(Array.from({length:55},(_,i)=>{const p=volcanoTrail(i/54);return [p.x*U,p.z*U];}),'#92613d',1.6);
    m.dot(VOLCANO_ENTRANCE.x*U,VOLCANO_ENTRANCE.z*U,'#974b25',2.3);
    if(view.mode==='valley')m.dot(VOLCANO.x*U,VOLCANO.z*U,'#974b25',3,map.scale>.024?'Vulcão':null);
  }
  // A wax seal locates the next primary job without revealing moving animals.
  const a=game.town?.wallet?.contracts?.active,event=BY_CONTRACT.get(a?.id)?.steps[a?.step]?.event;
  if(event){
    const [kind,key]=event.split(':'),stop=kind==='stop'&&STOPS[key],site=kind==='site'&&EXPLORATION_SITES.find(s=>s.id===key);
    const x=stop?stop.x*U:site?.x,y=stop?stop.z*U:site?.y;
    if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom){m.dot(x,y,'#f0d298',4);m.dot(x,y,'#923d29',2.6,view.mode==='local'?null:'Correio');}
  }
  for(const e of game.enemies)if(e.hp>0&&e.x>=b.left&&e.x<=b.right&&e.y>=b.top&&e.y<=b.bottom)
    m.dot(e.x,e.y,e.boss?'#8f581b':e.miniBoss?'#28636b':e.territory&&!e.territory.aggressive?'#2b5c32':'#9d3735',e.boss?4:2);
  for(const d of game.drops)if(d.life>0&&d.x>=b.left&&d.x<=b.right&&d.y>=b.top&&d.y<=b.bottom)
    m.dot(d.x,d.y,d.relic?'#815823':'#525d34',d.relic?2.7:1.3);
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
  if(id===NORTH_VOLCANO_ID){const b=NORTH_VOLCANO_BOUNDS;return {name:NORTH_VOLCANO_NAME.toUpperCase(),bounds:metric(b.left,b.top,b.right,b.bottom)};}
  if(id===CITY_ID)return {name:CITY_NAME.toUpperCase(),bounds:metric(CITY_BOUNDS.left,CITY_BOUNDS.top,CITY_BOUNDS.right,CITY_BOUNDS.bottom)};
  if(id===CELLAR_ID)return {name:(CELLAR_NAME+' · '+room.lotName).toUpperCase(),bounds:metric(CELLAR_BOUNDS.left,CELLAR_BOUNDS.top,CELLAR_BOUNDS.right,CELLAR_BOUNDS.bottom)};
  if(id===SEA_ID)return {name:SEA_NAME.toUpperCase(),bounds:metric(-SEA_LIMIT,-SEA_LIMIT,SEA_LIMIT,SEA_LIMIT)};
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
function interior(ctx,map,game,expanded,labels){
  const room=game.interior,id=room.id,m=shapes(ctx,map,labels);
  if(id===CITY_ID){
    m.box(interiorView(room).bounds,'#b0b88b');
    const outline=[];for(const side of [-1,1])for(let i=0;i<=80;i++){const z=CITY_BOUNDS.top+(CITY_BOUNDS.bottom-CITY_BOUNDS.top)*(side<0?i:80-i)/80;outline.push([(cityRiverX(z)+side*6.7)*U,z*U]);}
    m.path(outline,'#527d80',1,'#82b0ac');m.path([[55*U,0],[85*U,0]],'#efdbac',Math.max(2,3.7*U*map.scale));
    for(const z of [-21.5,0,21.5])m.path([[-48*U,z*U],[48*U,z*U]],'#efdbac',Math.max(1,4.6*U*map.scale));
    m.path([[0,-40*U],[0,40*U]],'#efdbac',Math.max(1,4.6*U*map.scale));
    m.oval(CITY_METEOR.x*U,CITY_METEOR.z*U,CITY_METEOR.outer*U,CITY_METEOR.outer*U,0,'#b49b86','#79584c');
    // The very same polylines as the outdoor geometry, not fictional marks.
    for(const r of CITY_ROAD_LINES)m.path(r.points.filter((_,i)=>i%3===0||i===r.points.length-1).map(([x,z])=>[x*U,z*U]),r.kind==='main'?'#e4bf87':'#bf945e',Math.max(r.kind==='main'?1.7:1.1,r.width*U*map.scale));
    for(const z of [-40,40])for(const [a,b] of [[-48,-2],[2,48]])m.path([[a*U,z*U],[b*U,z*U]],'#745235',2);
    for(const x of [-48,48])for(const [a,b] of [[-40,-2],[2,40]])m.path([[x*U,a*U],[x*U,b*U]],'#745235',2);
    for(const l of CITY_LOTS)m.box(metric(l.left,l.top,l.right,l.bottom),l.id===GUILD_LOT?'#406b56':l.tipo==='sobrado'?'#996348':'#ae8058','#745235',.7);
    for(const f of CITY_FIELDS)m.box(metric(f.x-f.w/2,f.z-f.d/2,f.x+f.w/2,f.z+f.d/2),'#a08c55','#71643e',.6);
    for(const r of room.people??[])if(r.visible)m.dot(r.x*U,r.z*U,'#576c54',1.3);
    for(const h of CITY_FAUNA_HABITATS)m.dot(h.x*U,h.z*U,'#3f7e65',2.7,expanded?h.name:null,1);
    for(const site of CITY_TRAIL_SITES){const recovered=trailCompleted(game.town?.wallet,site.id);m.dot(site.x*U,site.z*U,recovered?'#476f55':'#b77a2e',3.5,expanded?site.name+(recovered?' ✓':''):null,2);}
    for(const site of ROAD_DISCOVERIES){const seen=roadDiscovered(game.town?.wallet,site.id);m.dot(site.x*U,site.z*U,seen?'#477967':'#ab7e45',3.4,expanded?site.name+(seen?' ✓':''):null,4);}
    for(const site of CITY_SUPPLY_SITES){const ready=supplyReady(game.town?.wallet,game.town?.economy,site.id);m.dot(site.x*U,site.z*U,ready?'#317b70':'#72796b',3,expanded?site.name+(ready?'':' · repouso'):null,2);}
    m.dot(CITY_PROVISIONS.x*U,CITY_PROVISIONS.z*U,'#317b70',3,expanded?CITY_PROVISIONS.name:null,3);
    m.dot(GUILD_CENTRE.x*U,GUILD_CENTRE.z*U,'#30634d',3.6,expanded?'Guilda':null,4);
    for(const site of CITY_RELICS){const status=relicStatus(game.town?.wallet,site.id);if(status==='available')m.dot(site.x*U,site.z*U,'#9d65b0',3.3,expanded?site.name:null,2);}
    for(const s of CITY_ADVENTURE_SITES)m.dot(s.x*U,s.z*U,{'fissure':'#d8763a','dragon-aerie':'#8e4440','amber-mine':'#b88132','abbey-ruins':'#7b6652','cistern-ruins':'#427871','estelas-pass':'#99804c'}[s.kind]??'#69548b',4.2,expanded?(s.id==='meteor'?'Sumidouro':s.name):null,s.sign?6:4);
    m.path([[CITY_FERRY.startX*U,CITY_FERRY.z*U],[CITY_FERRY.endX*U,CITY_FERRY.z*U]],'#af8859',Math.max(1.5,CITY_FERRY.deckHalf*2*U*map.scale));
    m.dot(CITY_FERRY.x*U,CITY_FERRY.z*U,'#2b7081',4.2,expanded?'Cais · Mar das Três Marés':null,9);
    m.dot(NORTH_VOLCANO_PASS.x*U,NORTH_VOLCANO_PASS.z*U,'#aa6342',4.3,expanded?'Serra de Brasa':null,9);
    m.dot(CITY_DAO.x*U,CITY_DAO.z*U,'#8c6748',4.2,expanded?'Pico Sem Nome':null,8);
    m.dot(CITY_STORY_WELL.x*U,CITY_STORY_WELL.z*U,'#957149',2.2,expanded?'Fonte':null,3);
    const active=game.town?.wallet?.contracts?.active,event=BY_CONTRACT.get(active?.id)?.steps[active?.step]?.event,stop=event?.startsWith('stop:')&&contractStopPoint(game,event.slice(5));
    if(stop)m.dot(stop.x*U,stop.z*U,'#8e4440',3.3,expanded?'Correio':null);
    m.dot(CITY_SEWER.x*U,CITY_SEWER.z*U,'#51415d',3,expanded?'Galerias':null,4);
    m.dot(CITY_RETURN.x,CITY_RETURN.y,'#274b40',3,expanded?'Vale antigo':null,4);return;
  }
  if(id===NORTH_VOLCANO_ID){
    const v=VOLCANO;
    m.box(interiorView(room).bounds,'#8d7965');
    for(const [radius,fill] of [[45,'#a58b71'],[v.mantle,'#746366'],[22,'#66545a'],[v.crater,'#d5653c'],[v.island,'#4d414b']])m.oval(v.x*U,v.z*U,radius*U,radius*U,0,fill,'#493c39');
    const route=[...NORTH_VOLCANO_APPROACH,...Array.from({length:151},(_,i)=>volcanoTrail(i/150))];
    m.path(route.map(p=>[p.x*U,p.z*U]),'#e8c493',Math.max(1.5,v.trailHalf*2*U*map.scale));
    const a=v.bridgeAngle;
    m.path([[v.x*U,v.z*U],[(v.x+Math.cos(a)*v.bridgeTo)*U,(v.z+Math.sin(a)*v.bridgeTo)*U]],'#b9a18f',Math.max(2,v.bridgeHalf*2*U*map.scale));
    m.dot(v.x*U,v.z*U,'#ffe2a5',4,expanded?'Feixe do Firmamento':null,9);
    m.dot(NORTH_VOLCANO_EXIT.x*U,NORTH_VOLCANO_EXIT.z*U,'#386354',4,expanded?'Passo · Santuário':null,9);
    return;
  }
  if(id===CELLAR_ID){
    m.box(interiorView(room).bounds,'#b6a58a','#755a42');
    for(const o of room.obstacles??[])m.box(o,'#876c50','#493a2f',.65);
    const s=CELLAR_STAIRS;m.box(metric(s.left,s.start,s.right,s.end),'#b99662','#71533a',.6);m.dot(0,s.end*U,'#5e765c',3,expanded?'Alçapão':null);return;
  }
  if(id===SEA_ID){
    m.box(interiorView(room).bounds,'#78a9ae');
    for(const i of ISLES){m.oval(i.x*U,i.z*U,i.r*U,i.r*U,0,i.colour,'#726f53');
      const q=berth(i);m.dot(q.x*U,q.z*U,'#80573a',2.2,expanded?i.name:null);}
    if(room.ashore)m.dot(room.boat.x*U,room.boat.z*U,'#f9e8bb',2.7);
    return;
  }
  if(id===CINDER_ID){
    m.box(interiorView(room).bounds,'#a9583f');
    for(const p of CINDER_LAND){
      if(p.kind==='rect')m.box(metric(p.left,p.top,p.right,p.bottom),'#c7ad8e','#734f4a',.65);
      else m.oval(p.x*U,p.z*U,p.rx*U,p.rz*U,0,'#c7ad8e','#734f4a');
    }
    for(const o of CINDER_BUILDINGS)m.box(metric(o.left,o.top,o.right,o.bottom),'#624d49','#e1b494',.55);
    for(const q of CINDER_POINTS)m.dot(q.x*U,q.z*U,q.id==='lift'||q.id==='archive'?'#28585a':'#77502c',2.75);
  }else if(hasExplorationRoom(id)){
    const r=EXPLORATION_ROOMS[id];
    for(const q of r.tiles)m.box(box(q.x*U,q.z*U,r.cell*U+.1,r.cell*U+.1),'#b4bb98');
    for(const q of r.water??[])m.box(box(q.x*U,q.z*U,r.cell*U+.1,r.cell*U+.1),'#83a6a4');
    if(id===WHISPER_ID){const s=whisperState(game.town?.wallet);
      WHISPER_JOBS.forEach((q,i)=>{if(!(s.cleared&(1<<i)))m.dot(q.x*U,q.z*U,'#ad743e',2.7);});
      WHISPER_CREATURES.forEach((q,i)=>{if(!(s.repelled&(1<<i))){const p=whisperCreaturePosition(i,room.time);m.dot(p.x*U,p.z*U,'#a35768',2.4);}});
      m.dot(WHISPER_ARCHIVE.x*U,WHISPER_ARCHIVE.z*U,s.completed?'#3f866a':'#6279a6',3.1);
    }
    if(Object.hasOwn(CAVE_ENCOUNTERS,id)){
      const c=CAVE_ENCOUNTERS[id],record=caveRecord(game.town?.wallet,id);
      for(const e of room.caveCombat?.enemies??[])if(e.hp>0)m.dot(e.x,e.y,'#963d48',2.7);
      m.dot(c.cache.x,c.cache.y,record.recovered?'#52745b':'#b87c35',3.5,expanded?'Relicário':null);
    }
    if(id===AERIE_ID){
      m.oval(NEST.x*U,NEST.z*U,NEST.radius*U,NEST.radius*U,0,'#ad8e64','#835d42');
      for(const q of OBSERVATIONS)m.dot(q.x*U,q.z*U,'#36786c',2.65);
    }
    for(const q of r.exits)m.dot(q.x*U,q.z*U,'#8b4e2c',3);
  }else if(id===SEWER_ID){
    for(const q of SEWER_TILES)m.box(box(q.x,q.y,SEWER_CELL+.1,SEWER_CELL+.1),'#acb99b');
    for(const q of [...SEWER_EXITS,SEWER_CAVE_LINK,WHISPER_LINK])m.dot(q.x,q.y,q.tint,2.9);
  }else if(id===CAVE_ID){
    m.path(Array.from({length:41},(_,i)=>{const z=15+19.25*i/40;return [(approachX(z)-approachWidth(z))*U,z*U];})
      .concat(Array.from({length:41},(_,i)=>{const z=34.25-19.25*i/40;return [(approachX(z)+approachWidth(z))*U,z*U];})),
      '#78654c',1,'#adb38c');
    const loop=(fn)=>Array.from({length:100},(_,i)=>fn(i/100*TAU).map(p=>p*U));
    m.path(loop(caveBoundary),'#756044',1,'#adb38c');
    m.path(loop(waterBoundary),'#476969',.8,'#79a5a4');
    m.oval(0,-5*U,4.35*U,4.05*U,0,'#a1ac88','#706249');
    m.box(metric(-BRIDGE.half,BRIDGE.from,BRIDGE.half,BRIDGE.to),'#dcb686');
    for(const q of Object.values(CAVE_LINKS))m.dot(q.x,q.y,'#88522c',2.8);
  }else if(isValleyRoom(id)){
    for(const cell of ruinGrid(room,game.valley))m.box(cell,'#afbb96');
    m.dot(RUIN_EXIT.x,RUIN_EXIT.y,'#8f552b',2.5);
  }else if(id===CELESTIAL_ID){
    for(const s of CELESTIAL_MAP)m.box(box(s.x*U,s.z*U,s.width*U,s.depth*U),'#aeb4c3','#656580',.65);
    for(const [id,s] of Object.entries(CELESTIAL_GATES))m.dot(s.x*U,s.z*U,PLANETS[id].tone,2.6);
    m.dot(VOLCANO_RETURN.x*U,VOLCANO_RETURN.z*U,'#865124',2.5);
  }else if(isPlanet(id)){
    const d=EXPEDITIONS[id],s=game.expeditions?.[id];
    m.box(metric(-23.55,-23.55,23.55,23.55),id==='ambar'?'#c79c82':id==='nimbo'?'#a0bdc6':'#b6b5c1','#655f75');
    const publicSites=d.sites.filter(q=>q.id!=='secret');
    m.path([PLANET_RETURN,...publicSites].map(q=>[q.x*U,q.z*U]),'#eee2cc',1);
    for(const q of d.rifts)m.oval(q.x*U,q.z*U,q.r*U,q.r*U,0,s?.relic?'#a3b0a2':'#cc916b','#986a52');
    for(const q of d.sites)if(q.id!=='secret'||s?.secret)
      m.dot(q.x*U,q.z*U,q.id==='altar'?'#875511':q.id==='secret'?'#693c80':'#47576c',q.id==='altar'?3.3:2.3);
    m.dot(PLANET_RETURN.x*U,PLANET_RETURN.z*U,'#235b52',3.3);
  }else{
    m.box(interiorView(room).bounds,'#b2af87','#7d6047');
    for(const o of room.obstacles??[])m.box(o,'#87755b','#e1c69b',.65);
    m.dot(ROOM_EXIT.x,ROOM_EXIT.y,'#8b522a',3);
  }
}
export function paintMinimap(ctx,w,h,game,expanded,{showNorth=true,round=false,waypoint=null,onLayout=null}={}){
  const view=game.interior?{...interiorView(game.interior),mode:'interior',pad:13}:surfaceMapView(game,expanded);
  if(game.interior?.id===CITY_ID&&!expanded){const p=game.interior.actor,r=38*U;view.bounds=rect(p.x-r,p.y-r,p.x+r,p.y+r);}
  // Fit an interior inside the round bezel, including room corners and arrow.
  const pad=round&&game.interior?Math.max(view.pad,Math.min(w,h)*.16+7):view.pad;
  const map=mapProjection(w,h,view.bounds,pad);
  onLayout?.({map,view,w,h,scope:waypointScope(game)});
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#d1c096';ctx.fillRect(0,0,w,h);
  const labels=[];
  if(game.interior)interior(ctx,map,game,expanded,labels);else surface(ctx,map,game,view,labels);
  const a=mapActor(game),q=map.point(a.x,a.y),yaw=mapYaw(game,a);
  if(labels.length){
    const reserved=[{x:q.x-10,y:q.y-10,w:20,h:20}];
    if(expanded)reserved.push({x:w-49,y:0,w:49,h:49});
    else if(showNorth)reserved.push({x:w-23,y:0,w:23,h:25});
    if(waypoint?.scope===waypointScope(game)){
      const p=map.point(waypoint.x,waypoint.y);
      reserved.push({x:p.x-8,y:p.y-8,w:16,h:16});
    }
    // Keep landmark labels off the other landmark dots too.
    for(const p of labels)reserved.push({x:p.x-p.size-1,y:p.y-p.size-1,w:2*p.size+2,h:2*p.size+2});
    ctx.font='600 9px system-ui,sans-serif';ctx.textAlign='left';
    const measure=label=>ctx.measureText?.(label).width??[...label].length*5.2;
    for(const {label,box} of placeAtlasLabels(labels,w,h,measure,reserved)){
      ctx.lineWidth=2.5;ctx.strokeStyle='#f4e4b8';ctx.fillStyle='#3d2d20';
      ctx.strokeText(label,box.x+2,box.y+9);ctx.fillText(label,box.x+2,box.y+9);
    }
  }
  if(waypoint?.scope===waypointScope(game)){
    const p=map.point(waypoint.x,waypoint.y);
    if(p.x>=6&&p.x<=w-6&&p.y>=6&&p.y<=h-6&&(!round||Math.hypot(p.x-w/2,p.y-h/2)<Math.min(w,h)/2-6)){
      // Thin ivory outline keeps the marker separable from terrain and NPC dots.
      ctx.beginPath();ctx.moveTo(p.x,p.y-6);ctx.lineTo(p.x+5,p.y);
      ctx.lineTo(p.x,p.y+6);ctx.lineTo(p.x-5,p.y);ctx.closePath();
      ctx.fillStyle='#275a8d';ctx.strokeStyle='#fff1c7';ctx.lineWidth=1.7;ctx.fill();ctx.stroke();
    }
  }
  if(showNorth){
    ctx.fillStyle='#f5dfb7e8';ctx.fillRect(w-23,5,18,19);
    ctx.fillStyle='#654a34';ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';
    ctx.fillText('N',w-14,18);
  }
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(yaw);
  ctx.fillStyle='#fff4d6';ctx.strokeStyle='#3d2d20';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5.8,5.7);ctx.lineTo(0,2.9);
  ctx.lineTo(-5.8,5.7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  return {...view,player:{...q,yaw}};
}
