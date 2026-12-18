import * as T from 'three';

// Original stylized chapter heroes. Coordinates are in existing world units, +Z
// points forward; shaping never changes collision radii or character statistics.
const PALETTE = {
  guardian: {
    skin:'#d59b6e',shadow:'#a66853',hair:'#253145',hairLight:'#526a86',ink:'#172435',
    eyes:'#e3ac54', cloth:'#27506a',clothLight:'#39758a',dark:'#1d344c',boot:'#293244',
    metal:'#6faeb1',shine:'#bddbcd',trim:'#edbd71',rim:'#a9784d',glow:'#ffb45e',
  },
  mage: {
    skin:'#c28c96',shadow:'#8f5b77',hair:'#d6bfd8',hairLight:'#f3dff0',ink:'#261a39',
    eyes:'#74bfcf',cloth:'#6646a1',clothLight:'#aa79c3',dark:'#3c295b',boot:'#3f3156',
    metal:'#8670b4',shine:'#d1bfea',trim:'#e9b8b1',rim:'#825c90',glow:'#83eee4',
  },
  ranger: {
    skin:'#b67c5b',shadow:'#815445',hair:'#222f37',hairLight:'#4e6261',ink:'#142931',
    eyes:'#84b689',cloth:'#2d7370',clothLight:'#55a492',dark:'#234345',boot:'#293d3a',
    metal:'#699c87',shine:'#c5ceab',trim:'#f39d6a',rim:'#a86c57',glow:'#ffe39c',
  },
};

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

function makeHead(head,p,part,group,paint,type) {
  profile(head,[[-.27,.095,.09,.06],[-.21,.20,.15,.033],[-.08,.259,.224],[.11,.267,.242],[.22,.238,.22],[.31,.161,.152],[.334,.025,.022]],paint,p.skin,12);
  part(head,'smooth',p.shadow,[0,-.265,-.024],[.126,.108,.112]);
  for(const side of [-1,1]) {
    const x=side*.252;
    const ear=part(head,'smooth',p.skin,[x,-.052,-.025],[.071,.099,.066]);ear.rotation.z=side*-.21;
    part(head,'sphere',p.shadow,[x+side*.025,-.071,.023],[.033,.06,.023]);
    const eye=group(head,[side*.102,.007,.226]);eye.rotation.y=side*.28;
    carving(eye,paint,p.ink,[[-.074,.004],[-.054,.031],[.036,.036],[.078,.013],[.065,-.016],[-.045,-.022]],0,.018,.004);
    carving(eye,paint,'#f4ecd6',[[-.06,.005],[-.039,.02],[.034,.023],[.061,.011],[.043,-.011],[-.033,-.015]],.019,.009,.002);
    part(eye,'smooth',p.eyes,[side*.006,.005,.032],[.027,.029,.01]);
    part(eye,'smooth',p.ink,[side*.003,.008,.041],[.011,.024,.006]);
    part(eye,'smooth','#fff5da',[-.008,.016,.046],[.006,.007,.004]);
    const brow=part(head,'sphere',p.hair,[side*.102,.072,.235],[.07,.017,.019]);brow.rotation.z=side*.17;
  }
  part(head,'sphere',p.skin,[0,-.053,.235],[.044,.056,.053]);
  part(head,'smooth',p.shadow,[0,-.14,.206],[.051,.012,.026]);

  // Scalp is a wrapped volume. The individually carved locks give a readable
  // swept silhouette rather than a colored cap on the mannequin face.
  profile(head,[[-.22,.115,.128,-.10],[-.05,.26,.232,-.071],[.15,.291,.253,-.045],[.252,.275,.235,-.025],[.323,.20,.181,-.02],[.368,.094,.112,-.015],[.372,.026,.03,-.011]],paint,p.hair,12);
  carving(head,paint,p.hair,[[-.249,.20],[-.17,.325],[-.047,.353],[.124,.331],[.257,.235],[.249,.084],[.195,.119],[.153,.065],[.106,.157],[-.119,.097],[-.167,-.021],[-.228,.038]],.159,.077,.013);
  carving(head,paint,p.hairLight,[[-.211,.203],[-.128,.299],[-.023,.313],[.128,.294],[.209,.23],[.091,.248],[-.02,.193],[-.125,.188]],.235,.017,.007);
  carving(head,paint,p.hair,[[-.237,.152],[-.201,.175],[-.186,.109],[-.201,-.16],[-.236,-.205],[-.225,-.075]],.111,.105,.009);
  if(type==='guardian') {
    const crown=[[-.263,.19],[-.224,.246],[-.17,.243],[-.13,.184],[.024,.158],[.148,.194],[.21,.247],[.262,.205],[.202,.164],[.024,.119],[-.15,.152]];
    carving(head,paint,p.trim,crown,.227,.021,.006);
    const jewel=part(head,'crystal',p.glow,[.036,.165,.271],[.047,.056,.023],true);jewel.rotation.z=.13;
    for (const side of [-1,1]) {
      const wing=group(head,[side*.254,.095,-.015]);wing.rotation.z=side*-.13;
      carving(wing,paint,p.metal,[[0,-.188],[side*.093,-.042],[side*.104,.102],[side*.137,.174],[side*.031,.133],[-side*.02,.046]],.015,.072,.008);
      part(wing,'sphere',p.trim,[side*.043,.035,.1],[.028,.036,.018]);
    }
  } else if(type==='mage') {
    profile(head,[[-.225,.182,.134,-.129],[-.04,.302,.248,-.091],[.163,.324,.278,-.083],[.275,.281,.269,-.086],[.384,.207,.196,-.078],[.447,.104,.107,-.053],[.486,.004,.005,-.004]],paint,p.dark,10);
    for (const side of [-1,1]) {
      carving(head,paint,p.cloth,[[side*.2,.28],[side*.099,.374],[side*.188,.386],[side*.285,.283],[side*.333,.079],[side*.305,-.137],[side*.235,-.271],[side*.228,-.128],[side*.244,.083]],.142,.067,.011);
      carving(head,paint,p.clothLight,[[side*.281,.279],[side*.288,.13],[side*.271,-.067],[side*.242,-.156],[side*.259,.046],[side*.251,.209]],.205,.015,.005);
    }
    part(head,'crystal',p.glow,[0,.345,.239],[.057,.088,.037],true);
    carving(head,paint,p.trim,[[-.141,.294],[0,.388],[.142,.294],[.09,.312],[0,.344],[-.09,.313]],.215,.019,.006);
  } else {
    profile(head,[[-.18,.18,.175,-.109],[.013,.302,.255,-.086],[.197,.315,.285,-.057],[.29,.255,.21,-.045],[.347,.128,.126,-.079],[.35,.018,.019,-.09]],paint,p.dark,10);
    carving(head,paint,p.cloth,[[-.285,.206],[-.151,.312],[.061,.314],[.262,.221],[.279,.139],[.137,.235],[-.061,.259],[-.255,.156]],.143,.094,.008);
    carving(head,paint,p.trim,[[-.17,.027],[-.1,-.014],[.084,-.027],[.182,.022],[.202,-.116],[.123,-.204],[-.09,-.211],[-.194,-.107]],.168,.084,.01);
    carving(head,paint,p.rim,[[-.182,-.071],[-.083,-.11],[.1,-.08],[.17,-.122],[.103,-.147],[-.069,-.163]],.251,.014,.006);
    const feather=group(head,[-.257,.21,-.04]);feather.rotation.z=.24;
    carving(feather,paint,p.trim,[[.024,-.092],[-.077,.074],[-.12,.277],[-.039,.227],[.011,.144],[.079,.201],[.062,.074]],-.014,.027,.005);
    carving(feather,paint,p.glow,[[.025,-.057],[-.073,.203],[-.048,.165],[.033,-.019]],.014,.01,.002);
  }
}

function makeLeg(model,side,p,part,group,paint,type) {
  const hip=group(model,[side*.174,.901,-.011]),knee=group(hip,[0,-.415,.035]),foot=group(knee,[0,-.36,-.033]);
  profile(hip,[[-.413,.115,.115,.02],[-.29,.136,.136,0],[-.07,.159,.15,0],[.091,.153,.143,0]],paint,p.dark,8);
  segment(hip,part,'box',p.cloth,[side*.061,-.365,.078],[side*.068,-.07,.093],.107,.079);
  profile(knee,[[-.383,.103,.106,.018],[-.278,.121,.112,.01],[-.045,.13,.139,.003],[.052,.109,.108,.004]],paint,p.boot,8);
  const plate=type==='guardian'?p.metal:type==='mage'?p.metal:p.clothLight;
  carving(knee,paint,plate,[[-.107,-.032],[.001,.069],[.107,-.031],[.077,-.248],[.008,-.323],[-.072,-.266]],.095,.048,.01);
  carving(knee,paint,p.shine,[[-.087,-.048],[.001,.041],[.085,-.039],[.058,-.07],[.006,-.027],[-.055,-.081]],.143,.017,.006);
  profile(foot,[[-.128,.124,.211,.066],[-.103,.143,.229,.066],[-.028,.141,.232,.067],[.035,.119,.17,.028],[.09,.105,.097,-.009]],paint,p.boot,10);
  profile(foot,[[-.128,.128,.216,.066],[-.107,.147,.231,.068],[-.084,.145,.233,.068]],paint,p.ink,10);
  const toe=part(foot,'sphere',plate,[0,-.027,.214],[.125,.055,.08]);toe.rotation.x=-.1;
  return {hip,knee,foot};
}

function makeArm(torso,side,p,part,group,paint,type) {
  const arm=group(torso,[side*.365,.637,-.003]),forearm=group(arm,[side*.025,-.286,.006]);
  profile(arm,[[-.279,.098,.103],[-.185,.12,.12],[.019,.139,.133],[.083,.099,.103]],paint,p.dark,8);
  const broad=type==='guardian'?.192:type==='mage'?.149:.126;
  part(arm,'sphere',p.metal,[side*.032,-.026,0],[broad,.155,.167]);
  const plate=[[-broad,.031],[-broad*.55,.116],[broad*.44,.12],[broad,-.013],[broad*.67,-.114],[0,-.16],[-broad*.65,-.114]];
  carving(arm,paint,p.shine,plate,.102,.037,.009);
  carving(arm,paint,p.trim,[[-broad*.7,-.074],[0,-.128],[broad*.7,-.07],[broad*.53,-.115],[0,-.157],[-broad*.55,-.116]],.137,.019,.004);
  profile(forearm,[[-.225,.093,.096,.016],[-.17,.112,.117,.012],[-.032,.114,.117,.009],[.055,.096,.106,0]],paint,p.cloth,8);
  carving(forearm,paint,p.metal,[[-.075,-.2],[.075,-.2],[.086,-.132],[.099,-.044],[0,-.011],[-.094,-.049]],.091,.035,.008);
  part(forearm,'sphere',p.skin,[0,-.244,.048],[.075,.084,.081]);
  part(forearm,'sphere',p.dark,[0,-.26,.05],[.078,.075,.079]);
  part(forearm,'sphere',p.trim,[0,-.225,.12],[.061,.025,.023]);
  return {arm,forearm};
}

function makeCape(torso,p,group,paint,type) {
  const cloak=group(torso,[0,.627,-.188]),cloakTip=group(cloak,[0,-.423,-.1]);
  const edge=type==='guardian'?.44:type==='ranger'?.37:.42;
  carving(cloak,paint,p.dark,[[-.285,.053],[.284,.053],[edge,-.425],[-edge,-.425]],-.15,.05,.011);
  carving(cloak,paint,p.cloth,[[.245,.049],[.304,-.113],[edge,-.421],[edge*.49,-.423],[.032,-.328],[.106,-.135]],-.158,.024,.005);
  carving(cloak,paint,p.clothLight,[[-.231,.049],[-.168,-.135],[-.265,-.399],[-edge,-.419],[-.315,-.128]],-.158,.021,.003);
  const tail=type==='mage'?-.51:-.43;
  carving(cloakTip,paint,p.dark,[[-edge,.005],[edge,.005],[edge*.79,tail*.85],[.116,tail],[.041,tail*.65],[-.11,tail*.91],[-edge*.941,tail*.73]],-.063,.048,.009);
  carving(cloakTip,paint,p.cloth,[[-edge+.024,-.014],[-edge*.52,.006],[-.156,tail*.69],[-.275,tail*.72],[-edge*.893,tail*.666]],-.071,.023,.004);
  carving(cloakTip,paint,p.trim,[[-edge*.92,tail*.681],[-.11,tail*.88],[.041,tail*.626],[.116,tail*.966],[edge*.785,tail*.818],[edge*.79,tail*.85],[.116,tail],[.041,tail*.65],[-.11,tail*.91],[-edge*.941,tail*.73]],-.076,.019,.003);
  return {cloak,cloakTip};
}

function dress(torso,p,part,group,paint,type) {
  profile(torso,[[-.183,.213,.138],[.001,.284,.189],[.189,.248,.177],[.404,.324,.211],[.575,.352,.213],[.686,.267,.185],[.754,.155,.127]],paint,p.cloth,10);
  if(type==='guardian'){
    carving(torso,paint,p.metal,[[-.29,.577],[-.171,.649],[0,.571],[.171,.649],[.29,.577],[.258,.409],[.138,.254],[0,.205],[-.138,.254],[-.258,.409]],.181,.057,.012);
    carving(torso,paint,p.shine,[[-.255,.562],[-.171,.619],[0,.546],[.171,.619],[.255,.562],[.218,.509],[0,.458],[-.218,.509]],.236,.022,.006);
    carving(torso,paint,p.trim,[[-.217,.508],[-.064,.481],[0,.563],[.064,.481],[.214,.507],[.081,.427],[0,.331],[-.081,.427]],.256,.017,.007);
    part(torso,'crystal',p.glow,[0,.455,.297],[.052,.074,.028],true);
    for(const side of [-1,1]) {
      carving(torso,paint,p.metal,[[side*.07,.058],[side*.278,.083],[side*.322,-.187],[side*.187,-.25],[side*.095,-.176]],.102,.078,.01);
      carving(torso,paint,p.trim,[[side*.116,-.155],[side*.202,-.217],[side*.31,-.171],[side*.314,-.191],[side*.187,-.249]],.18,.019,.007);
    }
  } else if(type==='mage') {
    carving(torso,paint,p.clothLight,[[-.267,.66],[-.174,.71],[0,.64],[.174,.71],[.267,.66],[.225,.548],[.133,.453],[.087,.354],[-.087,.354],[-.133,.453],[-.225,.548]],.176,.048,.01);
    carving(torso,paint,p.trim,[[-.229,.625],[-.164,.665],[0,.57],[.167,.665],[.229,.625],[0,.466]],.217,.023,.007);
    part(torso,'crystal',p.glow,[0,.545,.267],[.062,.095,.039],true);
    for(const side of [-1,1]) {
      carving(torso,paint,p.dark,[[side*.056,.134],[side*.276,.176],[side*.367,-.361],[side*.17,-.447],[side*.077,-.348]],.094,.065,.007);
      carving(torso,paint,p.clothLight,[[side*.06,.109],[side*.123,.141],[side*.197,-.397],[side*.17,-.447],[side*.093,-.322]],.162,.018,.004);
      carving(torso,paint,p.trim,[[side*.152,-.405],[side*.181,-.421],[side*.345,-.353],[side*.367,-.362],[side*.17,-.447]],.166,.015,.006);
    }
  } else {
    carving(torso,paint,p.clothLight,[[-.247,.499],[-.174,.606],[.187,.558],[.247,.445],[.204,.325],[.092,.2],[-.177,.242]],.176,.05,.01);
    carving(torso,paint,p.dark,[[-.276,.563],[-.217,.608],[.237,.262],[.227,.177],[.183,.179]],.223,.028,.006);
    part(torso,'sphere',p.trim,[-.047,.455,.268],[.064,.052,.024]);
    part(torso,'sphere',p.dark,[-.047,.456,.29],[.032,.025,.01]);
    for(const side of [-1,1]) {
      carving(torso,paint,p.dark,[[side*.092,.071],[side*.262,.094],[side*.322,-.129],[side*.234,-.171],[side*.12,-.139]],.117,.054,.006);
      carving(torso,paint,p.trim,[[side*.193,.076],[side*.238,.081],[side*.259,-.08],[side*.211,-.099]],.171,.016,.004);
    }
  }
  profile(torso,[[-.053,.299,.198],[.004,.313,.211],[.076,.298,.205],[.101,.28,.19]],paint,p.ink,10);
  carving(torso,paint,p.trim,[[-.081,.029],[.004,.101],[.083,.039],[.001,-.036]],.206,.034,.006);
  carving(torso,paint,p.rim,[[-.043,.03],[.001,.066],[.045,.035],[.001,.001]],.238,.012,.003);
  const scarf=type==='ranger'?group(torso,[.194,.674,-.156]):null;
  if(scarf){
    profile(torso,[[.64,.244,.188],[.705,.222,.187],[.789,.173,.146]],paint,p.trim,10);
    carving(scarf,paint,p.trim,[[-.065,.016],[.061,.079],[.241,-.061],[.367,-.123],[.292,-.156],[.324,-.224],[.07,-.105]],-.095,.037,.005);
    carving(scarf,paint,p.rim,[[.068,.018],[.237,-.073],[.316,-.111],[.262,-.121],[.17,-.1]],-.103,.023,.004);
  } else{
    profile(torso,[[.656,.185,.133],[.717,.203,.15],[.795,.146,.113]],paint,p.dark,10);
  }
  return scarf;
}

function equip(left,right,p,part,group,paint,type) {
  const gear=group(right,[0,-.236,.084]);
  if(type==='guardian'){
    // Oversized, visibly impossible aether blade; its broad colored face reads
    // in the overhead camera without relying on realistic weapon geometry.
    gear.rotation.z=-.09;
    carving(gear,paint,p.ink,[[-.019,-.246],[.04,-.224],[.037,.206],[-.035,.223],[-.052,.057]],.004,.068,.012);
    carving(gear,paint,p.trim,[[-.17,.14],[-.181,.205],[-.068,.243],[0,.192],[.07,.236],[.192,.18],[.166,.129],[.033,.151],[-.038,.153]],.012,.069,.012);
    carving(gear,paint,p.shine,[[-.069,.213],[-.093,.406],[-.07,.84],[-.016,1.079],[.061,.889],[.096,.415],[.066,.207]],.024,.053,.01);
    carving(gear,paint,p.metal,[[-.01,.231],[-.016,1.043],[.061,.858],[.096,.414],[.067,.222]],.075,.025,.004);
    part(gear,'crystal',p.glow,[0,.207,.11],[.041,.069,.022],true);
    const shield=group(left,[-.083,-.137,.142]);shield.rotation.y=-.24;shield.rotation.z=-.09;
    carving(shield,paint,p.ink,[[-.245,.212],[-.103,.269],[.107,.269],[.248,.212],[.222,-.111],[.143,-.263],[0,-.402],[-.147,-.257],[-.218,-.114]],-.021,.086,.016);
    carving(shield,paint,p.trim,[[-.214,.199],[-.099,.245],[.102,.246],[.219,.202],[.201,-.104],[.125,-.244],[0,-.37],[-.125,-.245],[-.195,-.107]],.035,.055,.012);
    carving(shield,paint,p.cloth,[[-.191,.178],[-.09,.219],[.091,.218],[.192,.179],[.176,-.097],[.11,-.222],[0,-.331],[-.113,-.226],[-.173,-.108]],.093,.025,.006);
    carving(shield,paint,p.shine,[[-.143,-.09],[0,.146],[.143,-.09],[.095,-.07],[0,.056],[-.093,-.07]],.12,.035,.005);
    part(shield,'crystal',p.glow,[0,-.081,.155],[.041,.061,.023],true);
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
  const p=PALETTE[type]||PALETTE.guardian;
  const root=group(),model=group(root),torso=group(model,[0,.885,0]);
  root.name=`Survivor ${type}`;model.name='Visual root';
  const head=group(torso,[0,.964,.007]);
  const l=makeLeg(model,-1,p,part,group,material,type),r=makeLeg(model,1,p,part,group,material,type);
  const a=makeArm(torso,-1,p,part,group,material,type),b=makeArm(torso,1,p,part,group,material,type);
  const {cloak,cloakTip}=makeCape(torso,p,group,material,type);
  const scarf=dress(torso,p,part,group,material,type);
  makeHead(head,p,part,group,material,type);
  const gear=equip(a.forearm,b.forearm,p,part,group,material,type);
  const rig={type,torso,head,left:l.hip,right:r.hip,kneeL:l.knee,kneeR:r.knee,footL:l.foot,footR:r.foot,armL:a.arm,armR:b.arm,forearmL:a.forearm,forearmR:b.forearm,cloak,cloakTip,scarf,gear};
  for(const [name, joint] of Object.entries(rig)) if(joint?.isGroup) joint.name=name;
  root.userData.model=model;root.userData.rig=rig;root.userData.asset='survivor-v2';
  compileModel(root);
  return root;
}
