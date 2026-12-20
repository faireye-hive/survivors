import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// World metres. "Top" is negative Z. Rugs and wall-mounted props don't obstruct the player.
export const HOUSE_OBSTACLES=Object.freeze([
  Object.freeze({left:-4.55,right:-2.71,top:-3.43,bottom:-.78}), // Bed and bed frame
  Object.freeze({left:2.16,right:4.55,top:-1.55,bottom:.48}), // Dining table and stool
  Object.freeze({left:-1.36,right:1.36,top:-3.7,bottom:-2.55}), // Stone hearth
  Object.freeze({left:2.32,right:4.33,top:-3.7,bottom:-3.1}), // Shelving
]);

function batch(parent,name,{glow=false,overview=true}={}){
  const parts=[],color=new THREE.Color();
  function add(geometry,tint,x,y,z,rx=0,ry=0,rz=0){
    if(geometry.index){
      const indexed=geometry;
      geometry=indexed.toNonIndexed();
      indexed.dispose();
    }
    geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const count=geometry.attributes.position.count, colors=new Float32Array(count*3);
    color.set(tint);
    for(let j=0;j<count;j++) color.toArray(colors,j*3);
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(geometry);
  }
  const box=(t,x,y,z,w,h,d,ry=0)=>add(new THREE.BoxGeometry(w,h,d),t,x,y,z,0,ry);
  const pot=(t,x,y,z,top,bottom,h,n=9)=>add(new THREE.CylinderGeometry(top,bottom,h,n),t,x,y,z);
  const faceted=(t,x,y,z,w,h,d,ry=0)=>add(new THREE.IcosahedronGeometry(1,0).scale(w,h,d),t,x,y,z,0,ry);
  function finish(){
    const geometry=mergeGeometries(parts);
    for(const p of parts)p.dispose();
    const material=glow
      ?new THREE.MeshBasicMaterial({vertexColors:true})
      :new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true});
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=name;
    mesh.receiveShadow=!glow;
    mesh.castShadow=!glow && name!=='House floor';
    mesh.userData={ownGeometry:true,ownMaterial:true,...(!overview&&{hideInOverview:true})};
    parent.add(mesh);
  }
  return {box,pot,faceted,add,finish};
}

export function createHouseInterior(){
  const house=new THREE.Group();
  house.name='Casa do Santuário';
  const floor=batch(house,'House floor');
  const shell=batch(house,'Timber and masonry');
  const cover=batch(house,'South wall and ceiling',{overview:false});
  const props=batch(house,'Handcrafted furnishings');
  const accents=batch(house,'Amber accents',{glow:true});

  const pine=['#845b3f','#916749','#a7734d','#9a6d47','#b08254'];
  const cream=['#cbaf88','#d4b998','#c2a07b','#d1b08a','#bd9b77'];
  const stone=['#67706d','#7d8277','#888783','#9a9385','#70766f'];
  const oak='#513827',beam='#664331',brass='#b48448',teal='#416e69';
  floor.box(oak,0,-.15,0,9.68,.24,8.14);
  for(let i=0;i<24;i++){
    const z=-3.84+i*.333;
    const seam=i%3===0?-1.21:i%3===1?.55:1.83;
    floor.box(pine[(i*7)%5],(seam-4.72)/2,-.038,z,seam+4.705,.074,.32);
    floor.box(pine[(i*3+1)%5],(seam+4.72)/2,-.038,z,4.705-seam,.074,.32);
    for(const x of [-4.56,seam-.07,seam+.07,4.56]){
      floor.box('#47332a',x,.001,z-.083,.025,.004,.025);
      floor.box('#47332a',x,.001,z+.083,.025,.004,.025);
    }
  }

  // Plaster framed in dark timber. The 1.60m doorway is genuinely open, not a decal.
  function wall(target,x,z,length,angle){
    function panel(t,u,y,w,h,d,v=0){
      target.box(t,x+Math.cos(angle)*u+Math.sin(angle)*v,y,z-Math.sin(angle)*u+Math.cos(angle)*v,w,h,d,angle);
    }
    panel(cream[1],0,1.52,length,2.88,.19);
    for(const y of [.145,1.07,2.88])panel(y<.2?oak:beam,0,y,length+.05,y<.2?.27:.14,.27);
    const count=Math.round(length/.28);
    for(let i=0;i<count;i++)panel(pine[i%5],(i+.5)*length/count-length/2,.585,length/count-.009,.91,.075,.11);
    for(const u of [-length/2+.055,0,length/2-.055])panel(oak,u,1.53,.16,3.06,.29);
  }
  wall(shell,0,-4,9.5,0);
  wall(shell,-4.75,0,8,Math.PI/2);
  wall(shell,4.75,0,8,-Math.PI/2);
  wall(cover,-2.775,4,3.95,Math.PI);
  wall(cover,2.775,4,3.95,Math.PI);
  cover.box(oak,0,2.46,4,1.76,.23,.33);
  cover.box(cream[1],0,2.76,4,1.61,.4,.19);
  for(const x of [-.86,.86])cover.box(oak,x,1.18,4,.16,2.36,.30);
  cover.box(pine[2],0,3.08,0,9.68,.16,8.14);
  for(const z of [-3.15,-1.58,0,1.58,3.15])cover.box(beam,0,2.94,z,9.6,.24,.15);

  // North window: inset golden panes, wood mullions, slate sill, shutters.
  const windowX=-2.64;
  shell.box(oak,windowX,1.93,-3.842,1.4,1.23,.16);
  shell.box('#ab7650',windowX,1.93,-3.74,1.18,1.03,.12);
  for(const dx of [-.264,.264])for(const dy of [-.225,.225]){
    accents.box(dy>0?'#f3bd70':'#d98d4e',windowX+dx,1.93+dy,-3.671,.49,.404,.018);
  }
  shell.box(oak,windowX,1.93,-3.646,.065,1.03,.12);
  shell.box(oak,windowX,1.93,-3.646,1.19,.065,.12);
  shell.box(stone[2],windowX,1.337,-3.77,1.53,.105,.35);
  for(const x of [windowX-.89,windowX+.89]){
    shell.box(teal,x,1.93,-3.816,.37,1.10,.15);
    for(const y of [1.55,1.88,2.22])shell.box('#679487',x,y,-3.729,.34,.038,.035);
  }

  // Hearth: thick masonry sides and a recessed, dark firebox.
  props.box(stone[0],0,.095,-3.28,2.68,.19,1.42);
  props.box(stone[2],0,.19,-3.29,2.51,.085,1.33);
  props.box('#211b1b',0,.75,-3.83,1.30,1.20,.22);
  for(let row=0;row<7;row++){
    for(const side of [-1,1]){
      props.box(stone[(row+2+side)%5],side*(.765+(row%2)*.026),.277+row*.176,-3.56,
        .55+(row%2)*.07,.158,.60,(row%3-1)*.025);
    }
  }
  props.box(oak,0,1.52,-3.57,2.27,.20,.75);
  for(let row=0;row<7;row++){
    const n=row%2?3:2;
    for(let i=0;i<n;i++)props.box(stone[(row*3+i)%5],-.69+(i+.5)*1.38/n,
      1.68+row*.175,-3.805,1.38/n-.023,.155,.32);
  }
  props.box(stone[3],0,2.825,-3.78,1.51,.15,.39);
  props.box('#392721',0,.28,-3.36,.85,.14,.35,.22);
  props.box('#473025',0,.35,-3.35,.79,.10,.29,-.27);
  for(const [x,y,z,w,h,d] of [[-.22,.48,-3.405,.23,.25,.17],[.19,.52,-3.49,.21,.32,.15],[.015,.67,-3.43,.22,.46,.17]])
    accents.faceted('#d26f3e',x,y,z,w,h,d,.21);
  accents.faceted('#ffcb75',.014,.49,-3.31,.14,.22,.086,.37);
  props.pot(teal,-.63,1.71,-3.54,.107,.08,.19);
  props.pot(brass,.72,1.686,-3.52,.098,.074,.14);

  // Loom-woven rug, flush with the floor and with four low-contrast decorative bands.
  floor.box('#78514b',0,.009,.13,2.89,.017,3.07);
  floor.box('#a16f5b',0,.018,.13,2.73,.010,2.91);
  floor.box('#7b4948',0,.024,.13,2.45,.006,2.66);
  for(const side of [-1,1]){
    floor.box('#b58a63',side*1.16,.028,.13,.039,.003,2.58);
    floor.box('#b58a63',0,.028,.13+side*1.22,2.29,.003,.039);
    for(let i=0;i<15;i++) floor.box(cream[(i*2)%5],-1.22+i*.174,.01,.13+side*1.58,.045,.014,.18);
    for(let i=0;i<5;i++)floor.box('#a77262',0,.031,.13+side*(i*.24+.06),.16+i*.25,.003,.076);
  }

  // Bed, pillow and quilt. Its carved headboard faces the window.
  const bedX=-3.61,bedZ=-2.10;
  for(const x of [bedX-.72,bedX+.72])for(const z of [bedZ-1.11,bedZ+1.11]){
    props.box(oak,x,.31,z,.135,.62,.135);
    props.faceted(beam,x,.63,z,.105,.09,.105);
  }
  props.box(beam,bedX,.31,bedZ,1.67,.13,2.44);
  props.box(pine[3],bedX,.67,bedZ-1.2,1.7,.66,.13);
  props.box(beam,bedX,.99,bedZ-1.2,1.79,.105,.17);
  props.box('#ccba9b',bedX,.45,bedZ,1.53,.20,2.25);
  props.box('#ded0af',bedX,.59,bedZ-.71,1.16,.14,.49,.045);
  props.box(teal,bedX,.564,bedZ+.35,1.58,.069,1.54);
  props.box('#41635f',bedX+.785,.49,bedZ+.37,.055,.13,1.50);
  for(const dz of [.13,.25,.61,.78,.90]){
    props.box(dz>.5?'#8daf9a':'#5d8d7f',bedX,.604,bedZ+dz,1.54,.009,.041);
  }
  for(let i=0;i<9;i++)props.box('#a7bba2',bedX-.63+i*.15,.566,bedZ+1.09,.043,.06,.074);

  // Table + stool; interior navigation remains open around the rug.
  const tx=3.63,tz=-.55;
  props.box(beam,tx,.86,tz,1.89,.16,1.72);
  for(let i=0;i<6;i++)props.box(pine[(i*3)%5],tx-.78+i*.312,.961,tz,.299,.05,1.78);
  for(const sx of [-1,1])for(const sz of [-1,1])
    props.box(oak,tx+sx*.74,.429,tz+sz*.64,.16,.86,.16);
  props.box(teal,tx,.993,tz,.54,.015,1.44);
  props.pot('#b7744e',tx+.19,1.135,tz-.34,.117,.15,.272);
  props.pot('#85545d',tx+.19,1.284,tz-.34,.076,.088,.09);
  props.pot('#ac956a',tx-.36,1.018,tz+.22,.24,.17,.037,14);
  for(const [dx,dz] of [[-.41,.19],[-.33,.24],[-.38,.29]])props.faceted('#b97455',tx+dx,1.074,tz+dz,.057,.051,.059);
  props.pot(oak,2.48,.421,tz,.29,.26,.10,10);
  props.pot(pine[2],2.48,.495,tz,.31,.3,.05,10);
  for(const a of [0,2.09,4.19])props.pot(beam,2.48+Math.sin(a)*.16,.19,tz+Math.cos(a)*.16,.045,.066,.38,6);

  // Open shelves, assorted crockery and a low storage chest.
  for(const x of [2.45,4.23])props.box(oak,x,1.03,-3.47,.16,2.06,.55);
  for(const y of [.30,.91,1.46,2.03])props.box(pine[2],3.34,y,-3.47,1.78,.104,.56);
  props.box(beam,3.34,.47,-3.50,1.19,.24,.45);
  for(const x of [2.98,3.69])props.box('#b78d58',x,.48,-3.258,.09,.20,.025);
  for(const [x,y,t,sz] of [[2.76,.96,teal,.13],[3.08,.96,'#ad6a53',.14],[3.84,.96,'#b79871',.18],
    [2.78,1.51,'#b8946e',.16],[3.82,1.51,'#6e9087',.16]]){
    props.pot(t,x,y+.116,-3.49,sz,.64*sz,.23);
    props.pot(t,x,y+.253,-3.49,.66*sz,.59*sz,.05);
  }
  for(let i=0;i<5;i++)props.box([teal,'#9a6460',stone[3],cream[3],beam][i],3.12+i*.061,
    1.62+(i%2)*.037,-3.57,.052,.22+((i%2)*.074),.19);

  // Coordinated sconces remain purely decorative: no per-prop dynamic lights.
  for(const x of [-2.22,2.12]){
    props.box(beam,x,1.90,-3.82,.16,.42,.14);
    props.box(brass,x,1.82,-3.68,.20,.06,.22);
    props.pot('#807261',x,1.916,-3.58,.097,.08,.12);
    accents.faceted('#ffd58f',x,2.04,-3.58,.076,.139,.07);
  }

  for(const layer of [floor,shell,cover,props,accents])layer.finish();
  return house;
}
