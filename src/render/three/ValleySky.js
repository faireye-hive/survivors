// A terrestrial skydome, not a global post-effect: foreign scenes keep their
// own atmospheres. No additional lights, shadow maps, cube captures or bloom.
import * as T from 'three';
import {valleyElapsed,VALLEY_HOUR_SECONDS} from '../../world/ValleyClock.js';
const TAU=2*Math.PI;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const k=(hour,zenith,horizon,hem,ground,key,ambient,power,stars)=>({hour,zen:new T.Color(zenith),hor:new T.Color(horizon),hem:new T.Color(hem),ground:new T.Color(ground),key:new T.Color(key),ambient,power,stars});
const palette=[
 k(0,0x101c38,0x475670,0xb8c8ee,0x7b7f9a,0xbacff8,.84,.94,1),
 k(4.65,0x19223e,0x585879,0xbfc8e4,0x888296,0xc6cde8,.85,.73,.92),
 k(5.6,0x516282,0xc27679,0xf2d2b3,0xa08c84,0xfac79d,1.04,.36,.20),
 k(6.4,0x6688a4,0xeea274,0xffe3c9,0x988674,0xffcc8c,1.36,1.22,.015),
 k(8.5,0x78a9cb,0xd3decf,0xf8f0db,0x827a68,0xffe8c6,1.75,2.94,0),
 k(12.5,0x619bc3,0xc5d6cb,0xeff3e7,0x7a795f,0xfff0d3,1.89,3.20,0),
 k(16.4,0x74a0bc,0xe3d4b5,0xf8ecd0,0x8d806d,0xffdfaa,1.65,2.66,0),
 k(17.75,0x626a92,0xef925c,0xfbd8ba,0x987e7b,0xffb475,1.36,1.72,0),
 k(18.55,0x45527b,0xb56c77,0xe4c8ca,0x938394,0xf4baa9,1.13,.48,.17),
 k(19.5,0x263253,0x766683,0xc2c8e5,0x878598,0xc7d7f2,.95,.65,.69),
 k(21,0x14213d,0x4c5b76,0xb6c9ed,0x7a7f97,0xbacff8,.86,.91,1),
 k(24,0x101c38,0x475670,0xb8c8ee,0x7b7f9a,0xbacff8,.84,.94,1)
];
export function celestialDirections(hour,sun,moon){
 const a=(hour-6)*TAU/24,s=Math.sin(a);
 sun.set(Math.cos(a),s*.87,-s*.46-.10).normalize();
 moon.set(-sun.x,-sun.y,-sun.z).normalize();
}
function cycle(hour,fn){
 let j=1;while(j<palette.length-1&&hour>palette[j].hour)j++;
 const a=palette[j-1],b=palette[j];fn(a,b,smooth((hour-a.hour)/(b.hour-a.hour)));
}
// Periodic value noise precomputed on the CPU ONCE. One repeating 128² RGBA
// tile: opacity, sunken banks and highlights for painterly cloud silhouettes.
function weatherTile(){
 const size=128,buf=new Uint8Array(size*size*4);
 function noise(x,y,n,seed){
   const xx=Math.floor(x*n),yy=Math.floor(y*n),fx=smooth(x*n-xx),fy=smooth(y*n-yy);
   function corner(a,b){let h=Math.imul((a+n)%n+57,0x1ab351)^Math.imul((b+n)%n+seed,0x16b451);h=Math.imul(h^(h>>>13),0x153df9);return ((h^(h>>>14))>>>0)/4294967295;}
   const a=corner(xx,yy),b=corner(xx+1,yy),c=corner(xx,yy+1),d=corner(xx+1,yy+1);
   return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;
 }
 const vals=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=x/size,v=y/size;vals[y*size+x]=(.49*noise(u,v,4,17)+.26*noise(u,v,8,37)+.17*noise(u,v,16,101)+.08*noise(u,v,32,97));
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let i=y*size+x,j=4*i;
   buf[j]=255*vals[i];buf[j+1]=255*Math.min(1,Math.max(0,.53+5.1*(vals[i]-vals[(y+size-3)%size*size+(x+size-2)%size])));
   buf[j+2]=255*noise(x/size,y/size,9,51);buf[j+3]=255;}
 const tex=new T.DataTexture(buf,size,size);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
const clouds=`
 vec2 skyUV(vec3 d){return d.xz/(max(d.y,0.)+.26)*vec2(.19,.34)+vec2(uWind,uWind*.25);}
 float coverage(float x){return smoothstep(.49,.609,x);}
`;
const skyVS=`varying vec3 dir;
void main(){dir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`;
const skyFS=`varying vec3 dir;uniform vec3 uZen,uHor,uSun,uMoon;
 uniform float uWind,uNight;uniform sampler2D uNoise;
`+clouds+`
 void main(){
  vec3 d=normalize(dir);float y=max(0.,d.y),h=smoothstep(-.08,.79,d.y);
  vec3 sky=mix(uHor,uZen,h);
  float sun=clamp(dot(d,uSun),0.,1.),moon=clamp(dot(d,uMoon),0.,1.);
  float sunvis=smoothstep(-.065,.028,uSun.y),moonvis=smoothstep(-.018,.075,uMoon.y);
  float amber=1.-smoothstep(.04,.52,uSun.y);
  vec3 radiance=mix(vec3(1.,.88,.58),vec3(1.,.42,.16),amber);
  sky+=radiance*(.13+.31*amber)*pow(sun,9.)*exp(-y*1.8)*sunvis;
  sky+=radiance*.26*pow(sun,115.)*sunvis+vec3(.12,.20,.32)*pow(moon,95.)*moonvis;
  sky=mix(sky,radiance*3.25,smoothstep(.99952,.99969,sun)*sunvis);
  // Visible spherical moon face, not a white circle; broad maria are sampled
  // from the same stationary tile, never scrolled with the clouds.
  vec3 tangent=normalize(cross(vec3(0.,1.,0.),uMoon)),v=cross(uMoon,tangent);
  vec2 uv=vec2(dot(d,tangent),dot(d,v))/.038;
  if(moon>.99912&&moonvis>0.){
    float rad=dot(uv,uv),disc=1.-smoothstep(.91,1.,rad);
    float side=sqrt(max(0.,1.-rad));
    float phase=.27+.73*smoothstep(-.27,.33,side*.77-uv.x*.53+uv.y*.10);
    float maria=texture2D(uNoise,uv*.36+vec2(.26,.72)).r;
    vec3 face=vec3(.75,.82,.96)*phase*(.82+.35*smoothstep(.39,.59,maria)+side*.16);
    sky=mix(sky,face,disc*moonvis);
  }
  vec2 st=skyUV(d);vec4 n=texture2D(uNoise,st);
  float grain=texture2D(uNoise,st*2.5+vec2(.21,.34)).b;
  float shape=coverage(n.r+(grain-.5)*.055)*smoothstep(-.014,.12,d.y);
  vec3 cloudsLow=mix(mix(uHor,uZen,.40)*.88,vec3(.064,.085,.14),uNight);
  vec3 cloudsLit=mix(mix(uHor,vec3(1.02,.99,.88),.57),vec3(.14,.17,.26),uNight);
  cloudsLit+=radiance*(.33+.24*amber)*pow(sun,6.)*sunvis;
  sky=mix(sky,mix(cloudsLow,cloudsLit,smoothstep(.17,.87,n.g)),shape*(.81-.12*uNight));
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
function starShell(un){
 let rand=67291;const unit=()=>((rand=Math.imul(1664525,rand)+1013904223>>>0)/4294967296);
 const positions=[],seeds=[];
 for(let i=0;i<520;i++){const h=.022+.978*unit(),a=unit()*TAU,r=Math.sqrt(1-h*h);positions.push(Math.cos(a)*r,h,Math.sin(a)*r);seeds.push(unit());}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('aSeed',new T.Float32BufferAttribute(seeds,1));
 const mat=new T.ShaderMaterial({uniforms:un,transparent:true,depthWrite:false,vertexShader:`
 attribute float aSeed;uniform float uNight,uWind,uDpr;uniform sampler2D uNoise;varying float tw,vSeed;`+clouds+`
 void main(){vSeed=aSeed;tw=uNight*smoothstep(.035,.2,position.y)*(1.-.88*coverage(texture2D(uNoise,skyUV(position)).r));
  gl_PointSize=(1.+1.47*aSeed*aSeed)*uDpr;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`varying float tw,vSeed;void main(){vec2 q=gl_PointCoord*2.-1.;float a=1.-smoothstep(.20,1.,dot(q,q));
 gl_FragColor=vec4(mix(vec3(.66,.83,1.),vec3(1.,.85,.65),vSeed),a*tw*(.52+.46*vSeed));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});return new T.Points(geo,mat);
}
export function buildValleySky(scene,hemi,sun,rim){
 const tex=weatherTile(),un={uZen:{value:new T.Color()},uHor:{value:new T.Color()},uSun:{value:new T.Vector3()},uMoon:{value:new T.Vector3()},uNight:{value:0},uWind:{value:0},uNoise:{value:tex},uDpr:{value:1}};
 const root=new T.Group(),dome=new T.Mesh(new T.SphereGeometry(1,28,14),new T.ShaderMaterial({uniforms:un,vertexShader:skyVS,fragmentShader:skyFS,side:T.BackSide,depthWrite:false}));
 dome.name='Abóbada pintada do Vale';dome.renderOrder=900;dome.frustumCulled=false;
 const stars=starShell(un);stars.name='Constelações do Vale';stars.renderOrder=-900;stars.frustumCulled=false;root.add(dome,stars);scene.add(root);
 sun.shadow.autoUpdate=false;let last=-Infinity,sh=-Infinity,sx=Infinity,sy=Infinity,sz=Infinity,hour=6,seconds=0,daylight=0;
 function colorize(a,b,f){
   un.uZen.value.lerpColors(a.zen,b.zen,f);un.uHor.value.lerpColors(a.hor,b.hor,f);scene.fog.color.copy(un.uHor.value);scene.background.copy(un.uHor.value);
   hemi.color.lerpColors(a.hem,b.hem,f);hemi.groundColor.lerpColors(a.ground,b.ground,f);sun.color.lerpColors(a.key,b.key,f);
   hemi.intensity=T.MathUtils.lerp(a.ambient,b.ambient,f);sun.intensity=T.MathUtils.lerp(a.power,b.power,f)*smooth(Math.abs(un.uSun.value.y)/.12);
   un.uNight.value=T.MathUtils.lerp(a.stars,b.stars,f);stars.visible=un.uNight.value>.008;rim.intensity=.13+.36*daylight;
 }
 return {root,get daylight(){return daylight;},update(economy,cam,px,py,pz,dpr=1,reduced=false){
   seconds=valleyElapsed(economy);root.position.copy(cam.position);
   // Uniform/light updates at <= 10 Hz, driven by simulated time. No work queue.
   if(Math.abs(last-seconds)>=.10){
     last=seconds;hour=(6+seconds/VALLEY_HOUR_SECONDS)%24;
     celestialDirections(hour,un.uSun.value,un.uMoon.value);daylight=smooth((un.uSun.value.y+.09)/.67);
     cycle(hour,colorize);un.uWind.value=reduced?0:(seconds%57600)/7200;un.uDpr.value=Math.min(2,dpr);
   }
   // Reuse the original directional map; animate shadows at <= 8 Hz. Teleports
   // invalidate immediately, without invalidating any foreign scene's shadows.
   if(Math.abs(seconds-sh)>=.125||Math.abs(px-sx)+Math.abs(pz-sz)+Math.abs(py-sy)>3){
     sh=seconds;sx=px;sy=py;sz=pz;const d=un.uSun.value.y>=0?un.uSun.value:un.uMoon.value;
     sun.position.set(px+d.x*24,py+Math.max(.26,d.y)*24,pz+d.z*24);sun.target.position.set(px,py,pz);
     sun.target.updateMatrixWorld();sun.shadow.needsUpdate=true;
   }
 },dispose(){root.removeFromParent();dome.geometry.dispose();dome.material.dispose();stars.geometry.dispose();stars.material.dispose();tex.dispose();}};
}
