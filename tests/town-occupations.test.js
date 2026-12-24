import test from 'node:test';
import assert from 'node:assert/strict';
import {createTownLife,updateTownLife,TOWN_ANCHORS,townRoute} from '../src/world/TownLife.js';
import {createTownEconomy,stepTownEconomy,TOWN_GOODS,TOWN_RESIDENTS,TOWN_TICK_SECONDS,tradeTownGood,townService} from '../src/world/TownEconomy.js';
import {moveAtFacades} from '../src/world/Interiors.js';
import {moveAtVillageWall,inVillage} from '../src/world/Village.js';
import {moveAtValleySurface,inValleyWater} from '../src/world/Valley.js';
import {riverX,riverHalfWidth} from '../src/world/ValleyRiver.js';
import {moveOnVolcano} from '../src/world/Volcano.js';
import {moveAtExplorationWall} from '../src/world/Exploration.js';

test('13 moradores: turno visível no posto certo, transporte real e comércio em três dias',()=>{
  const town=createTownLife(),{economy,people}=town,seen=new Map(),every=new Set();let inTransit=0;
  const required={ana:'farm harvest',bento:'drawWater haulWater',cira:'hunt',davi:'sweep gather',elsa:'chop haulWood',
    felix:'mine',gia:'sew housekeep',hugo:'hammer sharpen',ines:'fletch',joao:'cook',lia:'sell',mara:'teach',nara:'heal'};
  for(let i=0;i<10800;i++){
    updateTownLife(town,.1);
    for(const p of people){
      const n=economy.residents[p.id];
      assert.ok(Number.isFinite(p.dutyYaw));
      if(p.jobPhase==='travel'||p.jobPhase==='carry'){
        assert.ok(['walk','haulWood','haulWater'].includes(p.duty));inTransit++;
        if(p.jobPhase==='carry'){
          assert.equal(p.target,'market');assert.ok(n.cargo[p.carrying]>0);
        }
      }else{
        assert.equal(p.node,p.target);assert.equal(economy.onsite[p.id],p.node);assert.equal(p.moving,false);
      }
      if(!p.visible)continue;
      (seen.get(p.id)??seen.set(p.id,new Set()).get(p.id)).add(p.duty);
      every.add(p.duty);
      if(p.duty==='sharpen'||p.duty==='hammer'){
        assert.equal(p.node,'forge');assert.equal(p.dutyYaw,Math.PI);
        assert.ok(Math.hypot(p.x-7.92,p.z+14.81)<.001);
        if(p.duty==='sharpen')assert.ok(n.cargo.swords>0);
      }
      if(p.duty==='housekeep'){assert.equal(p.node,'home-east');assert.equal(p.dutyYaw,Math.PI);}
      if(p.preyVisible||p.preyCaught){
        assert.equal(p.duty,'hunt');assert.equal(p.id,'cira');assert.deepEqual(p.preyPoint,{x:-17.25,z:-27.80});
        if(p.preyVisible)assert.ok(economy.woodland.game>0);
        if(p.preyCaught)assert.ok(n.cargo.meat>0);
      }
    }
  }
  for(const [id,actions] of Object.entries(required))for(const a of actions.split(' '))assert.ok(seen.get(id)?.has(a),id+': '+a);
  assert.equal(people.length,TOWN_RESIDENTS.length);assert.equal(people.length,13);
  assert.ok(inTransit>0&&every.has('drink')&&every.has('eat'));
  assert.ok(economy.residents.davi.sweptDay&&economy.residents.gia.homeKeptDay);
  assert.ok(economy.stats.npcSales>0&&economy.stats.npcBuys>0);
  for(const id of Object.keys(TOWN_GOODS))assert.ok(economy.stats.produced[id]>0,id);
});

test('chegar à oficina, ter insumos e preparar um único lote antecede a venda na banca',()=>{
  const s=createTownEconomy();s.tick=34;s.onsite={};
  const h=s.residents.hugo;Object.assign(h.stock,{ore:5,wood:2,hide:2});
  const tick=()=>stepTownEconomy(s,TOWN_TICK_SECONDS);
  tick();assert.deepEqual(h.cargo,{});assert.equal(h.stock.ore,5);
  s.onsite.hugo='forge';tick();
  assert.equal(h.cargo.armour,1);assert.equal(h.stock.ore,2);
  tick();assert.equal(h.cargo.armour,1);assert.equal(h.stock.ore,2);
  h.visit=1;s.onsite.hugo=null;s.onsite.lia='market';tick();
  assert.equal(s.market.stock.armour,0);assert.equal(h.cargo.armour,1);
  s.onsite.hugo='market';s.onsite.lia=null;tick();
  assert.equal(s.market.stock.armour,0);assert.equal(h.cargo.armour,1);
  s.onsite.lia='market';tick();
  assert.equal(s.market.stock.armour,1);assert.equal(h.cargo.armour,0);
  const player={coins:50,stock:{}};
  s.onsite.lia=null;assert.equal(tradeTownGood(s,player,{side:'buy',good:'water'}).reason,'closed');
  s.residents.mara.activity={kind:'work'};s.onsite.mara=null;assert.equal(townService(s,player,'mara').reason,'closed');
});

test('caça e lenha esgotam, recuperam apenas na manhã simulada e respeitam os limites',()=>{
  const s=createTownEconomy();s.tick=34;s.onsite={cira:'hunt',elsa:'copse'};
  const tick=()=>stepTownEconomy(s,TOWN_TICK_SECONDS);
  s.woodland.game=1;s.woodland.timber=1;tick();
  assert.equal(s.residents.cira.huntPhase,'aim');assert.equal(s.residents.cira.cargo.meat,undefined);
  assert.equal(s.woodland.game,1);tick();
  assert.equal(s.residents.cira.cargo.meat,5);assert.equal(s.residents.elsa.cargo.wood,6);
  assert.deepEqual(s.woodland,{game:0,timber:0});
  s.tick=60;tick();assert.equal(s.residents.cira.cargo.meat,5);assert.equal(s.residents.elsa.cargo.wood,6);
  s.tick=119;s.onsite={};tick();assert.deepEqual(s.woodland,{game:2,timber:2});
  s.tick+=95;tick();s.tick+=95;tick();assert.deepEqual(s.woodland,{game:4,timber:5});
});

test('caminhos da floresta e rio: portões da cidade original/ampliada, solo e margens transitáveis',()=>{
  for(const unlocked of [[],['plot-5'],['plot-6'],['plot-5','plot-6']]){
    const g={villageActive:true,campaign:{farm:{unlocked}}};
    for(const dest of ['hunt','copse','river']){
      const route=townRoute('market',dest),[ex,ez]=TOWN_ANCHORS[dest];
      assert.equal(inVillage(g,{x:ex*50,y:ez*50}),false);
      for(let i=1;i<route.length;i++){
        const [x,z]=TOWN_ANCHORS[route[i-1]],[nx,nz]=TOWN_ANCHORS[route[i]],steps=Math.ceil(Math.hypot(nx-x,nz-z)*10);
        for(let k=0;k<steps;k++){
          const q=t=>({x:(x+(nx-x)*t/steps)*50,y:(z+(nz-z)*t/steps)*50});
          const p=q(k),to=q(k+1);
          const next=moveAtExplorationWall(p,moveAtValleySurface(p,moveOnVolcano(p,
            moveAtFacades(p,moveAtVillageWall(g,p,to.x,to.y),13,true),13),13),13);
          assert.ok(Math.hypot(to.x-next.x,to.y-next.y)<.1,dest+': '+route[i]);
          assert.equal(inValleyWater(to.x/50,to.y/50),false);
        }
      }
    }
  }
  const [x,z]=TOWN_ANCHORS.river,shore=riverX(z)-riverHalfWidth(z,-1);
  assert.ok(shore-x>0&&shore-x<.8);
});

test('sem insumos o ferreiro confere a oficina em vez de simular forja produtiva',()=>{
 const s=createTownEconomy();s.tick=34;s.onsite={hugo:'forge'};
 const n=s.residents.hugo;n.stock={water:4,meals:3};
 for(let i=0;i<2;i++){stepTownEconomy(s,TOWN_TICK_SECONDS);assert.equal(n.activity.duty,'inspect');assert.deepEqual(n.cargo,{});}
});
