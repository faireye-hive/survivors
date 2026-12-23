import {METEOR} from '../../../world/Meteor.js';
import {groundPlateUniform} from './underfoot/BlenderGround.js';
import {ROAD_ATLAS,valleyRoadAtlas} from './RoadFinish.js';
import {RIVER} from '../../../world/ValleyRiver.js';
import * as T from 'three';
import {TRAIL_WATERS,TRAIL_PITS} from '../../../world/ValleyTrails.js';
import {surfaceElevation} from '../../../world/Volcano.js';

const TAU=Math.PI*2,SEGMENTS=56;
const point=(f,a,r)=>{
  const c=Math.cos(f.angle),s=Math.sin(f.angle);
  const u=Math.cos(a)*f.rx*r,v=Math.sin(a)*f.rz*r;
  return [f.x+u*c-v*s,f.z+u*s+v*c];
};
const owned=(mesh,ownsMaterial=true)=>{
  mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=ownsMaterial;return mesh;
};
// Apply the same land cutouts to both the general landscape and the
// overlapping hand-authored village terrain.
export function addTrailCutMask(mat,active=true){
  mat.userData.valleyActive=active;
  const openings=[...TRAIL_PITS,...TRAIL_WATERS];
  const f=n=>Number(n).toFixed(5);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.groundPrint=groundPlateUniform();
    shader.uniforms.valleyRoadColor={value:valleyRoadAtlas()};
    shader.uniforms.valleyEnabled={value:0};mat.userData.valleyEnabled=shader.uniforms.valleyEnabled;
    shader.uniforms.valleyContours={value:openings.map(f=>new T.Vector4(f.x,f.z,f.rx,f.rz))};
    shader.uniforms.valleySpin={value:openings.map(f=>new T.Vector2(Math.cos(f.angle),Math.sin(f.angle)))};
    shader.vertexShader='varying vec2 valleyXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvalleyXZ=(modelMatrix*vec4(position,1.)).xz;');
    shader.fragmentShader=`varying vec2 valleyXZ;
      uniform float valleyEnabled;
      uniform sampler2D valleyRoadColor;
      uniform sampler2D groundPrint;
      uniform vec4 valleyContours[${openings.length}];
      uniform vec2 valleySpin[${openings.length}];\n`+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
      if(valleyEnabled>.5 && distance(valleyXZ,vec2(${f(METEOR.x)},${f(METEOR.z)}))<${f(METEOR.outer-.015)}) discard;
      if(valleyEnabled>.5 && valleyXZ.x>24. && valleyXZ.x<40. &&
        valleyXZ.y>${f(RIVER.start)} && valleyXZ.y<${f(RIVER.end)}){
        float offset=valleyXZ.x-(${f(RIVER.axis)}+${f(RIVER.curve)}*sin(valleyXZ.y*${f(RIVER.frequency)}));
        float taper=smoothstep(0.,${f(RIVER.taper)},min(valleyXZ.y - (${f(RIVER.start)}), ${f(RIVER.end)} - valleyXZ.y));
        float cove=offset>0.?${f(RIVER.coveWidth)}*(1.-smoothstep(0.,${f(RIVER.coveRadius)},abs(valleyXZ.y-${f(RIVER.coveAt)}))):0.;
        if(abs(offset)<taper*(${f(RIVER.waterHalf+RIVER.shoulder-.075)}+cove)) discard;
      }
      if(valleyEnabled>.5 && valleyXZ.x>-33. && valleyXZ.x<51. && valleyXZ.y>4. && valleyXZ.y<51.)for(int i=0;i<${openings.length};i++){
        vec2 p=valleyXZ-valleyContours[i].xy;
        vec2 a=valleySpin[i];
        vec2 q=vec2(dot(p,a),dot(p,vec2(-a.y,a.x)))/valleyContours[i].zw;
        if(dot(q,q)<.999) discard;
      }`).replace('#include <color_fragment>',`#include <color_fragment>
      if(valleyEnabled>.5){
        vec2 roadUV=(valleyXZ-vec2(${f(ROAD_ATLAS.x)},${f(ROAD_ATLAS.z)}))/vec2(${f(ROAD_ATLAS.width)},${f(ROAD_ATLAS.depth)});
        vec4 pathColor=texture2D(valleyRoadColor,roadUV);
        float coverage=(all(greaterThan(roadUV,vec2(0.))) && all(lessThan(roadUV,vec2(1.))))?pathColor.a:0.;
        // One seamless world-space plate. Art is stamped in two-metre tiles:
        // R = strokes in the sward, G = compacted earth/chipped stones,
        // B = scattered dry straw. Mipmaps quiet this detail in the distance.
        vec3 printInk=texture2D(groundPrint,valleyXZ*.50).rgb;
        coverage=smoothstep(.02,.98,coverage+(printInk.r-.502)*coverage*(1.-coverage)*.82);
        vec3 meadow=diffuseColor.rgb*vec3(.88,.96,.95)*(1.+(printInk.r-.502)*.77);
        meadow+=printInk.b*vec3(.033,.019,.004);
        vec3 road=pathColor.rgb*(1.+(printInk.g-.502)*1.05);
        diffuseColor.rgb=mix(meadow,road,coverage*.97);
      }`);
    shader.uniforms.valleyEnabled.value=mat.userData.valleyActive?1:0;
  };
  return mat;
}
export function createTrailCuts(){
  const root=new T.Group();root.name='Lagoas e fendas do Vale';
  const phase={value:0};
  const earth=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  const water=new T.ShaderMaterial({
    side:T.DoubleSide,fog:true,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{phase,daylight:{value:1}}]),
    vertexShader:`varying vec2 q;
      #include <fog_pars_vertex>
      void main(){
        q=uv*2.-1.;vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`uniform float phase,daylight;varying vec2 q;
      #include <fog_pars_fragment>
      void main(){
        float r=length(q);
        float s=sin(q.x*10.5+sin(q.y*17.)*.58+q.y*15.-phase*.72);
        float wave=.5+.5*sin(q.y*18.-q.x*24.+phase*.77+s*.9);
        vec3 deep=vec3(.038,.15,.132),shoal=vec3(.16,.39,.31);
        vec3 color=mix(deep,shoal,smoothstep(.55,1.02,r));
        color+=vec3(.15,.19,.19)*pow(wave,12.)*(.3+.7*smoothstep(.24,1.,r));
        color=mix(color,vec3(.35,.49,.34),smoothstep(.97,1.01,r)*.65);
        gl_FragColor=vec4(color*mix(vec3(.17,.25,.42),vec3(1.),daylight),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  let earthOwned=false,waterOwned=false;
  for(const f of [...TRAIL_WATERS,...TRAIL_PITS]){
    const pool=f.kind==='pool',depth=f.depth??.64;
    const pos=[],colors=[],idx=[];
    const palette=(pool?['#68754d','#6d7450','#988262','#61564b','#253f31']:
      ['#a5835e','#785b49','#ad8160','#514139','#251d20']).map(c=>new T.Color(c));
    // The external ring straddles the same ellipse discarded by the
    // ground shader. Below it are real sloped, shaded strata and a floor.
    const rings=pool?[[1.16,0],[1.01,.03],[.96,-.10],[.87,-.38],[0,-depth]]:
      [[1.16,0],[1.004,.09],[.975,-.37],[.84,-depth*.55],[.66,-depth],[0,-depth-.04]];
    for(let j=0;j<rings.length;j++){
      const [ratio,base]=rings[j];
      for(let i=0;i<=SEGMENTS;i++){
        const a=TAU*i/SEGMENTS;
        const wriggle=j>=2&&ratio>0?.037*Math.sin(7*a+1.2)+.02*Math.sin(13*a+j):0;
        const [x,z]=point(f,a,ratio+wriggle);
        const ground=surfaceElevation(x,z);
        pos.push(x,(j<=1?ground:0)+base+(j>1&&ratio>0?.11*Math.sin(a*11+j):0),z);
        const color=palette[Math.min(j,palette.length-1)].clone().multiplyScalar(.88+.12*Math.sin(7*a+.8*j)**2);
        colors.push(color.r,color.g,color.b);
        if(j>0&&i<SEGMENTS){
          const v=j*(SEGMENTS+1)+i,u=v-SEGMENTS-1;idx.push(u,v,u+1,u+1,v,v+1);
        }
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
    const basin=owned(new T.Mesh(g,earth),!earthOwned);earthOwned=true;basin.receiveShadow=true;root.add(basin);
    if(pool){
      const geo=new T.CircleGeometry(1,SEGMENTS);
      const v=geo.attributes.position;
      for(let i=0;i<v.count;i++){
        const angle=Math.atan2(v.getY(i),v.getX(i)),rad=Math.hypot(v.getX(i),v.getY(i))*.966;
        const [x,z]=point(f,angle,rad);
        v.setXYZ(i,x,-.065,z);
      }
      geo.computeBoundingSphere();const mesh=owned(new T.Mesh(geo,water),!waterOwned);waterOwned=true;root.add(mesh);
    }
  }
  root.userData.update=(time,reduced,daylight=1)=>{water.uniforms.daylight.value=daylight;water.uniforms.phase.value=reduced?0:time;};
  return root;
}
