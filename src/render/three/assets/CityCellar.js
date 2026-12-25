import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CELLAR_BOUNDS as B,CELLAR_STAIRS as S} from '../../../world/CityHousing.js';

// Geometry is batched by surface material. Reused across 13 houses; no
// dynamic shadow maps or thousands of loose boxes in each instance.
export function createCityCellar(){
 const scene=new T.Scene(),room=new T.Group(),cutaway=[],batches=new Map();
 scene.background=new T.Color('#211e1a');scene.name='Porão do Santuário';scene.add(room);
 const material=(color,roughness=.9,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const stone=['#9b9585','#938979','#a8a091','#847e72'].map(c=>material(c)),mortar=material('#534f46'),earth=material('#72664f'),oak=material('#a27546'),timber=material('#5a422e'),dark=material('#382d22'),iron=material('#3b4141',.55,.45),linen=material('#b7a17c'),green=material('#8b8e52'),red=material('#ae714c'),gold=material('#ab8652',.65,.3),amber=new T.MeshStandardMaterial({color:'#ffd59b',emissive:'#f7ad4d',emissiveIntensity:1.6});
 function add(g,m,x,y,z,rx=0,ry=0,rz=0,roof=false){
  if(g.index){const indexed=g;g=indexed.toNonIndexed();indexed.dispose();}
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));
  const key=String(m.id)+':'+roof;let batch=batches.get(key);if(!batch)batches.set(key,batch={m,roof,gs:[]});batch.gs.push(g);
 }
 const box=(x,y,z,w,h,d,m,ry=0,roof=false)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,0,ry,0,roof);
 const cyl=(x,y,z,r1,r2,h,m)=>add(new T.CylinderGeometry(r1,r2,h,12),m,x,y,z);
 const ball=(x,y,z,a,b,c,m)=>{
  const g=new T.IcosahedronGeometry(1,1);g.scale(a,b,c);add(g,m,x,y,z);
 };
 const beam=(a,b,w,m)=>{
  const v=new T.Vector3(...b).sub(new T.Vector3(...a));const g=new T.BoxGeometry(w,v.length(),w);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));
  const p=new T.Vector3(...a).addScaledVector(v,.5);add(g,m,p.x,p.y,p.z);
 };
 // True enclosure and earthen tiles with irregular limestone masonry.
 box(0,-.14,.12,6.8,.27,7.7,earth);
 for(let i=0;i<10;i++)for(let j=0;j<11;j++){
  const x=-3.25+(i+.5)*.65,z=B.top+(j+.5)*.67;
  box(x,-.018,z,.632,.036,.65,stone[(i*3+j*5)%4]);
 }
 for(const s of [-1,1])box(s*3.44,1.37,.12,.28,2.74,7.74,mortar);
 box(0,1.37,-3.74,6.88,2.74,.28,mortar);
 box(-2.16,1.37,3.97,2.57,2.74,.28,mortar);box(2.16,1.37,3.97,2.57,2.74,.28,mortar);
 function wallCourses(a,b,z,axis,inside){
  const along=b-a;
  for(let j=0;j<8;j++){
   const y=.17+j*.34;
   for(let i=0;i<Math.ceil(along/.66)+1;i++){
    const l=Math.max(a,a+(i-(j%2)*.5)*.66),r=Math.min(b,a+(i+1-(j%2)*.5)*.66);
    if(r-l<.04)continue;
    const m=stone[(i*7+j*3+axis)%4];
    if(!axis)box((l+r)/2,y,z,r-l-.025,.318,.12,m);
    else box(z,y,(l+r)/2,.12,.318,r-l-.025,m);
   }
  }
 }
 wallCourses(B.left,B.right,-3.60,0);wallCourses(B.top,B.bottom,-3.30,1);wallCourses(B.top,B.bottom,3.30,1);
 wallCourses(-3.3,-.93,3.85,0);wallCourses(.93,3.3,3.85,0);
 // Timber ceiling leaves an actual open shaft over all of the steps.
 box(0,2.71,-1.4,6.78,.18,4.4,timber,0,true);
 for(const s of [-1,1])box(s*2.17,2.71,2.29,2.42,.18,3.0,timber,0,true);
 for(let z=-3.4;z<.5;z+=1.05)box(0,2.57,z,6.67,.22,.19,dark,0,true);
 for(const s of [-1,1]){box(s*2.35,2.57,1.8,1.94,.22,.20,dark,0,true);box(s*1.05,3.72,2.92,.28,2.05,2.16,mortar,0,true);}
 box(0,4.69,3.9,2.35,.17,1.08,timber,0,true);
 // 15 runnable stairs. Collision uses the same run/height and flank bounds.
 const step=(S.end-S.start)/S.treads,rise=S.height/S.treads;
 for(let i=0;i<S.treads;i++){
  const h=rise*(i+1),z=S.start+(i+.5)*step;
  box(0,h/2,z,S.right-S.left,h,step+.003,oak);
  box(0,h-.028,z-step/2+.02,1.63,.056,.055,timber);
 }
 for(const sign of [-1,1]){
  const x=sign*.91;
  box(x,.45,1.03,.19,.90,.16,timber);
  for(let i=0;i<=4;i++){
   const z=1.10+i*.62,y=(z-S.start)/(S.end-S.start)*S.height;
   box(x,y/2,z,.19,y+.04,.19,timber);
   box(x,y+.47,z,.085,.94,.085,timber);
  }
  beam([x,1.2,1.12],[x,3.52,3.71],.10,oak);
 }
 // Door frame at the upper landing; a visible dark hatch opening behind.
 box(0,3.45,3.94,1.63,1.75,.16,dark);
 for(const x of [-.92,.92])box(x,3.63,3.81,.17,2.00,.22,oak);
 box(0,4.66,3.81,2.03,.18,.25,oak);
 // Storage on collision-defined side bays and back wall.
 function shelf(x,z){
  for(const xx of [x-.31,x+.31])for(const zz of [z-1.28,z+1.28])box(xx,.94,zz,.10,1.88,.10,dark);
  for(const y of [.23,.78,1.34,1.88])box(x,y,z,.73,.085,2.69,oak);
  for(let i=0;i<5;i++){
   const zz=z-1.03+i*.51;
   cyl(x,.42,zz,.14,.11,.32,i%2?red:green);
   cyl(x,.59,zz,.09,.09,.045,dark);
   box(x,.97,zz,.45,.28,.38,timber);
   for(const j of [-1,1])box(x,.99,zz+j*.145,.46,.06,.06,oak);
   ball(x,1.56,zz,.22,.19,.21,linen);
  }
 }
 shelf(-2.75,-1.72);shelf(2.76,-1.82);
 function barrel(x,z,r=.41){
  // Three stacked taper bands give an obvious bulged silhouette.
  cyl(x,.14,z,r,r*.83,.28,oak);cyl(x,.42,z,r,r,.28,oak);cyl(x,.70,z,r*.83,r,.28,oak);
  for(const y of [.16,.42,.68])cyl(x,y,z,r*1.02,r*1.02,.048,iron);
  cyl(x,.858,z,r*.84,r*.84,.045,dark);
  for(let i=-2;i<=2;i++)box(x+i*.12,.886,z,.020,.012,Math.sqrt((r*.76)**2-(i*.12)**2)*2,oak);
  box(x,.86,z,.18,.03,.18,iron);
 }
 barrel(-2.60,3.10,.46);barrel(-2.54,2.11,.40);barrel(2.57,3.05,.47);
 for(const z of [2.03,2.50])ball(2.57,.39,z,.42,.39,.31,linen);
 box(0,.42,-3.03,2.45,.12,.65,oak);
 for(const x of [-1.06,1.06])for(const z of [-3.25,-2.81])box(x,.2,z,.12,.4,.12,timber);
 for(let i=0;i<10;i++)ball(-.80+(i%5)*.32,.61,-3.11+Math.floor(i/5)*.20,.15,.105,.14,i%3?green:red);
 // Closed supply chest set against the rear wall; no duplicated rewards.
 box(.86,.22,-3.15,.68,.40,.45,oak);box(.86,.44,-3.15,.72,.10,.48,timber);
 for(const x of [.64,1.08])box(x,.25,-2.91,.09,.49,.045,iron);box(.86,.35,-2.89,.13,.14,.045,gold);
 // Warm subtle light pools, no shadows. Lanterns affixed overhead.
 for(const [x,z] of [[-2.1,.6],[2.1,-2.4]]){
  box(x,2.23,z,.24,.045,.24,iron);box(x,2.05,z,.17,.27,.17,amber);box(x,1.89,z,.24,.05,.24,iron);
  const lamp=new T.PointLight('#ffbf76',12,5.3,2);lamp.position.set(x,1.93,z);room.add(lamp);
 }
 scene.add(new T.HemisphereLight('#e9d8bd','#7a6957',1.2));
 const light=new T.DirectionalLight('#fde4bb',.9);light.position.set(3,8,4);scene.add(light);
 for(const {m,roof,gs} of batches.values()){
  const mesh=new T.Mesh(mergeGeometries(gs),m);mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;room.add(mesh);
  if(roof)cutaway.push(mesh);gs.forEach(g=>g.dispose());
 }
 return {scene,room,cutaway,cellar:true};
}
