// Real-scale indoor retrofit; original exterior doors and upstairs unchanged.
// The cellar is a separate, reusable enclosed room below each home's hatch.
export const CELLAR_ID='city-cellar',CELLAR_NAME='Porão';
export const CELLAR_BOUNDS=Object.freeze({left:-3.3,right:3.3,top:-3.6,bottom:3.85});
export const CELLAR_STAIRS=Object.freeze({left:-.81,right:.81,start:.8,end:3.75,height:2.65,treads:15});
export const CELLAR_OBSTACLES=Object.freeze([
 // the table and produce along the back wall; shelves and barrels flank
 // a central passage with real shoulder room.
 {left:-3.18,right:-2.32,top:-3.12,bottom:-.3},
 {left:2.35,right:3.17,top:-3.18,bottom:-.55},
 {left:-1.32,right:1.27,top:-3.42,bottom:-2.6},
 {left:-3.15,right:-1.85,top:1.65,bottom:3.7},
 {left:1.85,right:3.15,top:1.65,bottom:3.7},
 // Solid staircase flank walls keep movement on the climbable run.
 {left:-1.01,right:-.81,top:1.03,bottom:3.85},
 {left:.81,right:1.01,top:1.03,bottom:3.85}
].map(Object.freeze));
export const supportsHousing=l=>l?.asset==='residencia'||l?.asset==='sobrado'&&l.id!=='sobrado-10';
export const homeName=l=>l?.id.startsWith('sobrado')?'Sobrado '+l.id.slice(-2):'Casa '+l?.id.slice(-2);
export function houseLocalPoint(l,x,y){
 const rot=l.rotacao_graus*Math.PI/180;
 return {x:l.x+x*Math.cos(rot)-y*Math.sin(rot),z:l.z-(x*Math.sin(rot)+y*Math.cos(rot))};
}
export function houseHatch(l){
 if(!supportsHousing(l))return null;
 return {...houseLocalPoint(l,0,l.asset==='residencia'?3.65:-3.15),h:l.h+.035,lot:l.id};
}
export function houseBathTarget(l){
 if(!supportsHousing(l))return null;
 return {...houseLocalPoint(l,l.asset==='residencia'?-2.40:-3.50,3.35),h:l.h+.035,lot:l.id};
}
export function cityCellarTarget(room,lot,expected){
 const hatch=houseHatch(lot),a=room?.actor;
 if(!hatch||!a||room.id!=='santuario-ampliado'||expected&&expected!==lot.id||Math.abs(a.h-hatch.h)>.12||Math.hypot(a.x/50-hatch.x,a.y/50-hatch.z)>.76)return null;
 return {kind:'city-cellar',key:lot.id,x:hatch.x*50,y:hatch.z*50,label:'E · Abrir alçapão e descer ao porão'};
}
const U=50;
export function cellarHeight(x,z){
 const s=CELLAR_STAIRS;
 return x>s.left&&x<s.right&&z>s.start?s.height*Math.min(1,(z-s.start)/(s.end-s.start)):0;
}
export function cellarSession(city,lot,gaze){
 const z=3.19;
 return {id:CELLAR_ID,lot:lot.id,lotName:homeName(lot),parentRoom:city,outsideGaze:{...gaze},time:0,hintUntil:8,
  actor:{x:0,y:z*U,h:cellarHeight(0,z),vx:0,vy:0,facing:-Math.PI/2},
  obstacles:CELLAR_OBSTACLES.map(r=>({left:r.left*U,right:r.right*U,top:r.top*U,bottom:r.bottom*U}))};
}
export const nearCellarExit=p=>Math.abs(p.x/U)<.53&&p.y/U>3.05&&p.y/U<=3.85&&p.h>1.95;
export function cellarWalkable(x,z,r=.28){
 const b=CELLAR_BOUNDS;
 return x>=b.left+r&&x<=b.right-r&&z>=b.top+r&&z<=b.bottom-r&&!CELLAR_OBSTACLES.some(o=>x>o.left-r&&x<o.right+r&&z>o.top-r&&z<o.bottom+r);
}
export function moveInCellar(p,dx,dy,radius=14){
 let x=p.x,y=p.y,h=p.h;const r=Math.max(.28,radius/U),n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));
 for(let i=0;i<n;i++){
  const tryMove=(nx,ny)=>{
   if(!cellarWalkable(nx/U,ny/U,r))return;
   const level=cellarHeight(nx/U,ny/U);if(Math.abs(h-level)>.23)return;
   x=nx;y=ny;h=level;
  };
  tryMove(x+dx/n,y);tryMove(x,y+dy/n);
 }
 return {x,y,h};
}
