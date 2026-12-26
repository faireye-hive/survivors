import * as T from 'three';
import {part,group,compileModel} from './Models.js';
import {cityGround} from '../../world/SantuarioCity.js';
import {SOUTH_ORCHARD_TREES,SOUTH_ORCHARD_WALLS,SOUTH_BELL,SOUTH_TABLET,SOUTH_SIGN,SOUTH_LOOKOUT,SOUTH_WAYMARKS} from '../../world/CitySouthRoads.js';
const hash=(a,b,c=0)=>{const v=Math.sin(31.27*a+57.11*b+13.9*c)*43758.54;return v-Math.floor(v);};
const shades=['#8a8871','#a49b83','#777966','#9b967d','#b3aa90'],bark=['#765137','#8d6745','#65442d'],leaves=['#6b762d','#859138','#9a963a','#777936','#666c2c','#a49840'];
const choose=(list,n)=>list[Math.min(list.length-1,Math.floor(n*list.length))];
const floor=(x,z)=>cityGround(x,z);
function beam(parent,a,b,w,color,kind='cylinder'){
 const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);
 const m=part(parent,kind,color,p.add(q).multiplyScalar(.5).toArray(),[w,d.length(),w]);
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
}
function wall(root,x,z,w,d){
 const alongX=w>d,len=Math.max(w,d),n=Math.ceil(len/.63),size=len/n;
 for(let row=0;row<2;row++)for(let i=0;i<n;i++){
  const a=-len/2+(i+.5+(row?.07:0))*size,xx=x+(alongX?a:0),zz=z+(alongX?0:a),h=floor(xx,zz);
  if(row&&hash(x,z,i)>.88)continue; // chipped courses make the ruin readable.
  const p=part(root,'box',choose(shades,hash(xx,zz,row)),[xx,h+.13+row*.22,zz],[alongX?size*.94:w*.94,.22+hash(xx,zz,row+4)*.035,alongX?d*.94:size*.94]);
  p.rotation.y=(hash(xx,zz)-.5)*.035;
  if(row&&i%3===0)part(root,'shard','#788151',[xx,h+.38,zz],[alongX?.22:.10,.035,alongX?.10:.22]);
 }
 // taller squared cap at each end; all inside the authored solid footprint.
 for(const sign of [-1,1]){
  const a=sign*(len/2-.20),xx=x+(alongX?a:0),zz=z+(alongX?0:a),h=floor(xx,zz);
  part(root,'box','#938977',[xx,h+.27,zz],[.40,.54,.40]);
  part(root,'box','#b2a48a',[xx,h+.57,zz],[.44,.09,.44]);
 }
}
function tree(root,x,z,index){
 const h=floor(x,z)-.025,size=.92+hash(x,z)*.16,base=[x,h,z],joint=[x+.08,h+1.67*size,z-.07];
 beam(root,base,joint,.21*size,choose(bark,hash(x,z)), 'cylinder');
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5+index*.71,dx=Math.cos(a),dz=Math.sin(a);
  beam(root,[x,h+.34,z],[x+dx*.45,h-.02,z+dz*.45],.105*size,bark[i%3],'cylinder');
  const p=[x+dx*.85*size,h+(2.35+hash(x,z,i)*.37)*size,z+dz*.85*size];
  beam(root,joint,p,.12*size,bark[(index+i)%3]);
  const p2=[x+dx*1.23*size,h+(2.72+hash(z,x,i)*.42)*size,z+dz*1.23*size];
  beam(root,p,p2,.065*size,bark[i%3]);
  for(let k=0;k<2;k++){
   const off=(k-.5)*.42,cx=p2[0]+Math.cos(a+1.4)*off,cz=p2[2]+Math.sin(a+1.4)*off,cy=p2[1]+hash(x,z,k+i*3)*.32;
   const canopy=part(root,'sphere',choose(leaves,hash(cx,cz,i)),[cx,cy,cz],[.71*size,.47*size,.68*size]);canopy.rotation.set(k*.24,a,k*.19);
  }
  for(let j=0;j<2;j++){
   const a2=a+.38*(j-.5),cx=x+Math.cos(a2)*(1.46-j*.15)*size,cz=z+Math.sin(a2)*(1.46-j*.15)*size,cy=p2[1]-.26+j*.15;
   part(root,'shard',index%2?'#d6a238':'#bc4731',[cx,cy,cz],[.105,.105,.105]);
  }
 }
 part(root,'sphere',choose(leaves,.75),[x,h+3.34*size,z],[.92*size,.68*size,.89*size]);
}
function lettering(root,lines,x,y,z,width,height,yaw,stone=false){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d');ctx.fillStyle=stone?'#8e8370':'#59452d';ctx.fillRect(0,0,512,256);ctx.strokeStyle=stone?'#4c4b3f':'#c9ae72';ctx.lineWidth=7;ctx.strokeRect(9,9,494,238);
 ctx.fillStyle=stone?'#383a32':'#e9d6a2';ctx.font='bold 47px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
 lines.forEach((s,i)=>ctx.fillText(s,256,128+(i-(lines.length-1)/2)*63,476));
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const geo=new T.PlaneGeometry(width,height),mat=new T.MeshBasicMaterial({map:tex,side:T.FrontSide});
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=yaw;root.add(m);m.userData.ownGeometry=m.userData.ownMaterial=m.userData.ownTexture=true;
}
function bellArch(root,letteringRoot){
 const {x,z}=SOUTH_BELL,g=Math.max(floor(x,z-1.03),floor(x,z+1.03)),base=g+.02;
 for(const sign of [-1,1]){
  const zz=z+sign*1.03,h=floor(x,zz);
  part(root,'box','#736f5d',[x,h+.12,zz],[.72,.26,.67]);
  const n=7;for(let i=0;i<n;i++){
   const y=h+.27+(base+2.02-h-.27)*(i+.5)/n;
   const p=part(root,'box',choose(shades,hash(x,zz,i)),[x+(hash(x,zz,i+3)-.5)*.025,y,zz],[.56,(base+2.02-h-.27)/n*.96,.56]);p.rotation.y=(hash(x,zz,i)-.5)*.035;
  }
  part(root,'box','#aca287',[x,base+2.07,zz],[.67,.14,.63]);
  // Ivy clings to the masonry, not in the visitor's walkway.
  for(let i=0;i<12;i++){const a=hash(x,zz,i)*.38-.19,yy=h+.11+i*.102;part(root,'shard',i%2?'#617043':'#829153',[x+.313,yy,zz+a],[.034,.11,.085]);}
 }
 for(let i=0;i<11;i++){
  const a=i*Math.PI/10,r=1.04;
  const p=part(root,'box',choose(shades,hash(i,x,z)),[x,base+2.11+r*Math.sin(a),z+r*Math.cos(a)],[.61,.36,.33]);
  p.rotation.x=Math.PI/2-a;
 }
 part(root,'shard','#b5aa92',[x,base+3.31,z],[.29,.20,.26]);
 part(root,'box','#715036',[x,base+2.01,z],[.24,.17,1.43]);
 for(const s of [-1,1])part(root,'box','#4f4e42',[x,base+2.02,z+s*.17],[.29,.19,.064]);
 const geometry=new T.LatheGeometry([[.26,-.26],[.31,-.19],[.25,-.15],[.18,.07],[.14,.18],[.105,.21]].map(([r,y])=>new T.Vector2(r,y)),16);
 const material=new T.MeshStandardMaterial({color:'#597667',metalness:.46,roughness:.64});
 const bell=new T.Mesh(geometry,material);bell.position.set(x,base+1.58,z);bell.userData.ownMaterial=bell.userData.ownGeometry=true;root.add(bell);
 part(root,'cylinder','#a18049',[x,base+1.34,z],[.30,.048,.30]);
 part(root,'cylinder','#7d684a',[x,base+1.88,z],[.055,.24,.055]);
 part(root,'shard','#6f6550',[x,base+1.26,z],[.08,.085,.08]);
 const t=SOUTH_TABLET,h=floor(t.x,t.z);
 part(root,'box','#8e8472',[t.x,h+.54,t.z],[.35,1.06,.65]);
 part(root,'shard','#a29a83',[t.x,h+1.02,t.z],[.20,.17,.34]);
 lettering(letteringRoot,['SINOS','PERDIDOS'],t.x+.18,h+.59,t.z,.59,.38,Math.PI/2,true);
}
function flowers(root,x,z,i){
 const h=floor(x,z);
 for(let n=0;n<3;n++){
  const a=n*2.4+i,dx=.19*Math.cos(a),dz=.19*Math.sin(a),height=.12+hash(i,n)*.19;
  const y=floor(x+dx,z+dz);
  part(root,'cone','#6e8b47',[x+dx,y+height*.46,z+dz],[.025,height,.025]);
  part(root,'shard',i%3===0?'#ceb8c7':i%2?'#eaba62':'#e7deaa',[x+dx,y+height,z+dz],[.052,.034,.052]);
 }
}
function marker(root,x,z,i){
 const h=floor(x,z),p=part(root,'shard','#86836d',[x,h+.36,z],[.23,.56,.23]);p.rotation.y=i*.45;
 part(root,'box','#a6a08a',[x,h+.69,z],[.34,.11,.34]);
 part(root,'shard','#757f51',[x,h+.75,z],[.16,.025,.11]);
 for(let k=0;k<4;k++)flowers(root,x+.48*Math.cos(k*1.7),z+.48*Math.sin(k*1.7),i+k);
}
function lookout(root){
 const {x,z}=SOUTH_LOOKOUT,h=floor(x,z);
 for(const s of [-1,1]){
  part(root,'box','#8f8a70',[x,h+.23,z+s*.72],[.47,.47,.24]);
  part(root,'box','#785b3f',[x-.17,h+.63,z+s*.74],[.09,.72,.10]);
 }
 for(let i=0;i<3;i++)part(root,'box','#a28255',[x-.17+i*.16,h+.48,z],[.14,.09,1.81]);
 for(let i=0;i<2;i++)part(root,'box','#806144',[x-.24,h+.73+i*.18,z],[.07,.15,1.83]);
 for(let j=0;j<7;j++)flowers(root,x+.58,z+(j-3)*.31,j);
}
export function buildCitySouthRoad(room){
 const root=group(room),orchard=group(root),roadside=group(root),signs=group(root);
 root.name='Estrada rural e Pomar dos Sinos Perdidos';
 SOUTH_ORCHARD_WALLS.forEach(a=>wall(orchard,...a));
 SOUTH_ORCHARD_TREES.forEach(([x,z],i)=>tree(orchard,x,z,i));
 bellArch(orchard,signs);
 // Worn irregular paving indicates the short path up to the bell, flush to
 // the existing terrain and without extra collision.
 for(let i=0;i<13;i++)for(let j=0;j<3;j++){
  const x=41.8-i*.13+(hash(i,j)-.5)*.09,z=73.79+(j-1)*.28+(hash(j,i)-.5)*.07,h=floor(x,z);
  const p=part(orchard,'shard',choose(shades,hash(i,j,5)),[x,h+.017,z],[.16,.035,.17]);p.rotation.y=hash(i,j,4)*Math.PI;
 }
 for(let i=0;i<18;i++){
  const x=37.9+hash(i,4)*4.9,z=i%2?70.0+hash(i,8)*.45:76.65+hash(i,7)*.38;flowers(orchard,x,z,i);
 }
 const {x,z}=SOUTH_SIGN,h=floor(x,z);
 part(orchard,'box','#735538',[x,h+.68,z],[.105,1.36,.11]);
 part(orchard,'box','#58442f',[x,h+1.24,z],[.12,.48,1.01]);
 lettering(signs,['POMAR','DOS SINOS'],x+.066,h+1.24,z,.98,.46,Math.PI/2);
 lettering(signs,['POMAR','DOS SINOS'],x-.066,h+1.24,z,.98,.46,-Math.PI/2);
 // A few roadside landmarks, not an expensive repeating chain.
 SOUTH_WAYMARKS.forEach(([x,z],i)=>marker(roadside,x,z,i));lookout(roadside);
 compileModel(orchard);compileModel(roadside);
 root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 return {root,dispose(){root.removeFromParent();root.traverse(o=>{if(!o.isMesh)return;if(o.userData.ownGeometry)o.geometry.dispose();if(o.userData.ownMaterial){if(o.userData.ownTexture)o.material.map?.dispose();o.material.dispose();}});}};
}
