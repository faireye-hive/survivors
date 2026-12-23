import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surfaceElevation} from '../../world/Volcano.js';
import {KITCHEN} from '../../world/CommunityKitchen.js';
// Four static batches. Changing the village only toggles visibility, no new
// lights, actors, per-frame allocations or geometry regeneration.
export function createKitchenScenery(){
  const group=new T.Group(),mx=KITCHEN.x/50,mz=KITCHEN.y/50;
  group.name='Pátio de João';group.position.set(mx,surfaceElevation(mx,mz),mz);
  const source={box:new T.BoxGeometry(),log:new T.CylinderGeometry(.5,.5,1,8),
    pot:new T.SphereGeometry(.5,10,6),loop:new T.TorusGeometry(.5,.075,4,12),
    cone:new T.ConeGeometry(.5,1,7)};
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88}),tiers=[];
  const color=new T.Color(),matrix=new T.Matrix4(),pos=new T.Vector3(),size=new T.Vector3(),rot=new T.Quaternion(),euler=new T.Euler();
  function bake(name,draw){
    const geometries=[];
    const p=(type,hex,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
      const geo=source[type].toNonIndexed();geo.deleteAttribute('uv');
      const n=geo.attributes.position.count,colors=new Float32Array(n*3);
      color.set(hex);for(let i=0;i<n;i++)color.toArray(colors,3*i);
      geo.setAttribute('color',new T.BufferAttribute(colors,3));
      geo.applyMatrix4(matrix.compose(pos.set(x,y,z),rot.setFromEuler(euler.set(rx,ry,rz)),size.set(w,h,d)));geometries.push(geo);
    };
    draw(p);const geom=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());
    geom.computeBoundingSphere();const mesh=new T.Mesh(geom,mat);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;
    tiers.push(mesh);group.add(mesh);
  }
  bake('Braseiro e travessa',p=>{
    p('log',0x58594e,0,.13,0,1,.26,1);
    for(let i=0;i<9;i++){let a=i*2*Math.PI/9;p('box',i%2?0x978778:0x82786a,.48*Math.cos(a),.22,.48*Math.sin(a),.28,.22,.20,0,-a);}
    p('cone',0xdf7a42,0,.43,0,.48,.55,.48);p('cone',0xffbc60,.13,.41,.08,.20,.35,.20);
    for(const x of [-.45,.45])p('log',0x5a4530,x,.61,-.05,.10,1.19,.10);
    p('log',0x614c37,0,1.23,-.05,.12,1.10,.12,0,0,Math.PI/2);
    p('loop',0x4b4940,0,.94,-.04,.41,.54,.2);
    p('pot',0x3c4340,0,.68,.01,.77,.54,.77);
    p('log',0xc99752,0,.86,.01,.64,.035,.64);p('loop',0x353e37,0,.88,.01,.67,.67,.65,Math.PI/2);
    p('box',0xac7d46,-.76,.51,-.16,.5,.09,.56);
    p('log',0x7d583e,-.76,.27,-.16,.36,.50,.36);p('log',0xd1bd7b,-.8,.62,-.16,.33,.12,.34);
  });
  const tx=1.70,tz=-.13;
  bake('Mesa comprida',p=>{
    for(let i=-1;i<=1;i++)p('box',i===0?0xc7a06b:0xb48a5e,tx,.80,tz+i*.205,1.78,.095,.195);
    for(const x of [-.68,.68])for(const z of [-.19,.19])p('box',0x765b42,tx+x,.42,tz+z,.12,.83,.13);
    p('box',0x7c6448,tx,.27,tz,1.43,.10,.11);
    p('box',0x557b70,tx,.856,tz,.4,.016,.6);
    // A blue, three-drop serving platter foreshadows the Gruta do Eco recipe.
    p('log',0xe3c18b,tx,.875,tz+.13,.34,.025,.19);
    for(const dx of [-.085,0,.085])p('log',0x426b78,tx+dx,.891,tz+.14,.046,.014,.067);
    for(const x of [-.52,0,.52]){p('pot',0xc18b6a,tx+x,.89,tz,.23,.13,.23);p('log',0xd8ae62,tx+x,.942,tz,.20,.017,.20);}
  });
  bake('Bancos para o bairro',p=>{
    for(const z of [-.56,.56]){
      p('box',0xa48153,tx,.42,tz+z,1.73,.1,.26);
      for(const x of [-.61,.61])p('box',0x705641,tx+x,.20,tz+z,.15,.40,.18);
    }
  });
  bake('Toldo de lona',p=>{
    for(const x of [-1,1])for(const z of [-.69,.69])p('log',0x715338,tx+x,1.05,tz+z,.09,2.1,.09);
    for(let i=0;i<5;i++)for(const side of [-1,1])p('box',i%2?0xe1c78c:0x658275,tx+(i-2)*.42,2.13,tz+side*.38,.425,.045,.82,side*.18);
    for(let i=0;i<7;i++)p('cone',i%2?0xf0d493:0x658275,tx+(i-3)*.27,1.96,tz+.79,.24,.23,.08,Math.PI);
  });
  Object.values(source).forEach(g=>g.dispose());let current=-1;
  return {group,update(tier){if(tier===current)return;current=tier;tiers.forEach((m,i)=>{m.visible=i<=tier;});},
    dispose(){group.removeFromParent();tiers.forEach(m=>m.geometry.dispose());mat.dispose();}};
}
