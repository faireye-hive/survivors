import * as T from 'three';
import {hash2,smoothNoise} from '../../../core/math.js';
import {sampleValleyRoad} from '../ValleyPaths.js';
import {inValleyWater,riverNear,riverBankOuter,riverX} from '../../../world/ValleyRiver.js';
import {trailBlocked} from '../../../world/ValleyTrails.js';

// Baked world-space color/coverage, not a second road mesh. The same image is
// sampled by both landscape layers, so a slope cannot poke through the road.
export const ROAD_ATLAS=Object.freeze({x:-88,z:-48,width:150,depth:100,scale:12});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const fract=x=>x-Math.floor(x);
const palettes={
  west:[136,108,73],
  east:[143,127,110],
  southeast:[154,111,79],
  volcano:[140,111,86],
  'tres-brasas':[107,91,83],toca:[105,111,70],eco:[114,130,138],
  elfos:[126,143,101],orcs:[143,94,62],teia:[106,99,118],
  'atalho-oeste':[126,113,90],'atalho-leste':[113,120,116],
  vigia:[146,135,111],'pico-sem-nome':[151,136,115],meteor:[119,94,108]
};
export function paintRoadAt(x,z,out={},q={}){
  if(!sampleValleyRoad(x,z,q)||q.distance>.54||trailBlocked(x,z,.13)||inValleyWater(x,z,.48))return null;
  const cross=riverNear(x,z,1.6),dx=x-riverX(z);
  // Let the real masonry and the wet ford bed define the last leg, rather
  // than painting soil across open water. Keep the bank approach readable.
  const bankFade=cross?smooth((Math.abs(dx)-riverBankOuter(z,Math.sign(dx))+.35)/1.38):1;
  const broad=smoothNoise(x*.92,z*.92,731),small=smoothNoise(x*3.7,z*3.7,391);
  const edge=smooth((.31-q.distance+(broad-.50)*.34+(small-.5)*.18)/.68);
  const end=(q.id==='east'||q.id==='volcano')?1:smooth((q.length-q.along+.38)/1.2);
  const sidePath=!["west","east","southeast","volcano"].includes(q.id);
  const fade=edge*bankFade*(sidePath?.83:1)*(sidePath?.78+.22*end:end);
  if(fade<.01)return null;
  const across=q.across/q.width;
  const lanes=Math.exp(-((Math.abs(across)-.44)**2)*27)*(.28+.67*broad);
  const pebble=smoothNoise(x*9.7,z*10.2,973);
  const grain=(small-.5)*17+(broad-.5)*13+(pebble-.5)*25;
  let n=grain-13*lanes;
  if(q.id==='east'){
    // Offset courses of worn flagstone; chipped joints, not a tiled road stamp.
    const row=Math.floor(q.along/.48);
    const u=(q.across+(row%2)*.29)/.57+(small-.5)*.11;
    const v=q.along/.48+(broad-.5)*.16;
    const joint=Math.min(fract(u),1-fract(u),fract(v),1-fract(v));
    const slab=smooth((joint-.031)/.078),weather=.61+.39*smooth((broad-.16)/.68);
    n+= (slab*32-17)*weather+(hash2(Math.floor(u),row,883)-.5)*17*weather;
  }else if(q.id==='southeast'){
    n+=(Math.sin((x*.91+z*.45)*10.0)*.5+.5)*(1-small)*8;
  }else if(q.id==='eco'||q.id==='atalho-leste'){
    n+=12*Math.abs(Math.sin(q.along*9+q.across*22+small));
  }else if(q.id==='elfos'||q.id==='toca'){
    n+= (broad-.5)*20+(small-.5)*12;
  }else if(q.id==='vigia'||q.id==='pico-sem-nome'){
    const row=Math.floor(q.along/.42),u=(q.across+(row%2)*.23)/.44,v=q.along/.42;
    n+=(smooth((Math.min(fract(u),1-fract(u),fract(v),1-fract(v))-.025)/.075)*20-12)*broad;
  }else if(q.id==='meteor'||q.id==='tres-brasas'||q.id==='teia'){
    n-=Math.max(0,small-.5)*24;
  }else if(q.id==='volcano'){
    n-=11*smooth(q.along/14);n+=Math.sin(q.along*14+small*2.1)*5;
  }
  const [r,g,b]=palettes[q.id]??[132,111,78];out.r=r+n;out.g=g+n;out.b=b+n;out.alpha=fade;return out;
}
let atlas;
export function valleyRoadAtlas(){
  // Generated only once and shared (no art download, no per-frame sampling on CPU).
  if(atlas)return atlas;
  const a=ROAD_ATLAS,w=a.width*a.scale,h=a.depth*a.scale;
  const pixels=new Uint8Array(w*h*4),out={},probe={};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const hit=paintRoadAt(a.x+(i+.5)/a.scale,a.z+(j+.5)/a.scale,out,probe);
    if(!hit)continue;
    const k=(j*w+i)*4;
    pixels[k]=hit.r;pixels[k+1]=hit.g;pixels[k+2]=hit.b;pixels[k+3]=Math.round(hit.alpha*255);
  }
  // Fill color under the transparent frontier to avoid a dark fringe when filtering.
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4;if(pixels[k+3])continue;
    const f=i>0&&pixels[k-1]?k-4:i<w-1&&pixels[k+7]?k+4:
      j>0&&pixels[k-w*4+3]?k-w*4:j<h-1&&pixels[k+w*4+3]?k+w*4:-1;if(f<0)continue;
    pixels[k]=pixels[f];pixels[k+1]=pixels[f+1];pixels[k+2]=pixels[f+2];
  }
  atlas=new T.DataTexture(pixels,w,h,T.RGBAFormat);
  atlas.colorSpace=T.SRGBColorSpace;atlas.magFilter=T.LinearFilter;
  atlas.minFilter=T.LinearMipmapLinearFilter;atlas.generateMipmaps=true;atlas.needsUpdate=true;
  return atlas;
}
