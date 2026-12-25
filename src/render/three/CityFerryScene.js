import * as T from 'three';
import {CITY_FERRY as F,FERRY_SHELTER,FERRY_POSTS,FERRY_CRATES,cityFerryDeckTop} from '../../world/CityFerry.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {hull} from './assets/MarolaHull.js';
import {group,part,compileModel} from './Models.js';

const wood=['#ad8a5f','#a17a51','#bc966b','#97734e','#b18b62'];
const top=(x,z)=>cityFerryDeckTop(x,z,cityGround);
const dark='#6a513b';
function beam(parent,a,b,w,d,color=dark){
 const n=new T.Vector3(...b).sub(new T.Vector3(...a)),l=n.length();
 const mesh=part(parent,'box',color,a.map((q,i)=>(q+b[i])/2),[w,l,d]);
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n.normalize());
 return mesh;
}
function boards(){
 const positions=[],colours=[],t=new T.Color();
 const quad=(a,b,c,d,tint)=>{t.set(tint);for(const q of [a,b,c,a,c,d]){positions.push(...q);colours.push(t.r,t.g,t.b);}};
 const n=Math.ceil((F.endX-F.startX)/.30),delta=(F.endX-F.startX)/n;
 for(let i=0;i<n;i++){
  const a=F.startX+i*delta,b=F.startX+(i+1)*delta-.012,z=F.z-F.deckHalf,w=F.z+F.deckHalf;
  const corners=[[a,top(a,z),z],[b,top(b,z),z],[b,top(b,w),w],[a,top(a,w),w]];
  // Counterclockwise from above; bottom edge closes the plank where visible.
  quad(corners[0],corners[3],corners[2],corners[1],wood[i%wood.length]);
  const bottom=corners.map(([x,y,z])=>[x,y-.085,z]);
  for(let j=0;j<4;j++){const k=(j+1)%4;quad(corners[j],corners[k],bottom[k],bottom[j],dark);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.91,flatShading:true,side:T.DoubleSide}));
 m.name='Cais · tábuas seguindo a rampa real';m.receiveShadow=true;m.userData.ownGeometry=m.userData.ownMaterial=true;return m;
}
// A second instance of the existing small Marola hull design, moored and
// static on the city river. The controllable boat remains in the sea region.
function mooredFerry(){
 const [v,index,swatches,palette]=hull,p=[],c=[],colour=new T.Color();
 for(let j=0;j<index.length;j++){const i=3*index[j];p.push(v[i],v[i+1],v[i+2]);colour.set(palette[swatches[Math.floor(j/3)]]);c.push(colour.r,colour.g,colour.b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide,flatShading:true}));m.name='Cais · barca amarrada';m.position.set(69.36,-1.245,F.z+1.60);
 m.userData.ownGeometry=m.userData.ownMaterial=true;return m;
}
function lantern(parent,x,y,z){
 part(parent,'box','#3c352c',[x,y-.04,z],[.22,.07,.21]);
 part(parent,'box','#eabf72',[x,y+.13,z],[.17,.24,.17],true);
 part(parent,'cone','#514337',[x,y+.30,z],[.26,.17,.25]);
 for(const a of [-1,1])for(const b of [-1,1])part(parent,'box','#57503b',[x+a*.087,y+.13,z+b*.087],[.018,.25,.018]);
}
function sign(parent,text,subtitle,x,y,z,rot,w=1.76,h=.69){
 if(typeof document==='undefined')return;
 const c=document.createElement('canvas');c.width=512;c.height=200;const ctx=c.getContext('2d');if(!ctx)return;
 ctx.fillStyle='#334f45';ctx.fillRect(0,0,512,200);ctx.strokeStyle='#dabc83';ctx.lineWidth=7;ctx.strokeRect(9,9,494,182);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f4e4bd';ctx.font='bold 48px Georgia';ctx.fillText(text,256,68,470);
 ctx.font='31px Georgia';ctx.fillText(subtitle,256,138,462);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rot;
 m.userData.ownGeometry=m.userData.ownMaterial=m.userData.ownTexture=true;parent.add(m);
}
export function buildCityFerryScene(room){
 const root=new T.Group();root.name='Cais do Rio · Novo Santuário';room.add(root);
 const deck=boards(),boat=mooredFerry();root.add(deck,boat);
 const posts=group(root),shelter=group(root);
 const xs=[61.78,63,64.2,65.4,66.6,68.25];
 for(const side of [-1,1]){
  const z=F.z+side*1.37;
  for(let i=0;i<xs.length;i++){
   const x=xs[i],y=top(x,z),base=cityGround(x,z)-.16,head=y+.88;
   part(posts,'cylinder',dark,[x,(base+head)/2,z],[.102,head-base,.102]);
   part(posts,'cylinder','#bda27b',[x,head-.12,z],[.112,.075,.112]);
   if(i)for(const h of [.42,.77])beam(posts,[xs[i-1],top(xs[i-1],z)+h,z],[x,y+h,z],.07,.112,'#bd9d70');
   if(i===xs.length-1){
    part(posts,'box',dark,[x,y+.93,z],[.19,.17,.18]);lantern(posts,x,y+1.09,z);
   }
  }
 }
 for(const x of [62.2,63.4,64.6,65.8,67,68.18]){
  const z0=F.z-F.deckHalf,z1=F.z+F.deckHalf;
  beam(posts,[x,top(x,z0)-.17,z0],[x,top(x,z1)-.17,z1],.16,.19);
 }
 // End bollards and mooring between the pier and the visible ferry. Boarding
 // happens at the actual plank end with E, not by walking into the water.
 beam(posts,[68.31,top(68.31,F.z-.9)+.49,F.z-.9],[68.62,-.84,F.z-.48],.045,.045,'#c5a678');
 beam(posts,[68.31,top(68.31,F.z+.9)+.49,F.z+.9],[68.65,-.90,F.z+1.43],.045,.045,'#c5a678');
 const s=FERRY_SHELTER,roof=cityGround(s.x,s.z)+2.12;
 for(const p of FERRY_POSTS){
  const y=cityGround(p.x,p.z),h=roof-y;
  part(shelter,'box','#73583c',[p.x,y+h/2,p.z],[.18,h,.18]);
  part(shelter,'box','#5f4b36',[p.x,roof-.11,p.z],[.26,.20,.26]);
 }
 for(const side of [-1,1]){
  const m=part(shelter,'box',side===1?'#4a7460':'#4e785d',[s.x,roof+.21,s.z+side*.56],[s.w+.38,.10,1.30]);m.rotation.x=side*.30;
  beam(shelter,[s.x-s.w/2,roof,s.z+side*s.d/2],[s.x+s.w/2,roof,s.z+side*s.d/2],.14,.14);
 }
 beam(shelter,[s.x-s.w/2-.19,roof+.42,s.z],[s.x+s.w/2+.19,roof+.42,s.z],.12,.12);
 for(const c of FERRY_CRATES){
  const y=cityGround(c.x,c.z);
  part(shelter,'box','#95714d',[c.x,y+c.h/2,c.z],[c.w,c.h,c.d]);
  for(const a of [-1,1])part(shelter,'box','#6f5238',[c.x+a*c.w*.40,y+c.h/2,c.z+c.d*.51],[.075,c.h,.04]);
  const b=part(shelter,'box','#73563c',[c.x,y+c.h/2,c.z+c.d*.52],[.09,c.h*.98,.045]);b.rotation.z=.58;
 }
 part(shelter,'box','#634d34',[s.x,roof-.36,s.z+s.d*.51],[1.87,.76,.12]);
 lantern(shelter,s.x+s.w*.43,roof-.40,s.z+.85);
 // Backing and support for the direction sign are attached to the outer
 // rail, so the board isn't floating in the player's approach.
 const markX=67.6,markZ=F.z-1.37,markY=top(markX,markZ);
 part(posts,'box',dark,[markX,markY+.76,markZ+.035],[.105,1.52,.11]);
 beam(posts,[markX,markY+1.32,markZ],[markX,markY+1.32,markZ-.43],.10,.10);
 part(posts,'box',dark,[markX+.07,markY+1.44,markZ-.33],[.14,.50,1.16]);
 for(const g of [posts,shelter])compileModel(g);
 sign(root,'CAIS DO RIO','Barca para o mar',s.x,roof-.36,s.z+s.d*.51+.07,0);
 // Side marker faces someone walking east on the dock.
 sign(root,'TRÊS MARÉS','E · Embarcar',67.6-.008,top(67.6,F.z-1.37)+1.44,F.z-1.70,-Math.PI/2,1.10,.44);
 root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 return {root,dispose(){root.removeFromParent();root.traverse(o=>{if(!o.isMesh)return;if(o.userData.ownGeometry)o.geometry.dispose();if(o.userData.ownMaterial){if(o.userData.ownTexture)o.material.map?.dispose();o.material.dispose();}});}};
}
