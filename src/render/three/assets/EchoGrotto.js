import * as T from 'three';
import {group,part,compileModel} from '../Models.js';
import {EXPLORATION_ROOMS,explorationRoomCell} from '../../../world/ExplorationRooms.js';

// The tile plan is the navigation authority. All hard scenery stays on tile
// edges, over the non-walkable pool or above the player's head. The painted
// stone triangles, roof and water are static batches, not individual props.
const S=EXPLORATION_ROOMS.eco.cell, HALF=S/2;
const SIDES=[[1,0],[-1,0],[0,1],[0,-1]];
const hash=(a,b,c=0)=>{const n=Math.sin(a*23.128+b*91.733+c*37.842)*43758.5453;return n-Math.floor(n);};
const colors=['#263942','#334953','#3d525c','#48606a','#28424a','#51646a'];
const stones=['#344a54','#475b63','#38484e','#293c44','#506269','#3e535a'];
const palette=(list,v)=>list[Math.min(list.length-1,Math.floor(v*list.length))];
const colorCache=new Map();
function tint(c){if(!colorCache.has(c))colorCache.set(c,new T.Color(c));return colorCache.get(c);}
function draft(){const pos=[],rgb=[];return {
 tri(a,b,c,ca,cb=ca,cc=ca){for(const [v,col] of [[a,ca],[b,cb],[c,cc]]){pos.push(...v);const t=tint(col);rgb.push(t.r,t.g,t.b);}},
 quad(a,b,c,d,col,c2=col){this.tri(a,b,c,col);this.tri(a,c,d,c2);},
 mesh(parent,name,options={}){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88,side:T.DoubleSide,...options}));m.name=name;
  m.userData.ownGeometry=m.userData.ownMaterial=true;parent.add(m);return m;
 }
};}
const roofHeight=(x,z)=>3.25+.40*Math.sin(x*.52+z*.25)**2+.65*Math.exp(-((x+1)**2+(z+2)**2)/28)+.18*Math.sin(x*1.63+z*1.29);
function topGrid(b,t,roof=false){
 const count=4,pts=[];
 for(let j=0;j<=count;j++){pts[j]=[];for(let i=0;i<=count;i++){
  const x=t.x-HALF+S*i/count,z=t.z-HALF+S*j/count;
  const dx=i===0||i===count||j===0||j===count?0:(hash(x,z,1)-.5)*.35,dz=i===0||i===count||j===0||j===count?0:(hash(x,z,2)-.5)*.35;
  pts[j][i]=[x+dx,roof?roofHeight(x+dx,z+dz):0,z+dz];
 }}
 for(let j=0;j<count;j++)for(let i=0;i<count;i++){
  const a=pts[j][i],c=pts[j+1][i+1],d=pts[j+1][i],e=pts[j][i+1];
  const list=roof?colors:stones;
  b.quad(a,d,c,e,palette(list,hash(a[0],a[2],3)),palette(list,hash(c[0],c[2],4)));
 }
}
function wall(b,t,dx,dz,shore=false,veins=null){
 const n=6,layers=shore?2:7,pts=[];
 for(let j=0;j<=layers;j++){pts[j]=[];for(let i=0;i<=n;i++){
  const uu=-HALF+S*i/n,u=uu+(i===0||i===n?0:(hash(t.x,t.z,i)-.5)*.25),x=t.x+dx*HALF+dz*u,z=t.z+dz*HALF+dx*u;
  // No rock face projects into walkable cells. Shore walls recess into the lake.
  const inset=(i===0||i===n)?0:.04+.23*hash(x,z,j+17);
  const y=shore?-.58+j*.58/layers:roofHeight(x,z)*j/layers+(j===0||j===layers?0:(hash(x,z,j+5)-.5)*.25);
  pts[j][i]=[x+dx*inset,y,z+dz*inset];
 }}
 for(let j=0;j<layers;j++)for(let i=0;i<n;i++){
  const a=pts[j][i],d=pts[j+1][i],c=pts[j+1][i+1],e=pts[j][i+1];
  const k=hash(a[0],a[2],j);const list=shore?['#253d45','#34565c','#487079']:j===0?['#213740','#24454c','#365c60']:colors;
  b.quad(a,e,c,d,palette(list,k),palette(list,.70*k+.30*hash(e[0],e[2],j+31)));
 }
 if(!shore&&veins&&hash(t.x+dx,t.z+dz,12)>.52){
  // A fine, luminous fault follows existing triangle edges, inset to avoid floating.
  const start=1+Math.floor(hash(t.x,t.z,14)*2),steps=[start];for(let j=1;j<5;j++)steps.push(Math.min(n-1,Math.max(1,steps.at(-1)+Math.floor(hash(t.x+j,t.z,27)*3)-1)));
  for(let j=1;j<5;j++){const a=pts[j][steps[j-1]],c=pts[j+1][steps[j]];
   const k=(p,o)=>[p[0]-dx*.009+dz*o,p[1],p[2]-dz*.009+dx*o],w=.018+.024*hash(a[0],a[2],j);
   veins.quad(k(a,-w),k(a,w),k(c,w*.63),k(c,-w*.63),'#27858f','#58bcae');
  }
 }
}
function crystal(b,x,y,z,h,r,lx,lz){
 const low=[],middle=[],tip=[x+lx,y+h,z+lz],base=['#244853','#2e9c9e','#358795','#386a88','#4b8c9b','#258984'],face=['#5bd8d1','#95e2e2','#31a9b8','#459cc2','#62c6d4','#3d9daa'];
 for(let i=0;i<6;i++){const a=i*Math.PI/3+.27,dx=Math.cos(a)*r,dz=Math.sin(a)*r;low.push([x+dx*.65,y,z+dz*.65]);middle.push([x+lx*.76+dx,y+h*.73,z+lz*.76+dz]);}
 for(let i=0;i<6;i++){const j=(i+1)%6;b.quad(low[i],low[j],middle[j],middle[i],base[i]);b.tri(middle[i],middle[j],tip,face[i],face[i],i%2?'#cdf5ee':'#80dedf');}
}
function waterTiles(w,ripples,room){
 const count=8;
 for(const t of room.water){
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
   const x=t.x-HALF+S*i/count,z=t.z-HALF+S*j/count,k=S/count;
   const p=(x,z)=>[x,-.416+.006*Math.sin(x*2.4+z*.85),z];
   const col=palette(['#174758','#1b5f6e','#205263','#277783','#236a74'],hash(x,z));
   w.quad(p(x,z),p(x+k,z),p(x+k,z+k),p(x,z+k),col);
  }
  // Broken fine ripple arcs, clipped to each water tile, and a wet shore edge.
  for(let a=0;a<5;a++){
   const x0=t.x-.84+hash(t.x,t.z,a)*1.55,z0=t.z-1.01+hash(t.z,t.x,a+9)*1.95;
   let prev=null;
   for(let j=0;j<=9;j++){
    const angle=-.5+j*.19,r=.13+a*.075,x=x0+Math.sin(angle)*r,z=z0+Math.cos(angle)*r*.52;
    if(Math.abs(x-t.x)>HALF-.075||Math.abs(z-t.z)>HALF-.075){prev=null;continue;}
    const p=[x,-.40,z],q=[x+.012,-.40,z+.014];
    if(prev)ripples.quad(prev[0],prev[1],q,p,a%2?'#4b99a0':'#397c87');
    prev=[p,q];
   }
  }
  for(const [dx,dz] of SIDES)if(explorationRoomCell(room,t.col+dx,t.row+dz)){
   const a=[t.x+dx*(HALF-.06)-dz*HALF,-.40,t.z+dz*(HALF-.06)-dx*HALF];
   const b=[t.x+dx*(HALF-.06)+dz*HALF,-.40,t.z+dz*(HALF-.06)+dx*HALF];
   ripples.quad(a,b,[b[0]-dx*.018,-.40,b[2]-dz*.018],[a[0]-dx*.018,-.40,a[2]-dz*.018],'#458489');
  }
 }
}
function lamp(parent,x,y,z){
 part(parent,'box','#513e33',[x,y-.14,z],[.19,.065,.19]);
 part(parent,'box','#513e33',[x,y+.14,z],[.19,.065,.19]);
 part(parent,'box','#efc17c',[x,y+.015,z],[.155,.23,.155],true);
 for(const s of [-1,1])for(const q of [-1,1])part(parent,'box','#68533d',[x+s*.084,y,z+q*.084],[.027,.32,.027]);
 part(parent,'cone','#674b36',[x,y+.23,z],[.20,.14,.20]);
 part(parent,'box','#483a34',[x,y-.24,z],[.03,.20,.03]);
}
function point(root,c,p,power,range){const light=new T.PointLight(c,power,range,1.9);light.position.set(...p);root.add(light);}
export function createEchoGrotto(){
 const room=EXPLORATION_ROOMS.eco,root=group(null),roof=group(root),fixtures=group(root),stal=group(roof);
 root.name=room.name;roof.name='Abóbada rochosa';roof.userData.explorationRoof=true;
 const floors=draft(),walls=draft(),canopy=draft(),minerals=draft(),veins=draft(),water=draft(),ripples=draft();
 for(const t of room.tiles){
  topGrid(floors,t);topGrid(canopy,t,true);
  for(const [dx,dz] of SIDES){
   if(explorationRoomCell(room,t.col+dx,t.row+dz))continue;
   const shore=room.grid[t.row+dz]?.[t.col+dx]==='l';wall(walls,t,dx,dz,shore,veins);
   // Clusters in water, against the wall at a clear edge, not in the corridor.
   if(shore)for(let i=0;i<4;i++){
    const u=(i-1.5)*.49, x=t.x+dx*(HALF+.23)+dz*u,z=t.z+dz*(HALF+.23)+dx*u;
    crystal(minerals,x,-.59,z,.46+hash(x,z)*.82,.10+hash(z,x)*.12,dx*.18,dz*.18);
   }
   else{
    const x=t.x+dx*(HALF-.035),z=t.z+dz*(HALF-.035);
    if(hash(x,z,8)>.35){
     for(let i=0;i<3;i++){
      const u=(i-1)*.30,y=.15+hash(x+i,z)*.22;
      crystal(minerals,x+dz*u,y,z+dx*u,.23+hash(x,z,i)*.47,.055+hash(z,x,i)*.045,-dx*.06,-dz*.06);
     }
    }
    if(hash(x,z,7)>.34){
     for(let i=0;i<3;i++){
      const u=(i-1)*.48,xx=t.x+dx*(HALF-.3)+dz*u,zz=t.z+dz*(HALF-.3)+dx*u,h=roofHeight(xx,zz);
      const length=Math.min(h-2.35,.25+hash(xx,zz)*.80);
      const p=part(stal,'cone',palette(colors,hash(xx,zz,21)),[xx,h-length*.47,zz],[.20+hash(xx,zz,19)*.15,length,.20+hash(xx,zz,19)*.15]);
      p.rotation.z=Math.PI+(hash(xx,zz,5)-.5)*.21;
     }
    }
   }
  }
 }
 for(const t of room.water){
  topGrid(canopy,t,true);
  for(const [dx,dz] of SIDES)if(!explorationRoomCell(room,t.col+dx,t.row+dz)&&room.grid[t.row+dz]?.[t.col+dx]!=='l')wall(walls,t,dx,dz,false,veins);
 }
 waterTiles(water,ripples,room);
 floors.mesh(root,'Estratos do piso');walls.mesh(root,'Paredões de ardósia');canopy.mesh(roof,'Abóbada irregular');
 minerals.mesh(root,'Cristais facetados de água',{metalness:.23,roughness:.42,emissive:'#1e6b78',emissiveIntensity:.34});
 veins.mesh(root,'Veios minerais luminescentes',{roughness:.65,emissive:'#43bbcb',emissiveIntensity:.45});
 water.mesh(root,'Lago mineral',{roughness:.28,metalness:.16,emissive:'#193f4e',emissiveIntensity:.26});
 ripples.mesh(root,'Ondulações e margens',{roughness:.24,metalness:.1,emissive:'#2a6c78',emissiveIntensity:.36});
 for(const exit of room.exits){
  const x=exit.x,z=exit.z+HALF-.10;
  part(fixtures,'box','#66584a',[x,1.27,z],[1.35,2.54,.09]);
  for(const s of [-1,1]){
   part(fixtures,'box','#526268',[x+s*.75,1.35,z-.15],[.20,2.70,.25]);
   for(let i=0;i<5;i++)part(fixtures,'box','#3d4a51',[x+s*.75,.27+i*.52,z-.29],[.24,.065,.05]);
   lamp(fixtures,x+s*1.10,1.87,z-.26);
  }
  part(fixtures,'box','#62737a',[x,2.61,z-.15],[1.78,.22,.26]);
 }
 // Lanterns mark the clear path and relic platform, without changing collisions.
 lamp(fixtures,-1.18,1.93,6.65);part(fixtures,'box','#624936',[-1.22,2.20,6.65],[.26,.065,.065]);
 lamp(fixtures,2.65,1.96,-7.83);part(fixtures,'box','#624936',[2.65,2.22,-7.89],[.065,.065,.27]);
 compileModel(fixtures);compileModel(stal);
 // Small light budget, no dynamic shadows: warm exit and azure lake cues.
 point(root,0xffb879,[-1.10,2.30,6.65],10,7);
 point(root,0x71d9e6,[0,1.35,3.75],15,7);
 point(root,0x64cce2,[-1.35,.1,-1.3],22,8);
 point(root,0x5ca6ce,[-1.4,1.3,-5.2],22,7);
 point(root,0xffcb89,[2.65,2.3,-6.8],8,5);
 return root;
}
