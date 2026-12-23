import * as T from 'three';
import {AERIE_NAME,NEST,MATRIARCH} from '../../../../world/DragonAerie.js';
import {basaltBatch} from './stone.js';
import {loadedDragonArt} from './Delivery.js';

export function createDragonVault(){
  const {vault}=loadedDragonArt();
  const room=new T.Group();room.name=AERIE_NAME;
  const cave=basaltBatch('Basalto, cascas e três asas',vault.Cave);
  const roof=basaltBatch('Abóbada vulcânica',vault.Roof);
  roof.userData.explorationRoof=true;room.add(cave,roof);
  return room;
}
export function inhabitDragonVault(room){
  const {createDragonFamilyMember:createMember,animateDragonFamilyMember:animateMember,
    disposeDragonFamilyMember,disposeDragonFamilyResources}=loadedDragonArt();
  const roster=[
    {name:'Matriarca de Brasa',...MATRIARCH},
    {name:'Filhote de cobre',x:NEST.x+.48,z:NEST.z-.94,size:2.8,yaw:-.30},
    {name:'Filhote de jade',x:NEST.x-.85,z:NEST.z+.90,size:2.32,yaw:-1}
  ].map((s,i)=>{
    const model=createMember(T,{juvenile:i>0});model.name=s.name;
    model.scale.setScalar(s.size);model.position.set(s.x,0,s.z);model.rotation.y=s.yaw;
    room.add(model);return {...s,model};
  });
  const warnings=new T.Mesh(new T.RingGeometry(NEST.radius-.11,NEST.radius+.04,48),
    new T.MeshBasicMaterial({color:'#e9ad6c',side:T.DoubleSide,transparent:true,opacity:.63,depthWrite:false}));
  warnings.name='Aviso da matriarca';warnings.rotation.x=-Math.PI/2;warnings.visible=false;
  warnings.position.set(NEST.x,.052,NEST.z);warnings.userData.ownGeometry=warnings.userData.ownMaterial=true;
  room.add(warnings);
  room.userData.updateFamily=(time,reduced,guard)=>{
    const t=reduced?0:time;
    warnings.visible=guard>0;
    for(const [i,s] of roster.entries()){
      const young=i>0,phase=t*.37+i*1.72,move=young&&!reduced&&!guard;
      // Youngsters play or sleep within the nest. They never join the combat
      // spawn pool and no creature tracks the player beyond this chamber.
      const play=move?Math.max(0,Math.sin(phase*.56)):0,walks=play>.12;
      if(young){
        s.model.position.set(s.x+play*.24*(1-Math.cos(phase)),0,s.z+play*.13*Math.sin(phase));
        s.model.rotation.y=s.yaw+play*.37*Math.sin(phase);
      }
      const mode=guard?(young?'idle':'warn'):young?(walks?'walk':'sleep'):'idle';
      animateMember(s.model,{time:t+i*.71,mode,reducedMotion:reduced});
    }
  };
  room.userData.disposeFamily=()=>{
    for(const {model} of roster)disposeDragonFamilyMember(model);
    disposeDragonFamilyResources(T);
  };
  room.userData.updateFamily(0,false,0);
}
