import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_SPAWN,CITY_BOUNDS,cityGround,cityWalkHeight,moveInCity} from '../src/world/SantuarioCity.js';
import {CITY_FAUNA_HABITATS} from '../src/world/CityFauna.js';
test('o jogador chega a cada habitat desde o nascimento com a colisão real do mapa',()=>{
const {left,right,top,bottom}=CITY_BOUNDS,w=right-left+1,pack=(x,z)=>(z-top)*w+x-left,key=i=>[i%w+left,Math.floor(i/w)+top];
const start=pack(CITY_SPAWN.x,CITY_SPAWN.z),work=[start],parent=new Map([[start,-1]]);
const step=(x,z,nx,nz)=>{const p={x:x*50,y:z*50,h:cityGround(x,z)+.055};const a=moveInCity(p,(nx-x)*50,(nz-z)*50);return Math.hypot(a.x-nx*50,a.y-nz*50)<1e-6;};
const habitats=CITY_FAUNA_HABITATS.map(h=>({id:h.id,name:h.name,x:h.x,z:h.z,goal:null}));
for(let i=0;i<work.length;i++){
 const k=work[i],[x,z]=key(k);
 for(const h of habitats)if(h.goal===null&&Math.hypot(x-h.x,z-h.z)<2){h.goal=k;}
 if(habitats.every(h=>h.goal!==null))break;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,nz=z+dz;if(nx<left||nx>right||nz<top||nz>bottom)continue;
  const n=pack(nx,nz);if(parent.has(n)||!step(x,z,nx,nz))continue;
  parent.set(n,k);work.push(n);
 }
}
for(const h of habitats){
 assert.notEqual(h.goal,null,h.id);
 const path=[];let k=h.goal;while(k!==start){path.push(key(k));k=parent.get(k);}path.reverse();
 let p={x:CITY_SPAWN.x*50,y:CITY_SPAWN.z*50,h:cityGround(CITY_SPAWN.x,CITY_SPAWN.z)+.055};
 for(const [x,z] of path){p=moveInCity(p,x*50-p.x,z*50-p.y);assert.ok(Math.hypot(p.x-x*50,p.y-z*50)<1e-6,h.id);}
 assert.ok(path.length>20&&path.length<220);assert.ok(Math.hypot(p.x/50-h.x,p.y/50-h.z)<2);
}

});
