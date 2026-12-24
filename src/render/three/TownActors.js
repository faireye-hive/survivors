import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TOWN_ANCHORS,TOWN_DUTY_YAW} from '../../world/TownLife.js';
import {createWorkRig} from './TownWorkRig.js';
import {occupationPose,walkPhase} from './TownChoreography.js';
import {npcGait} from './NpcPose.js';
import {loadNpcArt,loadedNpcArt,npcAppearanceId,npcScale} from './NpcArt.js';
import {riverWaterLevel} from '../../world/ValleyRiver.js';
import {surfaceElevation} from '../../world/Volcano.js';

const LIMIT=16, DETAIL_RADIUS=24, VISIBLE_RADIUS=39;
const styles=Object.freeze({
  guard: ['#676b78','#c0a47f','#3c3c46','mantle'],
  farmer: ['#6c834d','#b3a160','#5c493b','straw'],
  water: ['#3b727b','#70a9ac','#393b3a','bucket'],
  hunter: ['#7c6445','#a78b65','#4e3a30','hood'],
  forager: ['#618172','#c2a667','#464436','basket'],
  woodworker: ['#76563d','#9f9b6d','#4e382b','bundle'],
  miner: ['#5e6470','#c69a61','#49414a','helmet'],
  tailor: ['#855b76','#d2a680','#503b40','sash'],
  smith: ['#665050','#a87d5b','#332b2d','apron'],
  fletcher: ['#726b43','#ebbc83','#453b2d','quiver'],
  teacher: ['#576587','#e0c696','#585268','book'],
  healer: ['#899589','#cae0c1','#52685e','satchel'],
  cook: ['#985e43','#f0c998','#553b35','cap'],
  merchant: ['#976849','#d6b877','#5a4438','purse'],
  villager: ['#75795f','#b5a37a','#4d4436','sash'],
});
const alias=Object.freeze({
  grower:'farmer',farm:'farmer',farmer:'farmer',waterCarrier:'water',waterkeeper:'water',watercarrier:'water',water_carrier:'water',gatherer:'water',wellkeeper:'water',
  blacksmith:'smith',armorer:'smith',weaponsmith:'smith',hunter:'hunter',bowyer:'fletcher',archer:'fletcher',
  herbalist:'healer',medic:'healer',innkeeper:'cook',baker:'cook',market:'merchant',trader:'merchant',
});
const baseStyle=role=>Object.hasOwn(styles,role)?role:Object.hasOwn(alias,role)?alias[role]:'villager';
function styleFor(role){
  if(typeof role!=='string')return 'villager';
  for(const prefix of ['orc-','goblin-'])if(role.startsWith(prefix))return prefix+baseStyle(role.slice(prefix.length));
  return baseStyle(role);
}
const SKIN=['#b87f58','#d4a179','#be936f','#95654a','#d7ab88'];
function hash(value){
  let n=2166136261;
  for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619);
  return n>>>0;
}
function sources(){
  return {
    box:new T.BoxGeometry(),
    ball:new T.IcosahedronGeometry(1,0),
    round:new T.CylinderGeometry(1,1,1,7),
    taper:new T.CylinderGeometry(.78,1,1,7),
  };
}
function bake(source,build){
  const list=[],m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3();
  const q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();
  const part=(kind,color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
    const geo=source[kind].index?source[kind].toNonIndexed():source[kind].clone();
    const count=geo.attributes.position.count,colors=new Float32Array(count*3);
    c.set(color);
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.applyMatrix4(m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d)));
    list.push(geo);
  };
  build(part);
  const merged=mergeGeometries(list,false);
  list.forEach(g=>g.dispose());
  merged.computeBoundingSphere();
  return merged;
}
function upper(source,key,articulated=false){
  const orc=key.startsWith('orc-'),goblin=key.startsWith('goblin-');
  const role=orc?key.slice(4):goblin?key.slice(7):key;
  const [cloth,accent,dark,prop]=styles[role];
  const skin=orc?'#82935d':goblin?'#9b994a':SKIN[Object.keys(styles).indexOf(role)%SKIN.length];
  return bake(source,b=>{
    b('taper',cloth,0,1.12,0,.29,.60,.19,0,Math.PI/7);
    b('box',cloth,0,.782,0,.47,.24,.323);
    b('round',skin,0,1.445,.009,.08,.165,.09);
    b('box',dark,0,.93,0,.49,.074,.35);
    b('box',accent,0,.93,.193,.12,.076,.027);
    b('box',accent,0,1.36,.18,.28,.098,.033);
    b('ball',skin,0,1.61,0,.165,.208,.156);
    b('ball',dark,0,1.708,-.027,.181,.148,.155);
    b('box',skin,0,1.585,.145,.059,.070,.059);
    for(const side of [-1,1]){
      b('box','#44352d',side*.064,1.634,.138,.034,.026,.018);
      b('ball',cloth,side*.284,1.27,0,orc?.151:.113,.155,orc?.158:.12);
      if(!articulated){
        b('box',cloth,side*.305,1.13,.021,.15,.29,.158,side*.13,0,side*.10);
        b('ball',skin,side*.326,.944,.077,.083,.093,.084);
      }
    }
    if(orc||goblin){
      b('ball',skin,0,1.544,.048,orc?.168:.140,.107,.121);
      b('box','#473a2e',0,1.539,.153,.098,.018,.02);
      for(const side of [-1,1]){
        b('taper','#e6d5aa',side*.087,1.556,.150,.022,orc?.076:.051,.022,-.18,0,side*.13);
        b('ball',skin,side*.151,1.648,-.017,goblin?.135:.087,.060,.04,0,0,side*.32);
      }
    }
    if(prop==='mantle'){
      b('box',dark,0,1.2,-.14,.51,.53,.13);
      b('box',accent,0,1.332,.195,.36,.055,.031);
      b('taper','#685844',.344,.914,.16,.120,.37,.062,-.13,0,.16);
    }else if(prop==='straw'){
      b('round',accent,0,1.765,.011,.284,.052,.251);
      b('taper','#ae965e',0,1.835,0,.16,.136,.139);
      b('round',dark,0,1.798,0,.166,.033,.148);
    }else if(prop==='bucket'&&!articulated){
      b('taper',dark,.346,.725,.114,.129,.230,.13);
      b('round','#72aab0',.346,.843,.114,.112,.018,.111);
      b('box','#685957',.346,.91,.114,.173,.031,.027);
    }else if(prop==='hood'){
      b('ball',cloth,0,1.72,-.064,.193,.19,.177);
      b('ball',dark,0,1.39,-.086,.27,.15,.14);
    }else if(prop==='basket'&&!articulated){
      b('taper',accent,.35,.77,.155,.154,.185,.141);
      b('round','#85634a',.35,.862,.155,.163,.052,.152);
      b('ball','#78974b',.357,.898,.159,.12,.072,.108);
    }else if(prop==='bundle'){
      b('box',accent,0,1.07,.17,.26,.48,.045);
      if(!articulated)for(const i of [-1,1])b('round','#9c7250',.294,.86+i*.12,.16,.079,.48,.079,Math.PI/2);
    }else if(prop==='helmet'){
      b('round',dark,0,1.751,.008,.196,.054,.176);
      b('ball',cloth,0,1.791,-.004,.168,.121,.147);
      b('box',accent,0,1.758,.177,.080,.068,.054);
    }else if(prop==='apron'){
      b('box',dark,0,1.077,.175,.276,.54,.038);
      if(!articulated)b('box',accent,.304,.705,.063,.065,.38,.062);
      if(!articulated)b('box','#6d7373',.304,.57,.063,.24,.12,.112);
    }else if(prop==='quiver'){
      b('taper',dark,.181,1.154,-.22,.087,.63,.105,0,0,-.38);
      b('box',accent,-.015,1.199,.178,.056,.51,.03,0,0,-.46);
      for(const x of [.24,.30,.33])b('box','#bca37e',x,1.492,-.22,.024,.26,.023,0,0,-.36);
    }else if(prop==='book'&&!articulated){
      b('box','#483852',.314,1.017,.162,.105,.306,.25,-.16,0,.1);
      b('box','#d7c8a1',.33,1.029,.17,.097,.255,.218,-.16,0,.1);
    }else if(prop==='cap'){
      b('round','#dfc7a5',0,1.754,0,.164,.061,.155);
      b('ball','#ead8b3',.023,1.805,-.01,.179,.115,.16);
      b('box',accent,0,1.078,.179,.26,.49,.047);
    }else{
      b('box',accent,.005,1.222,.173,.061,.43,.059,0,0,-.6);
      b('box',dark,.268,.948,.21,.224,.205,.17,0,0,.10);
      b('box',accent,.284,.963,.299,.074,.047,.026);
    }
  });
}
function lower(source){
  return bake(source,b=>{
    b('box','#514f48',0,-.231,0,.169,.52,.184);
    b('box','#4a3831',0,-.528,.03,.187,.166,.229);
    b('box','#644938',0,-.606,.074,.187,.072,.276);
  });
}
const sleeper=(person)=>person.activity==='dormindo'||person.action==='sleep'||person.state==='sleep';
const coordinate=(p)=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
export function createTownActors(scene,{ground:groundAt=surfaceElevation,forge=TOWN_ANCHORS.forge,grove:grovePoint=TOWN_ANCHORS.copse,quarry:quarryPoint=TOWN_ANCHORS.quarry,farmPlot=null,gatherPlot=null,waterLevel=riverWaterLevel,waterReach=null,artProvider=loadedNpcArt}={}){
  const root=new T.Group();root.name='Santuário · moradores';scene?.add(root);
  const source=sources();
  const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.94});
  const body=new Map(),npcLegs=new Map(),sharedGeometry=new WeakSet();
  if(artProvider===loadedNpcArt&&typeof window!=='undefined')void loadNpcArt();
  function batch(geo,n,name,material=mat,shared=false){
    const mesh=new T.InstancedMesh(geo,material,n);mesh.name=name;mesh.count=0;
    if(shared)sharedGeometry.add(mesh);
    // Positions change independently; CPU neighbourhood culling below already
    // makes this bounded and avoids recomputing one large sphere each frame.
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);return mesh;
  }
  const legs=batch(lower(source),LIMIT*2,'Moradores · passos');
  const transform=new T.Object3D(),local=new T.Object3D(),world=new T.Matrix4(),decoded=new T.Matrix4();
  const cache=new Map(),selected=[];let disposed=false;
  const rig=createWorkRig(batch),stance=new T.Object3D(),base=new T.Matrix4(),fixture=new T.Object3D();
  // TownLife uses the forge contact on the north façade; the workpiece is
  // 55 cm ahead of Hugo. This matrix stays fixed as he walks to market.
  const grove=new T.Object3D(),quarry=new T.Object3D(),mine=new T.Object3D(),field=new T.Object3D(),herbs=new T.Object3D();
  for(const [obj,anchor,position] of [[fixture,'forge',forge],[grove,'copse',grovePoint],[mine,'quarry',quarryPoint],[field,'fields',farmPlot],[herbs,'forest',gatherPlot]]){
    if(!position)continue;const [x,z]=position;obj.position.set(x,groundAt(x,z),z);
    obj.rotation.y=TOWN_DUTY_YAW[anchor];obj.updateMatrix();
  }
  function artBatch(batches,key,part,n){
    let mesh=batches.get(key);
    if(!mesh){
      mesh=batch(part.geometry,n,'Moradores · '+key,part.material,true);batches.set(key,mesh);
    }
    return mesh;
  }
  function stamp(mesh,matrix,part){
    mesh.setMatrixAt(mesh.count++,part?decoded.multiplyMatrices(matrix,part.decode):matrix);
  }
  function update(people,time,player,reducedMotion=false){
    if(disposed)return 0;
    for(const mesh of body.values())mesh.count=0;
    legs.count=0;for(const mesh of npcLegs.values())mesh.count=0;rig.begin();
    if(!coordinate(player)||!people?.length)return 0;
    selected.length=0;
    for(const person of people){
      if(!coordinate(person)||person.visible===false||sleeper(person))continue;
      const d2=(player.x-person.x)**2+(player.z-person.z)**2;
      if(d2<.55**2||d2>VISIBLE_RADIUS**2)continue;
      selected.push({d2,person});
    }
    selected.sort((a,b)=>a.d2-b.d2);
    if(people.some(p=>p?.id==='hugo'&&typeof p.duty==='string')&&Math.hypot(player.x-fixture.position.x,player.z-fixture.position.z)<VISIBLE_RADIUS)
      rig.station(fixture.matrix);
    if(people.some(p=>p?.id==='elsa'&&typeof p.duty==='string')&&Math.hypot(player.x-grove.position.x,player.z-grove.position.z)<VISIBLE_RADIUS)
      rig.woodlot(grove.matrix);
    if(people.some(p=>p?.id==='felix'&&typeof p.duty==='string')&&Math.hypot(player.x-mine.position.x,player.z-mine.position.z)<VISIBLE_RADIUS)rig.mineRock(mine.matrix);
    if(farmPlot&&people.some(p=>p?.id==='ana')&&Math.hypot(player.x-field.position.x,player.z-field.position.z)<VISIBLE_RADIUS)rig.communityPlot(field.matrix);
    if(gatherPlot&&people.some(p=>p?.id==='davi')&&Math.hypot(player.x-herbs.position.x,player.z-herbs.position.z)<VISIBLE_RADIUS)rig.herbSpot(herbs.matrix);
    const npcArt=artProvider();let rendered=0;
    for(const {person:p,d2} of selected.slice(0,LIMIT)){
      const key=styleFor(p.role);
      const articulated=typeof p.duty==='string'&&!p.faction&&!key.startsWith('orc-')&&!key.startsWith('goblin-');
      const npcId=!p.faction&&!key.startsWith('orc-')&&!key.startsWith('goblin-')?npcAppearanceId(p.id):null;
      const appearance=npcId&&npcArt?.get(npcId);
      const detailed=d2<DETAIL_RADIUS**2;
      const farLod=Boolean(appearance?.far&&!detailed);
      // If an authored LOD isn't supplied, keep the same person's appearance
      // across the bounded 39m neighbourhood rather than changing identity.
      const model=appearance&&(farLod?appearance.far:appearance.near);
      const modelKey=model?'blender:'+npcId+':'+(articulated?'upper':'full')+(farLod?'_far':''):articulated?'ofício:'+key:key;
      const anatomy=model&&appearance.rig;
      const torsoPart=model&&(articulated?model.upper:model.full);
      const legPart=model&&model.leg;
      let upperMesh,legMesh=legs;
      if(model){
        upperMesh=artBatch(body,modelKey,torsoPart,LIMIT);
        legMesh=artBatch(npcLegs,'blender:'+npcId+':leg'+(farLod?'_far':''),legPart,LIMIT*2);
      }else{
        upperMesh=body.get(modelKey);
        if(!upperMesh){
          upperMesh=batch(upper(source,key,articulated),LIMIT,'Moradores · '+modelKey);
          body.set(modelKey,upperMesh);
        }
      }
      let ground=cache.get(p.id);
      if(ground?.x!==p.x||ground?.z!==p.z){
        ground={x:p.x,z:p.z,y:groundAt(p.x,p.z)};
        if(cache.size>=LIMIT*4)cache.clear();
        cache.set(p.id,ground);
      }
      const id=hash(p.id),now=Number.isFinite(time)?time:0;
      const animated=p.moving&&!reducedMotion&&detailed,phase=walkPhase(now,id);
      const size=anatomy?1:(npcId?npcScale(npcId):null)??((p.id==='hugo'||p.id==='elsa')?1:.92+(id%9)*.019);
      const pose=articulated?occupationPose(p,now,id,reducedMotion||!detailed):null;
      const crouch=pose?.crouch??0,hipY=anatomy?.hipY??.644;
      const sole=model&&appearance.sole?appearance.sole:{y:-.642,zMin:-.064,zMax:.212};
      const nonHuman=key.startsWith('orc-')||key.startsWith('goblin-');
      const {stride,bob}=nonHuman?{stride:animated?Math.sin(phase)*.47:0,bob:animated?Math.abs(Math.sin(phase))*.024:0}:npcGait({hipY},sole,phase,animated,{amplitude:anatomy ? .36 : .42,crouch});
      transform.position.set(p.x,ground.y+size*bob,p.z);
      const direction=Number.isFinite(p.yaw)?p.yaw:0;
      transform.rotation.y=articulated?(Number.isFinite(p.dutyYaw)?p.dutyYaw:direction):Math.PI-direction;
      if(key.startsWith('orc-'))transform.scale.set(size*1.18,size*1.12,size*1.16);
      else transform.scale.setScalar(key.startsWith('goblin-')?size*.82:size);
      transform.updateMatrix();
      if(pose){
        if(pose.action==='drawWater'){
          pose.waterLevel=(waterLevel(p.z)-transform.position.y)/size;
          const reach=waterReach?.(p);
          if(Number.isFinite(reach)&&reach>1.2){
            pose.waterReach=reach/size;
            pose.left=[pose.right[0]-.08,pose.right[1]+.06,pose.right[2]-.15];
          }
        }
        if(p.preyVisible&&p.duty==='hunt'&&coordinate(p.preyPoint)&&detailed){
          const q=p.preyPoint;quarry.position.set(q.x,groundAt(q.x,q.z),q.z);
          quarry.rotation.y=-1.15;quarry.updateMatrix();rig.quarryHare(quarry.matrix,reducedMotion?0:now);
        }
        const pivot=anatomy?.torsoPivot??.78;
        stance.position.set(0,pivot*(1-Math.cos(pose.lean))-crouch,-pivot*Math.sin(pose.lean));
        stance.rotation.x=pose.lean;stance.updateMatrix();base.multiplyMatrices(transform.matrix,stance.matrix);
        stamp(upperMesh,base,torsoPart);
        rig.actor(transform.matrix,pose,model?appearance.cloth:styles[key][0],model?appearance.skin:SKIN[Object.keys(styles).indexOf(key)%SKIN.length],detailed,Boolean(model&&detailed),anatomy?appearance:null,npcId);
      }else stamp(upperMesh,transform.matrix,torsoPart);
      for(const side of [-1,1]){
        local.position.set(side*(anatomy?.hipX??.108),hipY-crouch*.45,0);
        local.rotation.x=stride*side-crouch*2;local.updateMatrix();
        world.multiplyMatrices(transform.matrix,local.matrix);
        stamp(legMesh,world,legPart);
      }
      rendered++;
    }
    for(const mesh of body.values())if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
    for(const mesh of npcLegs.values())if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
    if(legs.count)legs.instanceMatrix.needsUpdate=true;
    rig.finish();selected.length=0;
    return rendered;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    for(const mesh of root.children){if(!sharedGeometry.has(mesh))mesh.geometry.dispose();mesh.dispose();}
    root.clear();
    for(const geo of Object.values(source))geo.dispose();
    body.clear();npcLegs.clear();cache.clear();rig.dispose();mat.dispose();
  }
  return {root,update,dispose};
}
