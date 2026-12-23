// The hand-held compass belongs to the camera, not the world. One lit draw
// for the hand/casing, one for its needle. The field of view and the centre
// reticle stay unchanged, even when the player is pressed against a wall.
import * as T from 'three';
import {group,part,compileModel} from '../Models.js';
import {EXPEDITION_COLORS} from './ExpeditionAtelier.js';

export function buildTrailCompass(type){
  const p=EXPEDITION_COLORS[type]??EXPEDITION_COLORS.guardian;
  const hand=group(),needle=group();
  function tube(c,position,radius,length){
    const m=part(hand,'cylinder',c,position,[radius,length,radius]);m.rotation.x=Math.PI/2;return m;
  }
  const cuff=part(hand,'round',p.clothLight,[-.18,-.183,-.08],[.106,.348,.09]);cuff.rotation.z=-.63;
  const wrist=part(hand,'round',p.boot,[-.092,-.091,-.023],[.091,.134,.063]);wrist.rotation.z=-.72;
  const glove=part(hand,'round',p.rim,[.007,-.046,-.01],[.135,.126,.056]);glove.rotation.z=-.24;
  // Hinge bail, stepped brass case and ivory-green enamel chapter ring.
  const bail=part(hand,'ring',p.trim,[0,.151,.023],[.038,.042,1]);bail.scale.z=.032;
  tube(p.boot,[0,0,.02],.153,.048);tube(p.trim,[0,0,.051],.148,.031);
  tube('#30443f',[0,0,.069],.133,.016);tube('#d8c9a0',[0,0,.08],.12,.009);
  for(let k=0;k<16;k++){const a=k*Math.PI/8,major=k%4===0;
    const m=part(hand,'box',major?p.boot:p.rim,[Math.sin(a)*.098,Math.cos(a)*.098,.088],[major?.009:.004,major?.029:.013,.004]);m.rotation.z=-a;}
  const bump=part(hand,'round',p.rim,[-.12,-.048,.064],[.038,.066,.032]);bump.rotation.z=.43;
  for(let i=0;i<3;i++){const m=part(hand,'round',p.boot,[.116-i*.037,-.073-i*.018,.044+i*.002],[.023,.052,.024]);m.rotation.z=-.7;}
  for(const s of [-1,1]){const arrow=part(needle,'cone',s>0?'#a74030':'#365858',[0,s*.043,.101],[.022,.1,.011]);if(s<0)arrow.rotation.z=Math.PI;}
  part(needle,'round',p.trim,[0,0,.116],[.014,.014,.008]);
  compileModel(hand);compileModel(needle);hand.add(needle);
  hand.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false;o.frustumCulled=false;}});
  return {hand,needle};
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
    this.hand.rotation.set(-.49,.09,-.13);
    // Camera yaw grows clockwise measured from north (-world Z); a
    // positive rotation on the face moves the north tip left as expected.
    this.needle.rotation.z=yaw+.13;
  }
  render(renderer,aspect,gaze,time,moving,reduced){
    this.pose(aspect,gaze?.yaw??0,time,moving,reduced);
    const auto=renderer.autoClear;
    try{renderer.autoClear=false;renderer.clearDepth();renderer.render(this.scene,this.camera);}
    finally{renderer.autoClear=auto;}
  }
  dispose(){this.hand.traverse(o=>{if(o.userData.ownGeometry)o.geometry.dispose();});}
}
