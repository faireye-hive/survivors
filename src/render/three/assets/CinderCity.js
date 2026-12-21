import {compileModel,group,part} from '../Models.js';
import {CINDER_BUILDINGS} from '../../../world/Cinder.js';
const basalt=['#303039','#393539','#454044','#4f4648','#504143'];
const trim=['#554744','#644c46','#6e554a','#67544d'];
const flame=['#efa05f','#edb873','#bf6940','#ed8c5f'];
const pick=(a,i)=>a[Math.abs(i)%a.length];
export function createCinderCity(){
  const root=group();root.name='Cidade de Cinza · forjas, torres e moradas';
  function p(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,g=false){
    const n=part(root,shape,c,[x,y,z],[w,h,d],g);n.rotation.set(rx,ry,rz,'YXZ');return n;
  }
  const b=(...args)=>p('box',...args);
  function lamp(x,y,z,c='#ef995b'){
    b('#3f363c',x,y+.21,z,.20,.06,.20);b('#4d3b38',x,y-.19,z,.22,.08,.21);
    for(const dx of [-.085,.085])for(const dz of [-.085,.085])b('#363236',x+dx,y,z+dz,.026,.41,.026);
    b(c,x,y,z,.117,.29,.116,0,0,0,true);
  }
  function face(x,z,q,shift,y,w,h,seed){
    const c=Math.cos(q),s=Math.sin(q),dx=x+c*shift,dz=z-s*shift;
    const f=(color,a,v,p,W,H,D,glow=false)=>b(color,dx+c*a+s*p,y+v,dz-s*a+c*p,W,H,D,0,q,0,glow);
    f('#221e25',0,0,.016,w,h,.11);f(pick(flame,seed),0,.025,.074,w*.79,h*.82,.045,true);
    f('#393037',0,-h*.5,.10,w*1.2,.10,.22);f(pick(trim,seed),0,h*.53,.075,w*1.21,.115,.19);
    for(const j of [-.34,0,.34])f('#393039',w*j,.022,.111,.031,h*.82,.039);
    f('#392b30',0,.115,.114,w*.79,.039,.035);
  }
  for(const [i,{kind,x,z,w,d,h}] of CINDER_BUILDINGS.entries()){
    const sign=Math.sign(x);
    b(pick(trim,i),x,.10,z,w+.50,.20,d+.50);b(pick(basalt,i),x,h/2+.18,z,w,h,d);
    b('#352f37',x,h+.16,z,w+.20,.188,d+.20);b(pick(trim,i+1),x,h+.32,z,w+.24,.15,d+.24);
    for(const y of [.48,1.1,h*.61,h-.36])b(pick(trim,i+1),x,y,z,w+.076,.092,d+.063);
    for(const a of [-1,1])for(const f of [-1,1]){
      const cx=x+a*(w*.48),cz=z+f*(d*.477);
      b(pick(basalt,i+3),cx,h*.49,cz,.36,h*.94,.36);
      for(const y of [.43,h-.32])b(pick(trim,i),cx,y,cz,.43,.16,.41);
    }
    const inner=x-sign*(w/2+.026),yaw=-sign*Math.PI/2;
    for(const t of [-1,0,1]){
      face(inner,z,yaw,t*Math.min(1.38,d*.28),Math.min(2.57,h*.52),kind==='forge'?.69:.43,kind==='forge'?.93:.77,i+t);
      face(x,z+d/2+.035,0,t*Math.min(1.45,w*.27),Math.min(2.67,h*.57),.52,.72,i+t+1);
    }
    if(['gate','keep','tower','court'].includes(kind)){
      for(const t of [-1,0,1]){
        face(inner,z,yaw,t*Math.min(1.35,d*.28),h-.9,.36,.61,i+t+1);
        face(x,z+d/2+.035,0,t*Math.min(1.54,w*.27),h-1.01,.47,.66,i+t+1);
      }
      const levels=kind==='keep'?3:kind==='court'?1:2;
      for(let k=0;k<levels;k++){
        const rw=w*(.78-.14*k),rd=d*(.79-.14*k),y=h+.47+k*.73;
        b(pick(basalt,i+k+3),x,y,z,rw,.64,rd);b(pick(trim,i+k),x,y+.35,z,rw+.19,.13,rd+.2);
      }
      const cap=h+.61+levels*.73;
      for(const s of [-1,1]){
        const bx=x+s*w*.325;
        b(pick(trim,i),bx,h+.65,z+d*.415,.48,.55,.48);b('#634743',bx,h+1.03,z+d*.415,.39,.24,.40);
        lamp(x+s*w*.12,cap+.09,z-.36);
      }
      if(kind==='keep'||kind==='tower'){
        p('cone',pick(basalt,i+3),x,cap+.86,z,kind==='keep'?2.60:1.49,1.85,kind==='keep'?2.08:1.48,0,Math.PI/4);
        p('crystal','#e39552',x,cap+1.78,z,.18,.28,.18,0,.4,0,true);
      }
    }else{
      const pitch=kind==='forge'?.28:.34,depth=d*.57,ncols=Math.floor(w/.38);
      for(const j of [-1,1]){
        b(pick(basalt,i+3),x,h+.63,z+j*d*.245,w+.48,.28,depth,j*pitch);
        b('#53414a',x,h+.39,z+j*d*.506,w+.49,.19,.22);
        for(let n=0;n<ncols;n++)b(pick(basalt,i+n),x+(n-(ncols-1)/2)*.38,h+.78,z+j*d*.249,.35,.085,depth*.94,j*pitch);
      }
      b(pick(trim,i+1),x,h+.95,z,w+.50,.19,.24);
      for(const k of [-1,1]){
        const xx=x+k*w*.31,zz=z-d*.20,height=kind==='forge'?2.18:1.32;
        b(pick(basalt,i),xx,h+.55+height*.5,zz,.78,height,.86);
        b(pick(trim,i+1),xx,h+.61+height,zz,.94,.21,.97);
        b('#ad6d46',xx,h+.735+height,zz,.52,.052,.54,0,0,0,true);
      }
    }
    for(const a of [-1,1])lamp(x+a*w*.325,1.50,z+d*.51,a===1?'#eea85a':'#cd794e');
  }
  for(const x of [-4.25,4.25])for(const z of [20.45,11.9,4.6,-4.5,-13.3,-22.15]){
    b('#52433f',x,.12,z,.65,.22,.63);b('#3b3439',x,1.045,z,.22,1.80,.23);
    b('#6a4c43',x,1.85,z,.34,.11,.33);lamp(x,2.10,z);
  }
  return compileModel(root);
}
