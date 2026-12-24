// Local, instanced theatrical props only. They never award a good, hit an enemy,
// create a town order or change navigation. All three shape pools are bounded.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bucketLanding,strikeTip,groundToolTip} from './TownChoreography.js';
import {solveNpcArm} from './NpcPose.js';
const INK={iron:'#535863',steel:'#9bafb0',wood:'#8d6848',ash:'#c6a57a',woodEnd:'#c69a68',
  brass:'#be965a',soil:'#746352',straw:'#b6a36a',leaf:'#628253',water:'#6da5ad',white:'#d3c8ad',deep:'#514034'};
const POOL=480,up=new T.Vector3(0,1,0),HALF=Math.PI/2;
const scratch=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const off=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
const legacyRig=Object.freeze({torsoPivot:.78,shoulderX:.255,shoulderY:1.32,shoulderZ:0,upperLength:.277,
  forearmLength:.239,handScale:[.111,.137,.095],restX:.31,restY:.90});
export function createWorkRig(batch){
  // Lazy: the old orc village without these town duties needs zero new assets.
  let meshes,limbMeshes,limbMaterial;const cur=new T.Object3D(),world=new T.Matrix4(),decoded=new T.Matrix4(),d=new T.Vector3(),rollX=new T.Vector3(),rollZ=new T.Vector3(),roll=new T.Matrix4(),swatches=new Map(),authoredMeshes=new Map();
  let rootMatrix=null;
  const white=geo=>{
    const a=new Float32Array(geo.getAttribute('position').count*3);a.fill(1);
    geo.setAttribute('color',new T.BufferAttribute(a,3));return geo;
  };
  const parts=()=>{
    if(!meshes)meshes={box:batch(white(new T.BoxGeometry()),POOL,'Ofícios · peças'),
      rod:batch(white(new T.CylinderGeometry(.5,.5,1,7)),POOL,'Ofícios · cabos'),
      ball:batch(white(new T.IcosahedronGeometry(.5,0)),POOL,'Ofícios · mãos')};
    return meshes;
  };
  // Complement the authored Blender shoulders with rounded tapered sleeves
  // and forearms. A small palm/finger silhouette replaces the old faceted
  // sphere for these actors, but the exact hand and tool targets stay intact.
  const rounded=profile=>white(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),10));
  function handShape(side){
    const pieces=[];
    const add=(x,y,z,a,b,c,rz=0)=>{
      const g=new T.SphereGeometry(.5,8,5);
      g.scale(a,b,c).rotateZ(rz).translate(x,y,z);pieces.push(g);
    };
    add(0,-.085,0,.76,.69,.70);
    for(let i=0;i<4;i++)add(side*(i-1.5)*.185,.22+(i===0||i===3?-.045:0),.13,.23,.44,.50);
    add(side*.34,-.005,-.06,.27,.39,.45,side*.36);
    const g=mergeGeometries(pieces);for(const p of pieces)p.dispose();return white(g);
  }
  const enhancedParts=()=>{
    if(!limbMeshes){
      limbMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.88});
      limbMeshes={
        sleeve:batch(rounded([[0,-.53],[.47,-.52],[.52,-.37],[.49,-.12],[.44,.24],[.43,.44],[.34,.53],[0,.54]]),POOL,'Ofícios · mangas',limbMaterial),
        forearm:batch(rounded([[0,-.51],[.48,-.50],[.58,-.29],[.54,.02],[.43,.37],[.39,.51],[0,.52]]),POOL,'Ofícios · antebraços',limbMaterial),
        handL:batch(handShape(-1),POOL,'Ofícios · mãos esquerdas',limbMaterial),
        handR:batch(handShape(1),POOL,'Ofícios · mãos direitas',limbMaterial)
      };
    }
    return limbMeshes;
  };
  function stamp(kind,color,authored=null,id=null){
    let m,part;
    if(authored){
      part=authored[kind==='handL'?'hand_l':kind==='handR'?'hand_r':kind];
      const key=id+':'+kind;
      m=authoredMeshes.get(key);
      if(!m){
        m=batch(part.geometry,32,'Ofícios · blender:'+key,part.material,true);authoredMeshes.set(key,m);
      }
    }else m=['sleeve','forearm','handL','handR'].includes(kind)?enhancedParts()[kind]:parts()[kind];
    if(m.count>=m.instanceMatrix.count)return;
    cur.updateMatrix();world.multiplyMatrices(rootMatrix,cur.matrix);
    if(part)m.setMatrixAt(m.count++,decoded.multiplyMatrices(world,part.decode));
    else{
      if(!swatches.has(color))swatches.set(color,new T.Color(color));
      m.setColorAt(m.count,swatches.get(color));m.setMatrixAt(m.count++,world);
    }
  }
  function item(kind,ink,center,size,rx=0,ry=0,rz=0){
    cur.position.fromArray(center);cur.scale.fromArray(size);cur.rotation.set(rx,ry,rz);stamp(kind,ink);
  }
  function beam(a,b,diameter,ink,kind='rod',breadth=diameter,authored=null,id=null){
    d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=d.length();if(len<.001)return;
    cur.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    cur.scale.set(diameter,len,breadth);cur.quaternion.setFromUnitVectors(up,d.multiplyScalar(1/len));stamp(kind,ink,authored,id);
  }
  const box=(...args)=>item('box',...args),ball=(...args)=>item('ball',...args);
  function gripRotation(o,side,hand,elbow){
    d.set(hand[0]-elbow[0],hand[1]-elbow[1],hand[2]-elbow[2]).normalize();
    const target=o.action==='forge'?(side>0?strikeTip(o):[-.02,.844,.55])
      :['mine','chop'].includes(o.action)?strikeTip(o)
      :['farm','harvest','sweep'].includes(o.action)?groundToolTip(o)
      :o.action==='sharpen'&&side>0?[-.25+.038*o.wave,.99,.49+.035*o.wave]:null;
    if(target){
      rollX.set(target[0]-hand[0],target[1]-hand[1],target[2]-hand[2]);rollX.addScaledVector(d,-rollX.dot(d));
      if(rollX.lengthSq()>1e-6){
        rollX.normalize();if(side<0)rollX.negate();rollZ.crossVectors(rollX,d).normalize();
        cur.quaternion.setFromRotationMatrix(roll.makeBasis(rollX,d,rollZ));return;
      }
    }
    cur.quaternion.setFromUnitVectors(up,d);
  }
  function referenceLimbs(o,cloth,skin,appearance,id,detail){
    const a=appearance.rig,authored=detail?appearance.limbs:null;
    for(const [side,name] of [[-1,'left'],[1,'right']]){
      const {shoulder,elbow,wrist,hand}=solveNpcArm(a,o,side,o[name]);
      // Prop grip follows the solved hand; the impact target stays fixed.
      o[name]=hand;
      beam(shoulder,elbow,a.sleeveWidth,cloth,'sleeve',a.sleeveWidth,authored,id);
      beam(elbow,wrist,a.forearmWidth,skin,'forearm',a.forearmWidth,authored,id);
      cur.position.fromArray(hand);cur.scale.fromArray(a.handScale);
      gripRotation(o,side,hand,elbow);
      stamp(side<0?'handL':'handR',skin,authored,id);
    }
  }
  function limbs(o,cloth,skin,enhanced){
    for(const [side,name] of [[-1,'left'],[1,'right']]){
      const {shoulder,elbow,wrist,hand}=solveNpcArm(legacyRig,o,side,o[name]);
      o[name]=hand;
      if(enhanced){
        beam(shoulder,elbow,.153,cloth,'sleeve');beam(elbow,wrist,.091,skin,'forearm');
        cur.position.fromArray(hand);cur.scale.fromArray(legacyRig.handScale);
        gripRotation(o,side,hand,elbow);stamp(side<0?'handL':'handR',skin);
      }else{beam(shoulder,elbow,.137,cloth);beam(elbow,wrist,.088,skin);ball(skin,hand,[.116,.13,.10]);}
    }
  }
  function throughGrip(hand,tip,diameter,color,extension=.18){
    const v=hand.map((x,i)=>x-tip[i]),len=Math.hypot(...v)||1;
    beam(hand.map((x,i)=>x+v[i]*extension/len),tip,diameter,color);
  }
  function ledger(center,accent){
    box('#55425a',center,[.28,.028,.22],-.12);
    for(const side of [-1,1]){
      box(INK.white,off(center,side*.068,.024),[.137,.022,.205],-.12,0,side*.14);
      for(const yy of [-.05,.025,.075])box(accent,off(center,side*.068,.041,yy),[.104,.002,.002],0,0,side*.14);
    }
    box(INK.deep,off(center,0,.036),[.012,.012,.217],-.12);
  }
  function bucket(hand,p,full){
    if(hand[1]-p[1]>.23)beam(hand,off(p,0,.17),.016,INK.ash);
    const grip=off(p,0,.17);
    for(const sign of [-1,1]){
      beam(grip,off(p,sign*.105,.06),.018,INK.iron);
      beam(off(p,sign*.105,.06),off(p,sign*.098,.015),.015,INK.iron);
    }
    item('rod',INK.wood,p,[.214,.19,.214]);item('rod',INK.iron,off(p,0,-.045),[.22,.027,.22]);
    item('rod',INK.brass,off(p,0,.089),[.223,.025,.223]);item('rod',full?INK.water:INK.deep,off(p,0,.105),[.182,.011,.182]);
  }
  function bow(o){
    const a=o.left,k=off(a,-.035,0,.035),top=off(k,-.013,.34,-.08),bottom=off(k,.013,-.34,-.08);
    const shoulder=off(k,0,.18,-.017),hip=off(k,0,-.18,-.017);
    for(const [j,k] of [[top,shoulder],[shoulder,a],[a,hip],[hip,bottom]])beam(j,k,.027,INK.wood);
    beam(top,o.right,.007,INK.white);beam(o.right,bottom,.007,INK.white);
    beam(o.right,off(a,0,0,.15),.012,INK.ash);
  }
  function stationaryTool(o){
    const l=o.left,r=o.right,low=o.strike,mid=scratch(l,r,.5),k=o.action;
    if(k==='forge'||k==='mine'||k==='chop'){
      const tip=strikeTip(o);
      if(k==='forge')beam(r,tip,.046,INK.wood);else throughGrip(r,tip,.042,INK.wood,.19);
      if(k==='forge'){
        box(INK.steel,tip,[.145,.105,.115],.22*(1-low));
        for(const y of [-.025,.025])beam(l,[-.02,.844+y,.55],.020,INK.iron);
      }else if(k==='mine'){
        beam(off(tip,-.14,-.04),tip,.046,INK.iron,'box');beam(tip,off(tip,.16,-.07),.042,INK.steel,'box');
      }else{box(INK.iron,tip,[.155,.14,.056],.10);box(INK.steel,off(tip,.078,-.015),[.043,.15,.034]);}
    }else if(k==='sharpen'){
      beam(r,[-.25+.038*o.wave,.99,.49+.035*o.wave],.034,INK.steel,'box',.072);beam(r,off(r,.073,.025,-.05),.047,INK.deep);
    }else if(k==='hunt')bow(o);
    else if(k==='drawWater'){
      const landing=bucketLanding(o);
      if(Number.isFinite(o.waterReach)){
        const tip=[landing[0],Math.max(r[1]+.08,landing[1]+.30),landing[2]];
        beam(l,r,.045,INK.wood);beam(r,tip,.039,INK.ash);bucket(tip,landing,o.u>.49);
      }else bucket(r,landing,o.u>.49);
    }
    else if(k==='carry'){
      if(o.carry==='water')bucket(r,off(r,0,-.20),true);
      else if(o.carry==='wood'){
        for(const [dy,dz] of [[.026,-.03],[.028,.079],[.104,.027]]){
          const a=[-.40,1.08+dy,.24+dz],b=[.398,1.12+dy,.26+dz];
          beam(a,b,.115,INK.wood);beam(off(b,-.01),off(b,.005),.104,INK.woodEnd);
        }
        for(const xx of [-.22,.24])box(INK.deep,[xx,1.15,.279],[.038,.19,.23]);
      }else box(INK.wood,off(mid,0,.025),[.37,.18,.23]);
    }else if(k==='sweep'||k==='farm'||k==='harvest'){
      const dst=groundToolTip(o);throughGrip(r,dst,.034,INK.wood,.28);
      if(k==='sweep'){
        for(const i of [-1,0,1])beam(off(dst,i*.04,.10),off(dst,i*.103,-.075,.045),.088,INK.straw);
        box(INK.deep,off(dst,0,.06),[.15,.032,.075]);
      }else if(k==='harvest')beam(dst,off(dst,-.19,.13,.07),.041,INK.steel,'box');
      else box(INK.iron,dst,[.19,.073,.11],-.23);
    }else if(k==='housekeep'){
      const dst=[.07+.17*o.cross,.076,.46+.11*o.wave];throughGrip(r,dst,.028,INK.wood,.12);box(INK.wood,dst,[.18,.045,.075]);box('#a7956c',off(dst,0,-.026,.015),[.23,.052,.115],0,.18*o.wave);
    }else if(k==='sell'||k==='market'){
      box(INK.ash,off(r,0,.058,.01),[.135,.095,.107]);box(INK.deep,off(r,0,.063,.012),[.032,.10,.11]);item('rod',INK.brass,off(l,0,.033,.012),[.048,.009,.048]);
    }else if(k==='gather'){
      item('rod',INK.straw,off(l,0,-.1),[.227,.14,.21]);ball(INK.leaf,off(l,0,-.015),[.17,.10,.15]);
      beam(r,off(r,.012,.085,.052),.014,INK.leaf);ball(INK.leaf,off(r,.015,.094,.051),[.054,.076,.039]);
    }else if(k==='sew'){
      box('#9b667a',off(l,.085,.015),[.30,.017,.19],-.18);beam(r,off(r,-.045,-.083,0),.011,INK.steel);
    }else if(k==='fletch'){
      beam(off(l,-.11),off(r,.16),.018,INK.ash);
      box(INK.steel,off(r,.015,.018),[.074,.044,.024],.25);ball(INK.white,off(l,-.07,.014),[.073,.038,.040]);
    }else if(k==='cook'){
      const pot=off(l,.19,-.12,.10);beam(l,off(l,.085,-.093,.087),.034,INK.iron);item('rod',INK.iron,pot,[.31,.13,.28]);item('rod','#b18654',off(pot,0,.072),[.25,.01,.245]);const spoon=off(pot,.065*o.wave,.07,.065*o.cross);throughGrip(r,spoon,.027,INK.ash,.055);ball(INK.ash,spoon,[.079,.026,.048]);
    }else if(k==='teach')ledger(off(l,.045,.016,.025),'#6c6571');
    else if(k==='scribe'){
      const page=off(l,.055,.025,.03);ledger(page,'#8d6854');
      const inkTip=off(page,.035+.062*o.wave,.046,.03*o.cross);
      throughGrip(r,inkTip,.012,INK.deep,.095);ball('#d2b892',off(r,.02,.06,-.035),[.045,.13,.022],-.55);
    }else if(k==='heal'){
      const bowl=off(l,.09,.025);item('rod','#9a8872',bowl,[.18,.088,.16]);
      ball(INK.leaf,off(bowl,0,.047),[.11,.018,.095]);
      const tip=off(bowl,.036*o.wave,.047+.026*o.cross,.036*o.cross);
      throughGrip(r,tip,.039,INK.wood,.035);
    }
    else if(k==='drink')item('rod',INK.wood,off(r,0,.045),[.09,.12,.09]);
    else if(k==='eat')ball(INK.ash,off(r,0,.037),[.13,.06,.077]);
  }
  function station(matrix){
    rootMatrix=matrix;
    // Perpetual station, fixed to the forge. It doesn't follow Hugo or appear
    // in his hands when he leaves to buy ore. Hero's table is off the street.
    item('rod',INK.wood,[.12,.28,.56],[.41,.56,.35]);box(INK.iron,[.12,.59,.56],[.38,.075,.25]);
    box('#414951',[.12,.70,.56],[.23,.18,.18]);box(INK.steel,[.12,.80,.56],[.47,.075,.24]);box('#b3bcbc',[.12,.838,.56],[.47,.012,.216]);
    beam([-.09,.80,.56],[-.25,.78,.56],.073,INK.iron);
    box('#997858',[.06,.85,.56],[.21,.028,.062]);
    box(INK.wood,[-.31,.52,.52],[.14,.75,.15]);
    item('rod','#858a84',[-.25,.87,.52],[.25,.105,.25],0,0,HALF);
    item('rod',INK.iron,[-.25,.87,.52],[.055,.17,.055],0,0,HALF);
  }
  function woodlot(matrix){
    rootMatrix=matrix;
    item('rod',INK.wood,[0,.26,.70],[.52,.52,.48]);item('rod',INK.woodEnd,[0,.526,.70],[.50,.022,.46]);
    item('rod',INK.wood,[.02,.64,.69],[.24,.23,.22]);item('rod',INK.woodEnd,[.02,.76,.69],[.223,.014,.211]);
    box(INK.deep,[.027,.768,.70],[.01,.009,.15],0,.09);
    for(let i=0;i<3;i++)beam([.33+i*.077,.045,.52],[.37+i*.077,.05,.83],.056,INK.ash);
  }
  function mineRock(matrix){
    rootMatrix=matrix;ball('#66666a',[.23,.405,.62],[.79,.99,.64]);ball('#85827a',[.32,.31,.42],[.41,.57,.39],0,.4);
    for(const [x,y,z] of [[.05,.55,.48],[.20,.76,.57],[.40,.50,.64],[.28,.19,.38]])ball('#ba9465',[x,y,z],[.12,.075,.08],.3,.4,-.2);
    for(const x of [-.24,-.08,.5])ball('#8b8172',[x,.075,.63],[.18,.13,.15]);
  }
  function communityPlot(matrix){
    rootMatrix=matrix;box(INK.soil,[0,.035,.78],[1.05,.055,1.25]);
    for(const x of [-.36,0,.36])for(const z of [.38,.72,1.06]){
      beam([x,.04,z],[x,.31,z],.026,'#7a8050');
      for(const side of [-1,1])ball('#839753',[x+side*.074,.19,z],[.16,.055,.06],0,0,side*.48);
      ball('#c8aa65',[x,.31,z],[.065,.13,.063]);
    }
  }
  function herbSpot(matrix){
    rootMatrix=matrix;
    for(const [x,z] of [[-.20,.45],[.10,.62],[.36,.70]]){
      beam([x,.035,z],[x,.48,z],.032,INK.wood);
      for(const [dy,dx,dz] of [[.28,-.09,.04],[.36,.12,-.05],[.43,-.03,.08]])
        ball('#73934b',[x+dx,dy,z+dz],[.23,.10,.16],.35,.8,dx*.8);
    }
  }
  function quarryHare(matrix,time){
    rootMatrix=matrix;
    const ear=.12*Math.sin(time*2.4);ball('#a18564',[0,.152,0],[.22,.22,.335]);
    ball('#af9270',[0,.242,.126],[.16,.159,.13]);
    for(const k of [-1,1]){ball('#a58d71',[k*.043,.355,.11],[.046,.165,.053],-.20+ear,0,-k*.10);
      ball('#ddc5a1',[k*.043,.364,.129],[.030,.130,.031],-.20+ear,0,-k*.10);
      ball('#342e28',[k*.066,.265,.158],[.024,.024,.021]);}
    ball('#d4c4a7',[0,.16,-.160],[.082,.080,.077]);
    for(const x of [-.078,.078])ball('#8c755b',[x,.074,-.07],[.093,.116,.18]);
  }
  return {
    begin(){for(const pool of [meshes,limbMeshes])if(pool)for(const m of Object.values(pool))m.count=0;for(const m of authoredMeshes.values())m.count=0;},
    actor(matrix,o,cloth,skin,detail,enhanced=false,appearance=null,id=null){rootMatrix=matrix;if(appearance)referenceLimbs(o,cloth,skin,appearance,id,detail);else limbs(o,cloth,skin,enhanced);if(detail)stationaryTool(o);},
    station,woodlot,mineRock,communityPlot,herbSpot,quarryHare,
    finish(){for(const pool of [meshes,limbMeshes])if(pool)for(const m of Object.values(pool))if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}for(const m of authoredMeshes.values())if(m.count)m.instanceMatrix.needsUpdate=true;},
    dispose(){swatches.clear();authoredMeshes.clear();limbMaterial?.dispose();meshes=null;limbMeshes=null;limbMaterial=null;}
  };
}
