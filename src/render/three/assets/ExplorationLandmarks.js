import {basaltBatch} from './aerie/stone.js';
import gate from './aerie/GateMesh.js';
import {createDaoRuins} from './DaoRuins.js';
import {compileModel,group,part} from '../Models.js';
import {EXPLORATION_SITES,TRAP} from '../../../world/Exploration.js';
import {surfaceElevation} from '../../../world/Volcano.js';
const stone=['#535955','#69716c','#7e8172','#8c8573'],wood=['#4c3329','#6b4735','#865e42'];
const teal='#6ed3ab',gold='#e9aa60',dark='#192026';
const tint=(a,i)=>a[i%a.length];
export function createExplorationLandmark(kind){
  if(kind==='dragon-aerie')return basaltBatch('Portal das Três Brasas',gate.Gate);
  const root=group();root.name='Descoberta · '+kind;
  function put(shape,c,x,y,z,a,b,d,rx=0,ry=0,rz=0,lit=false){
    const m=part(root,shape,c,[x,y,z],[a,b,d],lit);m.rotation.set(rx,ry,rz,'YXZ');return m;
  }
  const b=(...v)=>put('box',...v),r=(...v)=>put('shard',...v),log=(...v)=>put('cylinder',...v);
  function beam([x,y,z],[u,v,w],width,c,shape='cylinder'){
    const dx=u-x,dy=v-y,dz=w-z,h=Math.hypot(dx,dy,dz);
    if(h>.001)put(shape,c,(x+u)/2,(y+v)/2,(z+w)/2,width,h,width,Math.atan2(Math.hypot(dx,dz),dy),Math.atan2(dx,dz));
  }
  function lamp(x,y,z,c=gold){
    b('#362e29',x,y+.162,z,.24,.053,.22);b('#3f3832',x,y-.126,z,.24,.053,.22);
    for(const a of [-.086,.086])for(const d of [-.078,.078])b('#3b342f',x+a,y+.013,z+d,.021,.29,.021);
    b(c,x,y,z,.126,.19,.116,0,0,0,true);
  }
  function rocks(x,z,s){
    for(let i=0;i<4;i++){
      const a=i*2.4;r(tint(stone,i),x+Math.cos(a)*s*.66,s*(.22-i*.012),z+Math.sin(a)*s*.55,
        s*(.58-i*.03),s*(.39-i*.034),s*.52,-a*.14,a,.07*i);
    }
  }
  if(kind==='orc'){
    for(const k of [-1,1]){
      const x=k*1.66;rocks(x,.20,.69);
      log(wood[1],x,1.48,0,.26,2.96,.26,.04*k,0,.058*k);
      b(wood[0],x,1.87,0,.54,.10,.54);b(wood[2],x,2.62,.24,.49,.16,.15);
      lamp(x+k*.34,1.43,.38);
      for(let i=0;i<8;i++){
        const z=-.36-i*.39,h=1.38+.31*Math.cos(i*2.8);
        log(tint(wood,i),k*(2.05+i*.15),h/2,z,.192,h,.19,0,0,k*(i%3-1)*.11);
        b(wood[0],k*(2.06+i*.15),.60,z,.19,.14,.42,0,.35*k);
      }
      beam([k*1.59,2.22,.04],[k*.92,2.89,.04],.115,wood[0],'box');
      b('#962f39',k*1.14,2.29,-.14,.42,.84,.05);
      b('#c99756',k*1.14,2.49,-.103,.084,.27,.03,0,0,.44*k);
      for(let i=0;i<7;i++)b(tint(['#69373b','#8f463d','#a95b43'],i),k*(1.71+i*.18),1.83,-2.44+i*.036,.20,.071,1.55,.30,0,-k*.13);
    }
    b(wood[0],0,2.94,0,3.85,.27,.39,0,0,.018);b(wood[2],0,3.1,.02,3.44,.10,.29);
    r('#b99f72',0,2.93,.20,.26,.21,.17,0,.38);
    rocks(0,-2.15,1.12);r('#f7a95c',0,.27,-2.12,.29,.39,.31,0,0,0,true);
  }else if(kind==='elf'){
    for(const k of [-1,1]){
      const a=[k*2.12,.15,-.58],branch=[k*1.9,2.30,-.49],top=[k*1.16,3.3,-.5];
      rocks(a[0],a[2],.76);beam(a,branch,.35,'#62533e');beam(branch,top,.21,'#887457');
      beam([k*2.02,1.62,-.56],[k*2.95,2.86,-.9],.143,'#756448');beam(top,[k*.28,3.56,-.5],.104,'#a99266');
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;r(tint(['#416d5c','#588273','#769866','#6c8a64'],i),k*(1.84+Math.cos(a)*.98),
          3.10+.49*Math.sin(a),-.58+Math.sin(a)*.81,.70+i*.04,.44,.76,0,a);
      }
      beam([k*.99,3.29,-.47],[k*.99,2.73,-.47],.02,'#b5a67d');lamp(k*.99,2.62,-.47,teal);
      for(let i=0;i<5;i++){
        const x=k*(1.72+(i%3)*.31),z=.49+i*.18;
        r('#547a55',x,.061,z,.25,.12,.22);put('crystal',teal,x,.12,z,.062,.14,.061,0,i*.73,.18,true);
      }
      for(let i=0;i<4;i++)b(stone[2],k*(.58+i*.17),.10,-1.52-i*.32,.33,.21,.29,0,i*.3);
    }
    put('crystal',teal,0,3.59,-.5,.14,.33,.14,0,.42,.08,true);
    r('#496d60',0,.36,-2.23,.82,.66,.72);put('crystal','#80e8c8',0,.90,-2.23,.25,.70,.25,0,.35,.09,true);
  }else if(['den','spider','cave'].includes(kind)){
    const small=kind==='den',web=kind==='spider',w=small?1.11:1.42,h=small?1.53:2.37;
    const cs=web?['#524760','#65586a','#797081','#595363']:stone;
    for(let i=0;i<=10;i++){
      const a=Math.PI*i/10,x=Math.cos(a)*(w+.28),y=.26+Math.sin(a)*h;
      r(tint(cs,i),x,y,-.04,.66,.69,.72,.11*Math.sin(i),i*.61,.28*Math.sin(a));
      r(tint(cs,i+1),x*1.08,y*.94,-.91,.68,.73,.82,i*.23,i*.35,-.18);
    }
    b(dark,0,h*.43,-2.60,w*2.08,h*.88,.16);
    for(const k of [-1,1]){
      for(let i=0;i<4;i++)r(tint(cs,i+2),k*(w+.46+i*.19),.30+i*.15,-1.20-i*.33,
        1.04,.77+i*.15,1.07,0,i*.62,i*.15);
      rocks(k*(w+.77),.53,.66);
      r('#587650',k*(w+.59),.36,-.12,.43,.12,.36,0,k);
    }
    if(small){
      for(const k of [-1,1])for(let i=0;i<5;i++)beam([k*(w+.35),.13,.01],[k*(w+.15+i*.12),1.09,-.66],.095,tint(wood,i));
      for(let i=0;i<5;i++){
        const x=.72+i*.24,z=.60+i*.14;
        r('#865e43',x,.019,z,.093,.022,.076,0,i*.61);
        r('#865e43',x+.064,.019,z+.049,.04,.024,.035,0,i*.61);
      }
      for(const x of [-1.18,1.75]){
        r('#a46f4c',x,.19,-.63,.45,.34,.46);
        r('#a7734a',x,.34,-.40,.28,.33,.36,0,.19);
        r('#a9704a',x-.075,.52,-.39,.078,.23,.087,0,0,.21);
        r('#a9704a',x+.075,.52,-.39,.078,.23,.087,0,0,-.21);
        r('#eddbbf',x,.277,-.22,.155,.125,.112);
        for(const k of [-1,1])r('#35302e',x+k*.075,.365,-.24,.032,.031,.030);
      }
    }else if(web){
      for(const k of [-1,1]){
        const c=[k*1.43,1.55,.19],tips=Array.from({length:8},(_,i)=>{
          const a=i*Math.PI/4;return [c[0]+Math.cos(a)*.83,c[1]+Math.sin(a)*.91,c[2]+.049*Math.cos(i*2.6)];
        });
        const at=(a,f)=>a.map((v,j)=>c[j]+f*(v-c[j]));
        for(let i=0;i<tips.length;i++){
          beam(c,tips[i],.019,'#cfc3d8');
          for(const f of [.30,.49,.69,.91])beam(at(tips[i],f),at(tips[(i+1)%tips.length],f),.012,'#cfc3d8');
        }
      }
      for(let i=0;i<6;i++)r('#b7a8a7',-1.62-i%3*.22,.135+i%2*.13,.43-i*.15,.18,.26,.19,0,i*.68,i*.45);
    }else{
      lamp(-2.12,.85,.42);beam([-2.12,.1,.42],[-2.12,.65,.42],.081,wood[1]);
      for(let i=0;i<5;i++)put('crystal','#72bde4',1.93+i*.14,.18,-.18,.09,.16+.054*i,.08,.17,i*.8,(i-1)*.15,true);
    }
  }else if(kind==='tunnel'){
    for(const k of [-1,1]){
      for(let i=0;i<6;i++){
        const z=.51-i*.46,y=.34+.18*Math.sin(i*.42);
        b(tint(stone,i),k*1.57,y,z,.47,2*y,.43,0,0,(i%3-1)*.075);
        b(stone[3],k*1.56,y*2+.075,z,.53,.15,.49,.058*(i%3-1));
      }
      rocks(k*1.99,.69,.55);lamp(k*1.38,1.07,-1.29,teal);
      b(wood[0],k*1.27,1.09,-1.69,.24,2.18,.28,0,0,.064*k);
    }
    b(wood[1],0,2.12,-1.69,2.83,.24,.34);b('#2b3538',0,.69,-2.22,2.28,1.38,.12);
    for(let i=0;i<6;i++)b(tint(stone,i),0,.009+i*.009,.48-i*.432,2.18,.08,.409);
    b('#517b74',0,2.14,-1.47,.46,.40,.047);r(teal,0,2.14,-1.421,.095,.14,.035,0,0,0,true);
  }else if(kind==='lookout'){
    for(const sign of [-1,1])for(let i=0;i<4;i++)for(let j=0;j<3+(i%2);j++){
      const x=sign*(.42+i*.52),z=-1.9+(i>2?1.1:0);
      b(tint(stone,i+j),x,.23+j*.46,z,.49,.44,.50,0,.04*Math.sin(i+j),.04*Math.sin(j));
    }
    rocks(2.08,-.34,.79);rocks(-1.67,.21,.90);
    b(wood[0],0,1.07,-1.63,1.24,.17,.21,0,0,-.28);
    r('#9f8870',0,.38,-.14,.79,.72,.41,0,.27,.16);
    lamp(-1.55,1.06,-1.53);
  }else if(kind==='trap'){
    // A dormant or luminous fantasy mark, not a physical device.
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,x=Math.cos(a)*.68,z=Math.sin(a)*.68;
      b(stone[i%4],x,.037,z,.26,.065,.15,0,-a+Math.PI/2,.035*(i%2));
      if(i%2===0)put('crystal','#cb85df',x,.095,z,.083,.14,.083,0,a,0,true);
    }
  }
  return compileModel(root);
}
export function createExplorationLandmarks(){
  const root=group();root.name='Vale · caminhos de descoberta';
  for(const site of EXPLORATION_SITES){
    const dao=site.kind==='dao-ruins';
    const o=dao?createDaoRuins():createExplorationLandmark(site.kind);
    if(dao)root.userData.rain=o.userData.rain;
    const offset=dao?0:.80;
    const x=site.mx-offset*Math.sin(site.yaw),z=site.mz-offset*Math.cos(site.yaw);
    o.position.set(x,surfaceElevation(x,z),z);o.rotation.y=site.yaw;root.add(o);
    if(site.kind==='dragon-aerie'){
      // A three-pronged cairn signposts the fork; repeat it at the last bend.
      for(const [mx,mz] of [[-61.4,-12.1],[-57.1,-26.8]]){
        const marker=basaltBatch('Marco de três escamas',gate.Marker);
        marker.position.set(mx,surfaceElevation(mx,mz),mz);root.add(marker);
      }
    }
  }
  const trap=createExplorationLandmark('trap'),x=TRAP.x/50,z=TRAP.y/50;
  trap.position.set(x,surfaceElevation(x,z),z);root.add(trap);
  root.userData.trap=trap;return root;
}
