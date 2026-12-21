import {districtReserved} from '../../world/VillageDistrict.js';
import {inFarmland} from '../../world/Farmland.js';
import * as T from 'three';
import {VILLAGE_PLOTS,VILLAGE_SITES} from '../../world/Village.js';
import {villageElevation} from '../../world/VillageElevation.js';
import {VILLAGE_TREES} from './Forest.js';
import {villagePathCoverage} from './VillageScenery.js';

const TAU=Math.PI*2;
const STONE={
  ledge:['#79676b','#9d8680','#ae9688','#c5a58c','#645761'],
  boulder:['#5f6461','#808079','#a19888','#b1a186','#5c5e55'],
  scree:['#7b6966','#9c887b','#ae9b88','#bf9a7c','#605d57']
};
const MOSS=['#5d6336','#727a3e','#8c8946','#92965a'];
const LICHEN=['#ad9c68','#c4ae72','#90935c','#a1966e'];
const rand=(seed,i)=>{const n=Math.sin(seed*61.871+i*107.917+.91)*42719.733;return n-Math.floor(n);};
const pick=(items,seed,n)=>items[Math.floor(rand(seed,n)*items.length)];
const record=(kind,x,z,sx,sz,h,angle)=>({kind,x,z,sx,sz,h,angle});
const base=[
  // Rock strata partially exposed where the lookout drops into the woods.
  record('ledge',3.65,-9.25,.82,.78,1.24,.18),
  record('ledge',3.65,-10.43,.76,.51,1.02,-.10),
  record('ledge',3.69,-8.10,.70,.54,.79,.17),
  record('ledge',4.55,-7.82,.46,.41,.69,.26),
  record('ledge',2.75,-9.43,.68,.65,.84,-.25),
  record('ledge',2.60,-8.30,.71,.51,.62,.35),
  record('ledge',6.13,-12.51,1.21,.63,.89,.09),
  record('ledge',7.87,-12.46,.94,.61,.80,.38),
  record('ledge',9.18,-12.49,.76,.56,.70,1.05),
  record('ledge',13.62,-8.20,1.13,.67,.95,.25),
  record('ledge',14.61,-8.86,.79,.63,.74,-.35),
  record('scree',3.74,-9.95,.43,.24,.25,.66),
  record('scree',2.73,-10.66,.38,.27,.24,.44),
  // Woodland outcrops frame the clearing without covering the paths.
  record('boulder',-12.75,5.42,1.45,.85,1.19,-.55),
  record('boulder',-14.3,4.64,.97,.76,.93,.32),
  record('boulder',-15.31,5.51,.71,.60,.73,.17),
  record('boulder',-12.92,-4.18,1.18,.64,.91,.21),
  record('boulder',-14.25,-3.55,.96,.69,.63,.82),
  record('boulder',-11.45,11.8,1.14,.76,1.03,.43),
  record('boulder',-12.98,12.42,.72,.64,.59,-.21),
  record('boulder',14.8,12.33,1.26,.56,.83,.16),
  record('boulder',16.1,12.66,.68,.59,.60,-.34),
  record('boulder',19.63,7.34,1.15,.78,.91,.62),
  record('boulder',20.84,7.73,.76,.58,.62,-.43),
  record('boulder',17.05,-8.65,1.23,.68,.87,-.54),
  record('boulder',18.7,-8.72,.90,.67,.73,.25),
  record('boulder',-8.95,-8.55,1.10,.63,.95,-.31),
  record('boulder',-8.19,-9.27,.59,.50,.64,.45),
  record('scree',-10.0,1.25,.42,.30,.35,-.12),
  record('scree',9.82,5.92,.52,.36,.33,.22),
  record('scree',-11.69,7.90,.46,.37,.34,.39),
  record('scree',-3.75,8.58,.38,.27,.43,-.73),
  record('scree',2.99,8.96,.35,.23,.23,.54)
];
const reserve=(x,z)=>{
  if(districtReserved(x,z,.18)||inFarmland(x*50,z*50,8))return true;
  if(villagePathCoverage(x,z)>.16||VILLAGE_TREES.some(t=>Math.hypot(x-t.x,z-t.z)<.54))return true;
  if(Object.values(VILLAGE_PLOTS).some(p=>Math.abs(x-p.x/50)<(p.width??2.75)/2+.16&&Math.abs(z-p.y/50)<(p.depth??1.62)/2+.16))return true;
  if(Object.values(VILLAGE_SITES).some(p=>Math.hypot(x-p.x/50,z-p.y/50)<.88))return true;
  // Leave clearance for both the starting curtain wall and its two extensions.
  if(x>-11.4&&x<18.05&&[-11.4,-7,7].some(w=>Math.abs(z-w)<.22))return true;
  if(z>-11.65&&z<7.22&&[-11,11,17.7].some(w=>Math.abs(x-w)<.22))return true;
  return false;
};
export function rockFootprintClear({x,z,sx,sz,angle}){
  if(reserve(x,z))return false;
  const ca=Math.cos(angle),sa=Math.sin(angle);
  for(const ring of [.55,1.1])for(let i=0;i<12;i++){
    const a=TAU*i/12,u=Math.cos(a)*sx*ring,v=Math.sin(a)*sz*ring;
    if(reserve(x+u*ca-v*sa,z+u*sa+v*ca))return false;
  }
  return true;
}
export function villageRockSites(){
  const sites=base.filter(rockFootprintClear);
  for(let i=0;i<21;i++){
    const p=sites[i];
    if(!p||p.kind==='scree')continue;
    for(let k=0;k<2;k++){
      const s=100+i*9+k,a=TAU*rand(s,1),d=.94+rand(s,2)*.87;
      const m=.16+rand(s,3)*.22;
      const stone=record('scree',p.x+Math.cos(a)*d,p.z+Math.sin(a)*d,m,m*.62,m*.84,a);
      if(rockFootprintClear(stone))sites.push(stone);
    }
  }
  return sites;
}
const colors={};
function color(hex){return colors[hex]??=new T.Color(hex);}
const a3=new T.Vector3(),b3=new T.Vector3(),normal=new T.Vector3();
const mixed=new T.Color();
function makeBatch(){
  const pos=[],cols=[];
  function tri(a,b,c,hex,tone=1,weather=0){
    normal.crossVectors(a3.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),b3.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]));
    if(normal.lengthSq()<1e-11)return;
    mixed.copy(color(hex)).lerp(color('#b4a17e'),weather).multiplyScalar(tone);
    for(const v of [a,b,c]){pos.push(...v);cols.push(mixed.r,mixed.g,mixed.b);}
  }
  function geometry(){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere();
    return geom;
  }
  return {tri,geometry};
}
function chisel(batch,rock,seed){
  const {kind,x,z,sx,sz,h,angle}=rock,n=kind==='scree'?7:9,foundation=villageElevation(x,z);
  const palette=STONE[kind],shapes=kind==='ledge'?[[0,.88],[.20,1],[.43,.91],[.49,.93],[.72,.77],[.94,.72]]:
    [[0,.76],[.26,1],[.57,.90],[.86,.62]];
  const cs=Math.cos(angle),sn=Math.sin(angle);
  const offsets=Array.from({length:n},(_,j)=>[(j+(rand(seed,11+j)-.5)*.31)/n*TAU,.78+rand(seed,31+j)*.24]);
  const topBiasX=(rand(seed,81)-.5)*(kind==='ledge'?.56:.40),topBiasZ=(rand(seed,82)-.5)*.35;
  const rings=shapes.map(([level,width],i)=>offsets.map(([a,irregular],j)=>{
    const rawX=Math.cos(a),rawZ=Math.sin(a);
    // Layered ledges keep a blockier cross-section than loose forest boulders.
    const side=t=>kind==='ledge'?Math.sign(t)*Math.abs(t)**.61:t;
    const chip=kind==='ledge'&&i>2&&j===(seed%n)?-.21:0;
    const u=sx*(side(rawX)*irregular*(width+chip)+topBiasX*level);
    const v=sz*(side(rawZ)*irregular*(width+chip)+topBiasZ*level);
    const xx=x+u*cs-v*sn,zz=z+u*sn+v*cs;
    const trim=h*((rand(seed,120+j)-.5)*.16+Math.sin(a+angle)*.07)*Math.min(1,level*3);
    const yy=i===0?villageElevation(xx,zz)-.09:foundation+level*h+trim;
    return [xx,yy,zz];
  }));
  const mossSeed=kind==='boulder'?.68:kind==='ledge'?.37:.25;
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
    const k=(j+1)%n,lower=rings[i],upper=rings[i+1];
    const band=kind==='ledge'&&i===2;
    const moss=i===rings.length-2&&rand(seed,230+j)<mossSeed*.44;
    const tone=.91+rand(seed,252+j)*.11;
    const shade=moss?pick(MOSS,seed,280+j):band?palette[3]:pick(palette,seed,345+i*n+j);
    batch.tri(lower[j],upper[j],lower[k],shade,tone);
    batch.tri(upper[j],upper[k],lower[k],shade,tone*(.97+rand(seed,410+i+j)*.07));
  }
  const top=rings.at(-1),c=[x+(topBiasX*cs-topBiasZ*sn)*sx*.94,foundation+h*((kind==='ledge'?.956:.98)+rand(seed,505)*.041),z+(topBiasX*sn+topBiasZ*cs)*sz*.94];
  for(let j=0;j<n;j++){
    const k=(j+1)%n,tone=.92+rand(seed,521+j)*.11;
    const shade=rand(seed,601+j)<mossSeed?pick(MOSS,seed,702+j):pick(palette.slice(1,4),seed,801+j);
    batch.tri(c,top[k],top[j],shade,tone,.035);
    if(h<.28||rand(seed,890+j)<.49)continue;
    // Tiny broken lichen crusts on the same sloping facet, not floating planes.
    const u=.3+rand(seed,951+j)*.24,v=.18+rand(seed,982+j)*.14,scale=.067+rand(seed,991+j)*.071;
    const at=(s,t)=>[c[0]*(1-s-t)+top[k][0]*s+top[j][0]*t,c[1]*(1-s-t)+top[k][1]*s+top[j][1]*t+.008,c[2]*(1-s-t)+top[k][2]*s+top[j][2]*t];
    batch.tri(at(u-scale,v),at(u,v+scale),at(u+scale*.85,v),pick(LICHEN,seed,1032+j),.91+rand(seed,1089+j)*.17);
    batch.tri(at(u-scale,v),at(u+scale*.85,v),at(u+.018,v-scale*.61),pick(LICHEN,seed,1121+j),.94);
  }
}
export function createVillageRocks(){
  const root=new T.Group();root.name='Santuário · afloramentos e seixos';
  const sites=villageRockSites();
  for(const [id,name] of [['ledge','Mirante · estratos'],['boulder','Bosque · pedras com musgo'],['scree','Fragmentos de pedra']]){
    const batch=makeBatch();
    let total=0;
    sites.forEach((site,i)=>{if(site.kind===id){chisel(batch,site,11+i*137);total++;}});
    const geom=batch.geometry();
    const m=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,roughness:.98,metalness:0}));
    m.name=name;m.userData={ownGeometry:true,ownMaterial:true,rockCount:total};
    m.castShadow=id!=='scree';m.receiveShadow=true;root.add(m);
  }
  return root;
}
