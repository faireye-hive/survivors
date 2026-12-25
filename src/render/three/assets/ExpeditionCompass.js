import {buildExpeditionWeapon,poseExpeditionWeapon,releaseExpeditionWeapon} from './ExpeditionWeapon.js';
// Real meshes baked from the editable Blender source. One draw for the fixed
// grip/case and one for the rotating rose and needle; no runtime model fetch.
import * as T from 'three';
import art from './compass/trail-compass.mesh.js';

const sleeves={guardian:'#545638',ranger:'#606548',mage:'#65556d'};
const materials=new Map();
function surface(){
  if(materials.has('field'))return materials.get('field');
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.2});
  // Keep actual metal distinct from the linen, paper and skin without adding
  // material groups / draw calls. Pigments arrive in linear sRGB.
  m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute vec2 finish; varying vec2 vFinish; varying vec3 vPatina;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish; vPatina=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFinish; varying vec3 vPatina;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vFinish.x;')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vFinish.y;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Very subtle grain on non-metal, fading out before it aliases.
        vec3 texel=vPatina*850.0;
        float fade=1.0-smoothstep(0.35,1.4,length(fwidth(texel)));
        float weave=sin(texel.x+texel.z)*sin(texel.y*1.2-texel.z*0.3);
        diffuseColor.rgb*=1.0+0.028*fade*weave*(1.0-vFinish.y);
      `);
  };
  m.customProgramCacheKey=()=>'atlas-compass-finish-v1';
  materials.set('field',m);return m;
}
const unpack=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
let raw=null;
function geometry(part,palette){
  const d=new DataView(part[0].buffer),indices=new DataView(part[1].buffer),n=d.byteLength/10;
  const position=new Float32Array(3*n),normal=new Float32Array(3*n);
  const color=new Float32Array(3*n),finish=new Float32Array(2*n);
  for(let i=0;i<n;i++){
    const o=i*10,p=palette[d.getUint8(o+9)];
    for(let k=0;k<3;k++){
      position[i*3+k]=d.getInt16(o+2*k,true)/20000;
      normal[i*3+k]=d.getInt8(o+6+k)/127;
    }
    p.rgb.toArray(color,i*3);finish[i*2]=p.rough;finish[i*2+1]=p.metal;
  }
  const ix=new Uint16Array(indices.byteLength/2);
  for(let i=0;i<ix.length;i++)ix[i]=indices.getUint16(i*2,true);
  const g=new T.BufferGeometry();
  for(const [k,a,stride] of [['position',position,3],['normal',normal,3],['color',color,3],['finish',finish,2]])
    g.setAttribute(k,new T.BufferAttribute(a,stride));
  g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();return g;
}
export function buildTrailCompass(type){
  raw??=art.parts.map(p=>[unpack(p.vertices),unpack(p.indices)]);
  const palette=art.palette.map(([name,hex,rough,metal],i)=>({rgb:new T.Color(i===0?(sleeves[type]??sleeves.guardian):hex),rough,metal}));
  const hand=new T.Group(),needle=new T.Group();hand.name='Atlas · mão esquerda';needle.name='Atlas · norte magnético';
  [hand,needle].forEach((p,i)=>{
    const m=new T.Mesh(geometry(raw[i],palette),surface());m.userData.ownGeometry=true;
    m.name=i?'Mostrador e agulha':'Manga, dedos, luva e caixa';m.frustumCulled=false;p.add(m);
  });
  hand.add(needle);return {hand,needle};
}

export class ExpeditionCompass{
  constructor(type){
    this.type=type;this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.01,5);this.camera.position.z=2;
    const {hand,needle}=buildTrailCompass(type);
    this.hand=hand;this.needle=needle;this.scene.add(hand);
    this.scene.add(new T.HemisphereLight('#fff4d9','#798580',1.85));
    const key=new T.DirectionalLight('#ffdeaa',2.65);key.position.set(-2,3,4);this.scene.add(key);
  }
  pose(aspect,yaw,time,moving,reduced){
    const a=Math.max(.25,aspect);
    if(this.camera.right!==a){this.camera.left=-a;this.camera.right=a;this.camera.updateProjectionMatrix();}
    // A narrow phone uses a smaller prop and stays above bottom navigation.
    const s=Math.min(1,a*1.25),bob=reduced||!moving?0:Math.sin(time*7)*.012;
    this.hand.scale.setScalar(s*1.16);
    this.hand.position.set(-a*(a<.8?.63:.56),(a<.8?-.47:-.64)+bob,0);
    this.hand.rotation.set(-.24,.065,-.075);
    // Camera yaw grows clockwise measured from north (-world Z); a
    // positive rotation on the face moves the north tip left as expected.
    this.needle.rotation.z=(Number.isFinite(yaw)?yaw:0)+.075;
  }
  render(renderer,aspect,gaze,time,moving,reduced,combat){
    const id=combat?.weapon?.id??null;
    if(id!==this.weaponId){
      releaseExpeditionWeapon(this.weapon);this.weapon=null;this.weaponId=id;
      if(id){this.weapon=buildExpeditionWeapon(id,this.type);this.scene.add(this.weapon.root);}
    }
    if(this.weapon)poseExpeditionWeapon(this.weapon,id,aspect,time,moving,reduced,combat.actor,combat.player);
    this.pose(aspect,gaze?.yaw??0,time,moving,reduced);
    const auto=renderer.autoClear;
    try{renderer.autoClear=false;renderer.clearDepth();renderer.render(this.scene,this.camera);}
    finally{renderer.autoClear=auto;}
  }
  dispose(){releaseExpeditionWeapon(this.weapon);this.hand.traverse(o=>{if(o.userData.ownGeometry)o.geometry.dispose();});}
}
