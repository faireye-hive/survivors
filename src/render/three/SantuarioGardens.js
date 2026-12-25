import {cityYardReserve} from '../../world/CityYards.js';
// Low rooted border flowers in the garden strips beside house approaches.
// Soft foliage only (no gameplay obstacle). One static mesh per sector.
import * as T from 'three';
import {CITY_LOTS,CITY_STATIONS,CITY_STORY_WELL,CITY_SEWER,cityLotAt,cityGround,cityWalkHeight} from '../../world/SantuarioCity.js';

const colors=['#ecba58','#c278a9','#e0d7b4','#a58ad0','#cd7771'];
const hash=(a,b)=>{const v=Math.sin(a*87.19+b*65.1+19.4)*43758.5453;return v-Math.floor(v);};
function paved(x,z){
 const ax=Math.abs(x),az=Math.abs(z);
 return (ax<10.25&&az<9.25)||ax<2.85||az<2.95||Math.abs(az-21.5)<2.65||Math.abs(ax-28)<1.40||Math.abs(ax-44)<1.45;
}
export function safeGardenPoint(x,z){
 if(cityYardReserve(x,z,.05)||paved(x,z)||cityLotAt(x,z)||Math.max(Math.abs(x)-46,Math.abs(z)-38)>0)return false;
 if([...Object.values(CITY_STATIONS),CITY_STORY_WELL,CITY_SEWER].some(p=>Math.hypot(x-p.x,z-p.z)<1.65))return false;
 // Keep the centre of every house approach clear.
 if(CITY_LOTS.some(l=>Math.abs(x-l.doorX)<1.35&&Math.abs(z-l.doorZ)<4.5))return false;
 const h=cityGround(x,z)+.055;
 return cityWalkHeight({x:x*50,y:z*50,h},x,z)!==null;
}
export function gardenPlants(){
 const plants=[];
 for(const [i,l] of CITY_LOTS.entries()){
  // On the outside of the actual frontage/porch bounds, in narrow strips.
  const dir=Math.sign(l.doorZ-l.z);
  const front=dir>0?l.bottom:l.top;
  for(const side of [-1,1]){
   const cx=l.x+side*(2.25+hash(i,side)*1.1),cz=front+dir*.64;
   for(let k=0;k<24;k++){
    const x=cx+(hash(k,i*3+side)-.5)*1.55,z=cz+(hash(k+37,i-side)-.5)*.52;
    if(!safeGardenPoint(x,z))continue;
    plants.push({x,z,y:cityGround(x,z)+.025,height:.19+hash(k+67,i)*.24,type:(i+(side===1?2:0))%colors.length,seed:hash(k,i+50)});
   }
  }
 }
 return plants;
}
const getColor=p=>new T.Color(p);
function patchMesh(plants,mat){
 const pos=[],col=[],triangle=(a,b,c,color)=>{pos.push(...a,...b,...c);for(let j=0;j<3;j++)col.push(color.r,color.g,color.b);};
 for(const p of plants){
  const {x,z,y,height:h,seed}=p,green=getColor(seed<.5?'#496e35':'#6a833f'),leaf=getColor('#77924a'),petal=getColor(colors[p.type]),centre=getColor('#d89b3e'),r=.045+seed*.026;
  const angle=seed*Math.PI*2,tip=[x+Math.sin(angle)*.025,y+h,z+Math.cos(angle)*.025];
  const base=[x,y,z];
  // Crossed stems and leaves, side silhouettes visible at eye height.
  for(let j=0;j<3;j++){
   const a=angle+j*Math.PI*2/3,dx=Math.sin(a),dz=Math.cos(a);
   triangle([x-dz*.008,y,z+dx*.008],[x+dz*.008,y,z-dx*.008],tip,green);
   const t=.29+j*.17,stem=[x,y+h*t,z],end=[x+dx*.095,y+h*t+.035,z+dz*.095];
   triangle(stem,[x-dz*.037,y+h*t+.025,z+dx*.037],end,leaf);
   triangle(stem,end,[x+dz*.037,y+h*t+.025,z-dx*.037],green);
  }
  // Several cupped petals, not billboard sprites. Lavender has three tiers.
  const tiers=p.type===3?3:1;
  for(let level=0;level<tiers;level++){
   const sy=tip[1]-level*.043,px=tip[0],pz=tip[2],c=[px,sy,pz],radius=r*(tiers===1?1:.65+.1*level);
   for(let j=0;j<5;j++){
    const a=j*Math.PI*2/5+angle,d1=a-.39,d2=a+.39;
    const left=[px+Math.sin(d1)*radius,sy+.011,pz+Math.cos(d1)*radius],right=[px+Math.sin(d2)*radius,sy+.011,pz+Math.cos(d2)*radius],end=[px+Math.sin(a)*radius*1.27,sy+.028,pz+Math.cos(a)*radius*1.27];
    triangle(c,end,left,petal);triangle(c,right,end,petal);
   }
   for(let j=0;j<5;j++){const a=j*Math.PI*2/5,b=(j+1)*Math.PI*2/5;triangle([px,sy+.016,pz],[px+Math.sin(a)*radius*.3,sy+.008,pz+Math.cos(a)*radius*.3],[px+Math.sin(b)*radius*.3,sy+.008,pz+Math.cos(b)*radius*.3],centre);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();return new T.Mesh(g,mat);
}
export function buildSantuarioGardens(room){
 const plants=gardenPlants(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
 const chunks=new Map();
 for(const p of plants){const key=Math.floor(p.x/24)+':'+Math.floor(p.z/24);if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(p);}
 const meshes=[...chunks.entries()].map(([key,items])=>{const m=patchMesh(items,material);m.name='Floreiras baixas • '+key;room.add(m);return m;});
 return {count:plants.length,update(x,z){for(const m of meshes){const s=m.geometry.boundingSphere;m.visible=Math.hypot(x-s.center.x,z-s.center.z)<25+s.radius;}},
 dispose(){for(const m of meshes){m.removeFromParent();m.geometry.dispose();}material.dispose();}};
}
