import * as T from 'three';
import {RIVER as R,RIVER_PROFILE,riverX,riverHalfWidth,riverProfileOffset,riverTaper,
  riverWaterLevel,riverBed,riverFordHeight} from '../../../world/ValleyRiver.js';
import {undisturbedElevation} from '../../../world/Volcano.js';

function surface(name,rows,columns,vertex,material){
  const pos=[],uv=[],colors=[],index=[];
  for(let i=0;i<rows;i++){
    for(let j=0;j<columns;j++){
      const [x,y,z,color]=vertex(i/(rows-1),j/(columns-1),i,j);
      pos.push(x,y,z);uv.push(j/(columns-1),i/(rows-1));
      if(color)color.toArray(colors,colors.length);
      if(i>0&&j>0){
        const k=i*columns+j;
        index.push(k-columns-1,k-1,k-columns,k-columns,k-1,k);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,material);
  mesh.name=name;mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=true;mesh.receiveShadow=true;
  return mesh;
}
const earth=new T.Color();
const banks=['#353f35','#4a5140','#655e49','#77715a','#9c7e57','#897752','#5e7147'].map(c=>new T.Color(c));
export function createValleyRiver(){
  const root=new T.Group();root.name='Rio escavado do Vale';
  const profile=RIVER_PROFILE.length, center=profile-1;
  const bed=surface('Leito e margens de terra',421,profile*2-1,(u,_,i,j)=>{
    const z=R.start+(R.end-R.start)*u,k=Math.abs(j-center),side=Math.sign(j-center);
    const d=riverProfileOffset(z,side,RIVER_PROFILE[k][0]);
    const x=riverX(z)+side*d,original=undisturbedElevation(x,z);
    const y=riverBed(x,z,original)+(k===center?.012:0);
    earth.copy(banks[k]).multiplyScalar(.94+.09*Math.sin(z*.74+side*1.8)+.055*Math.sin(z*3.9+j));
    return [x,y,z,earth];
  },new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide}));
  const waterMaterial=new T.ShaderMaterial({
    side:T.DoubleSide,fog:true,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{time:{value:0},daylight:{value:1}}]),
    vertexShader:`varying vec2 flowUV;
      #include <fog_pars_vertex>
      void main(){
        flowUV=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`varying vec2 flowUV;uniform float time,daylight;
      #include <fog_pars_fragment>
      void main(){
        vec2 v=flowUV;
        float a=sin(118.*v.y-time*2.3+5.*sin(v.x*9.));
        float b=sin(236.*v.y-time*1.45+v.x*18.);
        float ripples=pow(max(0.,a*.63+b*.37),5.);
        float shore=smoothstep(.45,1.,abs(v.x*2.-1.));
        vec3 c=mix(vec3(.033,.146,.144),vec3(.14,.287,.225),shore);
        c+=ripples*vec3(.054,.090,.078)+vec3(.011,.023,.021)*b;
        float smallFoam=smoothstep(.925,.995,abs(v.x*2.-1.))*.23;
        c=mix(c,vec3(.41,.52,.41),smallFoam*(.35+.65*max(0.,b)));
        gl_FragColor=vec4(c*mix(vec3(.17,.25,.42),vec3(1.),daylight),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  const water=surface('Água abaixo das margens',421,2,(u,v)=>{
    const z=R.start+(R.end-R.start)*u,side=v<.5?-1:1;
    // A tiny overhang touches the wet earth rather than leaving a hairline gap.
    return [riverX(z)+side*(riverHalfWidth(z,side)+.025*riverTaper(z)),riverWaterLevel(z)+.007*riverTaper(z),z];
  },waterMaterial);
  // A shallow gravel bar just under the flagstones keeps feet above water
  // at the ford. Feather it into the real slopes without filling the banks.
  const ford=surface('Banco de seixos do vau',19,33,(u,v,i,j)=>{
    const z=R.fordZ+(u-.5)*2*R.fordHalf,d=(v-.5)*2;
    const w=riverProfileOffset(z,Math.sign(d),1.69),x=riverX(z)+d*w;
    const floor=riverBed(x,z,undisturbedElevation(x,z));
    const ramp=riverFordHeight(x,z)-.065;
    const edge=Math.min(1,Math.max(0,(.5-Math.abs(u-.5))*10));
    const y=floor+Math.max(0,ramp-floor)*edge+.009;
    earth.copy(banks[4]).lerp(banks[3],.38*edge).multiplyScalar(.93+.12*Math.sin(i*7.51+j*17.8));
    return [x,y,z,earth];
  },new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
  root.add(bed,water,ford);
  root.userData.update=(time,reducedMotion,daylight=1)=>{waterMaterial.uniforms.daylight.value=daylight;waterMaterial.uniforms.time.value=reducedMotion?0:time;};
  return root;
}
