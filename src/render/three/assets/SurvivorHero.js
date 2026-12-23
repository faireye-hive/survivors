import * as T from 'three';
import {buildAtlasGuardian} from './AtlasGuardian.js';

// Original stylized chapter heroes. Coordinates are in existing world units, +Z
// points forward; shaping never changes collision radii or character statistics.
import {EXPEDITION_COLORS as PALETTE,expeditionHead,expeditionCoat,expeditionCloak} from './ExpeditionAtelier.js';

function profile(parent, rows, paint, color, sides = 8) {
  const points=[], triangles=[], uv=[];
  for (let i=0;i<rows.length;i++) {
    const [y,rx,rz,cz=0,cx=0]=rows[i];
    for (let k=0;k<=sides;k++) {
      const a=k/sides*Math.PI*2;
      points.push(cx+Math.sin(a)*rx,y,cz+Math.cos(a)*rz);
      uv.push(k/sides,i/(rows.length-1));
    }
    if (!i) continue;
    for (let k=0;k<sides;k++) {
      const low=(i-1)*(sides+1)+k,hi=i*(sides+1)+k;
      triangles.push(low,low+1,hi, low+1,hi+1,hi);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(triangles);g.computeVertexNormals();
  const m=new T.Mesh(g,paint(color));
  m.userData.ownGeometry=true;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}

function carving(parent, paint, color, polygon, z=0, depth=.035, bevel=.008) {
  const shape=new T.Shape();
  polygon.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1,curveSegments:3});
  const m=new T.Mesh(g,paint(color));m.position.z=z;
  m.userData.ownGeometry=true;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}

function segment(parent,part,kind,color,from,to,radius,depth=radius) {
  const start=new T.Vector3(...from),end=new T.Vector3(...to),heading=end.clone().sub(start);
  const m=part(parent,kind,color,start.clone().add(end).multiplyScalar(.5).toArray(),[radius,heading.length(),depth]);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),heading.normalize());return m;
}

function makeLeg(model,side,p,part,group,paint,type) {
  const hip=group(model,[side*.174,.901,-.011]),knee=group(hip,[0,-.415,.035]),foot=group(knee,[0,-.36,-.033]);
  profile(hip,[[-.413,.115,.115,.02],[-.29,.136,.136,0],[-.07,.159,.15,0],[.091,.153,.143,0]],paint,p.dark,8);
  segment(hip,part,'box',p.cloth,[side*.061,-.365,.078],[side*.068,-.07,.093],.107,.079);
  profile(knee,[[-.383,.103,.106,.018],[-.278,.121,.112,.01],[-.045,.13,.139,.003],[.052,.109,.108,.004]],paint,p.boot,8);
  const plate=p.rim;
  // A turned-down leather boot top, with a side seam and a narrow strap.
  profile(knee,[[-.107,.134,.13,.012],[-.031,.146,.141,.008],[.02,.132,.127,.004]],paint,plate,10);
  profile(knee,[[-.255,.126,.119,.014],[-.232,.128,.123,.014]],paint,p.rim,10);
  part(knee,'box',p.trim,[side*.102,-.245,.082],[.038,.03,.022]);
  profile(foot,[[-.128,.124,.211,.066],[-.103,.143,.229,.066],[-.028,.141,.232,.067],[.035,.119,.17,.028],[.09,.105,.097,-.009]],paint,p.boot,10);
  profile(foot,[[-.128,.128,.216,.066],[-.107,.147,.231,.068],[-.084,.145,.233,.068]],paint,p.ink,10);
  const toe=part(foot,'sphere',p.boot,[0,-.027,.214],[.125,.055,.08]);toe.rotation.x=-.1;
  return {hip,knee,foot};
}

function makeArm(torso,side,p,part,group,paint,type) {
  const arm=group(torso,[side*.365,.637,-.003]),forearm=group(arm,[side*.025,-.286,.006]);
  profile(arm,[[-.279,.088,.095],[-.18,.092,.099],[-.117,.089,.094],[.008,.076,.086],[.049,.056,.061]],paint,p.dark,8);
  const shoulder=side<0&&type==='guardian'?p.metal:p.clothLight;
  if(type==='guardian'&&side<0){
    profile(arm,[[-.174,.127,.123],[-.107,.197,.161],[.033,.192,.168],[.128,.123,.123]],paint,p.metal,12);
    profile(arm,[[-.119,.194,.158],[-.096,.201,.166]],paint,p.trim,12);
    const stud=part(arm,'crystal',p.shine,[side*.105,-.011,.139],[.034,.038,.012]);stud.rotation.y=side*.39;
  }else if(type==='mage'){
    profile(arm,[[-.241,.15,.133],[-.178,.148,.132],[-.034,.125,.113],[.062,.093,.089]],paint,p.cloth,12);
    profile(arm,[[-.243,.15,.134],[-.224,.151,.134]],paint,p.trim,12);
  }else{
    const width=type==='ranger'?.115:.15;
    profile(arm,[[-.158,width*.88,.108],[-.08,width,.122],[.029,width,.126],[.079,.086,.096]],paint,shoulder,12);
    profile(arm,[[-.16,width*.89,.108],[-.145,width*.92,.113]],paint,p.rim,12);
  }
  profile(forearm,[[-.214,.079,.081,.015],[-.172,.092,.098,.012],[-.022,.098,.094,.003],[.03,.088,.092]],paint,p.boot,10);
  for(const y of [-.173,-.052])profile(forearm,[[y-.011,.098,.099,.01],[y+.013,.099,.099,.01]],paint,p.rim,10);
  part(forearm,'round',p.boot,[0,-.244,.05],[.064,.081,.071]);
  part(forearm,'round',p.rim,[-side*.045,-.239,.079],[.03,.046,.03]);
  return {arm,forearm};
}

function equip(left,right,p,part,group,paint,type) {
  const gear=group(right,[0,-.236,.084]);
  if(type==='guardian'){
    // Oversized, visibly impossible aether blade; its broad colored face reads
    // in the overhead camera without relying on realistic weapon geometry.
    gear.rotation.z=-.26;gear.rotation.x=.13;
    carving(gear,paint,p.ink,[[-.019,-.246],[.04,-.224],[.037,.206],[-.035,.223],[-.052,.057]],.004,.068,.012);
    carving(gear,paint,p.trim,[[-.17,.14],[-.181,.205],[-.068,.243],[0,.192],[.07,.236],[.192,.18],[.166,.129],[.033,.151],[-.038,.153]],.012,.069,.012);
    carving(gear,paint,p.shine,[[-.069,.213],[-.093,.406],[-.07,.84],[-.016,1.079],[.061,.889],[.096,.415],[.066,.207]],.024,.053,.01);
    carving(gear,paint,p.metal,[[-.01,.231],[-.016,1.043],[.061,.858],[.096,.414],[.067,.222]],.075,.025,.004);
    part(gear,'crystal',p.glow,[0,.207,.11],[.041,.069,.022],true);
    const shield=group(left,[-.083,-.137,.142]);shield.rotation.y=-.24;shield.rotation.z=-.09;
    carving(shield,paint,p.ink,[[-.245,.212],[-.103,.269],[.107,.269],[.248,.212],[.222,-.111],[.143,-.263],[0,-.402],[-.147,-.257],[-.218,-.114]],-.021,.086,.016);
    carving(shield,paint,p.trim,[[-.214,.199],[-.099,.245],[.102,.246],[.219,.202],[.201,-.104],[.125,-.244],[0,-.37],[-.125,-.245],[-.195,-.107]],.035,.055,.012);
    carving(shield,paint,p.cloth,[[-.191,.178],[-.09,.219],[.091,.218],[.192,.179],[.176,-.097],[.11,-.222],[0,-.331],[-.113,-.226],[-.173,-.108]],.093,.025,.006);
    // Cartographer's rose: inlaid metal petals are legible from above.
    part(shield,'crystal',p.trim,[0,-.042,.169],[.135,.045,.012]);
    part(shield,'crystal',p.shine,[0,-.039,.182],[.046,.176,.015]);
    part(shield,'crystal',p.glow,[0,-.039,.203],[.032,.037,.015],true);
  } else if(type==='mage'){
    gear.rotation.z=-.145;
    part(gear,'cylinder',p.dark,[0,.133,0],[.055,1.465,.052]);
    for(const y of [-.421,-.058,.62,.777])part(gear,'cylinder',p.trim,[0,y,0],[.075,.048,.071]);
    const focus=group(gear,[0,.96,0]);
    carving(focus,paint,p.trim,[[-.028,-.209],[-.147,-.103],[-.186,.027],[-.115,.168],[-.025,.217],[-.071,.117],[-.107,.014],[-.057,-.084],[.004,-.102],[.09,-.024],[.133,.088],[.156,-.024],[.098,-.132],[.043,-.196]],-.035,.084,.008);
    part(focus,'crystal',p.glow,[.011,.065,.019],[.083,.127,.076],true);
    for(const side of [-1,1])part(focus,'crystal',p.shine,[side*.106,.136,.004],[.027,.04,.029]);
  } else {
    const other=group(left,[0,-.239,.084]);
    for(const [side,hand] of [[1,gear],[-1,other]]){
      hand.rotation.z=side*.29;
      part(hand,'cylinder',p.ink,[0,-.057,0],[.045,.191,.05]);
      carving(hand,paint,p.trim,[[-.105,.092],[-.081,.159],[.058,.153],[.106,.11],[.073,.078],[-.033,.073]],-.038,.085,.008);
      carving(hand,paint,p.shine,[[-.075,.141],[.059,.154],[.126,.328],[.07,.491],[.052,.38],[-.057,.301]],-.027,.063,.008);
      carving(hand,paint,p.metal,[[-.061,.158],[.104,.339],[.07,.485],[.124,.326],[.058,.158]],.034,.017,.005);
    }
  }
  return gear;
}

export function buildSurvivorHero(type, {group,part,material,compileModel}) {
  if(type==='guardian'){
    const figure=buildAtlasGuardian({group,part,material});
    return finishHero(type,figure,compileModel);
  }
  const p=PALETTE[type]||PALETTE.guardian;
  const root=group(),model=group(root),torso=group(model,[0,.885,0]);
  root.name=`Survivor ${type}`;model.name='Visual root';
  const head=group(torso,[0,.964,.007]);
  const l=makeLeg(model,-1,p,part,group,material,type),r=makeLeg(model,1,p,part,group,material,type);
  const a=makeArm(torso,-1,p,part,group,material,type),b=makeArm(torso,1,p,part,group,material,type);
  const {cloak,cloakTip}=expeditionCloak(torso,p,group,material,type,part);
  const scarf=expeditionCoat(torso,p,part,group,material,type,profile,carving);
  expeditionHead(head,p,part,group,material,type,carving);
  // Asymmetric resting pose keeps tools off the wrists and opens the
  // silhouette; motion uses these values as its neutral pose.
  b.forearm.rotation.x=-.14;a.forearm.rotation.x=-.08;
  const gear=equip(a.forearm,b.forearm,p,part,group,material,type);
  const rig={type,torso,head,left:l.hip,right:r.hip,kneeL:l.knee,kneeR:r.knee,footL:l.foot,footR:r.foot,armL:a.arm,armR:b.arm,forearmL:a.forearm,forearmR:b.forearm,cloak,cloakTip,scarf,gear};
  return finishHero(type,{root,model,rig},compileModel);
}

function finishHero(type,{root,model,rig},compileModel){
  root.name=`Survivor ${type}`;model.name='Visual root';
  for(const [name, joint] of Object.entries(rig)) if(joint?.isGroup) joint.name=name;
  root.userData.edition='atlas-expedition';root.userData.model=model;root.userData.rig=rig;root.userData.asset='survivor-v2';
  // Eyes, buckles and pack are built in local coordinate systems, but do
  // not need draw calls of their own. Flatten only rigid authoring groups;
  // retain every named joint consumed by HeroMotion (including gear).
  const bones=new Set([root,model,...Object.values(rig).filter(o=>o?.isGroup)]);
  function collapse(node,anchor) {
    for(const child of [...node.children]){
      if(bones.has(child)){
        if(node!==anchor)anchor.attach(child); // keep nested joints when their modelling helper is flattened
        collapse(child,child);continue;
      }
      if(child.isGroup){collapse(child,anchor);child.removeFromParent();}
      else if(child.isMesh&&node!==anchor)anchor.attach(child);
    }
  }
  root.updateMatrixWorld(true);collapse(root,root);
  compileModel(root,{smooth:type==='guardian'});
  return root;
}
