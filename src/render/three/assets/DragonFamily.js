// Sculpted in Blender. One indexed/skinned draw per dragon; copies share both
// geometry and material, not their skeleton. +Y up, +Z nose, unit body length.
import { family, pigments } from './dragon/mesh.js';

const resources = new WeakMap();
const octets = text => Uint8Array.from(atob(text), c=>c.charCodeAt(0));

function words(text, signed) {
  const bytes=octets(text), view=new DataView(bytes.buffer);
  const result=signed?new Int16Array(bytes.length/2):new Uint16Array(bytes.length/2);
  for(let i=0;i<result.length;i++) result[i]=signed?view.getInt16(i*2,true):view.getUint16(i*2,true);
  return result;
}
function getResources(T, key) {
  let cache=resources.get(T);
  if(!cache){
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.05,side:T.DoubleSide});
    material.name='Couro, lâminas de basalto e cobre'; material.forceSinglePass=true;
    cache={material,palette:pigments.map(s=>new T.Color('#'+s)),geometry:new Map()};resources.set(T,cache);
  }
  if(!cache.geometry.has(key)){
    const raw=family[key],g=new T.BufferGeometry();
    const labels=octets(raw.c),links=octets(raw.joints),blend=octets(raw.weights);
    const rgb=new Float32Array(labels.length*3),idx=new Uint8Array(labels.length*4),weight=new Uint8Array(labels.length*4);
    for(let i=0;i<labels.length;i++){
      cache.palette[labels[i]].toArray(rgb,3*i);idx[4*i]=links[2*i];idx[4*i+1]=links[2*i+1];
      weight[4*i]=blend[i];weight[4*i+1]=255-blend[i];
    }
    g.setAttribute('position',new T.BufferAttribute(Float32Array.from(words(raw.p,true),v=>v/24576),3));
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.setAttribute('skinIndex',new T.BufferAttribute(idx,4));g.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true));
    g.setIndex(new T.BufferAttribute(words(raw.index,false),1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    g.name='Basalto / '+key;cache.geometry.set(key,g);
  }
  return [cache.geometry.get(key),cache.material];
}

export function createDragonFamilyMember(T,{juvenile=false}={}){
  const kind=juvenile?'juvenile':'adult', [geometry,material]=getResources(T,kind);
  const root=new T.Group(),mesh=new T.SkinnedMesh(geometry,material);
  root.name=juvenile?'Filhote de Basalto':'Matriarca de Basalto';mesh.name=kind;
  mesh.castShadow=true;root.add(mesh);
  const rows=family[kind].bones,bones=[],byName=Object.create(null);
  rows.forEach(([name,parent,x,y,z],i)=>{
    const bone=new T.Bone(),pr=rows[parent];bone.name=name;
    bone.position.set(x-(pr?.[2]??0),y-(pr?.[3]??0),z-(pr?.[4]??0));
    (parent<0?mesh:bones[parent]).add(bone);bones[i]=byName[name]=bone;
  });
  mesh.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);mesh.bind(skeleton);
  // Rest-sphere + animation envelope: do not recompute every skinned vertex per tick.
  mesh.boundingSphere=geometry.boundingSphere.clone();mesh.boundingSphere.radius*=1.40;
  root.userData.dragonFamily={kind,bones:byName,mesh,serial:0};return root;
}

/** Time is in seconds. Pure poses, no accumulating translation or random per-frame work. */
export function animateDragonFamilyMember(root,{time=0,mode='idle',reducedMotion=false}={}){
  const state=root?.userData?.dragonFamily;if(!state)return;
  const b=state.bones, young=state.kind==='juvenile', t=(Number.isFinite(time)?time:0)*(young?1.3:1);
  const idle=Math.sin(t*1.45), slow=Math.sin(t*.74), flight=mode==='flight', warn=mode==='warn', asleep=mode==='sleep',walk=mode==='walk';
  const amp=reducedMotion?.15:1,step=Math.sin(t*4.5)*amp,beat=Math.sin(t*3.55)*amp;
  b.neck.rotation.x=asleep?.43:warn?-.11:flight?.24:.035*idle*amp;
  b.skull.rotation.x=asleep?.22:warn?.12:flight?-.16:-.018*idle*amp;
  b.skull.rotation.y=asleep?.29:(warn?.025:.065)*slow*amp;
  b.jaw.rotation.x=warn?.29+.05*idle*amp:asleep?.03:(.025+.018*idle)*amp;
  b.tail.rotation.y=(asleep?.34:.10)+.09*slow*amp;b.tailTip.rotation.y=(asleep?.37:.09)+.18*Math.sin(t*.74-.72)*amp;
  b.tailTip.rotation.x=flight?.12:.045*Math.sin(t*.82-.85)*amp;
  for(const side of ['E','D']){
    const s=side==='E'?-1:1, wing=b['wing'+side],fan=b['fan'+side];
    wing.rotation.z=s*(asleep?-.34:flight?-.18+.41*beat:warn?.11:.018*idle*amp);
    wing.rotation.y=s*(asleep?.40:flight?-.10:warn?-.04:.012*slow*amp);
    fan.rotation.z=s*(asleep?-.25:flight?-.08+.17*Math.sin(t*3.55-.7)*amp:.018*slow*amp);
    fan.rotation.y=s*(asleep?.39:flight?-.11:0);
    for(const limb of ['fore','hind']){
      const swing=(limb==='fore'?s:-s)*step;
      b[limb+side].rotation.x=flight?(limb==='fore'?-.52:.48):walk?.21*swing:asleep?.12:0;
      b[limb+side+'Shin'].rotation.x=flight?(limb==='fore'?.88:-.65):walk?-.24*Math.max(0,swing):asleep?-.21:0;
    }
  }
}

/** Call when a dragon actor is removed; shared geometry/material survive for other actors. */
export function disposeDragonFamilyMember(root){
  const state=root?.userData?.dragonFamily;if(!state)return;
  state.mesh.skeleton.dispose();root.remove(state.mesh);delete root.userData.dragonFamily;
}
/** Optional at game/studio teardown only, after disposing all actors. */
export function disposeDragonFamilyResources(T){
  const cache=resources.get(T);if(!cache)return;
  for(const geometry of cache.geometry.values())geometry.dispose();
  cache.material.dispose();resources.delete(T);
}

