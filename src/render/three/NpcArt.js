// NPC appearances are optional art, not simulation state. One shared download
// serves the new city and the old valley; a failed file leaves their original
// residents fully functional.
import stature from '../../../art/santuario-kit/npcs/escala.json' with {type:'json'};
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

export const NPC_IDS=Object.freeze(['ana','bento','cira','davi','elsa','felix','gia','hugo','ines','joao','lia','mara','nara','elara']);
const validId=new Set(NPC_IDS),hex=/^#[0-9a-f]{6}$/i;
export const npcAppearanceId=id=>id==='elara-guild'?'elara':validId.has(id)?id:null;
// Same factor applies to the authored body, hands, tools and legs around the
// feet. It is available before the GLB finishes loading, including fallback.
export const npcScale=id=>stature.scaleById[npcAppearanceId(id)]??null;
export const npcCrownHeight=id=>{const scale=npcScale(id);return scale===null?null:scale*stature.baseCrownMeters;};
const parts=['upper','full','leg'];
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
    map.set(id,{near,far:parts.every(part=>far[part])?far:null,skin:p.skin,cloth:p.cloth});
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
