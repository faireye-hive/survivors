import * as T from 'three';
import {humanoid,animateActor,part,group} from './Models.js';

const names={guardian:'Guerreiro',mage:'Arcanista',ranger:'Andarilho'};

// The class picker previews the same independently articulated model used
// in a run, close enough to read its silhouette, equipment and idle pose.
export class HeroPreview{
  constructor(canvas){
    this.canvas=canvas;this.gpu=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    this.gpu.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    this.gpu.outputColorSpace=T.SRGBColorSpace;this.gpu.toneMapping=T.ACESFilmicToneMapping;this.gpu.toneMappingExposure=1.3;
    this.motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.scene=new T.Scene();this.scene.add(new T.HemisphereLight('#e6f1e4','#23453d',3));
    const light=new T.DirectionalLight('#ffe1a1',4);light.position.set(-3,5,4);this.scene.add(light);
    const rim=new T.DirectionalLight('#8bdded',2);rim.position.set(3,3,-3);this.scene.add(rim);
    this.camera=new T.PerspectiveCamera(35,1,.1,20);
    const platform=group(this.scene);part(platform,'cylinder','#24453f',[0,-.07,0],[.85,.12,.85]);
    const ring=part(platform,'ring','#adcbab',[0,0,0],[.78,.78,.78],true);ring.rotation.x=-Math.PI/2;
    this.setForm('guardian');
    this.animate=now=>{
      this.raf=requestAnimationFrame(this.animate);if(this.suspended||this.canvas.closest('[hidden]')||document.hidden)return;
      const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      if(w!==this.width||h!==this.height)this.frameCamera(w,h);
      this.startedAt??=now;
      const seconds=(now-this.startedAt)/1000,reducedMotion=this.motionPreference?.matches||false;
      const facing=1.02+(reducedMotion?0:Math.sin(seconds*.83)*.28);
      animateActor(this.actor,{vx:0,vy:0,facing},seconds,{reducedMotion});
      this.gpu.render(this.scene,this.camera);
      if(this.canvas.dataset.heroForm!==this.form)this.canvas.dataset.heroForm=this.form;
    };this.raf=requestAnimationFrame(this.animate);
  }
  frameCamera(w,h){
    this.width=w;this.height=h;this.gpu.setSize(w,h,false);this.camera.aspect=w/h;
    const {height,width,depth,center}=this.modelSize;
    const scale=2*Math.tan(T.MathUtils.degToRad(this.camera.fov/2));
    const distance=Math.max(height/(.74*scale),Math.hypot(width,depth)/(.84*scale*this.camera.aspect));
    // Frame the display stand as well as the feet; it sits below the
    // model bounds and tilts toward the camera in perspective.
    const aimY=center-.14;
    this.camera.position.set(distance*.38,aimY+distance*.125,distance*.92);
    this.camera.lookAt(0,aimY,0);this.camera.updateProjectionMatrix();
  }
  releaseActor(){if(this.actor){this.scene.remove(this.actor);this.actor.traverse(o=>{if(o.userData.ownGeometry)o.geometry.dispose();if(o.userData.ownMaterial)o.material.dispose();});}}
  setForm(form){
    if(this.form===form)return;
    this.releaseActor();this.actor=humanoid(form);this.scene.add(this.actor);this.form=form;this.startedAt=null;
    const bounds=new T.Box3().setFromObject(this.actor),size=bounds.getSize(new T.Vector3());
    this.modelSize={height:size.y,width:size.x,depth:size.z,center:(bounds.min.y+bounds.max.y)/2};
    animateActor(this.actor,{vx:0,vy:0,facing:1.02},0,{reducedMotion:this.motionPreference?.matches||false});
    this.canvas.dataset.heroModel=this.actor.userData.asset||'procedural';
    this.canvas.setAttribute('aria-label','Herói 3D · '+(names[form]||form));
    if(this.width&&this.height)this.frameCamera(this.width,this.height);
  }
  capture(){
    this.frameCamera(this.width||360,this.height||190);
    this.gpu.render(this.scene,this.camera);
    return this.canvas.toDataURL('image/png');
  }
  destroy(){cancelAnimationFrame(this.raf);this.releaseActor();this.gpu.dispose();}
}
