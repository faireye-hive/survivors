import * as T from 'three';
const rng=n=>{const f=Math.sin(n*173.34+32.56)*48614.13;return f-Math.floor(f);};
const own=m=>{m.userData.ownGeometry=m.userData.ownMaterial=true;return m;};
export function createCinderSea(){
  const root=new T.Group(),clock={value:0};root.name='Abóbada do mar de magma';
  const g=new T.PlaneGeometry(320,320);g.rotateX(-Math.PI/2);g.translate(0,-3.2,0);
  const mat=new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock},
    vertexShader:`
      varying vec2 ground;
      #include <fog_pars_vertex>
      void main(){ground=position.xz;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      varying vec2 ground; uniform float clock;
      #include <fog_pars_fragment>
      vec2 dice(vec2 p){p=fract(p*vec2(.1359,.1031));p+=dot(p,p.yx+33.33);return fract(vec2((p.x+p.y)*p.x,(p.x+p.y)*p.y));}
      float noise2(vec2 p){
        vec2 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);
        return mix(mix(dice(i).x,dice(i+vec2(1.,0.)).x,w.x),mix(dice(i+vec2(0.,1.)).x,dice(i+vec2(1.)).x,w.x),w.y);
      }
      void main(){
        vec2 drift=vec2(.067,-.031)*clock;
        vec2 flow=ground*.23+drift+.48*vec2(noise2(ground*.095+drift*.36),noise2(ground*.11-drift*.41+8.));
        vec2 i=floor(flow),u=fract(flow);float a=9.,b=9.,pat=0.;
        for(int x=-1;x<=1;x++)for(int z=-1;z<=1;z++){
          vec2 o=vec2(float(x),float(z)),h=dice(i+o),v=o+.16+.68*h-u;float d=dot(v,v);
          if(d<a){b=a;a=d;pat=h.x;}else if(d<b)b=d;
        }
        float dist=sqrt(b)-sqrt(a);
        float width=max(.012,fwidth(dist)*.53);
        float crack=1.-smoothstep(.011,.042+width,dist),bleed=1.-smoothstep(.03,.185+width,dist);
        float glow=noise2(ground*.066+drift*.4),fleck=noise2(ground*1.40+drift*2.);
        float tide=.45+.55*smoothstep(.30,.83,glow);
        float channel=1.-smoothstep(.11,.70,abs(sin(ground.y*.18+sin(ground.x*.090)*2.3+noise2(ground*.08)*.52)));
        float heat=channel*smoothstep(.20,.79,noise2(ground*.049+drift*.16));
        vec3 c=mix(vec3(.031,.008,.017),vec3(.152,.024,.022),.31*pat+.60*glow);
        c+=bleed*vec3(.315,.034,.004)*tide+crack*vec3(.83,.206,.014)*tide*(.88+.12*fleck);
        c+=heat*vec3(.43,.066,.008)*(.63+.37*glow);
        c+=vec3(.18,.028,.003)*pow(.5+.5*sin(ground.x*.8+ground.y*.53+glow*7.-clock*.48),14.)*bleed*glow;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
  const lava=own(new T.Mesh(g,mat));lava.name='Mar de magma';
  const N=72,xyz=[],rgb=[],tau=Math.PI*2;
  const pal=['#3c2c3c','#48303a','#503538','#603b3e','#33293b'].map(c=>new T.Color(c));
  const ember=new T.Color('#844735'),shade=new T.Color();
  function triangle(a,b,c,i,vault=false){
    const h=(a[1]+b[1]+c[1])/3;
    const dark=(vault?shade.set('#42333f'):shade.copy(pal[i%5])).lerp(ember,(vault?.17:.45)*Math.exp(-Math.max(0,h+2)*.074))
      .multiplyScalar(vault?.94+.12*rng(i*9+2):.83+.26*rng(i*9+2)).toArray();
    xyz.push(...a,...b,...c);rgb.push(...dark,...dark,...dark);
  }
  function rim(i,l){
    i=i%N;const a=i*tau/N;
    const r=[139,134,130,138,141,131][l]+3*Math.sin(a*9+.77)+2.7*Math.cos(a*13+.3)+2.75*Math.sin(a*5-.66)+3.5*rng(i*31+l);
    const y=[-4,4,15,28,43,61][l]+(l>0?(rng(i*61+l)-.5)*(l+2.8):0);
    return [r*Math.cos(a),y,r*Math.sin(a)];
  }
  for(let i=0;i<N;i++)for(let l=0;l<5;l++){
    const a=rim(i,l),b=rim(i+1,l),c=rim(i+1,l+1),d=rim(i,l+1);
    triangle(a,b,d,i*19+l*2);triangle(b,c,d,i*19+l*2+1);
  }
  for(let i=0;i<34;i++){
    const a=(i+.27*rng(i+80))*tau/34,R=127+rng(i+31)*8,w=2.0+rng(i+132)*4.9;
    const pendant=i%4===0,h=9+rng(i+218)*32,y=pendant?52+rng(i+117)*7:-4.65;
    const point=(k,l)=>{
      const f=[0,.48,1][l],v=k*tau/7+a*.37,r=w*[1,.77,.16][l]*(.81+.28*rng(i*29+k%7));
      return [R*Math.cos(a)+Math.cos(v)*r+1.8*f*Math.cos(a*3),y+h*f*(pendant?-1:1),R*Math.sin(a)+Math.sin(v)*r+1.8*f*Math.sin(a*3)];
    };
    for(let l=0;l<2;l++)for(let k=0;k<7;k++){
      const aa=point(k,l),bb=point(k+1,l),cc=point(k+1,l+1),dd=point(k,l+1);
      triangle(aa,bb,dd,i*13+k+l);triangle(bb,cc,dd,i*13+k+l+1);
    }
    for(let k=1;k<6;k++)triangle(point(0,2),point(k,2),point(k+1,2),i*16+k);
  }
  // Roof strata and pointed pendants, part of the same static cavern mesh.
  // Nearest tips are above the tallest surrounding tower; there are no new colliders.
  const roofPoint=(col,row)=>{
    const x=(col-11)*12,z=(row-11)*12;
    const q=x*x+z*z,y=37+.00083*q+3.15*Math.sin(x*.053+Math.cos(z*.113))+
      2.1*Math.sin(z*.067+x*.025)+(rng(col*119+row*31)-.5)*3.0;
    return [x,y,z];
  };
  for(let row=0;row<22;row++)for(let col=0;col<22;col++){
    const x=(col-10.5)*12,z=(row-10.5)*12;
    if(Math.hypot(x,z)>133)continue;
    const a=roofPoint(col,row),b=roofPoint(col+1,row),c=roofPoint(col+1,row+1),d=roofPoint(col,row+1);
    triangle(a,d,b,col*31+row,true);triangle(b,d,c,col*31+row+1,true);
  }
  for(const [i,[x,z,w,tip]] of [
    [-19,31,6.3,13.5],[25,37,7.5,15.1],[-30,2,8.4,13.8],[32,-12,6.9,13.1],
    [-16,-47,5.6,14.8],[18,-52,5.3,16.6],[-38,-48,8.5,15.0],
    [43,-58,7.2,12.6],[-42,54,7.3,13.0],[44,51,9.0,15.2],
    [-67,-5,8.3,15.9],[66,18,8.9,15.1],[-8,-72,3.5,20.7],[3,-29,2.8,23.8]
  ].entries()){
    const point=(k,r)=>{
      const t=k*tau/7,scale=[1.12,.75,.33,.025][r],y=[41,34,tip+5,tip][r];
      return [x+w*scale*Math.cos(t)*(0.8+.37*rng(k*21+i))+r*.32*Math.sin(i),y+Math.sin(k+i)*.44,z+w*scale*Math.sin(t)*(0.82+.32*rng(k*31+i))+r*.28*Math.cos(i)];
    };
    for(let k=0;k<7;k++)for(let l=0;l<3;l++){
      const a=point(k,l),b=point(k+1,l),c=point(k+1,l+1),d=point(k,l+1);
      triangle(a,b,d,i*13+k+l);triangle(b,c,d,i*13+k+l+1);
    }
  }
  const wall=new T.BufferGeometry();
  wall.setAttribute('position',new T.Float32BufferAttribute(xyz,3));wall.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  wall.computeVertexNormals();wall.computeBoundingSphere();
  const cliff=own(new T.Mesh(wall,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98,emissive:'#241622',emissiveIntensity:.6})));
  cliff.name='Muralha natural de basalto';root.add(lava,cliff);
  // Immense pendant columns and luminous cascades frame the silhouette.
  // These backdrop assets remain completely outside the walkable terrain.
  const vista=new T.Group(),basalt=new T.MeshStandardMaterial({color:'#352534',flatShading:true,roughness:1,emissive:'#3d2030',emissiveIntensity:.62});
  const glass=new T.CylinderGeometry(.42,1,1,7,2);
  for(const [i,[x,z,height,width,y]] of [
    [-51,-86,51,9.0,23],[-40,-95,56,6.55,25],[46,-89,47,7.5,21],[58,-82,51,9.2,22],
    [-43,-73,25,6.4,55],[-28,-83,29,5.3,58],[34,-83,26,4.9,56],[61,-66,28,6.3,54],
    [-72,-35,40,11.0,24],[74,-41,44,13.2,22]
  ].entries()){
    const o=new T.Mesh(glass,basalt);o.position.set(x,y,z);o.scale.set(width,height,width*.80);
    o.rotation.set(-.09+.18*rng(i+7),i*.72,-.11+.22*rng(i+39));if(i===0)own(o);vista.add(o);
  }
  const flowMat=new T.ShaderMaterial({fog:true,side:T.DoubleSide,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock},
    vertexShader:`varying vec2 ribbonUV;
      #include <fog_pars_vertex>
      void main(){ribbonUV=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader:`varying vec2 ribbonUV;uniform float clock;
      #include <fog_pars_fragment>
      void main(){
        float body=1.-smoothstep(.19,.52,abs(ribbonUV.x-.5));
        float a=.5+.5*sin(ribbonUV.x*65.+sin(ribbonUV.y*23.+clock*1.8)*.45+clock*.13);
        float b=.5+.5*sin(ribbonUV.y*69.+clock*3.2);
        vec3 c=mix(vec3(.35,.038,.018),vec3(1.05,.28,.035),body*(.71+.25*a))+
          body*pow(a*b,4.)*vec3(1.12,.34,.045)+body*vec3(.35,.065,.003);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #ifdef USE_FOG
          #ifdef FOG_EXP2
            float fade=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
          #else
            float fade=smoothstep(fogNear,fogFar,vFogDepth);
          #endif
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fade*.42);
        #endif
      }`});
  for(const [i,[x,z,h,w]] of [[-45,-83,41,4.40],[51,-80,46,4.2],[-63,-53,28,3.65]].entries()){
    const g=new T.PlaneGeometry(w,h,4,14),v=g.attributes.position;
    for(let j=0;j<v.count;j++){
      const u=v.getY(j)/h+.5;v.setX(j,v.getX(j)*(.77+.34*Math.abs(2*u-1))+.15*Math.sin(u*12+i));
      v.setZ(j,.4*Math.sin(u*7+i)+.2*Math.sin(j*2.72));
    }
    v.needsUpdate=true;
    const o=new T.Mesh(g,flowMat);o.userData.ownGeometry=true;o.userData.ownMaterial=i===0;
    o.position.set(x,h/2-3.15,z+.32);o.rotation.y=-.17+i*.32;vista.add(o);
  }
  vista.name='Cascatas e colunas profundas';root.add(vista);
  root.userData.update=(time,reduced)=>{clock.value=reduced||!Number.isFinite(time)?0:Math.max(0,time);};
  return root;
}
