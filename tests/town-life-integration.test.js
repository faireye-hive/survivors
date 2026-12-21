import test from 'node:test';
import assert from 'node:assert/strict';
import {TOWN_ANCHORS,townRoute,createTownLife,updateTownLife,loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {moveAtVillageWall} from '../src/world/Village.js';
import {moveAtFacades} from '../src/world/Interiors.js';

test('pedestres têm caminhos entre todos os destinos sem atravessar uma fachada ou portão fechado',()=>{
  const anchors=Object.keys(TOWN_ANCHORS),verified=new Set(),g={villageActive:true};
  for(const a of anchors)for(const b of anchors){
    const path=townRoute(a,b);
    assert.equal(path[0],a);assert.equal(path.at(-1),b);
    for(let i=1;i<path.length;i++){
      const key=path[i-1]+'>'+path[i];if(verified.has(key))continue;verified.add(key);
      const [x,z]=TOWN_ANCHORS[path[i-1]],[nx,nz]=TOWN_ANCHORS[path[i]];
      const n=Math.ceil(Math.hypot(nx-x,nz-z)*9);
      for(let k=0;k<n;k++){
        const p={x:(x+(nx-x)*k/n)*50,y:(z+(nz-z)*k/n)*50};
        const q={x:(x+(nx-x)*(k+1)/n)*50,y:(z+(nz-z)*(k+1)/n)*50};
        const at=moveAtFacades(p,moveAtVillageWall(g,p,q.x,q.y),13);
        assert.ok(Math.hypot(at.x-q.x,at.y-q.y)<.05,[key,q.x/50,q.y/50]);
      }
    }
  }
});
test('rotina move pessoas na superfície, gera produção e oculta moradores no sono',()=>{
  const t=createTownLife();let moved=false,slept=false,day=0;
  for(let i=0;i<10800;i++){
    updateTownLife(t,1/30);
    const ana=t.people.find(p=>p.id==='ana');
    moved||=ana.moving;slept||=!ana.visible;day=t.economy.tick;
  }
  assert.ok(moved&&slept&&day>96);
  assert.ok(t.economy.field.harvests>0&&t.economy.stats.npcSales>0);
});
test('moedas e itens da feira persistem, sem modificar saldo do perfil',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const w=loadTownWallet(storage);w.coins-=4;w.stock.grain=1;
  saveTownWallet(w,storage);const reloaded=loadTownWallet(storage);
  assert.equal(reloaded.coins,28);assert.equal(reloaded.stock.grain,1);
});
