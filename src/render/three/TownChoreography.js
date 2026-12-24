// Hand targets are in the actor's local frame: +Z is forward, y=0 at the soles.
// Only an explicit simulation state activates work; no action is guessed from
// a translated label, an outfit or the time of day. The same action clock drives
// the hands AND the thing they hold.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const RATE={forge:.90,sharpen:.94,hunt:.31,chop:.72,drawWater:.40,sweep:.77,housekeep:.49,
  sell:.56,market:.51,farm:.65,harvest:.64,gather:.45,mine:.67,sew:1.08,fletch:.80,cook:.62,teach:.54,heal:.64,
  drink:.39,eat:.48,scribe:.78};
export const walkPhase=(time,seed)=>time*9.5+(seed%100)*.77;
export const strikeTip=o=>o.action==='forge'?mix([.22,1.69,.19],[.20,.89,.55],o.strike):mix([-.03,1.75,.27],o.action==='chop'?[.03,.78,.68]:[.26,.85,.53],o.strike);
export const groundToolTip=o=>[-.09+(o.action==='sweep'?.31:.15)*o.wave,.11,.47+.1*o.cross];
export function occupationPose(p,time,seed,still=false){
  let action=({hammer:'forge',haulWood:'carry',haulWater:'carry'}[p.duty]??p.duty) || 'rest';
  if(action==='hunt'&&p.preyVisible===false)action='inspect';
  if(p.jobPhase==='travel'||p.moving)action=p.carrying?'carry':'walk';
  if(p.jobPhase==='rest'&&action!=='eat'&&action!=='drink')action='rest';
  // Synchronise opposing arms with the same clock as the legs.
  const phase=action==='walk'?walkPhase(time,seed)/(2*Math.PI):time*(RATE[action]??.86)+(seed%109)/109;
  const u=still?(action==='walk'?0:.34):(phase%1+1)%1;
  const wave=Math.sin(2*Math.PI*u),cross=Math.cos(2*Math.PI*u);
  // Quick contact, brief hold, slower recovery distinguish a blow from waving.
  const strike=u<.43?1-smooth(u/.43):u<.60?0:u<.76?smooth((u-.60)/.16):1;
  const o={action,carry:p.carrying,u,wave,cross,strike,
    left:[-.31,.90,.06],right:[.31,.90,.06],lean:0,crouch:0};
  switch(action){
    case 'inspect':o.lean=.10;o.right=[.12,1.03,.21+.036*wave];break;
    case 'walk':o.left[2]-=.16*wave;o.right[2]+=.16*wave;break;
    case 'carry':
      if(o.carry==='wood'){o.left=[-.24,1.04,.24];o.right=[.25,1.03,.25];}
      else if(o.carry==='water'){o.left=[-.3,.95,.08+.09*wave];o.right=[.35,.95,.04-.07*wave];}
      else{o.left=[-.24,1.01,.20];o.right=[.24,1.02,.20];}break;
    case 'forge':case 'mine':case 'chop':
      o.right=mix([.27,1.31,.20],[.21,1.02,.36],strike);o.left=[-.23,1.02,.36];
      if(action!=='forge'){o.right=mix([.05,1.34,.18],[.13,1.04,.37],strike);o.left=mix(o.right,strikeTip(o),.27);}
      o.lean=.07+strike*.12;break;
    case 'sharpen':o.left=[-.25,1.03,.38];o.right=[.01+.045*wave,1.11,.28+.04*wave];o.lean=.16;break;
    case 'hunt':{
      const drawn=smooth(u/.58)*(1-smooth((u-.70)/.12));
      o.left=[-.08,1.17,.46];o.right=mix([-.05,1.21,.32],[.12,1.40,.02],drawn);
      o.lean=.02;break;
    }
    case 'drawWater':{
      const dip=(1-cross)*.5;o.right=[.21,1.01-.16*dip,.25+.14*dip];o.left=[-.12,1.12-.07*dip,.22];
      o.crouch=.13*dip;o.lean=.14+.17*dip;break;
    }
    case 'sweep':o.right=[.10+.12*wave,1.16,.28];o.left=mix(o.right,[-.09+.31*wave,.11,.47+.1*cross],.28);o.lean=.16;break;
    case 'housekeep':o.right=[.18+.08*cross,1.11,.21+.06*wave];o.left=mix(o.right,[.07+.17*cross,.09,.46+.11*wave],.32);o.lean=.17;break;
    case 'sell':case 'market':o.left=[-.20,1.04,.23];o.right=[.16,1.06+.038*wave,.22+.16*(.5+.5*cross)];break;
    case 'farm':case 'harvest':o.right=[.14,1.15+.06*cross,.22+.07*wave];o.left=mix(o.right,groundToolTip(o),.24);
      o.crouch=.08;o.lean=.14+.10*wave;break;
    case 'gather':{const dip=(1-cross)*.5;o.left=[-.33,.92-.07*dip,.13];o.right=[.20+.045*wave,.89-.29*dip,.31+.13*dip];o.lean=.22+.13*dip;o.crouch=.10+.16*dip;break;}
    case 'sew':o.left=[-.19,1.12,.27];o.right=[.09,1.13+.065*wave,.28-.065*wave];o.lean=.06;break;
    case 'fletch':o.left=[-.22,1.12,.24];o.right=[.06+.12*wave,1.15,.27];o.lean=.08;break;
    case 'cook':o.left=[-.20,1.02,.28];o.right=[.15+.09*cross,1.23,.27+.09*wave];o.lean=.08;break;
    case 'teach':o.left=[-.17,1.19,.25];o.right=[.15,1.21+.10*wave,.21+.13*cross];break;
    case 'scribe':o.left=[-.16,1.14,.28];o.right=[.04+.065*wave,1.24+.018*cross,.32+.035*cross];o.lean=.075;break;
    case 'heal':o.left=[-.13,1.02,.27];o.right=[-.04+.044*wave,1.19+.05*cross,.27+.044*cross];o.lean=.09;break;
    case 'drink':case 'eat':o.right=mix([.26,1.02,.24],[.10,1.48,.18],smooth((1-cross)*.5));o.left=[-.2,1.04,.23];break;
  }
  return o;
}

// The west-bank draw point is on dry ground: cast beyond the shore, and
// lower the bucket to the water plane rather than stopping at ankle height.
export function bucketLanding(o){
  const h=o.right,dip=clamp((1-o.cross)*.5),raised=h[1]-.20;
  const reach=Number.isFinite(o.waterReach)?o.waterReach:h[2]+.55;
  return [h[0],raised+((o.waterLevel??-.3)-.04-raised)*dip,h[2]+(reach-h[2])*dip];
}
