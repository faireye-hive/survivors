import {compileModel,group,part} from '../Models.js';
import {CINDER_BUILDINGS} from '../../../world/Cinder.js';
const basalt=['#514a52','#5c5257','#60565b','#695a5a','#534950'];
const trim=['#78635e','#80645b','#90705c','#7f6961'];
const masonry=['#554c53','#62565d','#6b5e62','#584d54','#716266','#65545a'];
const bronze='#c99355',darkBronze='#845d46';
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
  // Thin, coursed basalt blocks stay inside the existing wall collision shell.
  // Stagger the vertical joints: the entrance-facing walls now read as masonry
  // even from the raised mirante, not as a single dark rectangular face.
  function stoneFace(x,z,q,width,height,seed){
    const c=Math.cos(q),s=Math.sin(q),rowH=.48,columns=Math.max(3,Math.ceil(width/.84));
    for(let row=0;row<Math.ceil((height-.42)/rowH);row++){
      const y=.31+row*rowH,H=Math.min(rowH-.037,height-y-.16);
      if(H<=.08)continue;
      const step=width/columns;
      for(let i=-1;i<=columns;i++){
        const a=Math.max(-width/2,-width/2+(i+(row%2)*.5)*step+.025);
        const v=Math.min(width/2,-width/2+(i+1+(row%2)*.5)*step-.025);
        if(v-a<.075)continue;
        const m=(a+v)/2,push=.017;
        p('plane',pick(masonry,seed+row*17+i*7),x+c*m+s*push,y+H/2,z-s*m+c*push,v-a,H,1,0,q);
      }
    }
  }
  function face(x,z,q,shift,y,w,h,seed){
    const c=Math.cos(q),s=Math.sin(q),dx=x+c*shift,dz=z-s*shift;
    const f=(color,a,v,p,W,H,D,glow=false)=>b(color,dx+c*a+s*p,y+v,dz-s*a+c*p,W,H,D,0,q,0,glow);
    f('#221e25',0,0,.016,w,h,.11);f(pick(flame,seed),0,.025,.074,w*.79,h*.82,.045,true);
    f('#393037',0,-h*.5,.10,w*1.2,.10,.22);f(pick(trim,seed),0,h*.53,.075,w*1.21,.115,.19);
    for(const j of [-.34,0,.34])f('#393039',w*j,.022,.111,.031,h*.82,.039);
    f('#392b30',0,.115,.114,w*.79,.039,.035);
    // Recess-like stone jambs and a five-piece arched lintel, then a fine bronze lead.
    for(const side of [-1,1]){
      f(pick(trim,seed),w*.64*side,-.025,.079,.105,h+.10,.18);
      f(darkBronze,w*.56*side,-.025,.176,.030,h*.92,.035);
    }
    const arc=(theta,r,hh,color,width,thick)=>{
      const a=r*Math.cos(theta),v=h*.48+hh*Math.sin(theta);
      return b(color,dx+c*a+s*.17,y+v,dz-s*a+c*.17,width,thick,.055,0,q,
        Math.atan2(hh*Math.cos(theta),-r*Math.sin(theta)));
    };
    for(let i=0;i<7;i++){
      const t=(i+.5)*Math.PI/7;
      arc(t,w*.63,w*.39,pick(trim,seed+i),w*.36,.12);
      arc(t,w*.49,w*.29,bronze,w*.25,.028);
    }
    f(bronze,0,h*.48+w*.43,.18,.095,.14,.055);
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
    stoneFace(inner,z,yaw,d-.20,h,i*11);
    stoneFace(x,z+d/2+.035,0,w-.20,h,i*13+4);
    stoneFace(x,z-d/2-.025,Math.PI,w-.20,h,i*7+6);
    stoneFace(x+sign*(w/2+.026),z,sign*Math.PI/2,d-.20,h,i*23);
    // Strong corner buttresses and a carved vertical bronze motif face the descending bridge.
    for(const side of [-1,1]){
      const xx=x+side*(w/2-.32),zz=z+d/2+.075;
      b('#74615f',xx,h*.48,zz,.47,h*.9,.34);
      b(pick(trim,i),xx,.47,zz,.62,.32,.44);
      b(pick(trim,i+2),xx,h-.63,zz,.61,.27,.41);
      b(darkBronze,xx,h*.50,zz+.18,.17,Math.min(2.4,h*.45),.035);
      b(bronze,xx-.066,h*.50,zz+.203,.036,Math.min(2.35,h*.43),.025);
      b(bronze,xx+.066,h*.50,zz+.203,.036,Math.min(2.35,h*.43),.025);
      for(const k of [-1,1]){
        b(bronze,xx+k*.064,h*.56,zz+.21,.055,.23,.027,0,0,k*.47);
        b(bronze,xx+k*.064,h*.56+.15,zz+.21,.055,.23,.027,0,0,-k*.47);
      }
    }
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
      for(const side of [-1,1]){
        const rx=w*(.78-.14*(levels-1)),rd=d*(.79-.14*(levels-1));
        for(let k=0;k<Math.max(2,Math.floor(rx/.58));k++){
          const n=Math.max(2,Math.floor(rx/.58)),xx=x+(k-(n-1)/2)*.56;
          b(pick(masonry,i+k),xx,cap-.06,z+side*(rd*.46),.38,.32+((k+i)%3)*.08,.29);
        }
      }
      if(kind==='gate'){
        // A layered, curved copper-edged roof makes each portal tower distinct.
        const roofY=cap+.30;
        for(let k=0;k<5;k++){
          const f=k/5,ww=w*(.84-.62*f),dd=d*(.84-.62*f);
          b(k%2?'#53444c':'#6e5556',x,roofY+k*.24,z,ww,.25,dd);
          if(k===0||k===4)b(darkBronze,x,roofY+k*.24+.12,z,ww+.08,.045,dd+.08);
        }
        p('cone',bronze,x,roofY+1.47,z,.34,.60,.34,0,Math.PI/4);
        p('crystal','#e39552',x,roofY+1.83,z,.12,.21,.12,0,.4,0,true);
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
  // The gate keeps their original footprints. Corbelled, broken half-arches
  // reach out above the avenue, with clear headroom (>4.5 m) below.
  for(const side of [-1,1]){
    const centre=side*7.35,z=17.65;
    for(let i=0;i<8;i++){
      const th=(i+.5)*Math.PI/16,rad=2.55,dx=rad*(1-Math.cos(th)),y=4.65+2.70*Math.sin(th);
      const angle=side*Math.atan2(2.70*Math.cos(th),-rad*Math.sin(th));
      b(pick(masonry,i+5),centre-side*dx,y,z,.64,.72,1.14,0,0,angle);
      b(darkBronze,centre-side*dx,y-.23,z+.61,.59,.096,.055,0,0,angle);
    }
  }
  for(const x of [-4.25,4.25])for(const z of [20.45,11.9,4.6,-4.5,-13.3,-22.15]){
    b('#52433f',x,.12,z,.65,.22,.63);b('#3b3439',x,1.045,z,.22,1.80,.23);
    b('#6a4c43',x,1.85,z,.34,.11,.33);lamp(x,2.10,z);
  }
  return compileModel(root);
}
