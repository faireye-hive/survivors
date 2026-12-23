import {Group} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SPECIES,fieldPose,nearHabitat} from '../../../../world/FieldFauna.js';
// Static URLs serve both Vite subpath builds and the repository's raw-ESM entrypoint.
const urls={
  fox:new URL('../../../../../assets/bestiario/fox.glb',import.meta.url).href,
  ibex:new URL('../../../../../assets/bestiario/ibex.glb',import.meta.url).href
};
function release(model){const materials=new Set();model.traverse(n=>{if(n.isMesh){n.geometry.dispose();materials.add(n.material);}});for(const m of materials)m.dispose();}
export class FieldResidents{
  constructor(scene,load=url=>new GLTFLoader().loadAsync(url)){
    this.scene=scene;this.load=load;this.alive=true;this.entries=new Map();
  }
  async mount(id,e){
    try{
      const {scene:model}=await this.load(urls[id]);if(!this.alive){release(model);return;}
      const pivot=e.pivot=new Group();pivot.name='Habitante · '+SPECIES[id].name;pivot.add(model);this.scene.add(pivot);pivot.visible=false;
      model.traverse(n=>{if(n.userData.joint)e.joints[n.userData.joint]=n;if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
    }catch{e.retry=performance.now()+60000;}finally{e.loading=false;}
  }
  visible(id){return this.entries.get(id)?.pivot?.visible===true;}
  update(game,ground,reduced=false){
    for(const id of Object.keys(SPECIES)){
      let e=this.entries.get(id);
      const near=game.villageActive&&!game.interior&&nearHabitat(id,game.player,27);
      if(!near){if(e?.pivot)e.pivot.visible=false;continue;}
      if(!e){e={joints:{},loading:false,retry:0};this.entries.set(id,e);}
      if(!e.pivot){if(!e.loading&&performance.now()>=e.retry){e.loading=true;this.mount(id,e);}continue;}
      const t=game.worldTime||0,q=fieldPose(id,t),s=Math.sin(t*(id==='fox'?7.4:5.4)),strength=reduced?0:q.speed;
      const root=e.pivot,j=e.joints;root.visible=true;root.position.set(q.x,ground(q.x,q.z),q.z);root.rotation.y=q.yaw;
      for(const [k,phase] of [['FL',1],['FR',-1],['HL',-1],['HR',1]]){
        if(!j[k])continue;j[k].rotation.x=s*phase*.28*strength;
        if(j[k+'K'])j[k+'K'].rotation.x=-Math.max(0,s*phase)*.34*strength;
      }
      if(j.Skull){j.Skull.rotation.x=q.headDown?(id==='fox'?.58:.83)+(reduced?0:.075*Math.sin(2.3*t)):strength*.055*s;
        j.Skull.rotation.y=!q.headDown&&!reduced?.15*Math.sin(t*.9):0;}
      if(j.Tail)j.Tail.rotation.y=reduced?0:Math.sin(t*2.3)*(id==='fox'?.17:.055);
    }
  }
  dispose(){this.alive=false;for(const {pivot} of this.entries.values()){if(pivot){pivot.removeFromParent();release(pivot);}}this.entries.clear();}
}
