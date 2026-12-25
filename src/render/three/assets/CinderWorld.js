import * as T from 'three';
import {CINDER_LAND,CINDER_POINTS,cinderRamp} from '../../../world/Cinder.js';
import {createBellYard} from './CinderBell.js';
import {createCinderCity} from './CinderCity.js';
import {createCinderSea} from './CinderSea.js';
import {compileModel,part,group} from '../Models.js';
const ash=['#514952','#60545a','#63575f','#69585b','#514b57'],fault=['#40313a','#2d2633','#5a3a3d'];
const sine=(x,z)=>Math.sin(31.5*x+83.81*z);
const top=new T.Color();
function at(p,x,z){return (p.ramp?cinderRamp(z):p.height)-(p.id.endsWith('-bridge')?.028:0);}
function platformSurface(){
  const pos=[],rgb=[];
  function triangle(a,b,c,col){
    top.set(col);
    for(const v of [a,b,c]){pos.push(...v);rgb.push(top.r,top.g,top.b);}
  }
  for(const p of CINDER_LAND){
    if(p.kind==='rect'){
      const nx=Math.ceil((p.right-p.left)/2.25),nz=Math.ceil((p.bottom-p.top)/2.25);
      const vertex=(i,j)=>{
        const x=p.left+(p.right-p.left)*i/nx,z=p.top+(p.bottom-p.top)*j/nz;
        return [x,at(p,x,z),z];
      };
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
        const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);
        const id=Math.floor((sine(a[0],a[2])*.49+.5)*ash.length),col=ash[id];
        triangle(a,d,c,col);triangle(a,c,b,col);
        for(const [on,u,v] of [[j===0,b,a],[i===nx-1,c,b],[j===nz-1,d,c],[i===0,a,d]]){
          if(!on)continue;
          // Bridge undercuts reveal arches below; island slabs reach the magma.
          const bridge=p.id.endsWith('-bridge');
          const lower=q=>[q[0],bridge?q[1]-.50:-3.5,q[2]];
          const color=fault[id%3];triangle(u,v,lower(v),color);triangle(u,lower(v),lower(u),color);
        }
      }
    }else{
      // A broad landing with colour bands, chipped strata and a continuous safe top.
      const n=64,rings=10;
      const vertex=(i,j)=>{
        const t=i/n*Math.PI*2,r=j/rings;
        return [p.x+p.rx*Math.cos(t)*r,p.height,p.z+p.rz*Math.sin(t)*r];
      };
      for(let j=0;j<rings;j++)for(let i=0;i<n;i++){
        const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);
        const grain=.58+.24*Math.sin(a[0]*.29+a[2]*.13)+.15*Math.cos(a[2]*.46-a[0]*.42);
        const color=j===rings-1?'#504454':grain>.64?'#49414b':grain<.37?'#423b48':'#463e49';
        if(j)triangle(a,b,d,color);
        triangle(b,c,d,color);
        if(j===rings-1){
          const down=q=>[q[0],-3.32,q[2]];
          triangle(d,c,down(c),fault[Math.floor(i/3)%3]);triangle(d,down(c),down(d),fault[Math.floor(i/3)%3]);
        }
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide}));
  mesh.name='Ilhas e passarelas de basalto';mesh.userData.ownGeometry=mesh.userData.ownMaterial=true;
  return mesh;
}
function routes(){
  const root=group(),road=['#7b6e71','#72666b','#887879','#786b71','#827476'],joint='#b18562',edge='#392e38';
  const b=(c,x,y,z,w,h,d)=>part(root,'box',c,[x,y,z],[w,h,d]);
  function marker(x,y,z){
    b(edge,x,y+.31,z,.27,.67,.26);b('#93705d',x,y+.63,z,.35,.11,.34);
    b('#67575c',x,y+.08,z,.36,.13,.36);b('#af825c',x,y+.18,z,.30,.055,.30);
    b('#b0875f',x,y+.65,z,.32,.045,.32);
    part(root,'crystal','#f69b5a',[x,y+.80,z],[.15,.32,.15],true);
  }
  function walkway(x1,z1,x2,z2,width,height,pillars=true){
    const l=Math.hypot(x2-x1,z2-z1),dx=(x2-x1)/l,dz=(z2-z1)/l;
    const steps=Math.ceil(l/.82),step=l/steps;
    for(let i=0;i<steps;i++){
      const r=(i+.5)*step,x=x1+r*dx,z=z1+r*dz,h=height(z);
      // Continuous alignment; individual offset masonry seams replace the
      // previous whole-width zig-zag slabs. All tiles remain under 5 cm high.
      const slope=dz*(height(z-step/2)-height(z+step/2))/step,yaw=Math.atan2(dx,dz);
      const tile=(color,across,w,depth,level=.012)=>{
        const xx=x+across*dz,zz=z-across*dx;
        const o=part(root,'plane',color,[xx,height(zz)+level+.017,zz],[w,depth,1]);
        o.rotation.set(-Math.PI/2+slope,yaw,0,'YXZ');return o;
      };
      tile('#544b52',0,width-.20,step-.006,-.008);
      const inner=width-.67,columns=4,unit=inner/columns;
      for(let j=-1;j<columns;j++){
        const lo=Math.max(-inner/2,-inner/2+(j+(i%2)*.5)*unit+.018);
        const hi=Math.min(inner/2,-inner/2+(j+1+(i%2)*.5)*unit-.018);
        if(hi-lo>.07)tile(road[((i*7+j*3)%road.length+road.length)%road.length],(lo+hi)/2,hi-lo,step-.026);
      }
      for(const side of [-1,1]){
        tile('#65555d',side*(width*.5-.19),.24,step-.015,.017);
        tile(joint,side*(width*.5-.32),.045,step-.006,.024);
      }
      if(i%6===0)tile(joint,0,inner,.045,.026);
      if(i%7===2)for(const s of [-1,1]){
        const dx0=dz*s*(width*.50-.22),dz0=-dx*s*(width*.50-.22);
        marker(x+dx0,h,z+dz0);
        if(pillars)b(edge,x+dx0,(h-3.32)/2,z+dz0,.66,h+3.41,.72);
      }
    }
  }
  walkway(0,65,0,49,4.78,()=>4.55,false);
  walkway(0,49,0,23,5.6,cinderRamp);
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const ang=(i*.18+.38)*side,x=Math.sin(ang)*10.2,z=59+Math.cos(ang)*11.7;
    if(Math.abs(x)<2.8)continue;
    const o=b(i%2?'#51444f':'#494150',x,4.80,z,.66,.57,.94);o.rotation.y=ang;
  }
  walkway(0,-49,0,-23,5.05,()=>0);
  walkway(-43,7.8,-21,7.8,5.6,()=>0);
  walkway(21,-11.85,42,-11.85,5.45,()=>0);
  walkway(0,23,0,-23,5.7,()=>0,false);
  walkway(-21,7.8,-3,7.8,3.8,()=>0,false);
  walkway(3,-11.85,21,-11.85,3.8,()=>0,false);
  for(const p of CINDER_POINTS){
    const lift=p.id==='lift',gate=lift||p.id==='archive',height=lift?4.55:0;
    if(gate){
      const color=lift?'#a3d5cb':'#f9b478';
      for(const s of [-1,1]){
        b('#554049',p.x+s*1.47,height+1.44,p.z,.63,2.89,.70);
        b('#80616a',p.x+s*1.47,height+2.83,p.z,.85,.23,.85);
        part(root,'crystal',color,[p.x+s*1.47,height+3.11,p.z],[.23,.46,.24],true);
      }
      b('#4d3b46',p.x,height+3.10,p.z,3.54,.40,.71);
      const circle=part(root,'ring',color,[p.x,height+.04,p.z],[1.03,1.03,1.03],true);
      circle.rotation.x=-Math.PI/2;
    }else if(p.id==='plaza'){
      const circle=part(root,'ring','#d69974',[p.x,height+.075,p.z],[.85,.85,.85],true);
      circle.rotation.x=-Math.PI/2;
      part(root,'cylinder','#76636a',[p.x,.025,p.z],[1.28,.05,1.28]);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,x=p.x+Math.sin(a)*.72,z=p.z+Math.cos(a)*.72;
        const n=b('#ad8b67',x,.056,z,.055,.012,.32);n.rotation.y=a;
      }
      for(let i=0;i<5;i++)b('#b79b82',p.x-.21,.058,p.z-.27+i*.13,.40+i%2*.16,.010,.026);
    }else{
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,r=p.id==='garden'?4.3+.45*Math.sin(i*2.16):3.0+.66*Math.sin(i*2.16),x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
        // The west approach and the bell site stay clear of decorative minerals.
        if(p.id==='garden'&&Math.cos(a)<-.55&&Math.abs(Math.sin(a))<.82)continue;
        const h=p.id==='garden'?.25+.30*Math.cos(i*.81)**2:.64+.73*Math.cos(i*.81)**2;
        part(root,'shard',p.id==='garden'?'#73515e':'#655768',[x,h*.44,z],[.66,h,.57]).rotation.z=.19*Math.sin(i*2.8);
        if(p.id==='garden')for(let j=-1;j<=1;j++){
          const v=h*(.72+(1-Math.abs(j))*.38);
          const o=part(root,'crystal','#eb7b63',[x+j*.18,h*.84+v*.44,z],[.16,v*.70,.16],true);
          o.rotation.z=.35*j;
        }
      }
      if(p.id==='garden'){
        const circle=part(root,'ring','#a17a6b',[p.x,.021,p.z],[4.65,4.65,.24]);
        circle.rotation.x=-Math.PI/2;
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,x=p.x+Math.cos(a)*2.45,z=p.z+Math.sin(a)*2.45;
          // A flat copper inlay records the mineral garden's circular plan.
          const n=b('#81656b',x,.025,z,.38,.024,.73);n.rotation.y=-a+Math.PI/2;
        }
      }
      marker(p.x+.80,0,p.z-.60);
    }
  }
  return compileModel(root);
}
export function createCinderWorld(){
  const root=group(),sea=createCinderSea();
  root.name='Câmara da Cidade de Cinza';
  const bell=createBellYard();root.add(sea,platformSurface(),routes(),createCinderCity(),bell);
  root.userData.update=(time,reduced,story,landing)=>{sea.userData.update?.(time,reduced);bell.userData.sync(story,landing);};
  return root;
}
