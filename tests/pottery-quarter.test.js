import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {POTTERY,POTTERY_HOUSE as H,POTTER_HOME_ID,POTTER_HOME_DOOR,POTTERY_COUNTER as C,POTTERY_PLAQUE as K,potteryRoadDistance,POTTERY_SOLIDS} from '../src/world/PotteryQuarter.js';
import {potteryTargets,usePottery} from '../src/world/PotteryService.js';
import {VILLAGE_BASE,villageLayout,inVillage,moveAtVillageWall} from '../src/world/Village.js';
import {surfaceMapView} from '../src/ui/MapProjection.js';
import {insideFortress,crossesFortress,excludeEnemyFromFortresses} from '../src/world/FortressBounds.js';
import {moveAtFacades,DOORS} from '../src/world/Interiors.js';
import {buildInteriorScene,roomObstacles} from '../src/render/three/InteriorScenes.js';
import {createVillageCurtain} from '../src/render/three/VillageCurtain.js';
import {createPotteryDistrict} from '../src/render/three/assets/olaria/PotteryDistrict.js';
import {createTownEconomy,townPrice} from '../src/world/TownEconomy.js';
import {loadTownWallet,saveTownWallet} from '../src/world/TownLife.js';
import {surfaceElevation} from '../src/world/Volcano.js';
import {reserveExploration} from '../src/world/Exploration.js';
import {occupiesValleyScenery} from '../src/world/Valley.js';
import {distanceToPathEdge} from '../src/render/three/ValleyPaths.js';
const xy=(x,z)=>({x:x*50,y:z*50}),game=(unlocked=[])=>({villageActive:true,campaign:{fortresses:[{}],farm:{unlocked}},player:xy(-27,-15.45)});
const dispose=m=>m.traverse(x=>{if(x.isMesh){x.geometry.dispose();x.material.dispose();}});
test('144 m² habitáveis reais, sem anexar o resto do retângulo de enquadramento nem cruzar trilhas ou as três portas originais',()=>{
 const {left,right,top,bottom}=POTTERY;assert.equal((right-left)*(bottom-top),144);
 assert.equal((VILLAGE_BASE.right-VILLAGE_BASE.left)*(VILLAGE_BASE.bottom-VILLAGE_BASE.top)/2500,1007.5);
 for(let x=left;x<=right;x+=.5)for(let z=top;z<=bottom;z+=.5){
  // Existing garden lip touches the very southeast boundary (4.93 cm).
  assert.ok(Math.abs(surfaceElevation(x,z))<.051);
  assert.ok(distanceToPathEdge(x,z)>2);
  assert.ok(!reserveExploration(x,z,.15)&&!occupiesValleyScenery(x,z));
 }
 for(const unlocked of [[],['plot-5'],['plot-6'],['plot-5','plot-6']]){
  const g=game(unlocked),l=villageLayout(g);
  assert.deepEqual(l.gates.map(g=>[g.x,g.y]),[[75,350],[unlocked.includes('plot-5')?885:550,0],[-500,-1200]]);
  assert.equal(l.bounds.left,-1675);
  assert.ok(inVillage(g,g.player)&&insideFortress(g,g.player)&&surfaceMapView(g,true).bounds.left<left*50);
  assert.ok(!insideFortress(g,xy(-28,-7))&&!insideFortress(g,xy(-28,-21.5))&&!insideFortress(g,xy(-34,-15)));
  // No invisible wall through the centre, no diagonal escape through outer corners.
  for(const [a,b] of [[xy(-32.8,-15),xy(-34.2,-15)],[xy(-27,-20.6),xy(-27,-21.6)],[xy(-27,-9.45),xy(-27,-8.5)]])
   assert.notDeepEqual(moveAtVillageWall(g,a,b.x,b.y),b);
  const shot=xy(-31,-15);assert.ok(crossesFortress(g,xy(-35,-15),shot));
  const beast={...xy(-33.35,-15),radius:12,type:'slime',vx:75,vy:0};
  assert.ok(excludeEnemyFromFortresses(g,beast,xy(-35,-15)));assert.ok(beast.x<left*50);
 }
});
test('ligação real e livre entre as casas antigas, o forno e a banca; a muralha também abre na malha',()=>{
 const game0=game(),wall=createVillageCurtain(game0);
 const segments=[[[-11.5,-15.45],[-30.55,-15.45]],[[-30.55,-15.45],[-30.55,-12.43]],[[-25.91,-15.45],[-25.91,-17.13]]];
 for(const [a,b] of segments){
  const g=game0,n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);let p=xy(...a);
  for(let i=1;i<=n;i++){
   const q=xy(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);assert.deepEqual(moveAtFacades(p,moveAtVillageWall(g,p,q.x,q.y),16,true),q);p=q;
  }
 }
 for(const [z,wallExpected] of [[-15.45,false],[-17.8,true],[-12.93,true]]){
  const hits=new Raycaster(new Vector3(-20.3,1.27,z),new Vector3(-1,0,0),0,2.4).intersectObject(wall,true);
  assert.equal(hits.length>0,wallExpected,'parede em z='+z);
 }
 assert.equal(DOORS.house.x,119);assert.equal(DOORS.workshop.x,-315);
 assert.ok(potteryRoadDistance(-21.5,-15.45)<-.9);
 dispose(wall);
});
test('a olaria usa o mercado real; conserva itens/moedas; não permite compra de longe, fechada ou sem fundos',()=>{
 const g=game();g.town={economy:createTownEconomy(),wallet:{coins:16,stock:{water:1}}};g.town.economy.tick=34;
 const store=new Map(),storage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};let saves=0;
 const save=w=>{saves++;return saveTownWallet(w,storage);};
 assert.equal(usePottery(g,'pottery-water',save),null);
 g.player={x:C.x,y:C.y-20};const m=g.town.economy,old=m.market.stock.water,cash=m.market.coins,price=townPrice(m,'water').buy;
 assert.ok(potteryTargets(g.player,g.town)[0].label.includes(price+' moedas'));
 assert.match(usePottery(g,'pottery-water',save),/\+1 água/);assert.equal(loadTownWallet(storage).stock.water,2);
 assert.equal(g.town.wallet.coins,16-price);assert.equal(m.market.stock.water,old-1);assert.equal(m.market.coins,cash+price);
 g.town.wallet.coins=0;assert.match(usePottery(g,'pottery-water',save),/Faltam moedas/);assert.equal(saves,1);
 m.tick=0;assert.match(usePottery(g,'pottery-water',save),/7h às 20h/);g.player={...K};
 assert.match(usePottery(g,'pottery-lore',save),/três folhas/);assert.equal(saves,1);
 g.interior={id:'house'};assert.equal(usePottery(g,'pottery-lore',save),null);
});
test('casa do oleiro e banca de barro são 3 lotes estáticos, não um objeto por caco',()=>{
 const root=createPotteryDistrict();let tris=0;
 root.traverse(o=>{if(!o.isMesh)return;tris+=o.geometry.attributes.position.count/3;
  assert.ok(o.geometry.boundingBox&&o.geometry.attributes.position.array.every(Number.isFinite));});
 assert.equal(root.children.length,3);assert.ok(tris>5000&&tris<14000,tris);
 assert.ok(POTTERY_SOLIDS.some(b=>H.x*50>b.left&&H.x*50<b.right&&H.z*50>b.top&&H.z*50<b.bottom));
 dispose(root);
});

test('a casa do oleiro tem porta própria e estúdio instanciado com o seu torno físico',()=>{
 assert.equal(DOORS[POTTER_HOME_ID],POTTER_HOME_DOOR);
 const scene=buildInteriorScene(POTTER_HOME_ID);assert.ok(scene.room.getObjectByName('Torno e peças vidradas'));
 assert.ok(roomObstacles(POTTER_HOME_ID).some(b=>b.left< -3&&b.right> -3&&b.top<1.2&&b.bottom>1.2));
 dispose(scene.room);scene.shadow.dispose();
});
