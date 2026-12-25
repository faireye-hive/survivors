// The guild occupies one real house, not a second economy or an interior portal.
// All X/Z values are metres in the Novo Santuário coordinate system.
import data from './Guild.data.json' with {type:'json'};
import {acceptQuest,noteQuestEvent,questStatus,QUESTS} from './Quests.js';
import {prologueDesk} from './StoryPrologue.js';
export const GUILD_LOT='sobrado-10';
export const GUILD_NAME='Casa da Rosa dos Ventos';
export const GUILD_ID='guild-intro';
export const GUILD_CENTRE=Object.freeze({x:-20,z:-13,doorX:-20,doorZ:-5.18,h:.55});
export const GUILD_ART=data;
const point=(id,label)=>{const [x,y,h]=data.anchors[id];return Object.freeze({x:GUILD_CENTRE.x+x,z:GUILD_CENTRE.z-y,level:h>1?1:0,label});};
export const GUILD_POINTS=Object.freeze({
 desk:point('reception','Falar com a escrivã'),
 board:point('board','Abrir o mural de missões'),
 atlas:point('atlas','Consultar o Atlas'),
 archive:point('archive','Consultar o arquivo')
});
const U=50,ground=GUILD_CENTRE.h;
export function guildClerkOpen(town){
 const tick=town?.economy?.tick??32,h=((tick%96)+96)%96/4;
 return h>=7&&h<20;
}
export function guildTarget(room,town,key){
 if(room?.id!=='santuario-ampliado'||!room.actor)return null;
 const p=room.actor;if(p.x/U<-26.45||p.x/U>-13.55||p.y/U<-18.5||p.y/U>-5.68)return null;
 let nearest=null;
 for(const [id,a] of Object.entries(GUILD_POINTS)){
  if(key&&key!==id)continue;
  const height=ground+(a.level?3.12:.035);
  if(Math.abs(p.h-height)>.24)continue;
  const d=Math.hypot(p.x-a.x*U,p.y-a.z*U);
  if(d>1.24*U||nearest&&nearest.dist<=d)continue;
  const label=id==='desk'?(guildClerkOpen(town)?'Falar com Elara, a escrivã':'Ler o bilhete de Elara'):a.label;
  nearest={kind:'guild-point',key:id,x:a.x*U,y:a.z*U,dist:d,label:'E · '+label};
 }
 return nearest;
}
export function guildClerk(town){
 if(!guildClerkOpen(town))return null;
 return {id:'elara-guild',name:'Elara',role:'teacher',title:'Escrivã',x:-23.30,z:-12.35,
   visible:true,moving:false,yaw:0,dutyYaw:0,duty:'scribe',jobPhase:'work',label:'Organiza os relatos da guilda'};
}
// Copy the progress ledger first. No change is adopted on a failed save.
// Other quests, coins and contract records remain in the same wallet.
export function visitGuild(g,key,persist){
 if(!Object.hasOwn(GUILD_POINTS,key)||g?.state!=='playing'||g.paused||g.safeZoneOpen||!guildTarget(g.interior,g.town,key))return {ok:false};
 const w=g.town?.wallet;if(!w)return {ok:false};
 if(key==='archive')return {ok:true,changed:false,message:'O arquivo guarda suas histórias e descobertas.'};
 const next={...w,quests:structuredClone(w.quests??{})};
 const q=QUESTS.find(q=>q.id===GUILD_ID);
 let changed=false;
 if(key==='desk')changed=acceptQuest(next,GUILD_ID)||changed;
 const event={desk:'guild:desk',board:'guild:board',atlas:'guild:atlas'}[key];
 if(event)changed=Boolean(noteQuestEvent(next,event))||changed;
 const story=key==='desk'?prologueDesk(next):null;
 if(story?.changed)changed=true;
 if(changed){
  let saved=false;try{saved=typeof persist==='function'&&persist(next)===true;}catch{}
  if(!saved)return {ok:false,message:'Não foi possível salvar a visita. Tente novamente.'};
  w.quests=next.quests;w.coins=next.coins;
 }
 const ready=questStatus(w,q)==='ready',status=questStatus(w,q);
 const message=ready?'Rosa dos Ventos: apresentação concluída. Receba o registro no Diário.':status==='available'?'Fale com Elara na recepção para iniciar a apresentação.':key==='desk'?'Elara: “Bem-vindo. Leia o mural e consulte nossa mesa de mapas; escolha o que explorar.”':key==='atlas'?'Atlas consultado. O portão sul mantém acesso ao Vale antigo.':'O mural reúne pedidos dos moradores e expedições.';
 return {ok:true,changed,message:story?.message??message,...(story?{section:'story'}:{})};
}
