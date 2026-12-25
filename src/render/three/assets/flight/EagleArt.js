import * as T from 'three';
import raw from './EagleMesh.js';
import {AERIAL_SURVEY_SITES} from '../../../../world/AerialSurvey.js';
import {ROOST,MARKS,trackPoint} from '../../../../world/SunsetFlight.js';
import {surfaceElevation} from '../../../../world/Volcano.js';
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function ints(s,signed) {const b=bytes(s),dv=new DataView(b.buffer);return (signed?Int16Array:Uint16Array).from({length:b.length/2},(_,i)=>signed?dv.getInt16(i*2,true):dv.getUint16(i*2,true));}
export function eagle(){
  const geom=new T.BufferGeometry(),pos=Float32Array.from(ints(raw.p,true),n=>n/4096),labels=bytes(raw.c),joints=bytes(raw.j);
  const idx=new Uint8Array(labels.length*4),w=new Uint8Array(idx.length),colors=new Float32Array(pos.length),inks=raw.colors.map(h=>new T.Color('#'+h));
  for(let i=0;i<labels.length;i++){idx[4*i]=joints[i];w[4*i]=255;inks[labels[i]].toArray(colors,3*i);}
  geom.setAttribute('position',new T.BufferAttribute(pos,3));geom.setAttribute('color',new T.BufferAttribute(colors,3));geom.setAttribute('skinIndex',new T.BufferAttribute(idx,4));
  geom.setAttribute('skinWeight',new T.BufferAttribute(w,4,true));geom.setIndex(new T.BufferAttribute(ints(raw.i,false),1));
  geom.computeVertexNormals();geom.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide});
  const mesh=new T.SkinnedMesh(geom,mat),by={},bones=[],root=new T.Group();mesh.castShadow=true;root.add(mesh);
  for(const [name,parent,x,y,z] of raw.bones){
    const b=new T.Bone(),p=raw.bones[parent];b.name=name;b.position.set(x-(p?.[2]??0),y-(p?.[3]??0),z-(p?.[4]??0));
    (parent<0?mesh:bones[parent]).add(b);bones.push(b);by[name]=b;
  }
  mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.boundingSphere=geom.boundingSphere.clone();mesh.boundingSphere.radius*=1.35;
  root.userData.bones=by;root.userData.mesh=mesh;return root;
}
export function poseEagle(bird,t,airborne,reduced=false){
  const b=bird.userData.bones,amp=reduced?.10:1,phase=t*4.5,beat=Math.sin(phase),glide=(1+Math.cos(t*.71))*.5;
  for(const [suffix,s] of [['L',-1],['R',1]]){
    const w=b['wing'+suffix],tip=b['hand'+suffix];
    w.rotation.set(0,s*(airborne?.045:.89),s*(airborne?.06+beat*.35*amp*glide:-.47));
    tip.rotation.set(0,s*(airborne?.025:1.12),s*(airborne?.03+Math.sin(phase-.82)*.22*amp*glide:-.15));
    b['leg'+suffix].rotation.x=airborne?.95:0;
  }
  b.head.rotation.set(.025*amp*Math.sin(t*1.6),.12*amp*Math.sin(t*.70),0);b.tail.rotation.x=airborne?-.1+.035*amp*beat:0;
}
export function createEagleRoost(){
  const root=new T.Group(),stand=new T.Group(),bird=eagle(),gates=new T.Group(),markers=new T.Group(),created=new Set();root.name='Poleiro do Poente';root.add(stand,bird,gates,markers);
  const add=(parent,g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);created.add(g);created.add(m);return o;};
  const ink=c=>new T.MeshStandardMaterial({color:c,roughness:.85});
  const stone=ink(0x91816d),wood=ink(0x76533a),brass=ink(0xe0b973),blue=ink(0x39666a),rock=new T.DodecahedronGeometry(1,0),bar=new T.CylinderGeometry(.085,.11,1,8);
  stand.position.set(ROOST.x,surfaceElevation(ROOST.x,ROOST.z),ROOST.z);
  const platform=add(stand,rock,stone,0,.23,.02);platform.scale.set(1.91,.60,1.37);
  const pole=add(stand,bar,wood,-1.55,1.22,-.14);pole.scale.y=2.45;
  const pennon=add(stand,new T.BoxGeometry(.67,.40,.035),blue,-1.24,2.14,-.13);pennon.rotation.z=-.12;
  add(stand,new T.SphereGeometry(.11,8,6),brass,-1.55,2.52,-.14);
  const border=new T.TorusGeometry(2.65,.075,6,36,Math.PI*1.86),markerMat=new T.MeshStandardMaterial({color:0xffdc8b,emissive:0xe29837,emissiveIntensity:.46,roughness:.7});
  for(const m of MARKS){const p=trackPoint(m.at,m.offset),o=add(gates,border,markerMat,p.x,surfaceElevation(p.x,p.z)+m.height+1.4,p.z);o.rotation.order='YXZ';o.rotation.y=p.yaw;o.rotation.z=-Math.PI*.37;}
  // The survey targets have blue crosshairs at rider eye level and a thin
  // vertical beacon pointing to the actual object beneath. These are not wind
  // rings: the user must slow down and hover in their capture volume.
  const cross=new T.TorusGeometry(2.4,.045,5,24),core=new T.OctahedronGeometry(.34,0),shaft=new T.CylinderGeometry(.019,.019,1,5);
  AERIAL_SURVEY_SITES.forEach(site=>{
    const group=new T.Group(),ground=surfaceElevation(site.x,site.z),y=ground+site.height+2;
    group.position.set(site.x,y,site.z);group.name=site.name;markers.add(group);
    const m=new T.MeshBasicMaterial({color:site.color,fog:false,toneMapped:false});
    const r=add(group,cross,m,0,0,0);r.rotation.x=Math.PI/2;
    const r2=add(group,cross,m,0,0,0);r2.rotation.y=Math.PI/2;
    add(group,core,m,0,2.85,0);
    const beam=add(group,shaft,m,0,-site.height*.5-1,0);beam.scale.y=site.height;
  });
  // A distant, non-interactive aerial panorama closes the finite tile pool at
  // altitude. Two static indexed ridgelines; no extra terrain tiles or actors.
  const sky=new T.Group(),positions=[],colors=[],indices=[];root.add(sky);
  for(let layer=0;layer<2;layer++){
    const r=layer?56:68,baseColor=new T.Color(layer?0x87948e:0x99a6a1),tipColor=new T.Color(layer?0x768a87:0x8a9d99);
    for(let i=0;i<=120;i++){
      const a=i*Math.PI/60,h=5+layer+1.6*Math.sin(5*a+.6*layer)+1.9*Math.sin(8*a+layer)+1.1*Math.cos(21*a);
      for(const [y,c] of [[-12,baseColor],[h,tipColor]]){positions.push(r*Math.sin(a),y,r*Math.cos(a));colors.push(c.r,c.g,c.b);}
      if(i){const j=layer*242+i*2;indices.push(j-2,j-1,j,j,j-1,j+1);}
    }
  }
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(positions,3));rg.setAttribute('color',new T.Float32BufferAttribute(colors,3));rg.setIndex(indices);
  const ridges=new T.Mesh(rg,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));sky.add(ridges);created.add(rg);created.add(ridges.material);
  const haze=new T.Mesh(new T.CircleGeometry(74,64),new T.MeshBasicMaterial({color:0x83998e,fog:false,toneMapped:false}));
  haze.rotation.x=-Math.PI/2;haze.position.y=-1.1;sky.add(haze);created.add(haze.geometry);created.add(haze.material);
  const white=new T.Color(0xffffff);let placard;const surveyLabels=[];
  function update(game,renderer,first){
    const f=game.eagleFlight,near=game.villageActive&&!game.interior&&Math.hypot(game.player.x/50-ROOST.x,game.player.y/50-ROOST.z)<33;
    sky.visible=!!f;
    root.visible=!!f||near;if(!root.visible)return;
    const time=f?.time??(game.worldTime||0),reduced=Boolean(renderer.motionPreference?.matches);
    if(!placard&&renderer.label){placard=renderer.label('Poleiro do Poente',3.1,.28,'#ffdfa4');placard.position.set(-.64,3.43,0);stand.add(placard);created.add(placard.material);}
    if(placard)placard.visible=!f&&Math.hypot(game.player.x/50-ROOST.x,game.player.y/50-ROOST.z)>3.1;
    stand.visible=near;gates.visible=!!f&&f.phase==='cruise';if(f)gates.children.forEach((g,i)=>g.visible=!(f.crossed&(1<<i)));
    markers.visible=!!f&&f.phase==='cruise'&&f.surveyEnabled;
    if(markers.visible)markers.children.forEach((group,i)=>{
      group.visible=!(f.surveyMask&(1<<i));
      if(!surveyLabels[i]&&renderer.label){const s=AERIAL_SURVEY_SITES[i],label=renderer.label(s.name+' · '+s.height+' m',5,.49,'#c4f4ff');label.position.y=3.75;label.material.fog=false;group.add(label);surveyLabels[i]=label;created.add(label.material);}
    });
    poseEagle(bird,time,!!f,reduced);
    const x=f?.x??ROOST.x,z=f?.z??ROOST.z,y=surfaceElevation(x,z)+(f?.height??.78),yaw=f?.yaw??-.95;
    bird.position.set(x,y,z);bird.rotation.order='YXZ';bird.rotation.set(0,yaw,f?.bank??0);
    if(!f)return;
    sky.position.set(x,0,z);renderer.scene.fog.near=20;renderer.scene.fog.far=48;
    // The palette is owned by the clock; never paint a daytime sky over night.
    haze.material.color.copy(renderer.scene.fog.color);
    ridges.material.color.copy(renderer.scene.fog.color).lerp(white,.45);
    const dx=Math.sin(yaw),dz=Math.cos(yaw),hero=renderer.hero;
    // The hero rig's origin is at the soles; put hips in the saddle, not feet on its back.
    if(hero){
      hero.position.set(x-.23*dx,y+1.14,z-.23*dz);hero.userData.playerMarker.visible=false;
      const r=hero.userData.rig,model=hero.userData.model;if(model)model.rotation.y=yaw;
      if(r){for(const [a,s] of [['left',-1],['right',1]]){r[a].rotation.x=-.9;r[a].rotation.z=s*.38;}
        for(const k of ['kneeL','kneeR'])r[k].rotation.x=1.3;for(const k of ['armL','armR'])r[k].rotation.x=-.53;
        for(const k of ['forearmL','forearmR'])r[k].rotation.x=-.65;}
    }
    const cam=renderer.camera;
    if(first){
      const a=game.gaze.yaw,p=game.gaze.pitch,ex=x-.19*dx,ez=z-.19*dz,ey=y+3.12;cam.position.set(ex,ey,ez);cam.lookAt(ex+Math.sin(a)*Math.cos(p),ey+Math.sin(p),ez-Math.cos(a)*Math.cos(p));
    }else{
      // Shoulder/chase view shows rider + bird and the next air current.
      const gap=cam.aspect<.80?11.8:9.6;cam.position.set(x-dx*gap,y+4.8,z-dz*gap);cam.lookAt(x+dx*3.5,y+1.1,z+dz*3.5);
    }
    // The terrain camera is replaced here; center the terrestrial sky on the
    // actual airborne camera rather than the earlier ground view.
    renderer.valleySky?.root.position.copy(cam.position);
    cam.updateMatrixWorld(true);
  }
  return {root,update,dispose(){
    const m=bird.userData.mesh;m.skeleton.dispose();m.geometry.dispose();m.material.dispose();
    for(const resource of created)resource.dispose();root.removeFromParent();
  }};
}

