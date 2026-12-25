import * as T from 'three';
import {part,group,compileModel} from '../Models.js';
import {WHISPER_JOBS,WHISPER_CREATURES,WHISPER_ARCHIVE,WHISPER_ENTRY,whisperState,whisperCreaturePosition} from '../../../world/WhisperDungeon.js';

// All art authored in metres against the actual navigable tile map. No external
// texture, generated soundtrack or new shadow map; shared geometry/materials.
const stone=['#60757a','#49626a','#65797b','#506b6e'];
function beam(root,a,b,color,size=.032){
 const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p),m=part(root,'box',color,p.add(q).multiplyScalar(.5).toArray(),[size,d.length(),size]);
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
}
const colour=['#415f65','#38516b','#513f5e'],glow=['#b0f4aa','#8ee0ed','#dba5f9'];
function creature(i){
 const r=group(null);r.userData.dynamic=true;
 const body=group(r),legs=[],size=i===0?.75:i===1?1:.88,c=colour[i],g=glow[i];
 part(body,'round',c,[0,.31*size,0],[.33*size,.26*size,.44*size]);
 part(body,'round',i===2?'#302b39':'#334551',[0,.25*size,.37*size],[.24*size,.21*size,.22*size]);
 for(const side of [-1,1]){
   part(body,'round',g,[side*.13*size,.32*size,.50*size],[.058,.055,.055],true);
   if(i!==2)part(body,'round','#657f85',[side*.16*size,.43*size,-.08*size],[.19*size,.11*size,.36*size]);
   beam(body,[side*.12,.40*size,.44*size],[side*.22,.58*size,.66*size],c,.024);
   for(let j=0;j<(i===2?4:3);j++){
     const l=group(r,[side*.21*size,.25*size,(j-1.2)*.22*size]);
     const spread=side*(i===2?.39:.30)*size;
     const knee=[spread,.13*size,(j-1.4)*.10*size],foot=[spread+side*.19*size,-.24*size,(j-1.4)*.17*size];
     beam(l,[0,0,0],knee,c,.060*size);beam(l,knee,foot,'#6b8181',.044*size);
     part(l,'round','#26383e',foot,[.050,.025,.067]);
     compileModel(l);l.userData.dynamic=true;legs.push({l,j,side});
   }
 }
 for(let j=0;j<3;j++){const m=part(body,'crystal',g,[0,.53*size,-.19+j*.14],[.09,.14+(j===1?.07:0),.10],true);m.rotation.z=.2*(j-1);}
 compileModel(body);
 return {r,body,legs};
}
function obstruction(q,i){
 const g=group(null,[q.x,0,q.z]);
 if(i===0){
  for(let j=0;j<13;j++){
   const x=(j%5-2)*.46,z=(Math.floor(j/5)-1)*.19,y=.17+Math.floor(j/5)*.27;
   const b=part(g,'shard',stone[j%4],[x,y,z],[.40+(j%3)*.05,.32+(j%2)*.11,.35]);b.rotation.set(.13*j,.47*j,.29*j);
  }
  part(g,'box','#8b7557',[0,.66,.08],[2.40,.15,.14]).rotation.z=-.13;
  part(g,'box','#8b7557',[.65,.29,-.10],[1.40,.14,.13]).rotation.z=.29;
 }else if(i===1){
  // Fan of silky strands anchored at floor level beside the wall.
  for(let j=0;j<8;j++){
   const a=Math.PI*2*j/8;beam(g,[0,.16,0],[Math.cos(a)*.94,.26+((j%3)*.40),Math.sin(a)*.76],'#d1deda',.018);
  }
  for(let k=1;k<=3;k++)for(let j=0;j<8;j++){
   const a=Math.PI*2*j/8,b=Math.PI*2*(j+1)/8,t=k/3;
   beam(g,[Math.cos(a)*.94*t,.16+(.10+(j%3)*.40)*t,Math.sin(a)*.76*t],[Math.cos(b)*.94*t,.16+(.10+((j+1)%8%3)*.40)*t,Math.sin(b)*.76*t],'#bbcdca',.017);
  }
 }else{
  for(let j=0;j<8;j++){
   const a=j*2.2,x=.47*Math.cos(a),z=.4*Math.sin(a);
   beam(g,[x,.04,z],[x*.40,.25+(j%3)*.12,z*.45],'#745d45',.11);
   beam(g,[x*.40,.25+(j%3)*.12,z*.45],[-x*.65,.08,-z*.8],'#74634b',.07);
  }
 }
 // Amber tag makes an interactable distinct from the surrounding stone.
 part(g,'crystal','#efc78f',[0,1.12,0],[.10,.17,.10],true);
 compileModel(g);g.userData.dynamic=true;return g;
}
export function populateWhisper(root){
 const jobs=WHISPER_JOBS.map((q,i)=>obstruction(q,i));
 jobs.forEach(q=>root.add(q));
 const actors=WHISPER_CREATURES.map((_,i)=>creature(i));
 actors.forEach(q=>root.add(q.r));
 const relic=group(root,[WHISPER_ARCHIVE.x,0,WHISPER_ARCHIVE.z-.75]);
 part(relic,'box','#647d79',[0,.54,.0],[1.55,1.08,.40]);
 part(relic,'box','#355252',[0,1.26,0],[1.45,.40,.34]);
 const moon=part(relic,'ring','#b2f6d5',[0,1.31,.20],[.16,.16,.10],true);
 for(const s of [-1,1]){
  part(relic,'crystal','#b3edd0',[s*.65,1.10,.24],[.085,.18,.085],true);
  for(let j=0;j<3;j++)part(relic,'box','#a5c9bc',[s*.34,.88-j*.16,.22],[.37,.035,.025]);
 }
 compileModel(relic);
 const marker=group(root,[WHISPER_ENTRY.x,0,WHISPER_ENTRY.z+1.12]);
 part(marker,'crystal','#e5b885',[0,2.28,0],[.15,.18,.13],true);
 const guide=group(root);
 // Distinct visible teal crystal cairns around the branching galleries.
 for(const [x,z] of [[-1.05,7.95],[1.05,7.95],[-5.9,-.3],[5.9,-.3],[-2.15,-9.55],[2.15,-9.55]]){
   const pile=group(guide,[x,0,z]);part(pile,'shard','#567177',[0,.13,0],[.22,.20,.23]);part(pile,'crystal','#8ce7cb',[0,.34,0],[.12,.25,.10],true);
 }
 compileModel(guide);
 return (game,time,reduced)=>{
  const s=whisperState(game.town?.wallet);
  jobs.forEach((node,i)=>{node.visible=!(s.cleared&(1<<i));});
  actors.forEach(({r,body,legs},i)=>{
    r.visible=!(s.repelled&(1<<i));if(!r.visible)return;
    const q=whisperCreaturePosition(i,time);r.position.set(q.x,0,q.z);r.rotation.y=q.yaw;
    const alarm=game.interior?.whisperCreature===i;
    if(!reduced){
      body.position.y=Math.sin(time*5+i)*.025+(alarm?.06:0);
      for(const {l,j,side} of legs){const phase=time*6+j*.9+side*.7+i;l.rotation.x=Math.sin(phase)*.17;l.rotation.z=side*Math.sin(phase)*.15;}
    }else{body.position.y=0;for(const {l} of legs)l.rotation.set(0,0,0);}
    // The glow and posture telegraph territory response without changing light count.
    body.scale.setScalar(alarm?1.075:1);
  });
  moon.material.emissiveIntensity=s.completed?1.35:.65;
 };
}
