// The mine is authored from the collision grid: walls at cell boundaries,
// narrow shored galleries, mining tracks and a warm mineral-lit vault.
// Geometry is batched per rigid layer; no individual moving scenery updates.
import * as T from 'three';
import {part,group,compileModel} from '../Models.js';
import {EXPLORATION_ROOMS,explorationRoomCell} from '../../../world/ExplorationRooms.js';
import {AMBER_MINE_ID,AMBER_MINE_LORE_POINT} from '../../../world/AmberMine.js';
const rock=['#494039','#5b4840','#655448','#6c5747','#504740'];
const floor=['#67594a','#625345','#594b42','#70604e'];
const ore=['#cd7135','#e8a54a','#f5c76e'];
const wood='#71462c',woodEdge='#a37147',iron='#40494a';
const sides=[[1,0],[-1,0],[0,1],[0,-1]];
const rand=n=>{const v=Math.sin(n*23.679+17.31)*43578.487;return v-Math.floor(v);};
const pick=(p,n)=>p[Math.floor(rand(n)*p.length)];
export function createAmberMine(){
 const plan=EXPLORATION_ROOMS[AMBER_MINE_ID],root=group();
 root.name=plan.name;const s=plan.cell,half=s/2,stone=group(root),timber=group(root),oreGroup=group(root),ceil=group(root);
 ceil.name='Teto e traves do poço';ceil.userData.explorationRoof=true;
 const add=(r,k,c,x,y,z,w,h,d,glow=false)=>part(r,k,c,[x,y,z],[w,h,d],glow);
 const box=(r,c,x,y,z,w,h,d)=>add(r,'box',c,x,y,z,w,h,d);
 const light=(x,y,z,c,power,range)=>{const l=new T.PointLight(c,power,range,1.8);l.position.set(x,y,z);root.add(l);return l;};
 const lamp=(x,z,power=21,range=8)=>{
  box(timber,'#3f2c22',x,2.52,z,.035,.98,.035);
  box(timber,'#3f2c22',x,1.87,z,.12,.45,.12);
  box(timber,iron,x,1.97,z,.24,.06,.24);
  add(oreGroup,'box','#ffbb62',x,1.77,z,.14,.23,.14,true);
  box(timber,iron,x,1.59,z,.24,.07,.24);
  for(const dx of [-.11,.11])for(const dz of [-.11,.11])box(timber,iron,x+dx,1.78,z+dz,.027,.34,.027);
  light(x,1.78,z,0xffb36a,power,range);
 };
 const rail=(x,z,direction)=>{
  const northSouth=direction==='ns';
  for(let j=0;j<5;j++){
   const p=(j-2)*s/5;
   box(timber,'#80614b',x+(northSouth?0:p),.024,z+(northSouth?p:0),northSouth?1.31:.135,.048,northSouth?.135:1.31);
  }
  for(const side of [-1,1]){
   box(timber,'#786d64',x+(northSouth?side*.43:0),.058,z+(northSouth?0:side*.43),northSouth?.066:s+.01,.041,northSouth?s+.01:.066);
   box(timber,'#c7b5a0',x+(northSouth?side*.43:0),.083,z+(northSouth?0:side*.43),northSouth?.029:s+.01,.012,northSouth?s+.01:.029);
  }
 };
 const brace=(x,z,alongZ=true)=>{
  for(const sign of [-1,1]){
   const xx=x+(alongZ?sign*1.24:0),zz=z+(alongZ?0:sign*1.24);
   box(timber,wood,xx,1.29,zz,.13,2.58,.13);
   box(timber,woodEdge,xx,.13,zz,.16,.23,.16);
   box(timber,iron,xx,2.29,zz,.17,.09,.17);
   const b=box(timber,woodEdge,xx+(alongZ?-sign*.16:0),2.42,zz+(alongZ?0:-sign*.16),.12,.61,.12);
   if(alongZ)b.rotation.z=sign*Math.PI*.27;else b.rotation.x=-sign*Math.PI*.27;
  }
  box(ceil,wood,x,2.73,z,alongZ?s+.03:.20,.21,alongZ?.20:s+.03);
  box(ceil,woodEdge,x,2.62,z,alongZ?s+.03:.25,.05,alongZ?.25:s+.03);
 };
 for(const [i,t] of plan.tiles.entries()){
  const {x,z,col,row}=t,base=pick(floor,i*7);
  box(stone,base,x,-.12,z,s+.008,.24,s+.008);
  // Irregular patches of crushed gravel without loose high-collision props.
  for(let k=0;k<4;k++){
   const n=i*19+k*5;
   const m=add(stone,'shard',pick(rock,n),x+(rand(n+1)-.5)*2.28,.012,z+(rand(n+2)-.5)*2.28,.10+rand(n+3)*.17,.018+rand(n+4)*.02,.10+rand(n+5)*.17);
   m.rotation.y=rand(n+3)*6.28;
  }
  box(ceil,pick(rock,i+2),x,3.11,z,s+.01,.28,s+.01);
  for(const [dx,dz] of sides){
   const neighbour=plan.grid[row+dz]?.[col+dx];
   if(explorationRoomCell(plan,col+dx,row+dz)||neighbour==='l')continue;
   const wx=x+dx*(half+.095),wz=z+dz*(half+.095);
   const w=dx?.19:s+.22,d=dz?.19:s+.22;
   box(stone,pick(rock,i*9+dx-dz),wx,1.49,wz,w,3,d);
   // Full-size irregular wall reliefs sit behind the walkable edge.
   for(let k=0;k<3;k++){
    const n=i*39+k*7+dx+dz,offset=(k-1)*.79;
    const m=add(stone,'shard',pick(rock,n+17),wx+dz*offset,1.1+rand(n+2)*.88,wz+dx*offset,
      dx?.15:.57,.72+rand(n+3)*.52,dz?.15:.57);
    m.rotation.y=rand(n+7)*.36;
   }
   // Amber veins at different heights: brighter farther underground.
   if((i+dx*3+dz*2)%4===0||row<=3){
    for(let k=0;k<3;k++){
     const n=i*27+k*8+dx*5+dz,offset=(k-1)*.32,cn=pick(ore,n);
     const m=add(oreGroup,'crystal',cn,wx-dx*.085+dz*offset,.91+rand(n+5)*.78,wz-dz*.085+dx*offset,
      dx?.10:.12,.13+rand(n+8)*.21,dz?.10:.12,k%2===0);
     m.rotation.y=rand(n+4)*2.4;m.rotation.z=(rand(n+11)-.5)*.95;
    }
   }
  }
  // The actual north mine line and branch transfer rails guide the player.
  if(col===6&&row>=4)rail(x,z,'ns');
  if(row===6&&col!==6)rail(x,z,'ew');
  if(col===6&&[4,5,7,8,9,10,11,13,14].includes(row))brace(x,z);
  if(row===6&&col!==6&&[4,8].includes(col))brace(x,z,false);
  if(row===2&&[4,8].includes(col)){
   // Two short recessed lamp slots in the high northern vault.
   const edge=x+(col===4?-1:1)*1.24;lamp(edge,z,26,8);
  }
 }
 // The cistern has a true collision-blocked flooded sump (l cells) and
 // the same continuous wall boundary, not an invisible barrier inside floor.
 for(const {x,z,col,row} of plan.water){
  box(stone,'#504e43',x,-.56,z,s,.27,s);
  box(stone,'#354445',x,-.40,z,s,.035,s);
  for(let i=0;i<3;i++)box(stone,'#596261',x+(i-1)*.53,-.378,z+(i%2-.5)*.54,.29,.012,.07);
  box(ceil,'#5c493b',x,3.11,z,s+.01,.28,s+.01);
  for(const [dx,dz] of sides){
   if(explorationRoomCell(plan,col+dx,row+dz)||plan.grid[row+dz]?.[col+dx]==='l')continue;
   box(stone,'#50463e',x+dx*(half+.08),1.31,z+dz*(half+.08),dx?.18:s+.22,3.37,dz?.18:s+.22);
  }
 }
 // Shore and lamps spaced by actual metres; seven localized light sources.
 lamp(-1.14,15.90,20,8);
 lamp(1.14,5.35,23,8);
 lamp(-11.71,0,23,7);
 lamp(11.71,0,23,7);
 lamp(1.14,-5.30,24,8);
 // Reading alcove: iron pegs and wooden shelf against the west wall.
 const lx=AMBER_MINE_LORE_POINT.x-1.20,lz=AMBER_MINE_LORE_POINT.z;
 box(timber,wood,lx,.98,lz,.23,.12,1.03);
 for(const p of [-.34,.34])box(timber,woodEdge,lx-.02,.76,lz+p,.125,.43,.13);
 const book=group(timber,[lx+.025,1.08,lz]);
 box(book,'#73553b',0,0,0,.21,.06,.58);
 box(book,'#e1cc9d',.005,.04,-.13,.19,.025,.27);
 box(book,'#cab78c',.005,.04,.13,.19,.025,.27);
 for(let j=0;j<4;j++)for(const sign of [-1,1])box(book,'#786347',.015,.055,sign*.135+(j-1.5)*.035,.13,.004,.008);
 // A sealed doorway at the bottom of the entry shaft. Exit prompt is
 // centered in front, preserving the original return interaction.
 const entry=plan.exits[0],x=entry.x,z=entry.z+half-.075;
 box(timber,'#352d28',x,1.22,z,1.51,2.44,.09);
 for(let j=0;j<7;j++)box(timber,pick(['#6d4a32','#76543c','#63432e'],j),x+(j-3)*.2,1.22,z-.08,.19,2.37,.07);
 for(const yy of [.45,1.91])box(timber,iron,x,yy,z-.14,1.49,.10,.10);
 for(const sign of [-1,1])box(timber,woodEdge,x+sign*.81,1.29,z-.12,.15,2.57,.18);
 box(ceil,woodEdge,x,2.56,z-.1,1.78,.17,.20);
 // Procedural wall grain, rails and warm gems share a handful of draw calls.
 compileModel(root);
 root.traverse(o=>{if(o.isMesh)o.castShadow=false;});
 return root;
}
