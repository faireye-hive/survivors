// Original, metre-scale game geometry. A perforated limestone peak over a
// three-channel water clock. Drawn as opaque batches; no external textures.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RAIN_DEVICES} from '../../../world/RainArchive.js';
const stone='#777e73',shadow='#3c4a45',pale='#c9c6a8',copper='#a87548',trim='#d2ad71',jade='#54a991';
const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
function layer(name){
  const root=new T.Group();root.name=name;const parts=[];
  const add=(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
    let flat=g.index?g.toNonIndexed():g;if(flat!==g)g.dispose();
    flat.deleteAttribute('uv');flat.clearGroups();
    flat.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));
    const tint=new T.Color(c),colors=new Float32Array(flat.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i);flat.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(flat);
  };
  const box=(x,y,z,w,h,d,c,ry=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,0,ry);
  const cyl=(x,y,z,top,bottom,h,c,n=14)=>add(new T.CylinderGeometry(top,bottom,h,n),c,x,y,z);
  const rod=(a,b,r,c,n=6)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),dir=q.clone().sub(p);
    const g=new T.CylinderGeometry(r,r,dir.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));p.lerp(q,.5);add(g,c,p.x,p.y,p.z);
  };
  const end=()=>{if(!parts.length)return root;const combined=mergeGeometries(parts);for(const g of parts)g.dispose();const mesh=new T.Mesh(combined,surface);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return root;};
  return {root,add,box,cyl,rod,end};
}
// Each icon keeps its silhouette independently of colour or font availability.
function glyph(layer,k,x,y,z,scale,yaw=0,c=trim){
  const paths=k===0?[[[-1,-.7],[-.4,.12],[-.1,-.18],[.30,.87],[1,-.66]],[[-.01,.24],[.28,.03],[.45,.32]]]:
    k===1?[[[-.93,.45],[-.72,-.12],[-.34,-.49],[.39,-.49],[.72,-.14],[.94,.45],[-.93,.45]],[[-.44,-.7],[.44,-.7]]]:
    [Array.from({length:23},(_,i)=>{const t=i/22,a=t*2.35*Math.PI,r=.92-.78*t;return [Math.sin(a)*r,Math.cos(a)*r];})];
  const point=([a,b])=>[x+scale*(a*Math.cos(yaw)-b*Math.sin(yaw)),y,z+scale*(-a*Math.sin(yaw)-b*Math.cos(yaw))];
  for(const path of paths)for(let i=1;i<path.length;i++)layer.rod(point(path[i-1]),point(path[i]),scale*.10,c,5);
}
function scholarRock(l,x,z){
  // One freestanding silhouette with genuine through-holes, not painted spots.
  const pts=[[-.57,0],[-.41,.25],[-.55,.44],[-.43,.55],[-.69,.77],[-.55,.92],[-.42,.89],[-.30,1.26],[-.08,1.19],[.05,1.43],[.18,1.35],[.16,1.13],[.31,1.21],[.46,1.05],[.39,.84],[.65,.68],[.57,.54],[.34,.53],[.40,.34],[.27,.17],[.46,0]];
  const shape=new T.Shape();pts.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));shape.closePath();
  for(const [cx,cy,rx,ry] of [[-.25,.68,.17,.11],[.07,.90,.09,.16],[.14,.41,.13,.067]]){
    const h=new T.Path();h.absellipse(cx,cy,rx,ry,.2,Math.PI*2+.2,true,-.34);shape.holes.push(h);
  }
  const g=new T.ExtrudeGeometry(shape,{depth:.31,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.04,bevelThickness:.066,curveSegments:8});
  const a=g.attributes.position;
  const capNormals=g.attributes.normal.array.slice();
  for(let i=0;i<a.count;i++){
    const p=a.getX(i),q=a.getY(i),d=a.getZ(i);
    a.setXYZ(i,p+.020*Math.sin(8*q+2*p),q,d+.012*Math.sin(13*q+3*p)+.010*Math.cos(7*p-4*q));
  }
  g.computeVertexNormals();
  // Long narrow triangulation on the extruded cap must not look like a
  // shattered pane. Shade its continuous fissured relief analytically.
  const n=g.attributes.normal;for(let i=0;i<a.count;i++){
    const side=capNormals[i*3+2];if(Math.abs(side)<.98)continue;
    const p=a.getX(i),q=a.getY(i),h=13*q+3*p,j=7*p-4*q;
    const v=new T.Vector3(-.036*Math.cos(h)+.070*Math.sin(j),-.156*Math.cos(h)-.04*Math.sin(j),1).normalize().multiplyScalar(Math.sign(side));
    n.setXYZ(i,v.x,v.y,v.z);
  }
  l.add(g,'#708075',x,.76,z-.26);
  for(const [a,b,c,d] of [[-.48,.78,-.32,.89],[-.31,1.08,-.15,1.13],[.20,.73,.32,.76],[-.29,.13,-.16,.22],[.34,.58,.50,.58]]){
    l.rod([x+a,.76+b,z+.132],[x+c,.76+d,z+.145],.008,'#aaa488');
  }
}
export function makeRainArchive(){
  const root=new T.Group();root.name='Arquivo da Chuva';const fixed=layer('Pedra perfurada, canais e postos'),wheels=[],cx=0,cz=RAIN_DEVICES[3].z;
  const lid=layer('Tampa de ardósia'),seal=layer('Sinete de jade'),water=layer('Canal com água');
  // Archive has a recessed niche with real side walls and shelf; slider never
  // intersects player controls and doesn't block the existing wall inscriptions.
  fixed.box(cx,.10,cz,1.68,.18,1.15,shadow);fixed.box(cx,.27,cz,1.50,.18,1.04,stone);
  fixed.box(cx,.43,cz+.12,1.46,.13,.83,shadow);fixed.box(cx,.51,cz+.12,1.19,.06,.65,'#263c35');
  fixed.box(-.68,.58,cz+.12,.13,.29,.83,stone);fixed.box(.68,.58,cz+.12,.13,.29,.83,stone);
  fixed.box(0,.59,cz-.26,1.29,.29,.13,stone);
  fixed.box(0,.66,cz-.39,1.56,.17,.47,shadow);scholarRock(fixed,0,cz-.35);
  for(let i=0;i<3;i++){const x=-.42+.42*i;fixed.cyl(x,.197,cz+.535,.16,.16,.014,copper,10);}
  lid.box(0,.697,.04,1.30,.085,.66,'#5c665d');lid.box(0,.743,.04,1.2,.016,.57,'#898c78');
  for(let i=0;i<3;i++){
    const x=-.41+i*.41;glyph(lid,i,x,.759,.075,.118,0,'#eee4bb');
    for(let j=0;j<=i;j++)lid.cyl(x+(j-i/2)*.038,.755,.246,.011,.011,.015,trim,7);
  }
  // The underside becomes visible when the lid opens: an inlaid copper
  // wave marks the workshop without spoiling the solution on the closed face.
  for(const sx of [-.51,.51])lid.box(sx,.647,.025,.018,.014,.46,copper);
  for(const sz of [-.19,.24])lid.box(0,.647,sz,1.04,.014,.018,copper);
  for(let j=0;j<2;j++){const path=[];
    for(let k=0;k<14;k++)path.push([-.35+k*.054,.642,.012+j*.066+.037*Math.sin(k*.68)]);
    for(let k=1;k<path.length;k++)lid.rod(path[k-1],path[k],.008,trim,5);
  }
  seal.cyl(0,.548,.25,.245,.257,.033,copper,16);seal.box(0,.596,.25,.29,.07,.27,jade);
  seal.box(0,.662,.25,.15,.103,.137,'#408875');
  for(let k=0;k<11;k++){
    const arc=i=>[-.067*Math.cos(i*Math.PI/11),.711+.077*Math.sin(i*Math.PI/11),.25];
    seal.rod(arc(k),arc(k+1),.025,'#77b491',7);
  }
  seal.box(-.353,.545,.11,.16,.032,.29,'#aa9773',-.27);seal.box(-.34,.565,.105,.14,.012,.26,'#c9ba93',-.29);
  for(const [i,d] of RAIN_DEVICES.slice(0,3).entries()){
    const {x,z}=d;fixed.cyl(x,.11,z,.47,.49,.17,shadow,8);fixed.cyl(x,.27,z,.31,.43,.18,stone,8);
    fixed.cyl(x,.51,z,.30,.29,.37,stone,8);fixed.cyl(x,.68,z,.42,.33,.15,shadow,12);
    fixed.cyl(x,.752,z,.427,.427,.04,copper,24);
    const wheel=layer(d.name+' · disco');wheel.cyl(0,.786,0,.405,.42,.055,'#58665e',24);
    wheel.cyl(0,.817,0,.369,.380,.027,'#7b8271',24);
    wheel.cyl(0,.837,0,.095,.11,.032,trim,12);
    for(let j=0;j<3;j++){
      const a=j*Math.PI*2/3;
      glyph(wheel,j,Math.sin(a)*.235,.835,Math.cos(a)*.235,.105,a,'#f2e0b1');
    }
    wheel.end();wheel.root.position.set(x,0,z);root.add(wheel.root);wheels.push(wheel.root);
    // A raised copper tooth, never indicated by colour alone.
    fixed.rod([x-.067,.84,z+.434],[x,.855,z+.357],.022,trim);
    fixed.rod([x+.067,.84,z+.434],[x,.855,z+.357],.022,trim);
    for(let j=0;j<=i;j++)fixed.box(x+(j-i/2)*.097,.53,z+.289,.044,.15,.03,pale);
    const mid=[x*.43,.091,z*.3+cz*.7],back=[.37*(i-1),.093,cz+.46];
    const segments=[[[x,.093,z],mid],[mid,back]];
    for(const [a,b] of segments){fixed.rod(a,b,.047,'#5b645a');water.rod([a[0],a[1]+.033,a[2]],[b[0],b[1]+.033,b[2]],.024,'#60a89b');}
  }
  lid.end();seal.end();water.end();fixed.end();
  lid.root.children[0].geometry.translate(0,-.698,.29);
  lid.root.position.set(0,.698,cz-.29);seal.root.position.z=cz;
  root.add(fixed.root,lid.root,seal.root,water.root);
  // Seven authored moving parts share a single WebGL submission. Only a
  // real puzzle change rewrites their small slices of the vertex buffers.
  const controls=[fixed.root,...wheels,lid.root,seal.root,water.root];
  const pieces=controls.map(obj=>{
    const mesh=obj.children[0];obj.remove(mesh);return mesh.geometry;
  });
  const baked=mergeGeometries(pieces),draw=new T.Mesh(baked,surface);
  draw.name='Arquivo · lote único';draw.userData.ownGeometry=true;draw.castShadow=true;draw.receiveShadow=true;root.add(draw);
  const bp=baked.attributes.position,bn=baked.attributes.normal,v=new T.Vector3(),m=new T.Matrix3();
  const refresh=()=>{
    let offset=0;
    controls.forEach((obj,i)=>{
      const geo=pieces[i],p=geo.attributes.position,n=geo.attributes.normal;
      obj.updateMatrix();m.getNormalMatrix(obj.matrix);
      for(let j=0;j<p.count;j++){
        if(obj.visible)v.fromBufferAttribute(p,j).applyMatrix4(obj.matrix);
        else v.copy(obj.position);
        bp.setXYZ(offset+j,v.x,v.y,v.z);
        v.fromBufferAttribute(n,j).applyNormalMatrix(m);bn.setXYZ(offset+j,v.x,v.y,v.z);
      }
      offset+=p.count;
    });
    bp.needsUpdate=true;bn.needsUpdate=true;baked.computeBoundingSphere();
  };
  let signature=-1;
  root.userData.sync=s=>{
    const version=s?.version===1?s:null,disks=version?.disks??[1,2,0];
    const opened=version?.opened===true,claimed=opened&&version?.claimed===true;
    const next=disks[0]+3*disks[1]+9*disks[2]+27*(opened?1:0)+54*(claimed?1:0);
    if(next===signature)return;signature=next;
    wheels.forEach((v,i)=>{v.rotation.y=-disks[i]*Math.PI*2/3;});
    // Lift the lid upright to expose the niche and retain the visible etching.
    lid.root.rotation.x=opened?-1.32:0;
    seal.root.visible=opened&&!claimed;water.root.visible=opened;refresh();
  };
  root.userData.sync(null);return root;
}
