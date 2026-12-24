// NPC appearances are optional art, not simulation state. One shared download
// serves the new city and the old valley; a failed file leaves their original
// residents fully functional.
import stature from '../../../art/santuario-kit/npcs/escala.json' with {type:'json'};
import {Vector3} from 'three';
import {validateNpcRig} from './NpcPose.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

export const NPC_IDS=Object.freeze(['ana','bento','cira','davi','elsa','felix','gia','hugo','ines','joao','lia','mara','nara','elara']);
const validId=new Set(NPC_IDS),hex=/^#[0-9a-f]{6}$/i;
export const npcAppearanceId=id=>id==='elara-guild'?'elara':validId.has(id)?id:null;
// Legacy art/fallback stature is known before GLB loading. Reference rigs
// are authored directly in metres, so their loaded meshes use unit scale.
export const npcScale=id=>stature.scaleById[npcAppearanceId(id)]??null;
export const npcCrownHeight=id=>{const scale=npcScale(id);return scale===null?null:scale*stature.baseCrownMeters;};
const parts=['upper','full','leg'],limbNames=['sleeve','forearm','hand_l','hand_r'];
let art=null,pending=null;

// Preserve the source node's decode transform. Applying that matrix directly
// to compact normalized GLB attributes would round/clamp the coordinates.
// The same geometries/materials can safely serve several simultaneous scenes.
export function readNpcArt(gltf,palette={}){
  const nodes=new Map();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o=>{
    if(o.isMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&o.geometry.getAttribute('position')&&o.geometry.getAttribute('color')){
      nodes.set(o.name,{geometry:o.geometry,material:o.material,decode:o.matrixWorld.clone()});
    }
  });
  const map=new Map();
  for(const id of NPC_IDS){
    const p=palette[id];
    if(!p||!hex.test(p.skin)||!hex.test(p.cloth))continue;
    const near=Object.fromEntries(parts.map(part=>[part,nodes.get('npc_'+id+'_'+part)]));
    if(!parts.every(part=>near[part]))continue;
    const far=Object.fromEntries(parts.map(part=>[part,nodes.get('npc_'+id+'_'+part+'_far')]));
    const rig=p.rig?validateNpcRig(p.rig):null;
    if(p.rig&&!rig)continue; // Invalid anatomy must not split the joints.
    const limbs=rig?Object.fromEntries(limbNames.map(part=>[part,nodes.get('npc_'+id+'_'+part)])):null;
    // Decode authored sole extremes once as they will be rendered.
    let sole=null;
    {
      const a=near.leg.geometry.getAttribute('position'),v=new Vector3();
      let y=Infinity,zMin=Infinity,zMax=-Infinity;
      for(let i=0;i<a.count;i++)y=Math.min(y,v.fromBufferAttribute(a,i).applyMatrix4(near.leg.decode).y);
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i).applyMatrix4(near.leg.decode);
        if(v.y<y+.018){zMin=Math.min(zMin,v.z);zMax=Math.max(zMax,v.z);}
      }
      if(![y,zMin,zMax].every(Number.isFinite))continue;
      if(rig&&Math.abs(y+rig.hipY)>.06)continue;
      sole={y,zMin,zMax};
    }
    map.set(id,{near,far:parts.every(part=>far[part])?far:null,skin:p.skin,cloth:p.cloth,rig,sole,
      limbs:limbs&&limbNames.every(part=>limbs[part])?limbs:null});
  }
  if(!map.size)throw new Error('Modelos de moradores ausentes');
  return map;
}

export const loadedNpcArt=()=>art;
export function loadNpcArt(){
  if(art)return Promise.resolve(art);
  if(!pending){
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const base=(import.meta.env?.BASE_URL??'/')+'models/santuario/';
    pending=Promise.all([loader.loadAsync(base+'npcs.glb'),fetch(base+'npcs.json').then(r=>{
      if(!r.ok)throw new Error('Paleta de moradores ausente');return r.json();
    })]).then(([gltf,palette])=>(art=readNpcArt(gltf,palette)))
      // No unhandled network error, repeated per-frame load or broken city.
      .catch(()=>null);
  }
  return pending;
}
