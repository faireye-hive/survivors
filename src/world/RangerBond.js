// A single link to an authored habitat; no enemy is recruited into the combat list.
import {TERRITORIES} from '../data/territories.js';
import {FIRST,facingScore} from '../core/CameraView.js';
import {moveAtValleySurface} from './Valley.js';
import {moveAtExplorationWall} from './Exploration.js';
import {moveAtFacades} from './Interiors.js';
import {moveAtVillageWall} from './Village.js';
import {moveAtOrcVillage} from './OrcVillage.js';
import {crossesFortress} from './FortressBounds.js';
import {crossesVolcano} from './Volcano.js';

const habitats=new Map(TERRITORIES.filter(h=>h.type==='bat'&&!h.faction).map(h=>[h.id,h]));
export const BAT_RANGE=90, SPACE_DISTANCE=175;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function normalizeBond(raw){
 if(raw?.version!==1||!habitats.has(raw.home)||![1,2,3].includes(raw.stage))return null;
 return {version:1,home:raw.home,stage:raw.stage};
}
const validBond=g=>g.town?.wallet?.rangerBond;
export function bondedHome(g){
 const b=validBond(g);return b?.version===1&&b.stage===3&&habitats.has(b.home)?b.home:null;
}
export function lineToAnimal(g,from,to){
 if(crossesFortress(g,from,to,1)||crossesVolcano(g,from,to))return false;
 const n=Math.max(1,Math.ceil(dist(from,to)/12));
 let p=from;
 for(let i=1;i<=n;i++){
   const q={x:from.x+(to.x-from.x)*i/n,y:from.y+(to.y-from.y)*i/n};
   const w=moveAtVillageWall(g,p,q.x,q.y);
   const f=moveAtFacades(p,w,2,Boolean(g.town?.wallet?.kitchen?.served));
   const r=moveAtOrcVillage(p,moveAtExplorationWall(p,moveAtValleySurface(p,f,2),2),2);
   if(dist(q,r)>.01)return false;
   p=q;
 }
 return true;
}
function allowed(g,e){
 const h=e?.territory;
 if(g?.state!=='playing'||g.mode!=='adventure'||!g.villageActive||g.interior||g.safeZoneOpen||g.paused||
    g.player?.classId!=='ranger'||!g.town?.wallet||validBond(g)?.version>1||
    e?.type!=='bat'||!habitats.has(h?.id)||h.aggressive||h.state==='chase'||h.life?.activity==='sleeping'||e.boss||e.miniBoss||e.elite||e.patrol||
    e.hp<=0||!g.enemies.includes(e)||dist(g.player,e)>BAT_RANGE)return false;
 if(g.viewMode===FIRST&&!Number.isFinite(facingScore(g.player,e,g.gaze?.yaw??0)))return false;
 if(g.enemies.some(other=>other.hp>0&&other.territory?.state==='chase'&&dist(g.player,other)<235))return false;
 return lineToAnimal(g,g.player,e);
}
export function bondAction(g,e){
 if(!allowed(g,e))return null;
 const b=validBond(g);
 if(!b)return {id:'observe',label:'Conhecer o morcego'};
 if(b.home!==e.territory.id||b.stage===3)return null;
 if(b.stage===1)return {id:'offer',label:'Oferecer uma refeição'};
 if(b.stage===2)return g.bondSpace===b.home?{id:'invite',label:'Convidar o morcego'}:{id:'wait',label:'Dar espaço ao morcego'};
 return null;
}
export function giveBatSpace(g){
 const b=validBond(g);
 if(g.player?.classId!=='ranger'||!g.villageActive||g.interior||b?.version!==1||b.stage!==2||g.bondSpace===b.home)return;
 const bat=g.enemies.find(e=>e.hp>0&&e.territory?.id===b.home);
 if(bat&&dist(g.player,bat)>=SPACE_DISTANCE&&dist(g.player,bat)<650)g.bondSpace=b.home;
}
const failed=message=>({ok:false,message});
export function befriendBat(g,e,id,save){
 const a=bondAction(g,e);
 if(!a||a.id!==id)return failed('O encontro mudou. Aproxime-se de novo.');
 if(id==='wait')return failed('Afaste-se uns quatro metros. Depois volte com calma.');
 const w=g.town.wallet,stage={observe:1,offer:2,invite:3}[id],home=e.territory.id;
 if(!stage)return failed('Ação indisponível.');
 const next={...w,rangerBond:{version:1,home,stage}};
 if(id==='offer'){
   if(!Number.isInteger(w.stock?.meals)||w.stock.meals<1)return failed('Falta uma refeição. A feira de Lia vende porções.');
   next.stock={...w.stock,meals:w.stock.meals-1};
 }
 if(!save(next))return failed('Não foi possível salvar. Nenhum alimento foi gasto.');
 Object.assign(w,next);
 if(id==='invite'){
   // No death/kill path, rewards, drops, attacks or targetability. Remove only this individual.
   g.enemies.splice(g.enemies.indexOf(e),1);
   g.familiarPosition={x:e.x,y:e.y,facing:e.facing??0};
 }
 g.bondSpace=null;
 return {ok:true,message:{observe:'Ele percebeu sua presença. Ofereça uma refeição da bolsa.',offer:'Ele aceitou! Afaste-se uns quatro metros, depois volte.',invite:'O morcego decidiu acompanhar você. Veja o vínculo no caderno.'}[id]};
}
export function releaseBond(g,save){
 const w=g.town?.wallet,b=w?.rangerBond;
 if(g.player?.classId!=='ranger'||!normalizeBond(b))return false;
 const next={...w};delete next.rangerBond;
 if(!save(next))return false;
 delete w.rangerBond;g.bondSpace=null;g.familiarPosition=null;return true;
}
export function stepFamiliar(g,dt){
 const home=habitats.get(bondedHome(g));
 if(!home||g.interior){g.familiarPosition=null;return;}
 if(g.player.classId!=='ranger'){
   g.familiarPosition={x:home.x,y:home.y,facing:Math.PI/2};return;
 }
 const p=g.player,face=p.facing??0;
 // A short lead makes the animal visible in first person. If the offset enters
 // a facade, fold the offset onto the actual path walked by the player.
 const at={x:p.x+(Math.cos(face)*.96+Math.sin(face)*.64)*50,y:p.y+(Math.sin(face)*.96-Math.cos(face)*.64)*50};
 const q=g.familiarPosition??={x:p.x,y:p.y,facing:face};
 const desired=moveAtFacades(p,moveAtVillageWall(g,p,at.x,at.y),5,Boolean(g.town?.wallet?.kitchen?.served));
 const target=moveAtOrcVillage(p,moveAtExplorationWall(p,moveAtValleySurface(p,desired,5),5),5);
 if(dist(q,p)>170){q.x=p.x;q.y=p.y;} // actual surface transition, not an enemy chase
 const a=1-Math.exp(-Math.max(0,Math.min(.1,dt))*4.5);
 const dest={x:q.x+(target.x-q.x)*a,y:q.y+(target.y-q.y)*a};
 const w=moveAtVillageWall(g,q,dest.x,dest.y),f=moveAtFacades(q,w,5,Boolean(g.town?.wallet?.kitchen?.served));
 const n=moveAtOrcVillage(q,moveAtExplorationWall(q,moveAtValleySurface(q,f,5),5),5);
 if(dist(n,q)>1)q.facing=Math.atan2(n.y-q.y,n.x-q.x);
 q.x=n.x;q.y=n.y;
}
export function bondDescription(b){
 if(!normalizeBond(b))return 'Encontre um morcego tranquilo fora da cidade. Conheça-o, ofereça uma refeição, dê espaço e volte.';
 return ({1:'Ele já conhece você. Leve uma refeição da bolsa.',2:'Ele aceitou a refeição. Afaste-se uns quatro metros e volte para convidá-lo.',3:'Seu morcego acompanha o Andarilho na superfície. Não ataca nem rende XP.'})[b.stage];
}
