import {createEchoGrotto} from './EchoGrotto.js';
import {AMBER_MINE_ID} from '../../../world/AmberMine.js';
import {createAmberMine} from './AmberMineScenery.js';
import {WHISPER_ID} from '../../../world/WhisperDungeon.js';
import {AERIE_ID} from '../../../world/DragonAerie.js';
import {createDragonVault} from './aerie/Vault.js';
import * as T from 'three';
import {part,group,compileModel} from '../Models.js';
import {EXPLORATION_ROOMS,explorationRoomCell} from '../../../world/ExplorationRooms.js';

const looks={
  [WHISPER_ID]:{rocks:['#394f58','#465762','#34515a','#4c5b5c'],floor:['#435759','#39494f','#566266'],gem:'#98f3cf',light:0x89d4c8},
  eco:{rocks:['#465766','#526774','#6b7980','#404c56'],floor:['#4a555e','#414b55','#52616a'],gem:'#5fddcf',light:0x80d8ff},
  teia:{rocks:['#504455','#635564','#534c60','#392f42'],floor:['#4a404e','#4b3e50','#3b3644'],gem:'#d7aa89',light:0xe5b1a8},
  atalho:{rocks:['#615b56','#746a5f','#504c49','#65554d'],floor:['#4c473e','#59564d','#544e43'],gem:'#f5aa57',light:0xffc381}
};
const roll=n=>{const v=Math.sin(n*32.715+46.713)*48239.703;return v-Math.floor(v);};
const sides=[[1,0],[-1,0],[0,1],[0,-1]];
export function createExplorationRoom(id){
  if(id==='eco')return createEchoGrotto();
  if(id===AERIE_ID)return createDragonVault();
  if(id===AMBER_MINE_ID)return createAmberMine();
  const room=EXPLORATION_ROOMS[id],style=looks[id],root=group(null);
  if(!room)return root;
  root.name=room.name;
  const solid=group(root),roof=group(root),trim=group(root);
  roof.name='Teto oculto na vista aérea';roof.userData.explorationRoof=true;
  const add=(p,k,c,x,y,z,w,h,d)=>part(p,k,c,[x,y,z],[w,h,d]);
  const beam=(a,b,color,size=.028)=>{
    const delta=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const center=a.map((v,i)=>(v+b[i])/2);
    const m=part(trim,'box',color,center,[size,delta.length(),size]);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m;
  };
  const light=(x,z,color,power=12)=>{
    const lamp=new T.PointLight(color,power,8,1.8);
    lamp.position.set(x,1.9,z);root.add(lamp);
  };
  const pick=(list,n)=>list[Math.floor(roll(n)*list.length)];
  for(const [i,t] of room.tiles.entries()){
    const {x,z,col,row,tile}=t,s=room.cell;
    add(solid,'box',pick(style.floor,i),x,-.115,z,s+.006,.23,s+.006);
    add(roof,'box',pick(style.rocks,i+67),x,3.19,z,s+.01,.31,s+.01);
    for(const [dx,dz] of sides){
      if(explorationRoomCell(room,col+dx,row+dz))continue;
      const a=x+dx*(s/2+.10),b=z+dz*(s/2+.10),w=dx?.24:s+.28,d=dz?.24:s+.28;
      if(room.grid[row+dz]?.[col+dx]==='l'){
        add(solid,'box','#44656e',a,-.30,b,w,.59,d);
        continue;
      }
      add(solid,'box',pick(style.rocks,i*9+dx-2*dz),a,1.5,b,w,3,d);
      for(let k=0;k<4;k++){
        const n=i*18+k*3+dx-4*dz,offset=(k-1.5)*.60;
        const jag=add(solid,'shard',pick(style.rocks,n),a+dz*offset,1.07+roll(n)*1.03,b+dx*offset,
          dx?.23:.50,1.13+roll(n+1)*.61,dz?.23:.50);
        jag.rotation.set(.28*roll(n+2),roll(n+3)*.7,.28*roll(n+4));
      }
    }
    if(id==='atalho'&&(i%3===0||tile==='b')){
      const eastWest=explorationRoomCell(room,col-1,row)&&explorationRoomCell(room,col+1,row);
      for(const sign of [-1,1]){
        const xx=x+(eastWest?0:sign*1.25),zz=z+(eastWest?sign*1.25:0);
        add(solid,'box','#634737',xx,1.39,zz,.12,2.78,.14);
        add(solid,'box','#87715a',xx,.17,zz,.17,.25,.19);
      }
      add(solid,'box','#76523a',x,2.73,z,eastWest ? .19 : 2.65,.19,eastWest?2.65:.19);
    }
    if(tile==='k'||tile==='s'||tile==='g'||tile==='b'){
      if(id==='eco'){
        for(let k=0;k<7;k++){
          const m=part(trim,'crystal',style.gem,[x+1.07+roll(k)*.16,.29+roll(k+9)*.23,z+(k-3)*.24],
            [.105+roll(k+1)*.06,.33+roll(k+8)*.29,.12],true);
          m.rotation.z=-.41+roll(k+18)*.31;
        }
      }else if(id==='teia'){
        for(const sign of [-1,1]){
          const ring=part(trim,'ring','#b7a6ac',[x+sign*1.29,1.85,z],[.62,.62,.62]);
          ring.rotation.y=Math.PI/2;
          for(const a of [0,Math.PI/3,Math.PI*2/3]){
            const uy=Math.sin(a)*.65,uz=Math.cos(a)*.65,xx=x+sign*1.285;
            beam([xx,1.85-uy,z-uz],[xx,1.85+uy,z+uz],'#c4b6bf',.019);
          }
        }
      }else{
        for(let k=0;k<3;k++)add(solid,'cylinder','#684f3b',x-1.10,.39,z+(k-1)*.63,.19,.78,.22);
        add(solid,'box','#866344',x+1.05,.30,z+.7,.34,.60,.59);
      }
      light(x,z,style.light,id==='eco'?19:12);
    }
    if(id===WHISPER_ID&&i%4===0){
      const wallSide=sides.find(([dx,dz])=>!explorationRoomCell(room,col+dx,row+dz));
      if(wallSide){const [dx,dz]=wallSide;
        for(let k=0;k<3;k++){
          const m=part(trim,'crystal',k%2?'#94daca':'#a3e9bb',[x+dx*1.22+dz*(k-1)*.25,.27+k*.14,z+dz*1.22+dx*(k-1)*.2],[.10,.26+k*.12,.11],true);
          m.rotation.z=.16*(k-1);
        }
      }
      if(i%12===0)light(x,z,style.light,8);
      const taper=add(roof,'cone','#49656a',x+(i%3-1)*.45,2.79,z,.23,.57,.27);taper.rotation.z=Math.PI;
    }
    if(id==='eco'&&i%4===0){
      const sgn=i%3===0?-1:1;
      const icicle=add(roof,'cone',pick(style.rocks,i),x+sgn*.96,2.61,z,.26,.88,.30);
      icicle.rotation.z=Math.PI;
    }
  }
  for(const {x,z,col,row} of room.water){
    const s=room.cell;
    add(solid,'box','#355361',x,-.59,z,s,.30,s);
    part(trim,'box','#226b79',[x,-.421,z],[s+.008,.023,s+.008],true);
    add(roof,'box','#42515c',x,3.19,z,s+.01,.31,s+.01);
    for(const [dx,dz] of sides){
      if(explorationRoomCell(room,col+dx,row+dz)||room.grid[row+dz]?.[col+dx]==='l')continue;
      const a=x+dx*(s/2+.10),b=z+dz*(s/2+.10);
      add(solid,'box','#465f69',a,1.25,b,dx?.23:s+.28,3.45,dz?.23:s+.28);
    }
    const glow=new T.PointLight(0x397c9e,7.5,5,2);glow.position.set(x,-.18,z);root.add(glow);
  }
  for(const exit of room.exits){
    const {x,z,id:tag}=exit,w=tag==='entry'?1:-1;
    add(solid,'box','#66564b',x,1.27,z+w*(room.cell/2-.08),1.35,2.54,.09);
    for(const s of [-1,1]){
      add(solid,'box','#845f43',x+s*.71,1.28,z+w*(room.cell/2-.25),.14,2.56,.16);
      part(trim,'crystal',style.gem,[x+s*.72,1.84,z+w*.89],[.08,.13,.08],true);
    }
    add(solid,'box','#987151',x,2.51,z+w*(room.cell/2-.25),1.58,.15,.19);
    light(x,z,style.light,12);
  }
  return compileModel(root);
}
