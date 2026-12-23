// Hand-authored archaeological props: bell founder's section, iron stretcher
// carriage, garden bed and dew still. All pieces share one opaque draw call.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {BELL_SITES} from '../../../world/CinderBell.js';
const copper='#b77748',lip='#e5b679',verd='#648979',bronze='#8c744d',soot='#3f3d47',iron='#5c5860',stone='#68616a',light='#c4b39c',linen='#e0c8a4',blue='#5c99b5',water='#84c5ba';
function sculpt(){
 const out=[];let origin=[0,0,0];
 const put=(g,c,x,y,z,quat)=>{
   const flat=g.index?g.toNonIndexed():g;if(g!==flat)g.dispose();
   flat.deleteAttribute('uv');flat.clearGroups();if(quat)flat.applyQuaternion(quat);
   flat.translate(x+origin[0],y+origin[1],z+origin[2]);
   const rgb=new T.Color(c),buf=new Float32Array(flat.attributes.position.count*3);
   for(let i=0;i<buf.length;i+=3)rgb.toArray(buf,i);
   flat.setAttribute('color',new T.BufferAttribute(buf,3));out.push(flat);
 };
 const box=(x,y,z,w,h,d,c,ay=0)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,new T.Quaternion().setFromEuler(new T.Euler(0,ay,0)));
 const spin=(x,y,z,curve,c,n=24)=>put(new T.LatheGeometry(curve.map(([r,h])=>new T.Vector2(r,h)),n),c,x,y,z);
 const rod=(a,b,r,c,edges=8)=>{
   const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p),h=d.length();
   const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());p.lerp(q,.5);
   put(new T.CylinderGeometry(r,r,h,edges),c,p.x,p.y,p.z,rot);
 };
 const path=(points,r,c)=>points.slice(1).forEach((p,i)=>rod(points[i],p,r,c));
 const rope=(a,b,sag,r,c,steps=14)=>{
   const p=new T.Vector3(...a),q=new T.Vector3(...b),points=[];
   for(let i=0;i<=steps;i++){const t=i/steps,v=p.clone().lerp(q,t);v.y-=sag*4*t*(1-t);points.push(v.toArray());}path(points,r,c);
 };
 const end=()=>{const g=mergeGeometries(out);for(const f of out)f.dispose();return g;};
 return {box,rod,spin,path,rope,end,at:(x,y,z)=>{origin=[x,y,z];}};
}
function installFrame(s){
 const {box,rod,spin,path,rope}=s;
 const q=BELL_SITES.tower;s.at(q.x,q.level,q.z-1.05);
 for(const k of [-1,1]){
   box(k*.91,.116,0,.72,.24,.83,stone);box(k*.91,.30,0,.53,.16,.66,iron);
   rod([k*1.02,.34,-.15],[k*.81,2.94,-.04],.13,soot);
   rod([k*1.01,.34,.22],[k*.82,2.91,.04],.085,bronze);
   rod([k*.85,1.96,-.08],[k*.21,2.87,-.08],.065,copper);
   box(k*.88,2.11,-.04,.32,.12,.38,lip);
 }
 box(0,2.96,0,2.30,.19,.36,iron);box(0,3.07,0,2.38,.05,.42,bronze);
 for(const k of [-1,1])rod([k*.19,2.57,0],[k*.20,2.86,0],.047,copper);
 // Revolved hollow bell with a turned sound bow, lip and patinated shoulder.
 spin(0,1.52,0,[[.51,.13],[.56,.10],[.59,.13],[.59,.20],[.51,.25],[.457,.37],[.389,.66],[.354,.84],[.28,.94],[.19,1.00],[.072,1.00],[.072,.92],[.276,.85],[.335,.66],[.399,.40],[.48,.23],[.51,.13]],verd,38);
 spin(0,1.52,0,[[.573,.15],[.606,.159],[.606,.19],[.575,.197]],lip,38);
 spin(0,1.52,0,[[.380,.735],[.390,.747],[.384,.775],[.366,.779]],bronze,36);
 spin(0,1.52,0,[[.39,.678],[.398,.686],[.396,.703],[.387,.704]],copper,36);
 rod([0,1.95,0],[0,1.52,0],.041,iron);spin(0,1.43,0,[[.01,0],[.095,.059],[.105,.111],[.065,.155]],blue,14);
 const dart=[[.12,1.68,.568],[.056,1.827,.517],[.106,1.905,.466],[.064,2.023,.422]];
 path(dart,.009,'#403f40');
 rope([.06,1.59,.10],[.60,.71,.29],.06,.026,blue);rope([.58,.70,.29],[.68,.47,.32],.022,.040,blue);
 box(-.53,.482,.39,.70,.11,.55,stone);box(-.53,.553,.39,.60,.026,.45,'#af9e7d');
 for(let i=0;i<5;i++)box(-.54+(i%2)*.016,.573,.26+i*.057,.36+.14*Math.sin(i*.9),.01,.012,soot);
}
function relics(s){
 const {box,rod,spin,rope}=s;
 const d=BELL_SITES.dock;s.at(d.x,d.level,d.z-.86);
 // A full-length evacuation frame. One empty stirrup and blue binding remain.
 for(const x of [-.45,.45]){
   rod([x,.46,-1.06],[x,.48,.98],.054,copper);
   for(const z of [-.63,.56])rod([x,.10,z],[x,.48,z],.055,iron);
 }
 for(const z of [-.78,.72])rod([-.45,.46,z],[.45,.46,z],.046,iron);
 for(let i=0;i<14;i++)box(0,.44,-.70+i*.104,.75,.046,.085,i%3===0?'#ae997f':'#827870');
 for(const z of [-.36,.28]){box(0,.474,z,.79,.025,.083,blue);box(.392,.476,z,.065,.040,.120,lip);}
 for(let i=0;i<5;i++)spin(.82,.08,-.7,[[.22+i*.043,0],[.24+i*.043,.032],[.22+i*.043,.060]],'#785c4f',20);
 rope([.79,.16,-.46],[.39,.53,.69],.11,.028,'#8d6f58');
 const g=BELL_SITES.garden;s.at(g.x,g.level,g.z-.90);
 box(0,.20,0,1.6,.40,.83,stone);box(0,.41,0,1.72,.065,.91,iron);
 for(const [a,z] of [[-.33,-.18],[-.09,.06],[.22,-.06],[.46,-.19]]){
   const h=.64+.28*Math.abs(a);
   rod([a,.44,z],[a+.09,.44+h,z-.03],.065,'#94738b',5);
   spin(a+.09,.44+h-.06,z-.03,[[.08,.0],[.16,.10],[.095,.25],[.015,.40]],'#c4a4a9',5);
 }
 box(-.36,.465,.21,.52,.08,.32,linen,-.14);
 for(let k=0;k<2;k++)box(-.49+k*.22,.51,.21,.05,.025,.28,blue,-.14);
}
function gear(s){
 const {box,rod,spin}=s,q=BELL_SITES.tower;s.at(q.x,q.level,q.z-1.05);
 spin(.67,.52,.23,[[.04,0],[.26,.012],[.27,.05],[.22,.07],[.04,.07]],copper,18);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(.67+.25*Math.sin(a),.56,.23+.25*Math.cos(a),.063,.058,.093,lip,a);}
 rod([.67,.55,.23],[.67,.66,.23],.06,iron);
}
const ropeMount=id=>{const q=BELL_SITES[id];return [q.x+1.62,q.level+2.91,q.z-1.5];};
function ferry(s,site){
 const {box,rod,rope}=s;
 for(const id of ['tower','dock']){
   const q=BELL_SITES[id];s.at(q.x+1.62,q.level,q.z-1.5);
   box(0,.14,0,.82,.28,.77,stone);rod([0,.22,0],[0,2.87,0],.117,iron);
   box(0,2.81,0,.57,.25,.49,copper);
 }
 s.at(0,0,0);rope(ropeMount('tower'),ropeMount('dock'),.91,.04,'#b4a088',24);
 const q=BELL_SITES[site==='tower'?'tower':'dock'];s.at(q.x+1.62,q.level,q.z-1.5);
 box(.40,.39,.62,1.19,.15,1.65,iron);box(.40,.484,.62,1.12,.063,1.56,'#917868');
 for(const x of [-.15,.94]){rod([x,.49,-.10],[x,1.0,-.10],.032,copper);rod([x,.49,1.34],[x,1.0,1.34],.032,copper);
   rod([x,1,-.10],[x,1,1.34],.034,lip);
   for(const z of [-.07,1.28])rod([x,.52,z],[.11,2.70,.04],.021,iron);}
 box(.40,.68,-.03,.98,.08,.29,'#968679');box(.40,.68,1.23,.98,.08,.29,'#968679');
}
function care(s){
 const {box,rod,spin}=s,g=BELL_SITES.garden;s.at(g.x,g.level,g.z-.90);
 // Condensation hood and visible drain feeding the enamel basin beside a cot.
 box(1.19,.30,-.34,.53,.60,.49,stone);
 spin(1.19,.56,-.34,[[.39,0],[.41,.03],[.28,.12],[.14,.29],[.065,.41]],verd,24);
 rod([1.19,.96,-.34],[.93,1.31,-.26],.055,lip);rod([.93,1.31,-.26],[.76,1.31,.28],.055,copper);
 rod([.76,1.31,.28],[.76,1.14,.28],.053,copper);
 spin(.76,.50,.28,[[.08,0],[.21,.05],[.25,.18],[.23,.19],[.19,.11]],lip,22);
 spin(.76,.645,.28,[[.004,0],[.205,.001]],water,20);
 for(let k=0;k<4;k++)spin(.76,.75+k*.09,.28,[[.003,0],[.011,.019],[.002,.043]],water,6);
 for(const x of [-1.7,-.94])for(const z of [-.6,.8])rod([x,.04,z],[x,.38,z],.048,iron);
 box(-1.32,.37,.1,.80,.10,1.74,'#b69f83');box(-1.32,.46,-.51,.58,.11,.33,linen);box(-1.32,.435,.15,.81,.031,.53,blue);
}
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.14,side:T.DoubleSide});
export function createBellYard(){
 const s=sculpt();installFrame(s);relics(s);const base=s.end();
 function piece(fn){const sc=sculpt();fn(sc);return sc.end();}
 const ratchet=piece(gear),ferryDock=piece(s=>ferry(s,'dock')),ferryTower=piece(s=>ferry(s,'tower')),garden=piece(care);
 const mesh=new T.Mesh(base,material);mesh.name='Cidade de Cinza · testemunhos de Zefa';mesh.receiveShadow=mesh.castShadow=true;
 // Reuse the same GPU buffer on ordinary frames. Geography only changes
 // when the player picks up the gear, chooses a service or takes the ferry.
 let last='';
 mesh.userData.sync=(story,landing)=>{
   const key=story?.version!==1?'start':story.ending==='care'?'care':story.ending==='ferry'?(landing==='tower'?'ferry-tower':'ferry-dock'):story.gear?'loose':'start';
   if(key===last)return;
   const extra=key==='care'?garden:key==='ferry-tower'?ferryTower:key==='ferry-dock'?ferryDock:key==='start'?ratchet:null;
   const g=extra?mergeGeometries([base,extra]):base;
   if(mesh.geometry!==base)mesh.geometry.dispose();mesh.geometry=g;last=key;
 };
 mesh.userData.sync();return mesh;
}
