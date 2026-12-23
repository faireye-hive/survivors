import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createDragonFamilyMember,animateDragonFamilyMember,disposeDragonFamilyMember,disposeDragonFamilyResources} from '../DragonFamily.js';

const msg=document.getElementById('msg');
try {
  const canvas=document.querySelector('canvas'),renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x414641);scene.fog=new THREE.FogExp2(0x414641,.019);
  const camera=new THREE.PerspectiveCamera(34,1,.05,120);camera.position.set(10.1,6.1,14.4);
  const ctrl=new OrbitControls(camera,canvas);ctrl.target.set(0,2.15,-.8);ctrl.maxPolarAngle=Math.PI*.51;ctrl.minDistance=4;ctrl.maxDistance=33;ctrl.update();
  scene.add(new THREE.HemisphereLight(0xffe8bc,0x7b9f93,2.0));
  function sun(spot,col,intensity,shadows=false){
    const l=new THREE.DirectionalLight(col,intensity);l.position.set(...spot);l.castShadow=shadows;scene.add(l);
    if(shadows){l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.3,far:40});l.shadow.normalBias=.025;l.shadow.bias=-.0002;}
  }
  sun([-5,9,7],0xffdfac,2.5,true);sun([4,7,-5],0xfac09a,2.2);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x747165,roughness:1}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const adult=createDragonFamilyMember(THREE),young=createDragonFamilyMember(THREE,{juvenile:true});
  adult.scale.setScalar(10.5);young.scale.setScalar(3.4);young.position.set(3.3,.007,2.3);young.rotation.y=-.24;scene.add(adult,young);
  const pose=document.querySelector('#pose'),pref=window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,lastSize='',playing=true;
  function frame(ms){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1;
    if(w+'x'+h!==lastSize){
      lastSize=w+'x'+h;renderer.setSize(w,h,false);camera.aspect=w/h;
      camera.fov=w<h?52:34;camera.updateProjectionMatrix();
    }
    const mode=pose.value,t=ms/1000;
    animateDragonFamilyMember(adult,{time:t,mode,reducedMotion:pref.matches});animateDragonFamilyMember(young,{time:t+.72,mode,reducedMotion:pref.matches});
    adult.position.y=mode==='flight'?.75:0;young.position.y=mode==='flight'?.28:.007;ctrl.update();renderer.render(scene,camera);
    if(playing)raf=requestAnimationFrame(frame);
  }
  msg.hidden=true;raf=requestAnimationFrame(frame);
  function suspend(){playing=false;cancelAnimationFrame(raf);}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else if(!playing){playing=true;raf=requestAnimationFrame(frame);}});
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    suspend();ctrl.dispose();disposeDragonFamilyMember(adult);disposeDragonFamilyMember(young);disposeDragonFamilyResources(THREE);
    floor.geometry.dispose();floor.material.dispose();renderer.dispose();
  },{once:true});
} catch(error) {
  msg.textContent='Não foi possível abrir o visor 3D. Verifique se a aceleração gráfica está disponível.';
  console.error(error);
}

