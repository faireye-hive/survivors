import * as T from 'three';
import {CITY_FERRY,CITY_FERRY_ROAD} from '../../world/CityFerry.js';
import {CITY_ROAD_LINES} from '../../world/CityRoads.js';
import {WEST_ROADS} from '../../world/CityWestRoads.js';
import {EAST_ROADS} from '../../world/CityEastRoads.js';
import {CITY_SOUTH_ROADS} from '../../world/CitySouthRoads.js';

// The original Blender terrain at static_0294..0383 includes baked grass.
// Filter cover only where the new rounded ribbons actually go. Use an
// 8m segment index so filtering is one bounded pass, not a per-frame search.
const ids=new Set([...WEST_ROADS,...EAST_ROADS,...CITY_SOUTH_ROADS,CITY_FERRY_ROAD].map(r=>r.id));
const CELL=8,bins=new Map(),key=(a,b)=>a+':'+b;
for(const r of CITY_ROAD_LINES.filter(r=>ids.has(r.id)))for(let i=1;i<r.points.length;i++){
 const [ax,az]=r.points[i-1],[bx,bz]=r.points[i],w=r.width*.5+.05;
 const seg={ax,az,bx,bz,w:w*w};
 for(let x=Math.floor((Math.min(ax,bx)-w)/CELL);x<=Math.floor((Math.max(ax,bx)+w)/CELL);x++)
  for(let z=Math.floor((Math.min(az,bz)-w)/CELL);z<=Math.floor((Math.max(az,bz)+w)/CELL);z++){
   let a=bins.get(key(x,z));if(!a)bins.set(key(x,z),a=[]);a.push(seg);
  }
}
// The grass beneath the wooden planks must also be removed at the ramp
// mouth, where its blades would otherwise stick through the deck.
const deck={left:CITY_FERRY.startX,right:CITY_FERRY.endX,top:CITY_FERRY.z-CITY_FERRY.deckHalf,bottom:CITY_FERRY.z+CITY_FERRY.deckHalf};
for(let x=Math.floor(deck.left/CELL);x<=Math.floor(deck.right/CELL);x++)for(let z=Math.floor(deck.top/CELL);z<=Math.floor(deck.bottom/CELL);z++){
 const k=key(x,z);let a=bins.get(k);if(!a)bins.set(k,a=[]);a.push(deck);
}
export function newRoadCoverBlocked(x,z){
 const a=bins.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));if(!a)return false;
 for(const s of a){
  if(s.left!==undefined){if(x>=s.left&&x<=s.right&&z>=s.top&&z<=s.bottom)return true;continue;}
  const dx=s.bx-s.ax,dz=s.bz-s.az,t=Math.max(0,Math.min(1,((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz||1)));
  if((x-s.ax-t*dx)**2+(z-s.az-t*dz)**2<=s.w)return true;
 }
 return false;
}
export function clearNewRoadCover(source,geometry=source.geometry){
 const num=Number(source.name.match(/^static_(\d{4})$/)?.[1]??-1);
 if(num<294||num>383)return null;
 const p=geometry.attributes.position,ix=geometry.index,count=ix?.count??p?.count;if(!p||!count)return null;
 if(!geometry.boundingBox)geometry.computeBoundingBox();
 const b=geometry.boundingBox.clone().applyMatrix4(source.matrixWorld);
 let overlap=false;
 for(let x=Math.floor(b.min.x/CELL);x<=Math.floor(b.max.x/CELL)&&!overlap;x++)
  for(let z=Math.floor(b.min.z/CELL);z<=Math.floor(b.max.z/CELL);z++)if(bins.has(key(x,z))){overlap=true;break;}
 if(!overlap)return null;
 const v=new T.Vector3(),mask=new Uint8Array(p.count);
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(source.matrixWorld);mask[i]=Number(newRoadCoverBlocked(v.x,v.z));}
 const kept=[];
 for(let i=0;i<count;i+=3){
  const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
  if(!mask[a]&&!mask[b]&&!mask[c])kept.push(a,b,c);
 }
 if(kept.length===count)return null;
 const copy=geometry.clone();copy.setIndex(kept);copy.computeBoundingSphere();return copy;
}
