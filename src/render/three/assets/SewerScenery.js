import {WHISPER_LINK} from '../../../world/WhisperDungeon.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SEWER_CELL,SEWER_DOOR,SEWER_EXITS,SEWER_CAVE_LINK,SEWER_TILES,sewerCell} from '../../../world/Sewer.js';
import {surfaceElevation} from '../../../world/Volcano.js';

const unit=50,cell=SEWER_CELL/unit,half=cell/2;
const shale=[0x45544d,0x4c5954,0x596760,0x64716a,0x4e615b,0x687569];
const wall=[0x677469,0x556457,0x74796a,0x526158,0x616d60,0x717e6f];
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
function batch(){
  const box=new T.BoxGeometry(1,1,1),disc=new T.CylinderGeometry(.5,.5,1,12);
  const template=box.toNonIndexed(),round=disc.toNonIndexed();
  box.dispose();disc.dispose();
  const source=[],tmp=new T.Object3D(),color=new T.Color();
  function shape(col,x,y,z,w,h,d,rot=0,tilt=0,ring=false){
    const g=(ring?round:template).clone();
    tmp.position.set(x,y,z);tmp.rotation.set(0,rot,tilt,'YXZ');tmp.scale.set(w,h,d);
    tmp.updateMatrix();g.applyMatrix4(tmp.matrix);
    color.set(col);
    const rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));source.push(g);
  }
  function finish(name,options={}){
    const geo=mergeGeometries(source);source.forEach(g=>g.dispose());
    template.dispose();round.dispose();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,...options});
    const mesh=new T.Mesh(geo,mat);mesh.name=name;
    mesh.userData.ownMaterial=mesh.userData.ownGeometry=true;
    return mesh;
  }
  return {shape,finish};
}
const tone=(colors,n)=>colors[Math.abs(n)%colors.length];
function hatch(b,x,z,y,c){
  b.shape(0x777e74,x,y+.034,z,1.36,.15,1.36,0,0,true);
  b.shape(0x2e3936,x,y+.12,z,1.10,.058,1.10,0,0,true);
  for(let k=-2;k<=2;k++){
    const offset=k*.165,long=2*Math.sqrt(.51**2-offset**2);
    b.shape(0x8e957f,x+offset,y+.158,z,.052,.038,long);
  }
  b.shape(0x9f8c68,x,y+.162,z,1.01,.035,.078);
  if(c){
    b.shape(0x5d6558,x-.76,y+.31,z+.33,.18,.64,.18);
    b.shape(c,x-.76,y+.65,z+.33,.124,.13,.124);
    b.shape(0x394541,x-.76,y+.741,z+.33,.21,.049,.21);
  }
}

export function createSurfaceHatches(){
  const b=batch();
  for(const exit of SEWER_EXITS){
    const p=exit.surface??SEWER_DOOR,x=p.x/unit,z=p.y/unit;
    hatch(b,x,z,surfaceElevation(x,z),exit.tint);
  }
  const m=b.finish('Tampas do Esgoto');m.receiveShadow=true;return m;
}

export function createSewerScene(){
  const scene=new T.Scene();scene.name='Esgoto do Santuário';
  scene.background=new T.Color('#0a1718');
  scene.fog=new T.Fog('#0c1a1c',15,31);
  const room=new T.Group();scene.add(room);
  const stone=batch(),upper=batch(),roof=batch(),water=batch(),iron=batch(),lights=batch();
  const exitAt=new Map([...SEWER_EXITS,SEWER_CAVE_LINK,WHISPER_LINK].map(e=>[e.col+','+e.row,e]));
  const points=[];
  for(const {col,row,x,y} of SEWER_TILES){
    const tx=x/unit,tz=y/unit,seed=row*19+col*13;
    const open=directions.filter(([a,b])=>sewerCell(col+a,row+b));
    const cross=open.length>2,straight=open.length===2&&open[0][0]+open[1][0]===0&&open[0][1]+open[1][1]===0;
    const eastwest=straight&&open[0][0]!==0;
    stone.shape(0x283735,tx,-.18,tz,cell,.19,cell);
    for(let r=0;r<5;r++)for(let k=0;k<5;k++){
      const d=cell/5,s=(k-2)*d,z=(r-2)*d;
      if(straight&&(eastwest?r===2:k===2))continue;
      stone.shape(tone(shale,seed+r*7+k*11),tx+s,-.044,tz+z,d-.026,.119,d-.027,((seed+r+k)%3-1)*.021);
    }
    if(straight){
      const a=eastwest?Math.PI/2:0;
      water.shape(0x376c68,tx,-.078,tz,.65,.026,cell,a);
      for(let j=0;j<4;j++){
        const s=((j*17+seed)%33)/100-.16,z=(j-1.5)*.62;
        water.shape(tone([0x438683,0x6aa19b,0x4f827a],seed+j),tx+(eastwest?z:s),-.062,tz+(eastwest?s:z),.012,.003,.24+(j%2)*.16,a);
      }
      // A segmented stone vault follows the long axis of straight galleries.
      for(let j=0;j<10;j++){
        const b0=j*Math.PI/10,b1=(j+1)*Math.PI/10,a0=(b0+b1)/2;
        const u=half*Math.cos(a0),v=2.17+1.01*Math.sin(a0);
        const length=Math.hypot(half*(Math.cos(b0)-Math.cos(b1)),1.01*(Math.sin(b0)-Math.sin(b1)))+.064;
        const tilt=Math.atan2(1.01*(Math.sin(b1)-Math.sin(b0)),half*(Math.cos(b1)-Math.cos(b0)));
        roof.shape(tone(wall,seed+j),tx+(eastwest?0:u),v,tz+(eastwest?-u:0),length,.15,cell, eastwest?Math.PI/2:0,tilt);
      }
    }else roof.shape(tone(wall,seed),tx,3.2,tz,cell,.16,cell);
    const exit=exitAt.get(col+','+row);
    for(const [dx,dz] of directions){
      if(sewerCell(col+dx,row+dz))continue;
      const wx=tx+dx*(half+.062),wz=tz+dz*(half+.062),a=dx?Math.PI/2:0;
      const shift=dx?1:0;
      const section=(b,c,l,h,len,high,thick)=>b.shape(c,wx+l*(1-shift),h,wz+l*shift,len,high,thick,a);
      section(stone,0x374641,0,.125,cell+.12,.29,.2);
      section(upper,0x3f5147,0,1.48,cell+.12,2.48,.17);
      for(let rowstone=0;rowstone<5;rowstone++)for(let k=0;k<5;k++){
        const l=(k-2)*cell/5+(rowstone%2?.14:0),dim=cell/5;
        const low=Math.max(-half,l-dim/2),hi=Math.min(half,l+dim/2);
        section(upper,tone(wall,k*7+rowstone*11+seed), (low+hi)/2,.464+rowstone*.38,hi-low-.016,.355,.20+(seed+k)%3*.018);
      }
      section(upper,0x7b8877,0,1.92,cell,.084,.26);
      if(!exit&&!cross&&(row+col)%4===1&&points.length<9){
        const lx=tx+dx*(half-.23),lz=tz+dz*(half-.23);
        iron.shape(0x3f4036,lx,1.66,lz,.22,.057,.24);
        lights.shape(0xeab975,lx,1.79,lz,.135,.215,.135);
        iron.shape(0x423e2f,lx,1.92,lz,.211,.067,.211);
        points.push([lx,1.82,lz,0xffb05e,12,7]);
      }
    }
    if(exit===WHISPER_LINK){
      // A bricked-up mouth with a distinct jade rune and crack-lit frame.
      stone.shape(0x536c5f,tx,.04,tz+.78,2.20,.13,1.54);
      upper.shape(0x141f21,tx,1.19,tz+1.56,1.88,2.38,.32);
      for(let j=0;j<11;j++){const a=j*Math.PI/10;
        upper.shape(tone([0x455c56,0x627971,0x54665e],j),tx+.99*Math.cos(a),.16+2.26*Math.sin(a),tz+1.36,.36,.39,.48,0,a*.4);
      }
      lights.shape(0xa8dfbd,tx,1.72,tz+1.31,.19,.34,.10,0,.66);
    }else if(exit===SEWER_CAVE_LINK){
      // Last bricked cell ends at a collapsed, earth-colored breach.
      stone.shape(0x615043,tx,.025,tz+.78,2.62,.114,1.6);
      upper.shape(0x251b15,tx,1.21,tz+1.56,2.4,2.38,.43);
      for(let j=0;j<11;j++){
        const a=j*Math.PI/10;
        upper.shape(tone([0x553d32,0x6b4c36,0x4f362d,0x85664c],j),
          tx+1.22*Math.cos(a),.16+2.38*Math.sin(a),tz+1.39,.44,.48,.66,0,a*.4);
      }
      lights.shape(exit.tint,tx+.99,1.23,tz+.99,.17,.22,.16);
      points.push([tx+.83,1.33,tz+.73,0xffac60,13,7]);
    }else if(exit){
      const {dx,dy,tint}=exit,fx=tx+dx*1.34,fz=tz+dy*1.34,angle=dx?Math.PI/2:0;
      const line=(b,c,s,h,w,hh,d,offset=0)=>b.shape(c,fx+s*Math.abs(dy)+dx*offset,h,fz+s*Math.abs(dx)+dy*offset,w,hh,d,angle);
      line(stone,0x52675c,0,.058,1.79,.11,1.38,-.50);
      for(const l of [-.48,.48]){
        line(iron,0x323c36,l,1.49,.10,2.86,.105);
        line(iron,0x9aa093,l,1.49,.039,2.82,.05,-.067);
      }
      for(let j=0;j<9;j++)line(iron,0x838875,0,.22+j*.295,.92,.053,.081,-.057);
      for(const l of [-.74,.74])line(lights,tint,l,1.98,.16,.23,.16,-.06);
      line(lights,tint,0,2.61,.49,.07,.075,-.07);
      points.push([fx-dx*.37,2.05,fz-dy*.37,tint,14,7.5]);
    }
  }
  const cutaway=[upper.finish('Alvenaria'),roof.finish('Abóbadas')];
  for(const mesh of cutaway)mesh.userData.hideInOverview=true;
  room.add(stone.finish('Passagens e piso'),water.finish('Canaletas',{roughness:.30,metalness:.29}),
    iron.finish('Escadas e ferragens',{metalness:.24}),lights.finish('Sinalização luminosa',{emissive:'#e4cca2',emissiveIntensity:.24}),...cutaway);
  scene.add(new T.HemisphereLight('#bfd4cd','#627068',1.45));
  for(const [x,y,z,color,power,range] of points){
    const lamp=new T.PointLight(color,power,range,2);lamp.position.set(x,y,z);scene.add(lamp);
  }
  return {scene,room,cutaway,sewer:true};
}
