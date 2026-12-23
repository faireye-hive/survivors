import * as T from 'three';
import {NORTH_WELL} from '../../../world/NorthDistrict.js';
import {villageElevation} from '../../../world/VillageElevation.js';

// One two-sided swatch pinned to the existing north well; its stitched face
// changes only on acceptance or ending, never once per animation frame.
export function createStoryCloth(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const geo=new T.PlaneGeometry(1.16,.58,12,4),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),v=.29-pos.getY(i);
    pos.setXYZ(i,x,pos.getY(i)-.035*(1-(x/.58)**2),.028*Math.cos(x*17)+v*.12);
  }
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:1}));
  mesh.name='Tecido de Gia';mesh.userData.ownMaterial=mesh.userData.ownTexture=mesh.userData.ownGeometry=true;
  mesh.position.set(NORTH_WELL.x,villageElevation(NORTH_WELL.x,NORTH_WELL.z)+1.41,NORTH_WELL.z+.16);
  mesh.visible=false;let last=null;
  mesh.userData.read=(s)=>{
    mesh.visible=!!s;if(!s)return;
    const face=s.ending||'letter';if(face===last)return;last=face;
    ctx.fillStyle=face==='names'?'#284455':'#e2ca94';ctx.fillRect(0,0,512,256);
    ctx.strokeStyle=face==='names'?'#e1bf77':'#806841';ctx.lineWidth=4;ctx.setLineDash([9,6]);ctx.strokeRect(13,12,486,232);
    ctx.strokeStyle=face==='names'?'#a7d1c4':'#345a7a';ctx.lineWidth=6;
    if(face==='names'){
      ctx.fillStyle='#fff0bd';ctx.font='italic 42px serif';ctx.textAlign='center';
      ['Luzia','Abel','Noemi'].forEach((name,i)=>ctx.fillText(name,256,79+55*i));
    }else{
      for(const line of [[[75,195],[145,140],[228,171],[302,90],[435,66]],[[230,170],[219,112],[151,64]],[[301,90],[344,142],[406,159]]]){
        ctx.beginPath();line.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
      }
      ctx.setLineDash([]);ctx.lineWidth=5;for(const [x,y] of [[75,195],[228,171],[435,66]]){ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.stroke();}
      if(face==='letter'){ctx.fillStyle='#8c4c44';ctx.beginPath();ctx.arc(245,135,27,0,Math.PI*2);ctx.fill();}
    }
    tex.needsUpdate=true;
  };
  return mesh;
}
