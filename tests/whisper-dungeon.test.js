import test from 'node:test';
import assert from 'node:assert/strict';
import {WHISPER_ID,WHISPER_LINK,WHISPER_START,WHISPER_ENTRY,WHISPER_JOBS,WHISPER_CREATURES,WHISPER_ARCHIVE,WHISPER_REWARD,whisperState,cleanWhisper,whisperWalkable,moveInWhisper,whisperTarget,whisperAction,stepWhisper,whisperCreaturePosition,nearWhisperExit,nearWhisperLink} from '../src/world/WhisperDungeon.js';
import {SEWER_START,SEWER_CELL,SEWER_TILES,moveInSewer} from '../src/world/Sewer.js';
import {EXPLORATION_ROOMS,explorationRoomSpawn} from '../src/world/ExplorationRooms.js';
import {loadTownWallet,saveTownWallet,TOWN_WALLET_KEY} from '../src/world/TownLife.js';

const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const room=()=>({id:WHISPER_ID,actor:{...WHISPER_START},time:0,whisperAlert:0,whisperCreature:null});
const game=(wallet=loadTownWallet(storage()))=>({state:'playing',paused:false,safeZoneOpen:false,interior:room(),town:{wallet},player:{hp:40}});
const at=(r,q)=>Object.assign(r.actor,{x:q.x*50,y:q.z*50,vx:0,vy:0});
const step=(r,dx,dy,s)=>Object.assign(r.actor,moveInWhisper(s,r.actor,dx,dy,16));
function route(start,goal,walk,move){
 let q=[start],seen=new Map([[start.join(','),null]]),end=null;
 for(let i=0;i<q.length;i++){const p=q[i];if(goal(p)){end=p;break;}for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const n=[p[0]+dx,p[1]+dy],k=n.join(',');if(seen.has(k)||!walk(n))continue;
  if(!move(p,n))continue;seen.set(k,p);q.push(n);
 }}
 assert.ok(end,'goal must be reachable by movement');
 const path=[];while(end){path.push(end);end=seen.get(end.join(','));}return path.reverse();
}
test('sewer side branch is reachable by walking actual cells from the city entry',()=>{
 const walk=p=>SEWER_TILES.some(t=>t.x===p[0]*SEWER_CELL&&t.y===p[1]*SEWER_CELL);
 const result=route([0,5],p=>nearWhisperLink({x:p[0]*SEWER_CELL,y:p[1]*SEWER_CELL}),walk,(a,b)=>{
   const p={x:a[0]*SEWER_CELL,y:a[1]*SEWER_CELL},m=moveInSewer(p,(b[0]-a[0])*SEWER_CELL,(b[1]-a[1])*SEWER_CELL,16);
   return Math.hypot(m.x-b[0]*SEWER_CELL,m.y-b[1]*SEWER_CELL)<.1;
 });
 assert.ok(result.length>5);assert.ok(Math.hypot(SEWER_START.x,SEWER_START.y-850)<25);
 assert.equal(EXPLORATION_ROOMS[WHISPER_ID].exits.length,1);
});
test('rubble is a solid barrier until saved; all objectives and exit connected afterwards',()=>{
 const r=room();assert.ok(nearWhisperExit(r.actor));
 const s=whisperState({});step(r,0,-1000,s);assert.ok(r.actor.y>WHISPER_JOBS[0].z*50+19);
 const cleared={...s,cleared:1},scale=10;
 const p=[Math.round(WHISPER_START.x/scale),Math.round(WHISPER_START.y/scale)];
 for(const goal of [...WHISPER_JOBS.slice(1),...WHISPER_CREATURES,WHISPER_ARCHIVE]){
  const path=route(p,n=>Math.hypot(n[0]*scale-goal.x*50,n[1]*scale-goal.z*50)<45,
   n=>whisperWalkable(cleared,n[0]*scale,n[1]*scale,16),(a,b)=>{
    const m=moveInWhisper(cleared,{x:a[0]*scale,y:a[1]*scale},(b[0]-a[0])*scale,(b[1]-a[1])*scale,16);
    return Math.hypot(m.x-b[0]*scale,m.y-b[1]*scale)<.01;
   });assert.ok(path.length>5);
 }
 const spawn=explorationRoomSpawn(WHISPER_ID);assert.equal(spawn.x,WHISPER_START.x);assert.equal(spawn.y,WHISPER_START.y);
});
test('cleanup, repulsion and archive reward commit once and restore through wallet loader',()=>{
 const store=storage(),g=game(),write=v=>saveTownWallet(v,store),w=g.town.wallet,r=g.interior,start=w.coins;
 at(r,WHISPER_ARCHIVE);assert.match(whisperAction(g,'archive',write),/incompleto/);assert.equal(w.coins,start);
 at(r,WHISPER_JOBS[0]);assert.equal(whisperTarget(r,w).key,'clear:rubble');
 assert.match(whisperAction(g,'clear:rubble',()=>false),/salvar/);assert.equal(whisperState(w).cleared,0);
 for(const q of WHISPER_JOBS){at(r,q);assert.match(whisperAction(g,'clear:'+q.id,write),/registrado/);}
 for(const [i,q] of WHISPER_CREATURES.entries()){at(r,whisperCreaturePosition(i,0));assert.match(whisperAction(g,'repel:'+q.id,write),/recua/);}
 at(r,WHISPER_ARCHIVE);assert.match(whisperAction(g,'archive',write),/\+18 moedas/);assert.equal(w.coins,start+WHISPER_REWARD);
 g.town.wallet=loadTownWallet(store);assert.equal(whisperState(g.town.wallet).completed,true);assert.equal(g.town.wallet.coins,start+18);
 assert.match(whisperAction(g,'archive',write),/recuperada/);assert.equal(g.town.wallet.coins,start+18);
 assert.equal(cleanWhisper({version:1,cleared:0,repelled:0,completed:true}).completed,false);
 const future={...w,quests:{whisperGallery:{version:2}}};saveTownWallet(future,store);
 assert.equal(loadTownWallet(store).quests.whisperGallery.version,2);at(r,WHISPER_ENTRY);assert.equal(whisperTarget(r,future).kind,'whisper-exit');
});
test('territorial creature warns first, retreats player safely, never affects distant or completed state',()=>{
 const g=game(),r=g.interior,w=g.town.wallet;
 at(r,whisperCreaturePosition(0,0));assert.match(stepWhisper(r,g.player,w,.1),/ergue/);
 let result=null;for(let i=0;i<9;i++){result=stepWhisper(r,g.player,w,.22);if(result)break;}
 assert.match(result,/recua/);assert.equal(g.player.hp,35);assert.deepEqual({x:r.actor.x,y:r.actor.y},WHISPER_START);
 assert.equal(stepWhisper(r,g.player,w,.22),null);g.player.hp=1;at(r,whisperCreaturePosition(0,0));
 stepWhisper(r,g.player,w,.1);for(let i=0;i<9;i++)stepWhisper(r,g.player,w,.22);assert.equal(g.player.hp,1);
 w.quests={whisperGallery:{version:1,cleared:7,repelled:7,completed:true}};at(r,whisperCreaturePosition(0,0));assert.equal(stepWhisper(r,g.player,w,.22),null);
});
test('the scene animates three creatures and hides only saved jobs/creatures; its light budget is bounded',async()=>{
 const {buildInteriorScene}=await import('../src/render/three/InteriorScenes.js'),setting=buildInteriorScene(WHISPER_ID);
 assert.ok(setting.whisper);assert.ok(setting.cutaway.length>0);
 let meshes=0,lamps=0;setting.scene.traverse(n=>{if(n.isMesh)meshes++;if(n.isPointLight)lamps++;});
 assert.ok(meshes<140,meshes);assert.ok(lamps<=8,lamps);
 const g=game();setting.whisper(g,0,false);const dynamic=setting.room.children.filter(n=>n.userData.dynamic);
 assert.equal(dynamic.length,6);assert.ok(dynamic.every(n=>n.visible));
 const before=dynamic[3].position.clone();setting.whisper(g,1,false);assert.notDeepEqual(dynamic[3].position.toArray(),before.toArray());
 g.town.wallet.quests={whisperGallery:{version:1,cleared:7,repelled:7,completed:true}};
 setting.whisper(g,2,true);assert.ok(dynamic.every(n=>!n.visible));
});
