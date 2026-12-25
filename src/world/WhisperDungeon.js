// A finite optional expedition off the Santuário sewer. Coordinates are in
// metres at the map layer and 50 units per metre in the simulation.
export const WHISPER_ID='whisper-gallery', WHISPER_NAME='Galerias dos Sussurros';
export const WHISPER_UNIT=50, WHISPER_CELL=2.65;
export const WHISPER_GRID=Object.freeze([
 '...........',
 '...#####...',
 '...#####...',
 '...##.##...',
 '..###.###..',
 '..#######..',
 '..###.###..',
 '..###.###..',
 '..#######..',
 '....###....',
 '.....#.....',
 '.....#.....',
 '.....#.....'
]);
const point=(col,row)=>({x:(col-5)*WHISPER_CELL,z:(row-6)*WHISPER_CELL});
export const WHISPER_ENTRY=Object.freeze({...point(5,12),range:1.13});
export const WHISPER_START=Object.freeze({x:WHISPER_ENTRY.x*WHISPER_UNIT,y:(WHISPER_ENTRY.z-.66)*WHISPER_UNIT});
export const WHISPER_LINK=Object.freeze({id:WHISPER_ID,name:WHISPER_NAME,col:4,row:4,x:-340,y:-170,dx:0,dy:1,tint:'#a8dfbd'});
export const WHISPER_JOBS=Object.freeze([
 Object.freeze({id:'rubble',...point(5,10),name:'Desobstruir a passagem',barrier:true}),
 Object.freeze({id:'web',...point(2,6),name:'Retirar as teias da cisterna'}),
 Object.freeze({id:'roots',...point(8,6),name:'Limpar as raízes do respiradouro'})
]);
export const WHISPER_CREATURES=Object.freeze([
 Object.freeze({id:'scout',...point(5,8),angle:.4,name:'Vaga-lume de pedra'}),
 Object.freeze({id:'west',...point(3,5),angle:2.1,name:'Escaravelho de cristal'}),
 Object.freeze({id:'east',...point(7,5),angle:4.2,name:'Aranha fosforescente'})
]);
export const WHISPER_ARCHIVE=Object.freeze({...point(5,1),name:'Inscrição da Câmara da Lua'});
export const WHISPER_REWARD=18;
const FULL=7,blank=()=>({version:1,cleared:0,repelled:0,completed:false});
export function cleanWhisper(raw){
 if(raw?.version!==1||!Number.isInteger(raw.cleared)||raw.cleared<0||raw.cleared>FULL||
    !Number.isInteger(raw.repelled)||raw.repelled<0||raw.repelled>FULL)return null;
 return {version:1,cleared:raw.cleared,repelled:raw.repelled,completed:raw.completed===true&&raw.cleared===FULL&&raw.repelled===FULL};
}
export function whisperState(wallet){return cleanWhisper(wallet?.quests?.whisperGallery)??blank();}
export const nearWhisperLink=p=>Boolean(p&&Math.hypot(p.x-WHISPER_LINK.x,p.y-WHISPER_LINK.y)<=78);
export const nearWhisperExit=p=>Boolean(p&&Math.hypot(p.x/WHISPER_UNIT-WHISPER_ENTRY.x,p.y/WHISPER_UNIT-WHISPER_ENTRY.z)<=WHISPER_ENTRY.range);
const dist=(p,q)=>Math.hypot(p.x/WHISPER_UNIT-q.x,p.y/WHISPER_UNIT-q.z);
const occupied=(raw,x,y,radius)=>{
 const s=cleanWhisper(raw)??blank(),r=radius/WHISPER_UNIT,px=x/WHISPER_UNIT,pz=y/WHISPER_UNIT;
 for(const ox of [-r,r])for(const oz of [-r,r]){
  const col=Math.floor((px+ox)/WHISPER_CELL+5.5),row=Math.floor((pz+oz)/WHISPER_CELL+6.5);
  if(WHISPER_GRID[row]?.[col]!=='#')return true;
 }
 // Rubble covers the full narrow tunnel: collision, removal and visuals
 // use the same centre and extent; the player may approach both faces.
 if(!(s.cleared&1)&&Math.abs(px-WHISPER_JOBS[0].x)<WHISPER_CELL/2+r
     &&Math.abs(pz-WHISPER_JOBS[0].z)<.38+r)return true;
 return false;
};
export const whisperWalkable=(s,x,y,radius=16)=>!occupied(s,x,y,radius);
export function moveInWhisper(s,p,dx,dy,radius=16){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/10));let {x,y}=p;
 for(let i=0;i<n;i++){if(whisperWalkable(s,x+dx/n,y,radius))x+=dx/n;if(whisperWalkable(s,x,y+dy/n,radius))y+=dy/n;}
 return {x,y};
}
export function whisperCreaturePosition(index,time=0){
 const q=WHISPER_CREATURES[index],a=q.angle+(Number.isFinite(time)?time:0)*.65;
 return {...q,x:q.x+Math.sin(a)*.60,z:q.z+Math.cos(a)*.45,yaw:a+Math.PI/2};
}
export function whisperTarget(room,wallet){
 if(room?.id!==WHISPER_ID||!room.actor)return null;
 const p=room.actor,s=whisperState(wallet);
 if(nearWhisperExit(p))return {kind:'whisper-exit',label:'E · Voltar às galerias do esgoto'};
 if(wallet?.quests?.whisperGallery?.version>1)return null;
 let best=null,bestD=Infinity;
 const offer=(key,label,q,range)=>{const d=dist(p,q);if(d<=range&&d<bestD){best={kind:'whisper-action',key,label:'E · '+label};bestD=d;}};
 WHISPER_CREATURES.forEach((q,i)=>{if(!(s.repelled&(1<<i)))offer('repel:'+q.id,'Afugentar: '+q.name,whisperCreaturePosition(i,room.time),1.65);});
 WHISPER_JOBS.forEach((q,i)=>{if(!(s.cleared&(1<<i)))offer('clear:'+q.id,q.name,q,1.62);});
 offer('archive',s.completed?'Reler a inscrição':s.cleared===FULL&&s.repelled===FULL?'Registrar descoberta na Câmara da Lua':'Ler a inscrição incompleta',WHISPER_ARCHIVE,1.65);
 return best;
}
function commit(wallet,s,reward,write){
 if(!Number.isSafeInteger(wallet.coins)||wallet.coins<0||!Number.isSafeInteger(wallet.coins+reward))return false;
 const candidate={...wallet,coins:wallet.coins+reward,quests:{...wallet.quests,whisperGallery:s}};
 if(!write(candidate))return false;
 wallet.coins=candidate.coins;wallet.quests=candidate.quests;return true;
}
export function whisperAction(game,key,write){
 const w=game.town?.wallet,room=game.interior,target=whisperTarget(room,w);
 if(game.state!=='playing'||game.paused||game.safeZoneOpen||!w||target?.key!==key)return null;
 const s=whisperState(w),fail='Não foi possível salvar. Nada mudou; tente novamente.';
 if(key==='archive'){
  if(s.completed)return 'A Câmara da Lua está recuperada. As criaturas já estão seguras nas fendas. O mapa dos antigos canalizadores continua gravado na pedra.';
  const n=WHISPER_JOBS.filter((_,i)=>!(s.cleared&(1<<i))).length,m=WHISPER_CREATURES.filter((_,i)=>!(s.repelled&(1<<i))).length;
  if(n||m)return 'O mapa dos antigos canalizadores está incompleto. Falta limpar '+n+' locais e afugentar '+m+' criaturas.';
  return commit(w,{...s,completed:true},WHISPER_REWARD,write)?'Descoberta: Câmara da Lua. Você restaurou a passagem dos canalizadores e registrou suas inscrições. +18 moedas da feira.':fail;
 }
 const [kind,id]=key.split(':');
 if(kind==='clear'){
  const i=WHISPER_JOBS.findIndex(q=>q.id===id);
  if(i<0||s.cleared&(1<<i))return null;
  return commit(w,{...s,cleared:s.cleared|(1<<i)},0,write)?'Passagem recuperada: '+WHISPER_JOBS[i].name.toLowerCase()+'. O trabalho fica registrado.':fail;
 }
 if(kind==='repel'){
  const i=WHISPER_CREATURES.findIndex(q=>q.id===id);
  if(i<0||s.repelled&(1<<i))return null;
  if(!commit(w,{...s,repelled:s.repelled|(1<<i)},0,write))return fail;
  room.whisperAlert=0;room.whisperCreature=null;
  return 'Você espanta '+WHISPER_CREATURES[i].name.toLowerCase()+' com a luz. A criatura recua para uma fenda e não volta a atacar.';
 }
 return null;
}
// Local territorial danger, no infinite spawning or following between rooms.
// A warning gives time to back away or interact; low HP never soft-locks.
export function stepWhisper(room,player,wallet,dt){
 if(wallet?.quests?.whisperGallery?.version>1)return null;
 const s=whisperState(wallet),p=room.actor;
 const nearby=WHISPER_CREATURES.findIndex((_,i)=>!(s.repelled&(1<<i))&&dist(p,whisperCreaturePosition(i,room.time))<1.10);
 if(nearby<0){room.whisperAlert=0;room.whisperCreature=null;return null;}
 if(room.whisperCreature!==nearby){room.whisperCreature=nearby;room.whisperAlert=0;return 'A criatura ergue as patas e brilha. Use E para afugentá-la ou recue!';}
 room.whisperAlert+=Math.max(0,Math.min(.25,dt));
 if(room.whisperAlert<1.7)return null;
 room.whisperAlert=0;const loss=Math.min(5,Math.max(0,player.hp-1));player.hp-=loss;
 // The entry refuge prevents repeated damage from an idle player and
 // guarantees an exit even at 1 HP. Completed work is already persisted.
 Object.assign(p,WHISPER_START,{vx:0,vy:0});
 room.whisperCreature=null;
 return 'A criatura defende seu território. Você recua à entrada'+(loss?' · −'+loss+' PV.':'.');
}
export function whisperProgress(wallet){
 const s=whisperState(wallet),count=n=>[0,1,2].filter(i=>n&(1<<i)).length;
 return {cleared:count(s.cleared),repelled:count(s.repelled),completed:s.completed};
}
