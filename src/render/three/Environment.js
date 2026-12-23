import {frontierPortal,SANCTUARY_PORTAL} from '../../world/FrontierPortal.js';
import {orcVillageReserved} from '../../world/OrcVillage.js';
import {meteorDistance,METEOR} from '../../world/Meteor.js';
import {reserveExploration} from '../../world/Exploration.js';
import {distanceToPathEdge} from './ValleyPaths.js';
import {addTrailCutMask} from './assets/TrailCuts.js';
import {trailRawHeight} from '../../world/ValleyTrails.js';
import {villageElevation} from '../../world/VillageElevation.js';
import {occupiesValleyScenery} from '../../world/Valley.js';
import * as T from 'three';
import {geometry,material,part,group,humanoid,compileModel} from './Models.js';
import {hash2,smoothNoise} from '../../core/math.js';
import {SITE_POSITIONS,WORKERS,WORKER_Y,REGIONS} from '../../storage/Campaign.js';
import {GrassCover} from './Grass.js';
import {valleyGreen} from './GrassHabitat.js';
import {VOLCANO,volcanicDistance,surfaceElevation} from '../../world/Volcano.js';
import {nearSewerHatch} from '../../world/Sewer.js';
import {inFarmland} from '../../world/Farmland.js';
import {Forest,treeAtTile} from './Forest.js';
import {villagePathCoverage} from './VillageScenery.js';
import {FORTRESS_BOUNDS} from '../../world/FortressBounds.js';
import {createVillageCurtain} from './VillageCurtain.js';
import {VILLAGE_BASE,VILLAGE_SITES,villageFootprint,villageLayout} from '../../world/Village.js';

export const UNIT=50;
const TILE=96/UNIT,SPAN=55,COUNT=SPAN*SPAN,HALF=(SPAN-1)/2;
const GRID=SPAN+1,VERTICES=GRID*GRID;
const matrix=new T.Matrix4(),rotation=new T.Quaternion(),position=new T.Vector3(),scale=new T.Vector3();
const up=new T.Vector3(0,1,0),instanceColor=new T.Color();
const LAND=Object.fromEntries(Object.entries({
  sanctuary:'#657849',meadow:'#5a7250',grove:'#334d3f',ruins:'#3a4247',blight:'#322d43'
}).map(([name,hex])=>[name,new T.Color(hex)]));
const WORN_EARTH=new T.Color('#a68a63');
const MOON_MOSS=new T.Color('#405744');
const FIELD_DARK=new T.Color('#536236'),FIELD_LIGHT=new T.Color('#858c49'),field=new T.Color();
const roadCurve=x=>1.25*Math.sin(x*Math.PI/36);
const roadMix=(x,z,lastFort)=>Math.max(0,1-Math.abs(z-roadCurve(x))/2.6)*
  Math.max(0,Math.min(1,(x+4)/5,(lastFort+13-x)/4));

function stamp(mesh,index,x,y,z,sx,sy,sz,angle=0,color){
  y+=mesh.userData.ground?.(x,z)??0;
  position.set(x,y,z);scale.set(sx,sy,sz);rotation.setFromAxisAngle(up,angle);
  matrix.compose(position,rotation,scale);mesh.setMatrixAt(index,matrix);
  if(color)mesh.setColorAt(index,instanceColor.set(color));
}
function instances(parent,kind,color,count,shadow=true,glow=false){
  const mesh=new T.InstancedMesh(geometry(kind),material(color,glow),count);
  mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.frustumCulled=false;parent.add(mesh);return mesh;
}
function makeGround(parent){
  const geo=new T.BufferGeometry(),positions=new Float32Array(VERTICES*3),normals=new Float32Array(VERTICES*3);
  const colors=new Float32Array(VERTICES*3),uvs=new Float32Array(VERTICES*2),indices=new Uint16Array(COUNT*6);
  for(let dz=0;dz<GRID;dz++)for(let dx=0;dx<GRID;dx++){
    const i=dz*GRID+dx;
    positions[i*3]=(dx-HALF)*TILE;
    positions[i*3+1]=-.035;
    positions[i*3+2]=(dz-HALF)*TILE;
    normals[i*3+1]=1;
    if(dx<SPAN&&dz<SPAN){
      const j=(dz*SPAN+dx)*6;
      indices.set([i,i+GRID,i+1,i+1,i+GRID,i+GRID+1],j);
    }
  }
  geo.setIndex(new T.BufferAttribute(indices,1));
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setAttribute('normal',new T.BufferAttribute(normals,3));
  geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('uv',new T.BufferAttribute(uvs,2).setUsage(T.DynamicDrawUsage));
  geo.computeBoundingSphere();
  // Repeatable, neutral grit, baked once: no asset download or per-pixel noise shader.
  const size=128,texels=new Uint8Array(size*size*4);
  const grit=(x,y)=>hash2((x+size)%size,(y+size)%size,889);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4;
    const grain=210+21*grit(x,y)+11*grit(x+1,y)+9*grit(x,y+1);
    texels[i]=texels[i+1]=texels[i+2]=grain;texels[i+3]=255;
  }
  const map=new T.DataTexture(texels,size,size,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:1,metalness:0});
  addTrailCutMask(mat,false);
  const floor=new T.Mesh(geo,mat);floor.receiveShadow=true;parent.add(floor);
  return floor;
}
export class Terrain{
  constructor(scene){
    this.root=group(scene);this.root.name='The Sanctuary woodland';
    this.center='';
    this.cells=new Array(VERTICES);
    this.floor=makeGround(this.root);
    this.forest=new Forest(this.root);
    this.rocks=instances(this.root,'sphere','#ffffff',COUNT*2,false);
    this.grass=new GrassCover(this.root);
    this.crystals=instances(this.root,'crystal','#ffffff',COUNT*2,false);
    this.ruins=instances(this.root,'box','#ffffff',COUNT*4);
    this.lanterns=instances(this.root,'box','#282632',12,false);
    this.embers=instances(this.root,'box','#e49d52',12,false,true);
  }
  update(game){
    const px=Math.floor(game.player.x/96/3)*3,py=Math.floor(game.player.y/96/3)*3;
    const forts=game.campaign.fortresses.length,region=game.campaign.region;
    const bounds=game.villageActive?villageFootprint(game):null;
    const key=px+':'+py+':'+region+':'+forts+':'+(bounds?bounds.right+':'+bounds.top:'');if(key===this.center)return;this.center=key;
    for(const child of this.root.children)if(child.isInstancedMesh)child.userData.ground=bounds?surfaceElevation:null;
    const spacing=FORTRESS_BOUNDS.spacing/UNIT,lastFort=(forts-1)*spacing;
    // Do not draw the old sinusoidal road under the custom town/bridge approach.
    const legacyRoad=(x,z)=>roadMix(x,z,lastFort)*(bounds?Math.max(0,Math.min(1,(x-34)/3)):1);
    const colorAttr=this.floor.geometry.getAttribute('color'),uvAttr=this.floor.geometry.getAttribute('uv');
    const positions=this.floor.geometry.getAttribute('position');
    this.floor.material.userData.valleyActive=Boolean(bounds);
    if(this.floor.material.userData.valleyEnabled)this.floor.material.userData.valleyEnabled.value=bounds?1:0;
    this.floor.position.set(px*TILE,0,py*TILE);
    for(let dz=0;dz<GRID;dz++)for(let dx=0;dx<GRID;dx++){
      const tx=px+dx-HALF,ty=py+dz-HALF,i=dz*GRID+dx;
      const cell=game.world.tileAt(tx,ty),x=tx*TILE,z=ty*TILE;
      this.cells[i]=cell;
      positions.setY(i,(bounds?trailRawHeight(x,z):0)-.035);
      instanceColor.copy(LAND[cell.kind]||LAND.meadow);
      const green=bounds?valleyGreen(x,z):0;
      if(green){
        field.copy(FIELD_DARK).lerp(FIELD_LIGHT,smoothNoise(x*.31,z*.31,425));
        instanceColor.lerp(field,.77*green);
      }
      const mottling=.91+cell.noise*.11+.07*Math.sin(tx*.56+ty*.31);
      instanceColor.multiplyScalar(mottling);
      if(cell.kind==='meadow'||cell.kind==='grove')instanceColor.lerp(MOON_MOSS,cell.detail*.2);
      instanceColor.lerp(WORN_EARTH,legacyRoad(x,z)*.7);
      colorAttr.setXYZ(i,instanceColor.r,instanceColor.g,instanceColor.b);
      uvAttr.setXY(i,x/3.5,z/3.5);
    }
    colorAttr.needsUpdate=uvAttr.needsUpdate=positions.needsUpdate=true;
    this.floor.geometry.computeVertexNormals();this.floor.geometry.computeBoundingSphere();
    this.forest.begin(px*TILE,py*TILE,bounds?surfaceElevation:undefined);
    this.grass.begin(px*TILE,py*TILE,bounds?surfaceElevation:undefined);
    if(bounds)this.forest.village();
    const cityAreas=bounds?villageLayout(game).areas:null,portal=frontierPortal(game);
    const portalX=portal.x/UNIT,portalZ=portal.y/UNIT;
    const approachZ=portalZ-(portal===SANCTUARY_PORTAL?3:0);
    const distanceToPortal=(x,z)=>Math.hypot(x-portalX,z-Math.max(approachZ,Math.min(portalZ,z)));
    let r=0,c=0,u=0,b=0;
    for(let dz=0;dz<SPAN;dz++)for(let dx=0;dx<SPAN;dx++){
      const tx=px+dx-HALF,ty=py+dz-HALF,cell=this.cells[dz*GRID+dx];
      const x=(tx+.5)*TILE,z=(ty+.5)*TILE;
      const rng=i=>hash2(tx*7+i,ty*11-i,173+i);
      const nearestFort=Math.round(x/spacing);
      const inFort=nearestFort>=0&&nearestFort<forts&&Math.abs(x-nearestFort*spacing)<6.65&&Math.abs(z)<3.85;
      const inVillage=cityAreas?.some(r=>x*UNIT>r.left-65&&x*UNIT<r.right+65
        &&z*UNIT>r.top-65&&z*UNIT<r.bottom+65)
        ||bounds&&x>11&&x<18.6&&z>-12.5&&z<8.3;
      // Keep both the arc and its short stone approach free of scattered vegetation.
      const portalDistance=distanceToPortal(x,z);
      const road=legacyRoad(x,z),routeClose=bounds&&distanceToPathEdge(x,z)<.77;
      // Grass has a per-blade-clump habitat mask, including sloping banks.
      // The coarser exclusion stays for large rocks, trees and ruins.
      if((!inFort||(bounds&&nearestFort===0))&&road<.17&&portalDistance>(portal===SANCTUARY_PORTAL?2.1:1.65)){
        this.grass.addTile(tx,ty,x,z,cell.kind,Boolean(bounds));
      }
      if(bounds&&(volcanicDistance(x,z)<VOLCANO.mantle+1.6||occupiesValleyScenery(x,z)||orcVillageReserved(x,z,.55)||reserveExploration(x,z,.5)||meteorDistance(x,z)<METEOR.outer+1.05))continue;
      if(inFort||inVillage||(bounds&&nearSewerHatch(x*UNIT,z*UNIT,115))||(bounds&&inFarmland(x*UNIT,z*UNIT,60))||portalDistance<(portal===SANCTUARY_PORTAL?2.35:1.45)||road>.065||routeClose)continue;
      const forestEdge=bounds&&Math.abs(x)<30&&Math.abs(z)<22&&(Math.abs(x)>12||Math.abs(z)>8)
        &&(x<12||Math.abs(z)>12);
      const tree=(cell.kind==='grove'||forestEdge)?treeAtTile(tx,ty,x,z,Boolean(forestEdge)):null;
      if(tree&&(!bounds||(villagePathCoverage(tree.x,tree.z)<.10&&distanceToPathEdge(tree.x,tree.z)>.78&&!reserveExploration(tree.x,tree.z,.52)&&(portal!==SANCTUARY_PORTAL||distanceToPortal(tree.x,tree.z)>2.30)))){
        this.forest.add(tree);
      }else if(cell.kind==='ruins'&&rng(3)>.74){
        const a=rng(5)*6.28,h=.55+rng(4)*.63,sx=.27+rng(3)*.12;
        stamp(this.ruins,u++,x,.065,z,sx*1.52,.13,.50,a,'#4b5861');
        stamp(this.ruins,u++,x,h*.49,z,sx,h,.31,a,'#63737a');
        stamp(this.ruins,u++,x,h+.04,z,sx*1.13,.10,.35,a,'#77878b');
        stamp(this.ruins,u++,x+.42,.10,z-.25,.33,.20,.23,a+.7,'#465661');
      }else if(cell.kind==='blight'&&rng(3)>.71){
        stamp(this.crystals,c++,x,.25,z,.23,.35,.22,rng(4)*6,'#695c81');
        stamp(this.crystals,c++,x-.17,.11,z+.08,.125,.18,.14,rng(5)*6,'#4f526e');
      }else if(rng(4)>.84){
        stamp(this.rocks,r++,x,.10,z,.24+rng(5)*.18,.14+rng(6)*.20,.25,rng(7)*6,'#536268');
        if(rng(6)>.69)stamp(this.rocks,r++,x+.24,.065,z-.13,.14,.12,.16,rng(8)*6,'#657477');
      }
    }
    // Dim amber waymarkers make the gate legible without resembling dropped loot.
    for(let i=0;i<forts&&b+1<12;i++){
      const x=i===0&&bounds?bounds.right/UNIT+1.15:i*spacing+7.15;
      if(Math.abs(x-px*TILE)>50||Math.abs(py*TILE)>50)continue;
      for(const side of [-1,1]){
        const z=side*1.55;
        stamp(this.lanterns,b,x,.38,z,.12,.76,.13);
        stamp(this.embers,b++,x,.77,z,.18,.13,.19);
      }
    }
    this.forest.finish();this.grass.finish();
    for(const [mesh,count] of [[this.rocks,r],[this.crystals,c],[this.ruins,u],[this.lanterns,b],[this.embers,b]]){
      mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  destroy(){
    this.floor.geometry.dispose();this.floor.material.map.dispose();this.floor.material.dispose();
    this.forest.destroy();this.grass.destroy();
    for(const mesh of this.root.children)if(mesh.isInstancedMesh)mesh.dispose();
    this.root.removeFromParent();
  }
}
const palette={stone:'#858c81',stoneLight:'#b4b5a1',mortar:'#555d57',wood:'#765039',woodLight:'#ae8250',roof:'#514650',iron:'#343b3a',blueprint:'#9dceb8'};
function materialPbr(color,roughness=.9,metalness=0){const m=new T.MeshStandardMaterial({color,roughness,metalness,flatShading:true});m.userData.ownMaterial=true;return m;}
function customMesh(parent,geo,color,x=0,y=0,z=0,opts={}){
  const m=new T.Mesh(geo,materialPbr(color,opts.roughness??.9,opts.metalness??0));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;m.userData.ownGeometry=true;m.userData.ownMaterial=true;parent.add(m);return m;
}
function phase(parent,threshold){const g=group(parent);g.userData.revealAt=threshold;return g;}
function roofPanel(corners,thickness=.11){
  const lower=corners.map(p=>[p[0],p[1]-thickness,p[2]]),verts=[...corners,...lower];
  const faces=[[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]],positions=[],uv=[];
  for(const f of faces)for(const i of [0,1,2,0,2,3])positions.push(...verts[f[i]]);
  for(let i=0;i<6;i++)uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function timberRoof(parent,width,depth,eave,peak,color=palette.roof){
  const x=width/2+.18,z=depth/2+.18;
  customMesh(parent,roofPanel([[0,peak,z],[0,peak,-z],[-x,eave,-z],[-x,eave,z]]),color);
  customMesh(parent,roofPanel([[x,eave,z],[x,eave,-z],[0,peak,-z],[0,peak,z]]),color);
  const ridge=part(parent,'cylinder',palette.wood,[0,peak,0],[.09,depth+.5,.09]);ridge.rotation.x=Math.PI/2;
  for(const side of [-1,1])for(const end of [-1,1]){
    const a=new T.Vector3(0,peak,end*z),b=new T.Vector3(side*x,eave,end*z),v=b.clone().sub(a),beam=part(parent,'box',palette.wood,[0,0,0],[.11,v.length(),.12]);
    beam.position.copy(a.clone().add(b).multiplyScalar(.5));beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  }
}
function cottage(parent,x,z,kind='house',progress=1){
  const root=group(parent,[x,0,z]),base=phase(root,.12),frame=phase(root,.33),walls=phase(root,.53),cover=phase(root,.76),details=phase(root,.9);root.name=kind==='house'?'Player shelter':kind==='storage'?'Resource depot':'Production workshop';
  root.userData.setProgress=p=>{for(const g of [base,frame,walls,cover,details])g.visible=p>=g.userData.revealAt;root.userData.progress=p;};
  const w=kind==='house'?2.15:1.8,d=kind==='house'?1.7:1.45,h=1.12,front=d/2;
  part(base,'box','#645f51',[0,.13,0],[w+.16,.26,d+.16]);
  for(const sx of [-1,1])for(const sz of [-1,1])part(frame,'box',palette.wood,[sx*(w/2-.08),h/2+.24,sz*(d/2-.08)],[.14,h,.14]);
  for(const y of [.42,h+.24])for(const side of [-1,1])part(frame,'box',palette.woodLight,[0,y,side*(d/2-.08)],[w,.1,.1]);
  part(walls,'box','#c4b693',[-w/2+.06,.77,0],[.12,.93,d-.24]);part(walls,'box','#c4b693',[w/2-.06,.77,0],[.12,.93,d-.24]);
  part(walls,'box','#c4b693',[0,.77,-d/2+.06],[w-.22,.93,.12]);
  const door=.42,sideW=(w-.24-door)/2;
  for(const sx of [-1,1])part(walls,'box','#c4b693',[sx*(door/2+sideW/2),.77,front-.06],[sideW,.93,.12]);
  const gable=new T.Shape();gable.moveTo(-w/2,.98);gable.lineTo(w/2,.98);gable.lineTo(0,1.72);gable.closePath();
  const gg=new T.ExtrudeGeometry(gable,{depth:.13,bevelEnabled:false});gg.translate(0,0,-.065);customMesh(walls,gg,'#baa981',0,0,-d/2+.06);
  const gf=gg.clone();customMesh(walls,gf,'#baa981',0,0,d/2-.06);
  timberRoof(cover,w+.22,d+.2,1.45,1.83);
  for(const sx of [-1,1]){
    part(details,'box',palette.woodLight,[sx*door/2,.68,front+.035],[.09,.84,.13]);
    part(details,'box',palette.woodLight,[0,1.1,front+.035],[door+.1,.1,.13]);
  }
  part(details,'box',kind==='house'?palette.wood:palette.iron,[0,.58,front+.05],[door-.08,.68,.05],kind!=='house');
  for(const sx of [-1,1]){
    part(details,'box',palette.wood,[sx*.63,.78,front+.035],[.34,.34,.09]);
    part(details,'box','#e8c77d',[sx*.63,.78,front+.09],[.22,.22,.035],true);
  }
  if(kind==='storage'){
    for(let i=0;i<3;i++){const log=part(details,'cylinder',i%2?palette.woodLight:palette.wood,[.34,.21+i*.12,-.3],[.13,.82,.13]);log.rotation.z=Math.PI/2;}
    part(details,'box',palette.iron,[0,.43,front+.12],[.035,.16,.04]);
  }else if(kind==='workshop'){
    const wheel=part(details,'cylinder','#77553a',[.69,.58,-.48],[.34,.12,.34]);wheel.rotation.x=Math.PI/2;
    part(details,'box',palette.wood,[.48,.32,-.48],[.68,.12,.12]);
    part(details,'box',palette.iron,[.48,.57,-.48],[.08,.46,.08],true);
  }
  root.userData.setProgress(progress);return root;
}
function octagonalTower(parent,x,z,level=1,progress=1){
  const root=group(parent,[x,0,z]),base=phase(root,.12),shaft=phase(root,.34),walk=phase(root,.66),teeth=phase(root,.86);root.name='Octagonal watchtower';
  root.userData.setProgress=p=>{for(const g of [base,shaft,walk,teeth])g.visible=p>=g.userData.revealAt;root.userData.progress=p;};
  const sides=8,rot=Math.PI/8;
  customMesh(base,new T.CylinderGeometry(.66,.78,.25,sides),palette.mortar,0,.125,0);
  customMesh(shaft,new T.CylinderGeometry(.53,.67,1.48,sides),palette.stone,0,.98,0);
  customMesh(shaft,new T.CylinderGeometry(.57,.53,.16,sides),palette.stoneLight,0,1.78,0);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+rot,r=.56;
    part(walk,'box',palette.woodLight,[Math.sin(a)*r,1.9,Math.cos(a)*r],[.18,.12,.18]).rotation.y=a;
    part(teeth,'box',palette.stoneLight,[Math.sin(a)*.56,2.12,Math.cos(a)*.56],[.2,.35,.22]).rotation.y=a;
  }
  const slit=part(shaft,'box','#263a3a',[0,1.02,.535],[.12,.34,.025]);
  if(level>1)part(teeth,'crystal','#83ded1',[0,2.43,0],[.15,.24,.15],true);
  root.userData.setProgress(progress);return root;
}
function makeWallRun(parent,length,x,z,rotation,progress=1){
  const root=group(parent,[x,0,z]);root.rotation.y=rotation;root.name='Crenellated stone wall';
  const base=phase(root,.12),body=phase(root,.32),trim=phase(root,.57),teeth=phase(root,.76);
  root.userData.setProgress=p=>{for(const g of [base,body,trim,teeth])g.visible=p>=g.userData.revealAt;root.userData.progress=p;};
  part(base,'box',palette.mortar,[0,.12,0],[length+.14,.24,.68]);
  const shape=new T.Shape();shape.moveTo(-length/2,0);shape.lineTo(length/2,0);shape.lineTo(length/2,1.32);shape.lineTo(-length/2,1.32);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.48,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:1});geo.translate(0,0,-.24);customMesh(body,geo,palette.stone,0,.2,0);
  for(const yy of [.58,1.05])part(trim,'box',palette.mortar,[0,yy,0],[length,.035,.51]);
  const count=Math.max(2,Math.floor(length/.62));
  for(let i=0;i<count;i++){
    const xx=-length/2+(i+.5)*length/count;
    if(i%3===0){part(trim,'box',palette.stoneLight,[xx,.84,.255],[.035,.38,.035]);part(trim,'box',palette.stoneLight,[xx,.84,-.255],[.035,.38,.035]);}
    if(i%4===1){const buttress=part(trim,'box',palette.stoneLight,[xx,.54,.34],[.27,.68,.28]);buttress.rotation.z=.08;}
  }
  part(teeth,'box',palette.stoneLight,[0,1.62,0],[length+.15,.16,.63]);
  for(let i=0;i<count;i+=2){const xx=-length/2+(i+.5)*length/count;part(teeth,'box',palette.stoneLight,[xx,1.85,0],[Math.min(.38,length/count*.7),.34,.52]);}
  root.userData.setProgress(progress);return root;
}
function archGate(parent,x,z,rotation=0){
  const root=group(parent,[x,0,z]);root.rotation.y=rotation;root.name='Open arched gate';
  const shape=new T.Shape(),w=.58,r=.43,spring=1.1,h=1.95;
  shape.moveTo(-w,0);shape.lineTo(-r,0);shape.lineTo(-r,spring);shape.absarc(0,spring,r,Math.PI,0,true);shape.lineTo(r,0);shape.lineTo(w,0);shape.lineTo(w,h);shape.lineTo(-w,h);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:.42,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:1,curveSegments:8});g.translate(0,0,-.21);customMesh(root,g,palette.stoneLight,0,0,0);
  for(const side of [-1,1]){
    part(root,'box',palette.wood,[side*.21,.58,.23],[.24,1.05,.08]);
    for(const y of [.28,.72,1.1])part(root,'box',palette.iron,[side*.21,y,.28],[.26,.045,.04],true);
    part(root,'sphere',palette.iron,[side*.2,.58,.31],[.055,.055,.045],true);
  }
  part(root,'box',palette.stoneLight,[0,1.97,0],[1.38,.17,.62]);return root;
}
export function createFortress(index,fort,label,village=false){
  const root=group();root.name='Procedural medieval fortress';root.position.x=index*FORTRESS_BOUNDS.spacing/UNIT;root.userData.assetId='survival-fortress-v2';root.userData.category='fortification';root.userData.units='meters';
  const halfWidth=FORTRESS_BOUNDS.halfWidth/UNIT,halfDepth=FORTRESS_BOUNDS.halfDepth/UNIT;
  const palisade=group(root);root.userData.palisade=palisade;
  if(!village){
  const paving=group(root);
  part(paving,'box','#4b5559',[0,-.12,0],[12.15,.12,6.65]);
  part(paving,'box','#3b4649',[0,-.045,0],[8.6,.045,4.7]);
  const flags=['#545f61','#5b6262','#555d60','#626865'];
  for(let row=0;row<4;row++)for(let col=0;col<6;col++){
    const x=(col-2.5)*1.38+(row%2?.095:-.095),z=(row-1.5)*1.10;
    part(paving,'box',flags[(row*3+col*7)%flags.length],[x,-.010,z],[1.32,.02,1.04]);
  }
  for(const z of [-2.31,2.31])part(paving,'box','#6b7069',[0,-.016,z],[8.53,.028,.055]);
  for(const x of [-4.28,4.28])part(paving,'box','#636d67',[x,-.016,0],[.055,.028,4.6]);
  compileModel(paving);
  // Permanent timber palisade and open gateway keep the starting fort legible.
  for(const z of [-halfDepth,halfDepth])for(let x=-halfWidth+.12;x<=halfWidth-.12;x+=.38){
    part(palisade,'cylinder',palette.wood,[x,.48,z],[.07,.96,.07]);
    part(palisade,'cone',palette.woodLight,[x,1.01,z],[.08,.18,.08]);
  }
  for(const x of [-halfWidth,halfWidth])for(let z=-halfDepth+.14;z<=halfDepth-.14;z+=.38){
    if(x>0&&Math.abs(z)<.78)continue;
    part(palisade,'cylinder',palette.wood,[x,.48,z],[.07,.96,.07]);
  }
  const wallLevel=fort.buildings.wall||0,wallProject=fort.project?.type==='wall'?
    Math.min(1,fort.project.progress/fort.project.required):null;
  if(wallLevel||wallProject!==null){
    const p=wallLevel?1:wallProject??1;
    palisade.visible=p<.2&&!wallLevel;
    // Four solid modular runs; the east side is split around a real walk-through gate.
    root.userData.constructionAssets=[];
    root.userData.constructionAssets.push(makeWallRun(root,halfWidth*2,0,-halfDepth,0,p),makeWallRun(root,halfWidth*2,0,halfDepth,0,p));
    root.userData.constructionAssets.push(makeWallRun(root,halfDepth*2,-halfWidth,0,Math.PI/2,p));
    root.userData.constructionAssets.push(makeWallRun(root,halfDepth-.88,halfWidth,-(halfDepth+.88)/2,Math.PI/2,p));
    root.userData.constructionAssets.push(makeWallRun(root,halfDepth-.88,halfWidth,(halfDepth+.88)/2,Math.PI/2,p));
  }
  archGate(root,halfWidth,0,Math.PI/2);
  }
  root.userData.constructionAssets??=[];
  const sites=village?VILLAGE_SITES:SITE_POSITIONS;
  for(const [key,pos] of Object.entries(sites)){
    const x=pos.x/UNIT,z=pos.y/UNIT,alt=village?villageElevation(x,z):0,level=fort.buildings[key]||0,project=fort.project?.type===key;
    const progress=level?1:project?Math.min(1,fort.project.progress/fort.project.required):0;
    if(key==='house'){
      if(level||project){const asset=cottage(root,x,z,'house',progress);asset.position.y+=alt;if(project)root.userData.constructionAssets.push(asset);}
    }else if(key==='tower'){
      if(!village&&(level||project)){for(const [tx,tz] of [[-halfWidth,-halfDepth],[halfWidth,-halfDepth],[-halfWidth,halfDepth],[halfWidth,halfDepth]]){const asset=octagonalTower(root,tx,tz,level||1,progress);if(project)root.userData.constructionAssets.push(asset);}}
    }else if(key==='lumber'){
      if(level||project){const asset=cottage(root,x,z,'storage',progress);asset.position.y+=alt;if(project)root.userData.constructionAssets.push(asset);}
    }else if(key==='quarry'){
      if(level||project){const asset=cottage(root,x,z,'workshop',progress);asset.position.y+=alt;if(project)root.userData.constructionAssets.push(asset);}
    }else if(key==='wall'){
      // Stone perimeter geometry is created above, with its opening aligned to the eastern path.
    }
    if(!level&&!village){
      const ring=part(root,'ring',palette.blueprint,[x,.08,z],[.56,.56,.56],true);ring.rotation.x=-Math.PI/2;
      for(const sx of [-1,1])for(const sz of [-1,1])part(root,'box',palette.blueprint,[x+sx*.49,.16,z+sz*.37],[.055,.34,.055]);
    }
  }
  const materialPiles=[];
  if(fort.project){
    const pos=sites[fort.project.type],pile=group(root,[pos.x/UNIT+.82,.04+(village?villageElevation(pos.x/UNIT+.82,pos.y/UNIT+.18):0),pos.y/UNIT+.18]);
    const woodFraction=Number.isFinite(fort.project.woodRequired)?fort.project.woodDelivered/fort.project.woodRequired:fort.project.progress/fort.project.required;
    const stoneFraction=Number.isFinite(fort.project.stoneRequired)?fort.project.stoneDelivered/fort.project.stoneRequired:fort.project.progress/fort.project.required;
    for(let i=0;i<6;i++){
      const log=group(pile,[0,0,Math.floor(i/2)*.2]);part(log,'cylinder',i%2?palette.woodLight:palette.wood,[0,.08,0],[.12,.72,.12]).rotation.z=Math.PI/2;
      const threshold=(i+1)/6;log.visible=woodFraction>=threshold;materialPiles.push({mesh:log,kind:'wood',threshold});
      const block=group(pile,[.38,.02,Math.floor(i/2)*.22]);part(block,'sphere',i%2?palette.stoneLight:palette.stone,[0,.11,0],[.23,.23,.23]);
      block.visible=stoneFraction>=threshold;materialPiles.push({mesh:block,kind:'stone',threshold});
    }
  }
  root.userData.materialPiles=materialPiles;
  const workers=[];
  for(const [role,def] of Object.entries(WORKERS))if(fort.workers.some(w=>w.role===role)){
    const actor=humanoid(role==='guard'?'guardian':'ranger');actor.scale.setScalar(.5);actor.userData.workerRole=role;actor.userData.home=[def.x/UNIT,WORKER_Y/UNIT];
    part(actor,'box',role==='miner'?'#818f92':'#9b7046',[.24,1.32,-.22],[.26,.3,.22]);
    actor.position.set(def.x/UNIT,.1,WORKER_Y/UNIT);root.add(actor);workers.push(actor);
  }
  const projectBar=group(root);projectBar.visible=false;projectBar.userData.dynamic=true;
  part(projectBar,'box','#233d3c',[0,0,0],[1.8,.15,.04]);
  const fill=part(projectBar,'box','#f5cc78',[0,0,.04],[1.7,.1,.04],true);
  root.userData.project={root:projectBar,fill};root.userData.workers=workers;
  return compileModel(root);
}
export function createVillagePerimeter(game){
  const root=group();root.name='Santuário · muralha e portões';
  const f=villageFootprint(game),r=f.right/UNIT,n=f.top/UNIT;
  root.add(createVillageCurtain(game));
  const owned=game.farm?.upgrades?.some(u=>u.id==='tower'&&u.owned);
  // The new east gatehouse replaces the old freestanding watchtower.
  if(f.top<VILLAGE_BASE.top){
    const watch=octagonalTower(root,8.65,n+1.3,owned?2:1);
    watch.position.y=villageElevation(8.65,n+1.3);
    customMesh(watch,new T.CylinderGeometry(.05,.85,.68,8), '#605569',0,2.65,0);
  }
  return compileModel(root);
}
export function createGate(label,next,layBy=false){
  const root=group();root.name='Passagem de Éter';
  const masonry=group(root);masonry.name='Moldura de pedra lavrada';
  part(masonry,'cylinder','#35454c',[0,.09,0],[1.2,.19,.93]);
  part(masonry,'cylinder','#546368',[0,.2,0],[1.05,.12,.77]);
  for(const side of [-1,1]){
    part(masonry,'box','#495960',[side*.83,.65,0],[.26,.89,.42]);
    part(masonry,'box','#75827f',[side*.84,.26,.02],[.4,.21,.59]);
    part(masonry,'box','#637475',[side*.82,1.09,0],[.33,.14,.49]);
  }
  for(let i=0;i<7;i++){
    const angle=Math.PI*(i+.5)/7;
    const stone=part(masonry,'box',i===3?'#80948d':i%2?'#617476':'#516268',
      [Math.cos(angle)*.84,1.1+Math.sin(angle)*1.09,0],[.37,.23,.38]);
    stone.rotation.z=angle+Math.PI/2;
  }
  for(const side of [-1,1]){
    const inset=part(masonry,'crystal','#d7b374',[side*.83,.84,.24],[.082,.15,.045],true);
    inset.castShadow=false;
  }
  if(layBy){
    for(const [i,z] of [1.08,1.60,2.13,2.65,3.18].entries()){
      const stone=part(masonry,'cylinder',i%2?'#aaa28b':'#908d7c',
        [i%2?.08:-.06,.026,z],[.84-i*.045,.065,.30]);
      stone.rotation.y=i*.19;
    }
  }
  compileModel(masonry);

  const ring=group(root,[0,1.13,.13]);ring.name='Contorno rúnico';
  for(const [color,z,w,h] of [['#315965',0,.69,1.01],['#78daca',.045,.64,.93]]){
    const edge=part(ring,'ring',color,[0,0,z],[w,h,.65],true);
    edge.castShadow=false;edge.receiveShadow=false;
  }

  const portal=group(root,[0,1.13,.135]);portal.name='Véu de Éter';portal.scale.x=.61;
  const veilGeometry=new T.CircleGeometry(.935,32);
  const vertexColors=[];
  for(let i=0;i<veilGeometry.attributes.position.count;i++){
    const color=new T.Color(i===0?'#62bcae':'#17303f');
    vertexColors.push(color.r,color.g,color.b);
  }
  veilGeometry.setAttribute('color',new T.Float32BufferAttribute(vertexColors,3));
  const veil=new T.Mesh(veilGeometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  veil.userData.ownMaterial=true;veil.userData.ownGeometry=true;portal.add(veil);
  for(const [color,radius,angle] of [['#92e0c6',.62,-.62],['#4f9b9d',.44,2.25]]){
    const arcGeometry=new T.TorusGeometry(radius,.014,4,24,Math.PI*.88);
    const arc=new T.Mesh(arcGeometry,material(color,true));arc.userData.ownGeometry=true;
    arc.position.z=.008;arc.rotation.z=angle;portal.add(arc);
  }
  const core=part(portal,'crystal','#b2f6d7',[0,-.01,.07],[.13,.2,.08],true);
  core.castShadow=false;
  const title=label('Passagem · '+next.name,3.6,.27);title.position.set(0,2.95,0);root.add(title);
  const cost=label(`${next.cost} ouro · ${next.wood} madeira · ${next.stone} pedra`,3.8,.2);cost.position.set(0,2.36,0);root.add(cost);
  root.userData.ring=ring;root.userData.portal=portal;return root;
}
export function disposeEnvironment(root){root.traverse(o=>{if(o.userData.ownGeometry)o.geometry.dispose();});}
