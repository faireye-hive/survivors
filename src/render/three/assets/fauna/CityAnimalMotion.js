// Procedural animation follows the distance-driven world phase, not a second
// independent locomotion clock. Only idle gestures use the simulation time.
import { CITY_ANIMAL_POSES } from './CityAnimalPoses.js';

const TAU = Math.PI * 2;
const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
const kinds = ['FL','FR','HL','HR'];
const gait = {
  fox: { phase:[0,Math.PI,Math.PI,0], pitch:.38, knee:.57, roll:.018, head:.055 },
  ibex:{ phase:[0,Math.PI,Math.PI*.55,Math.PI*1.55],pitch:.27,knee:.56,roll:.028,head:.035 },
  sheep:{ phase:[0,Math.PI,Math.PI*1.5,Math.PI*.5],pitch:.24,knee:.44,roll:.036,head:.055 },
  duck:{ phase:[0,Math.PI],pitch:.40,knee:.48,roll:.105,head:.12 }
};

export function animalMotionMode(a,reduced=false){
  if(a.activity==='sleeping')return 'sleep';
  if(a.activity==='drinking')return 'drink';
  if(a.activity==='eating'||a.headDown)return 'forage';
  if(a.activity==='watching')return 'alert';
  return !reduced&&a.speed>.001?(a.activity==='fleeing'?'run':'walk'):'idle';
}

// Reuse the output buffer in the render loop; rotations contain local offsets
// relative to the original authored rest joints.
export function animalMotionFrame(a,time,reduced,out){
  const mode=animalMotionMode(a,reduced),sp=a.species,authored=CITY_ANIMAL_POSES[sp];
  const phase=Number.isFinite(a.phase)?a.phase:0,t=reduced?0:time,sign=sp==='duck'?1:-1;
  const seed=(a.index??0)*1.71,tempo=mode==='run'?1.33:1;
  const speed=clamp(a.speed||0),moving=mode==='walk'||mode==='run';
  for(const v of Object.values(out.rotations))v.fill(0);
  const set=(k,x=0,y=0,z=0)=>{const v=out.rotations[k];if(v){v[0]=x;v[1]=y;v[2]=z;}};
  const add=(k,x=0,y=0,z=0)=>{const v=out.rotations[k];if(v){v[0]+=x;v[1]+=y;v[2]+=z;}};
  out.lift=0;out.roll=0;out.air=0;
  if(moving){
    if(sp==='rabbit'){
      // Short gathering stance followed by a paired fore/hind bound:
      // an actual ballistic-looking lift, not four alternating human steps.
      const u=((phase/TAU)%1+1)%1,flight=u>.43&&u<.88?Math.sin(Math.PI*(u-.43)/.45):0;
      const reach=Math.sin(phase),gather=Math.max(0,Math.sin(phase+Math.PI*.45));
      const extent=(.56+.24*speed)*tempo;
      for(const k of ['FL','FR']){set(k,-reach*extent);set(k+'K',(.12+.62*flight)*speed);}
      for(const k of ['HL','HR']){set(k,reach*extent*.85);set(k+'K',-(.12+.73*gather)*speed);}
      out.air=flight*(mode==='run'?.115:.067)*(.55+.45*speed);
      add('Skull',-.10*reach);add('Neck',.08*reach);
      add('EarL',.12+flight*.24,0,-.08*reach);add('EarR',.12+flight*.24,0,.08*reach);
      add('Tail',.14*reach);
    }else{
      const g=gait[sp];
      for(let i=0;i<g.phase.length;i++){
        const k=kinds[i],p=phase+g.phase[i],s=Math.sin(p);
        const swing=Math.max(0,Math.cos(p));
        const hind=k.startsWith('H');
        const amp=g.pitch*(.52+.48*speed)*tempo;
        set(k,s*amp);set(k+'K',(hind?-1:sign)*swing*g.knee*(.50+.50*speed)*tempo);
      }
      out.roll=g.roll*Math.sin(phase)*speed*(sp==='duck'?1:tempo);
      add('Skull',g.head*Math.sin(phase*2),.018*Math.sin(phase));
      add('Neck',-.06*Math.cos(phase*2)*speed);
      if(sp==='fox')add('Tail',-.055*Math.sin(phase),.22*Math.sin(phase-.5)*speed);
      if(sp==='ibex')add('Tail',.06*Math.sin(phase*2));
      if(sp==='sheep')add('Tail',.08*Math.sin(phase*2),.07*Math.sin(phase));
      if(sp==='duck'){
        add('Neck',.10*Math.cos(phase*2));add('WingL',0,0,-.035-.06*speed);add('WingR',0,0,.035+.06*speed);
      }
    }
  }else if(authored&&authored[mode]){
    const pose=authored[mode];
    for(const [k,v] of Object.entries(pose.rotations))set(k,...v);
    out.lift=pose.rootYOffset;
  }else{
    const low=mode==='drink'||mode==='forage';
    if(mode==='sleep'){
      for(const k of kinds){set(k,k.startsWith('F')?-1.04:1.01);set(k+'K',k.startsWith('F')?-.82:.78);}
      set('Skull',.35,.22);set('Tail',.24,.55);
    }else if(low){
      set('Skull',sp==='ibex'?1.00:.70);
      for(const k of kinds){set(k,k.startsWith('F')?.34:-.18);set(k+'K',k.startsWith('F')?.12:-.18);}
    }else if(mode==='alert')set('Skull',-.10,.18);
  }
  if(!moving&&!reduced){
    if(mode==='drink'){
      // Small beak/jaw/head laps, then a lift to swallow.
      const lap=Math.sin(t*8+seed),swallow=Math.pow(Math.max(0,Math.sin(t*1.8+seed)),7);
      add('Skull',.045*lap-.15*swallow);add('Neck',-.065*swallow);
    }else if(mode==='forage'){
      const nibble=Math.sin(t*(sp==='duck'?10:6.1)+seed);
      add('Skull',.055*nibble,.045*Math.sin(t*2+seed));add('Neck',.025*nibble);
    }else if(mode==='sleep'){
      add('Skull',.013*Math.sin(t*1.5+seed));
    }else{
      const scan=Math.sin(t*.9+seed);
      add('Skull',.025*Math.sin(t*2+seed),scan*(mode==='alert'?.27:.09));
      add('EarL',.06*Math.sin(t*3+seed),0,-.055*Math.sin(t*1.7+seed));
      add('EarR',.06*Math.sin(t*3+seed+1),0,.055*Math.sin(t*1.7+seed));
      add('Tail',0,sp==='fox'?.13*scan:.045*scan);
      if(sp==='duck'&&mode==='idle'){
        const preen=Math.pow(Math.max(0,Math.sin(t*.65+seed)),12);
        add('WingL',0,0,-.18*preen);add('WingR',0,0,.18*preen);
      }
    }
  }
  return out;
}
export function createAnimalMotion(joints){
  return {rotations:Object.fromEntries(Object.keys(joints).map(k=>[k,[0,0,0]])),lift:0,roll:0,air:0};
}
