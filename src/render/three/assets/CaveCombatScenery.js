import * as T from 'three';
import {group,part,compileModel} from '../Models.js';
import {CAVE_ENCOUNTERS,caveRecord} from '../../../world/CaveCombat.js';
import {spiderWarning} from '../../../world/SpiderBoss.js';

function limb(root,a,b,color,width){
 const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);
 const mesh=part(root,'box',color,p.add(q).multiplyScalar(.5).toArray(),[width,d.length(),width]);
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return mesh;
}
function monster(root,e){
 const r=group(root),body=group(r),legs=[],arms=[],crystal=e.kind==='crystal',amber=e.kind==='amber',keeper=e.id==='vault-keeper',queen=!!e.boss;
 let rage=null;
 if(amber){
  // Heavy, jointed mining automata: silhouette distinct from the Eco sentries.
  const bronze='#9b6537',dark='#3d3430',stone='#705342',fire='#ffbd5c';
  part(body,'shard',dark,[0,.97,0],[.52,.64,.36]);
  part(body,'box',bronze,[0,.79,.04],[.83,.13,.53]);
  part(body,'shard',stone,[0,1.26,.02],[.51,.42,.39]);
  part(body,'crystal',fire,[0,1.21,.37],[.18,.24,.12],true);
  part(body,'box','#332925',[0,1.57,.08],[.39,.31,.35]);
  part(body,'shard',stone,[0,1.74,.08],[.35,.15,.23]);
  part(body,'box',bronze,[0,1.48,.267],[.36,.075,.045]);
  for(const side of [-1,1]){
   part(body,'round',fire,[side*.092,1.57,.269],[.065,.031,.028],true);
   const l=group(r,[side*.27,.64,.01]);
   part(l,'box',stone,[0,-.21,0],[.24,.43,.25]);
   part(l,'box',dark,[0,-.50,.08],[.29,.19,.37]);
   part(l,'shard',bronze,[0,-.11,.13],[.14,.12,.10]);compileModel(l);legs.push({l,side,j:0});
   const arm=group(body,[side*.44,1.30,0]);
   const shoulder=part(arm,'shard',stone,[side*.08,.04,0],[.25,.23,.23]);shoulder.rotation.z=side*.24;
   part(arm,'box',dark,[side*.095,-.22,.02],[.17,.38,.20]);
   part(arm,'shard',stone,[side*.105,-.48,.07],[.18,.21,.22]);
   part(arm,'box',bronze,[side*.105,-.54,.075],[.28,.12,.29]);
   part(arm,'crystal',fire,[side*.115,.17,.01],[.08,.18,.08],true);
   if(keeper){part(arm,'shard',bronze,[side*.27,-.12,.01],[.23,.28,.23]);part(arm,'crystal',fire,[side*.20,.29,.01],[.13,.32,.12],true);}
   compileModel(arm);arms.push({arm,side});
  }
  if(keeper){
   part(body,'crystal','#f0ac4b',[0,1.88,.01],[.14,.24,.14],true);
   for(const side of [-1,1])part(body,'shard',bronze,[side*.28,1.47,.1],[.13,.20,.14]);
   r.scale.setScalar(1.16);
  }
 }else if(crystal){
  part(body,'shard','#425c70',[0,.69,0],[.63,.62,.56]);
  part(body,'shard','#193944',[0,1.10,.26],[.35,.30,.35]);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5,m=part(body,'crystal',i%2?'#95fff5':'#6cbee3',[Math.sin(a)*.27,1.2,Math.cos(a)*.26],[.14,.48,.16],true);m.rotation.z=Math.sin(a)*.38;
  }
  for(const side of [-1,1]){
   part(body,'round','#9ef7ff',[side*.13,1.14,.48],[.065,.055,.045],true);
   const l=group(r,[side*.32,.59,0]);part(l,'shard','#3d6576',[side*.11,-.26,.08],[.25,.48,.31]);compileModel(l);legs.push({l,side,j:0});
   part(body,'crystal','#53a7a9',[side*.48,.81,-.02],[.19,.26,.20]);
  }
 }else{
  const large=e.id==='warden',c=queen?'#4b273e':large?'#463747':'#54453d',glow=large?'#efacff':'#f4a585';
  part(body,'round',c,[0,.53,-.22],queen?[.64,.5,.83]:[.56,.42,.70]);
  part(body,'round','#272936',[0,.39,.38],[.33,.30,.31]);
  for(const side of [-1,1]){
   for(let j=0;j<2;j++)part(body,'round',glow,[side*(.07+j*.095),.46-j*.07,.67-j*.035],[.047,.045,.045],true);
   for(let j=0;j<4;j++){
    const l=group(r,[side*.36,.51,(j-1.5)*.22]);
    const knee=[side*.44,.18,(j-1.5)*.19],foot=[side*.73,-.49,(j-1.5)*.31];
    limb(l,[0,0,0],knee,c,.075);limb(l,knee,foot,'#68525c',.060);compileModel(l);legs.push({l,side,j});
   }
  }
  for(let i=0;i<3;i++)part(body,'shard',glow,[(i-1)*.18,.84,-.18],[.10,.09,.21],true);
  if(queen){
   // Armored abdomen plates and distinct crown/mandibles, articulated legs
   // remain eight separate joints for a readable boss silhouette.
   for(let j=0;j<4;j++)for(const side of [-1,1]){
    const plate=part(body,'shard',j%2?'#8a4b55':'#6c354d',[side*(.33+j*.025),.75,-.69+j*.32],[.20,.20,.25]);plate.rotation.z=side*.55;
   }
   for(const side of [-1,1]){
    const fang=part(body,'cone','#dfc393',[side*.17,.21,.71],[.10,.32,.10]);fang.rotation.x=Math.PI*.76;fang.rotation.z=side*.23;
    const horn=part(body,'cone','#c09685',[side*.20,.66,.40],[.105,.31,.105]);horn.rotation.z=-side*.29;
    part(body,'shard','#391d30',[side*.37,.55,.45],[.15,.21,.20]);
    part(body,'round','#fff0bf',[side*.055,.56,.69],[.056,.057,.040],true);
   }
   // Cracks emit violet light only in the second phase.
   rage=group(body);for(let j=0;j<4;j++)for(const side of [-1,1]){
    const vein=part(rage,'crystal','#ff8cf1',[side*(.17+j*.034),.98-j*.032,-.71+j*.32],[.05,.06,.16],true);vein.rotation.y=side*.64;
   }
   rage.visible=false;r.scale.setScalar(1.66);
  }else if(large)r.scale.setScalar(1.15);
 }
 compileModel(body);
 const bar=group(r,[0,amber?(keeper?2.23:2.03):crystal?1.87:queen?1.37:1.18,0]);
 const back=new T.Mesh(new T.PlaneGeometry(1.06,.11),new T.MeshBasicMaterial({color:'#2c1b20',side:T.DoubleSide,depthWrite:false}));bar.add(back);
 const fill=new T.Mesh(new T.PlaneGeometry(1,.075),new T.MeshBasicMaterial({color:amber?'#ffbb62':crystal?'#a0efe9':'#edac92',side:T.DoubleSide,depthWrite:false}));fill.position.z=.008;bar.add(fill);
 const warning=new T.Mesh(new T.RingGeometry(.90,1,36),new T.MeshBasicMaterial({color:'#ff513c',transparent:true,opacity:.90,side:T.DoubleSide,depthWrite:false}));warning.rotation.x=-Math.PI/2;warning.scale.set(e.reach/50,e.reach/50,1);warning.visible=false;root.add(warning);
 let warningFill=null;
 if(queen){
  warningFill=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({color:'#ff513c',transparent:true,opacity:.20,side:T.DoubleSide,depthWrite:false}));
  warningFill.rotation.x=-Math.PI/2;warningFill.visible=false;root.add(warningFill);
 }
 const hit=new T.Mesh(new T.SphereGeometry(.23,8,6),new T.MeshBasicMaterial({color:'#ffdd95',transparent:true,opacity:.7,depthWrite:false}));hit.position.set(0,.82,.5);hit.visible=false;r.add(hit);
 return {r,body,legs,arms,bar,fill,warning,warningFill,hit,rage};
}
export function populateCaveCombat(root,id){
 const conf=CAVE_ENCOUNTERS[id];if(!conf)return null;
 const actors=conf.enemies.map(e=>monster(root,e)),cache=group(root,[conf.cache.x/50,0,conf.cache.y/50]);
 part(cache,'box','#404855',[0,.25,0],[.78,.50,.57]);part(cache,'box','#b89257',[0,.48,0],[.85,.075,.63]);
 const lid=group(cache,[0,.52,-.28]);part(lid,'box','#73838e',[0,0,.28],[.82,.10,.57]);part(lid,'box','#d7ad66',[0,.015,.46],[.17,.12,.16]);
 const relic=part(cache,'crystal',id==='eco'?'#96f5ee':'#ffc992',[0,.81,0],[.19,.31,.19],true);
 const line=new T.Mesh(new T.CylinderGeometry(.034,.062,1,6),new T.MeshBasicMaterial({color:'#ffe7a0',transparent:true,opacity:.8,depthWrite:false}));root.add(line);line.visible=false;
 return (game,time,reduced)=>{
  const state=game.interior?.caveCombat,record=caveRecord(game.town.wallet,id);
  cache.visible=!!state;const unlocked=conf.enemies.every((_,i)=>record.defeated&(1<<i));lid.rotation.x=unlocked?-.90:0;relic.visible=unlocked&&!record.recovered;
  if(!reduced)relic.rotation.y=time*.85;
  for(let i=0;i<actors.length;i++){
   const a=actors[i],e=state?.enemies[i];a.r.visible=!!e&&e.hp>0;a.warning.visible=a.r.visible&&e.phase==='windup';if(a.warningFill)a.warningFill.visible=a.warning.visible;if(!a.r.visible)continue;
   a.r.position.set(e.x/50,0,e.y/50);a.r.rotation.y=e.yaw;const moving=e.phase==='hunt';
   a.body.position.y=reduced?0:Math.sin(time*(moving?10:2.5)+i)*.042;
   a.body.rotation.x=e.phase==='windup'?(e.bossPattern==='web'?-.20:.23):e.phase==='recover'?-.13:0;
   if(a.rage){a.rage.visible=e.bossStage===2;a.fill.material.color.set(e.bossStage===2?'#f895ef':'#edac92');}
   for(const {arm,side} of a.arms){
    arm.rotation.x=e.phase==='windup'?-1.13:e.phase==='recover'?.37:reduced?0:Math.sin(time*(moving?12:2.4)-side)*(.045+(moving?.33:0));
    arm.rotation.z=e.phase==='windup'?side*.28:side*.05;
   }
   for(const {l,j,side} of a.legs){
    l.rotation.x=reduced?0:Math.sin(time*(moving?12:2.4)+j*1.7+side)*(.08+(moving?.27:0));
    l.rotation.z=e.boss&&e.phase==='windup'?side*(e.bossPattern==='web'?.17:j>=2?.30:0):0;
   }
   a.bar.rotation.y=Math.atan2(game.interior.actor.x-e.x,game.interior.actor.y-e.y)-e.yaw;a.fill.scale.x=e.hp/e.maxHp;a.fill.position.x=-(1-e.hp/e.maxHp)*.5;
   a.hit.visible=e.hit>0;
   if(a.warning.visible){
    const w=spiderWarning(e);
    a.warning.position.set(e.aimX/50,.06,e.aimY/50);a.warning.material.opacity=reduced?.90:.65+.35*Math.sin(time*14)**2;
    a.warning.scale.set(w?w.radius/50:e.reach/50,w?w.radius/50:e.reach/50,1);
    if(a.warningFill&&w){
     a.warning.material.color.set(w.color);a.warningFill.material.color.set(w.color);a.warningFill.position.set(w.x/50,.049,w.y/50);
     const size=w.radius/50*(reduced?1:Math.max(.12,w.progress));a.warningFill.scale.set(size,size,1);a.warningFill.material.opacity=.20;
    }
   }
  }
  line.visible=!!state?.trace&&state.flash>0;
  if(line.visible){const t=state.trace,a=new T.Vector3(t.x/50,.93,t.y/50),b=new T.Vector3(t.tx/50,.63,t.ty/50),d=b.clone().sub(a);line.position.copy(a.add(b).multiplyScalar(.5));line.scale.y=d.length();line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
 };
}
