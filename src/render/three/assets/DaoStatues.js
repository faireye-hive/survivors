import * as T from 'three';
import {compileModel,group,part} from '../Models.js';

const limestone={
  robe:'#8a9384', fold:'#a2a694', face:'#aaa895', edge:'#969783',
  plinth:'#757d70', break:'#656b5a', crease:'#515a4e', moss:'#5d7058',
};

function carving(root,color,profile,zFactor=1,foldDepth=0,shift=0,arc=[0,Math.PI*2]){
  const g=new T.LatheGeometry(profile.map(([radius,y])=>new T.Vector2(radius,y)),18,...arc);
  const p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(x,z),r=Math.hypot(x,z);
    const f=r>0?1+foldDepth*(Math.cos(a*7+y*.8)*.67+Math.sin(a*4+y*2.5)*.33):1;
    p.setXYZ(i,x*f,y,z*f*zFactor+shift);
  }
  g.computeVertexNormals();
  const m=part(root,'round',color);m.geometry=g;m.userData.ownGeometry=true;return m;
}
function armSegment(root,color,a,b,width,depth){
  const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v),p=v.clone().lerp(w,.5);
  const m=part(root,'round',color,p.toArray(),[width,d.length()*1.20,depth]);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  return m;
}
function stroke(root,color,a,b,width){
  const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v),p=v.clone().lerp(w,.5);
  const m=part(root,'cylinder',color,p.toArray(),[width,d.length()+.002,width]);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  return m;
}
function fragment(root,color,xyz,dims,tilt){
  const m=part(root,'shard',color,xyz,dims);
  m.rotation.set(tilt*.43,tilt,tilt*.59);
  return m;
}
function stoneFace(root,y,z){
  const head=group(root,[.045,y,z]);head.rotation.x=.32;head.rotation.z=-.10;
  part(head,'round',limestone.face,[0,.025,0],[.43,.56,.38]);
  part(head,'round',limestone.face,[0,-.084,.034],[.32,.34,.33]);
  const hood=carving(head,limestone.robe,[[.19,-.09],[.24,.065],[.23,.19],[.155,.28],[0,.295]],.98,.043,-.032,[.92,Math.PI*2-1.84]);
  hood.rotation.z=.13;
  part(head,'sphere',limestone.edge,[.028,-.037,.195],[.077,.14,.100]).rotation.x=-.16;
  for(const x of [-.088,.096]){
    stroke(head,limestone.crease,[x-.032,.010,.194],[x+.032,.009,.195],.008);
    part(head,'sphere',limestone.edge,[x,.043,.187],[.092,.040,.039]).rotation.z=x<0?-.13:.13;
  }
  stroke(head,limestone.break,[-.04,-.096,.201],[.049,-.101,.196],.006);
  // The hood's missing corner has a rough, exposed stone surface.
  fragment(head,limestone.break,[-.183,.147,.050],[.089,.077,.081],1.1);
  compileModel(head);
}
function plinth(root){
  carving(root,limestone.plinth,[[0,-.16],[.69,-.16],[.73,-.09],[.69,.07],[.61,.105]],.77,.095);
  carving(root,limestone.edge,[[0,.086],[.61,.086],[.64,.12],[.61,.23],[.57,.28],[0,.28]],.75,.077);
  fragment(root,limestone.break,[.51,.107,.249],[.19,.11,.17],.66);
  fragment(root,limestone.moss,[-.58,.013,.27],[.16,.052,.133],.16);
}

export function addDaoStatue(target,kind){
  const root=group(target);
  root.name=kind==='dao'?'Escultura partida · Dao':'Escultura partida · Imortalidade';
  plinth(root);
  if(kind==='dao'){
    // Seated back on the heels, the intact sleeve reaches the forecourt.
    carving(root,limestone.robe,[[0,.235],[.51,.245],[.53,.40],[.49,.56],[.34,.71],
      [.30,.92],[.36,1.13],[.35,1.30],[.23,1.42],[.11,1.46],[0,1.46]],.82,.105,-.083);
    for(const x of [-.26,.26]){
      part(root,'round',limestone.fold,[x,.39,.25],[.45,.30,.52]).rotation.y=x<0?-.32:.32;
    }
    armSegment(root,limestone.robe,[-.24,1.27,.01],[-.40,.85,.14],.28,.27);
    armSegment(root,limestone.fold,[-.39,.86,.12],[-.51,.43,.46],.225,.23);
    part(root,'round',limestone.face,[-.489,.370,.49],[.19,.109,.28]).rotation.y=.19;
    armSegment(root,limestone.fold,[.26,1.30,-.06],[.40,1.00,.11],.25,.24);
    // Absent forearm: damp exposed fracture, not a painted silhouette.
    fragment(root,limestone.break,[.407,.960,.118],[.177,.159,.164],.71);
    fragment(root,limestone.edge,[.42,.307,.291],[.17,.09,.23],.53);
    part(root,'round',limestone.edge,[.013,1.445,.05],[.23,.23,.24]);
    stoneFace(root,1.585,.098);
    stroke(root,limestone.edge,[-.18,1.344,.146],[.073,1.148,.217],.044);
    stroke(root,limestone.fold,[.075,1.152,.217],[.177,.97,.168],.030);
  }else{
    // Full-length fluted robe, intact offering and broken neck above it.
    carving(root,limestone.robe,[[0,.25],[.48,.26],[.53,.37],[.48,.67],[.44,.97],
      [.34,1.21],[.32,1.52],[.38,1.85],[.46,2.00],[.36,2.10],[.19,2.17],
      [.128,2.17],[.114,2.275],[0,2.302]],.73,.115,-.036);
    fragment(root,limestone.break,[.019,2.272,-.034],[.233,.153,.160],.8);
    fragment(root,limestone.edge,[-.066,2.306,-.056],[.127,.125,.127],.42);
    for(const s of [-1,1]){
      armSegment(root,limestone.robe,[s*.331,2.018,-.024],[s*.50,1.63,.107],.305,.29);
      armSegment(root,limestone.fold,[s*.477,1.676,.108],[s*.302,1.586,.444],.245,.254);
      part(root,'round',limestone.face,[s*.277,1.59,.447],[.20,.144,.18]).rotation.y=-s*.52;
    }
    const bowl=carving(root,limestone.edge,[[0,1.541],[.12,1.549],[.22,1.603],[.285,1.688],
      [.266,1.690],[.206,1.625],[.117,1.577],[0,1.577]],.87,.015,.438);
    bowl.rotation.y=.045;bowl.position.y=.033;
    stroke(root,limestone.crease,[.106,1.699,.644],[.13,1.659,.610],.010);
    stroke(root,limestone.crease,[.13,1.659,.610],[.104,1.633,.581],.009);
    stroke(root,limestone.fold,[-.265,2.06,.131],[.119,1.854,.239],.055);
    stroke(root,limestone.edge,[.117,1.852,.239],[.29,1.772,.171],.038);
    fragment(root,limestone.break,[.28,.35,.348],[.20,.12,.16],.55);
  }
  compileModel(root);
  return root;
}
