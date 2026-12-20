import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// World metres. Negative Z is the back wall; the centre of the south wall is the door.
export const ABANDONED_HOUSE_OBSTACLES=Object.freeze([
  Object.freeze({left:-4.55,right:-2.42,top:-3.7,bottom:-1.23}),
  Object.freeze({left:2.21,right:4.55,top:-3.7,bottom:-2.26}),
  Object.freeze({left:2.52,right:4.55,top:-.78,bottom:1.53}),
  Object.freeze({left:-1.12,right:.98,top:-3.7,bottom:-2.84}),
]);

function painter(parent,name,{cutaway=false,basic=false}={}){
  const parts=[];
  const color=new THREE.Color();
  function add(g,tint,x,y,z,rx=0,ry=0,rz=0){
    if(g.index){const source=g;g=source.toNonIndexed();source.dispose();}
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const count=g.attributes.position.count,colors=new Float32Array(count*3);
    color.set(tint);
    for(let i=0;i<count;i++)color.toArray(colors,i*3);
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(g);
  }
  const box=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
  const rock=(c,x,y,z,w,h,d,a=0)=>add(new THREE.IcosahedronGeometry(1,0).scale(w,h,d),c,x,y,z,0,a);
  function triangle(c,a,b,d){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...d],3));
    g.computeVertexNormals();
    g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1],2));
    add(g,c,0,0,0);
  }
  function finish(){
    const geo=mergeGeometries(parts);
    for(const p of parts)p.dispose();
    const mat=basic
      ?new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})
      :new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name=name;
    mesh.receiveShadow=!basic;
    mesh.castShadow=!basic && name!=='Warped pine floor';
    mesh.userData={ownGeometry:true,ownMaterial:true,...(cutaway&&{hideInOverview:true})};
    parent.add(mesh);
  }
  return {add,box,rock,triangle,finish};
}

export function createAbandonedHouse(){
  const house=new THREE.Group();
  house.name="Cabana abandonada";
  const floor=painter(house,'Warped pine floor');
  const shell=painter(house,'Rotten walls and stonework');
  const cover=painter(house,'Cutaway ceiling and door wall',{cutaway:true});
  const objects=painter(house,'Keeper’s abandoned possessions');
  const ice=painter(house,'Moonlit broken glass',{basic:true});
  const wood=['#534940','#5e5549','#676053','#454640','#6e6554','#60594f','#515650'];
  const plaster=['#787b6c','#6d746a','#737466','#616861','#6a6f61'];
  const stone=['#545d5b','#626b65','#6e746e','#4a5555','#74776d'];
  const tar='#393831',dark='#282e2e',iron='#52615e',cloth='#4b5d5b';

  floor.box('#303635',0,-.16,0,9.68,.24,8.14);
  const joints=[-1.22,.65,-.53,1.66,-2.32];
  for(let i=0;i<25;i++){
    const z=-3.82+i*.319,j=joints[i%5],tilt=i%6===0?.012:0;
    floor.box(wood[(i*3+1)%7],(j-4.70)/2,-.038,z,j+4.69,.075,.305,tilt);
    floor.box(wood[(i*5+2)%7],(j+4.70)/2,-.038,z,4.69-j,.075,.305,-tilt);
    if(i%2===0){
      floor.box('#444540',-3.37+(i%4)*.14,.005,z+.049,.53+(i%3)*.17,.004,.017,0,.015);
      floor.box('#777365',3.34-(i%5)*.27,.005,z-.022,.51+(i%4)*.20,.004,.012,0,.012);
    }
  }
  // Old doorway mat: torn corners and fibres are flush, not collision objects.
  floor.box('#514a45',-.16,.01,2.51,1.52,.018,.69);
  floor.box('#685d50',-.18,.021,2.52,1.32,.008,.49);
  for(let i=0;i<14;i++){
    const x=-.85+i*.102;
    floor.box(i%3===0?'#766c59':'#504941',x,.014,2.15,.035,.012,.13+(i%5)*.016,0,(i%3-1)*.2);
  }

  // Patchwork limewash exposed between warped boards and old timber framing.
  function wall(target,x,z,length,angle){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    function plank(t,u,y,w,h,d,offset=0,slope=0){
      target.box(t,x+cs*u+sn*offset,y,z-sn*u+cs*offset,w,h,d,0,angle,slope);
    }
    const n=Math.ceil(length/1.9);
    for(let i=0;i<n;i++){
      const u=(i+.5)*length/n-length/2;
      plank(plaster[i%5],u,1.54,length/n+.013,2.91,.224);
      for(const [du,y,w,h] of [[-.51,1.45,.31,.22],[.40,2.28,.46,.20],[.39,.98,.31,.22]])
        plank(plaster[(i+2)%5],u+du,y,w,h,.016,.119, i%2?.06:-.08);
    }
    for(const y of [.165,1.05,2.89])plank(tar,0,y,length+.05,y<.2?.29:.15,.28,.015);
    const boardCount=Math.round(length/.31);
    for(let i=0;i<boardCount;i++){
      const h=i%7===2?.67:.86;
      plank(wood[(i+3)%7],(i+.5)*length/boardCount-length/2,.18+h/2,length/boardCount-.016,h,.08,.126,(i%3-1)*.018);
    }
    for(const u of [-length/2+.075,0,length/2-.075])plank(tar,u,1.52,.18,3.03,.31,.018);
  }
  wall(shell,0,-4,9.5,0);
  wall(shell,-4.75,0,8,Math.PI/2);
  wall(shell,4.75,0,8,-Math.PI/2);
  wall(cover,-2.79,4,3.92,Math.PI);
  wall(cover,2.79,4,3.92,Math.PI);
  cover.box(tar,0,2.44,4,1.88,.22,.43);
  cover.box(plaster[2],0,2.76,4,1.68,.45,.23);
  for(const x of [-.86,.86])cover.box(tar,x,1.17,4,.16,2.33,.35);
  cover.box(wood[3],0,3.12,0,9.68,.17,8.15);
  for(const z of [-3.31,-1.74,0,1.66,3.25])cover.box(tar,0,2.94,z,9.64,.24,.19);

  // Deep arched-looking recess, intact shutters only on one edge, asymmetric shards.
  const wx=-2.87;
  shell.box(dark,wx,1.95,-3.806,1.53,1.29,.18);
  shell.box('#434b4b',wx,1.95,-3.698,1.26,1.07,.13);
  shell.box(stone[2],wx,1.364,-3.77,1.60,.13,.40);
  shell.box(wood[3],wx,2.49,-3.68,1.48,.15,.17);
  for(const x of [wx-.69,wx+.69])shell.box(tar,x,1.94,-3.67,.16,1.22,.17);
  shell.box(tar,wx-.014,2.18,-3.62,.045,.64,.06,0,0,-.048);
  shell.box(tar,wx-.35,1.90,-3.62,.57,.057,.06,0,0,.024);
  shell.box(wood[1],wx-.91,1.94,-3.70,.26,1.02,.145,0,-.23,.065);
  for(const x of [wx-.09,wx+.19,wx+.34])
    shell.box(wood[1],x,1.44,-3.51,.11,.034,.18,0,x*1.3);
  const shard=(t,a,b,c)=>ice.triangle(t,[wx+a[0],a[1],-3.614],[wx+b[0],b[1],-3.614],[wx+c[0],c[1],-3.614]);
  shard('#719aa7',[-.60,1.45],[-.60,1.97],[-.38,1.77]);
  shard('#597887',[-.60,1.45],[-.38,1.77],[-.24,1.51]);
  shard('#759ca7',[-.08,2.46],[.14,2.47],[-.04,2.21]);
  shard('#577f91',[.42,2.46],[.59,2.47],[.59,2.12]);
  shard('#8aafb4',[.59,1.44],[.25,1.44],[.47,1.58]);

  // Collapsed bunk. No crossbeam extends into the walkable central lane.
  const bx=-3.58,bz=-2.40;
  objects.box(tar,bx,.24,bz,1.75,.14,2.24,0,.05);
  for(const dx of [-.73,.73])objects.box(wood[4],bx+dx,.59,bz-1,.13,1.15,.13,0,0,.06);
  for(const [az,h] of [[.11,.53],[-.07,.88]])objects.box(wood[0],bx,h,bz-1,1.64,.19,.10,0,0,az);
  objects.box('#6a6557',bx-.12,.34,bz-.27,1.38,.17,1.59,.06,.05,-.07);
  objects.box(cloth,bx-.09,.44,bz+.16,1.42,.042,.65,.09,.073,-.075);
  objects.box('#68736c',bx-.33,.471,bz+.36,.79,.026,.29,.1,.12,-.07);
  for(let i=0;i<5;i++)
    objects.box(wood[i],bx+.61-(i%2)*.25,.055,bz+.63+i*.09,.63,.076,.067,0,.45+i*.13);

  // Cold hearth. One worn iron grate and soot are more appropriate than an active fire.
  objects.box(stone[0],-.06,.092,-3.44,2.08,.18,1.17);
  objects.box('#282d2c',-.08,.71,-3.88,1.2,1.06,.12);
  for(let row=0;row<6;row++)for(const side of [-1,1]){
    objects.box(stone[(row+3+side)%5],-.04+side*.72,.255+row*.17,-3.66,
      .50+(row%2)*.06,.151,.52,0,(row%3-1)*.04);
  }
  objects.box(stone[3],-.05,1.30,-3.70,2.0,.20,.60,0,.023);
  for(let i=0;i<5;i++)objects.box(iron,-.5+i*.215,.24,-3.47,.034,.045,.47);
  for(let i=0;i<7;i++)objects.rock(stone[i%5],-.58+i*.18,.26,-3.62+(i%3)*.117,.11,.072,.088,i);

  // Near-empty shelving with missing middle plank and a chipped blue jug.
  for(const x of [2.40,4.28])objects.box(tar,x,1.04,-3.38,.13,2.06,.52,0,0,x<3?-.042:.027);
  for(const [x,y,w] of [[3.34,.42,1.94],[3.34,1.97,1.94],[2.82,1.13,.91],[3.87,1.28,.87]]){
    objects.box(wood[2],x,y,-3.42,w,.104,.49,0,0,.022);
  }
  objects.add(new THREE.CylinderGeometry(.12,.164,.27,9),'#637d80',2.62,1.317,-3.41,0,0,.12);
  objects.add(new THREE.CylinderGeometry(.084,.097,.071,8),'#495d61',2.59,1.47,-3.41,0,0,.12);
  objects.box(wood[5],3.75,.52,-3.46,.43,.103,.29,0,.14);
  objects.box(cloth,3.6,.58,-3.41,.44,.028,.275,0,-.16);
  objects.box(tar,3.42,.29,-2.87,.90,.14,1.06,.43,.35,.13);
  for(let i=0;i<5;i++)
    objects.rock(stone[i%5],2.53+i*.36,.065,-2.55+(i%2)*.16,.14,.073,.20,i*.63);

  // A broken writing desk facing where a keeper once watched the door.
  objects.box(wood[0],3.64,.78,.12,1.66,.14,1.10,0,-.11,.055);
  objects.box(tar,4.28,.38,.52,.13,.79,.15,0,0,-.13);
  objects.box(tar,3.02,.34,-.27,.15,.76,.135,0,0,.12);
  objects.box(tar,4.28,.39,-.29,.12,.79,.15,0,0,-.043);
  objects.box(wood[5],3.22,.087,.78,.87,.13,.26,0,.36);
  objects.box(wood[4],3.18,.12,1.11,.99,.064,.29,0,-.37);
  objects.box(wood[4],3.76,.095,1.33,.63,.08,.24,0,.51);
  objects.box('#898575',3.55,.868,.12,.33,.019,.23,0,-.42,.055);
  objects.box('#727063',3.73,.887,.19,.22,.011,.15,0,.5,.045);
  objects.box(iron,3.995,.91,-.127,.16,.14,.16,0,-.11);
  objects.box('#806e5a',3.995,.99,-.127,.101,.033,.101,0,-.11);

  for(const part of [floor,shell,cover,objects,ice])part.finish();
  return house;
}
