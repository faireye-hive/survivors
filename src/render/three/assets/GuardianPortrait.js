// Original stylized guardian: continuous facial contours and solid swept
// locks, at the same world scale as the articulated expedition model.
import * as T from 'three';
import {lathe} from './ExpeditionAtelier.js';

const C={
  skin:'#d9a681',lip:'#bf886b',mouth:'#824f3a',nose:'#b57f62',
  hair:'#49372e',hairMid:'#574135',hairLight:'#624b3c',hairDark:'#413028',
  beard:'#a87550',beardDark:'#805137',ear:'#b57653',white:'#e8d7b7',
  eye:'#8c8a4c',eyeDark:'#4a4f2d',pupil:'#26251e',shine:'#fff4d6',brow:'#35251f'
};

// Vertical silhouette rows, bottom to top. Width/depth/forward offset vary
// together; lip, philtrum and nose are part of this surface, not cubes.
const FACE=[
  [-.175,.022,.041,.041],[-.164,.047,.072,.044],[-.148,.075,.095,.034],
  [-.126,.100,.110,.022],[-.103,.115,.116,.015],[-.082,.123,.122,.010],
  [-.058,.130,.126,.006],[-.040,.135,.128,.003],[-.03,.137,.129,.002],[-.022,.139,.128,0],
  [0,.140,.128,0],[.020,.140,.129,0],[.041,.139,.133,0],
  [.067,.138,.139,-.003],[.095,.135,.141,-.004],
  [.122,.126,.139,-.008],[.153,.103,.123,-.010],
  [.178,.071,.089,-.010],[.190,.025,.038,-.010]
];
function contour(y){
  const found=FACE.findIndex(row=>row[0]>=y),i=found<0?FACE.length-1:Math.max(1,found);
  const a=FACE[i-1],b=FACE[i],u=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
  return a.slice(1).map((v,k)=>{
    const k1=k+1,prev=FACE[Math.max(0,i-2)],next=FACE[Math.min(FACE.length-1,i+1)];
    const gap=b[0]-a[0],m0=(b[k1]-prev[k1])/(b[0]-prev[0])*gap,m1=(next[k1]-a[k1])/(next[0]-a[0])*gap;
    return (2*u**3-3*u*u+1)*v+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*b[k1]+(u**3-u*u)*m1;
  });
}
const gauss=(x,s)=>Math.exp(-((x/s)**2));
function cheeks(x,y){
  // The nose has an independent bridge, rounded bulb and paired wings.
  // Narrow vertical Gaussians swell only the front center, not an entire
  // latitude of the cheek. Refinement is weighted toward the nasal profile.
  const bridge=.019*gauss(x,.019)*gauss(y-.009,.050);
  const tip=.035*gauss(x,.026)*gauss(y+.039,.026);
  const alar=.008*gauss(Math.abs(x)-.023,.012)*gauss(y+.043,.015);
  const chin=.009*gauss(x,.057)*gauss(y+.148,.021);
  const lowerLip=.003*gauss(x,.042)*gauss(y+.102,.010);
  const socket=-.005*gauss(Math.abs(x)-.058,.028)*gauss(y-.009,.019);
  const cheek=.006*gauss(Math.abs(x)-.083,.032)*gauss(y+.038,.028);
  return bridge+tip+alar+chin+lowerLip+socket+cheek;
}
function faceZ(x,y){
  const [rx,rz,off]=contour(y),s=T.MathUtils.clamp(x/rx,-1,1);
  return Math.sqrt(1-s*s)*rz+off+cheeks(x,y)*Math.sqrt(1-s*s);
}
function mesh(parent,material,color,vertices,indices){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
  g.setIndex(indices);g.computeVertexNormals();
  const m=new T.Mesh(g,material(color));m.castShadow=m.receiveShadow=true;
  m.userData.ownGeometry=true;parent.add(m);return m;
}
function sphere(parent,part,c,x,y,z,rx,ry,rz){
  return part(parent,'round',c,[x,y,z],[rx,ry,rz]);
}
// Closed almond patches laid directly over the actual 3D facial contour.
// A slight convexity of the eye supplies gradation without protruding spheres.
function eyePatch(head,material,color,s,rx,ry,offset,bulge){
  const n=24,v=[],ix=[],cx=s*.059,cy=.008;
  const point=(k,r)=>{
    const a=k/n*Math.PI*2,local=Math.cos(a)*rx*r;
    const x=cx+local,y=cy+Math.sin(a)*ry*r*(Math.sin(a)>0?1:.76)+local*s*.14;
    return [x,y,faceZ(x,y)+offset+(1-r*r)*bulge];
  };
  v.push(...point(0,0));
  for(let r=0;r<2;r++)for(let k=0;k<n;k++)v.push(...point(k,r===0?.65:1));
  for(let k=0;k<n;k++){
    const a=1+k,b=1+(k+1)%n;
    ix.push(0,a,b,a,a+n,b+n,a,b+n,b);
  }
  return mesh(head,material,color,v,ix);
}
function disc(head,material,color,cx,cy,rx,ry,lift,eyeSide=0){
  const n=22,v=[cx,cy,faceZ(cx,cy)+lift+.003],ix=[];
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,x=cx+rx*Math.cos(a);
    let y=cy+ry*Math.sin(a);
    if(eyeSide){
      const local=x-eyeSide*.059,arch=Math.sqrt(Math.max(0,1-(local/.039)**2)),mid=.008+local*eyeSide*.14;
      y=T.MathUtils.clamp(y,mid-.016*arch+.0014,mid+.0175*arch-.002);
    }
    v.push(x,y,faceZ(x,y)+lift);
    ix.push(0,i+1,(i+1)%n+1);
  }
  return mesh(head,material,color,v,ix);
}
function faceStroke(head,material,color,rows){
  // rows [x,y,half-thickness,depth], ordered left to right.
  const v=[],ix=[];
  for(let i=0;i<rows.length;i++){
    const [x,y,w,d]=rows[i];
    for(const dy of [-w,0,w])v.push(x,y+dy,faceZ(x,y+dy)+d+(dy===0?.002:0));
    if(i){const a=(i-1)*3;for(let k=0;k<2;k++)ix.push(a+k,a+k+3,a+k+1,a+k+1,a+k+3,a+k+4);}
  }
  return mesh(head,material,color,v,ix);
}
// A lock follows a sculpted curve with oriented elliptical cross sections,
// tapering to a soft point. The radial vector is aligned out of the scalp.
function lock(head,material,color,points,maxWidth,maxDepth,detail=false){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const v=[],ix=[],rings=detail?9:6,sides=detail?9:7;
  for(let j=0;j<=rings;j++){
    const t=j/rings,p=path.getPoint(t),axis=path.getTangent(t).normalize();
    const radial=p.clone().sub(new T.Vector3(0,.04,-.014));
    radial.addScaledVector(axis,-radial.dot(axis)).normalize();
    const tangent=new T.Vector3().crossVectors(axis,radial).normalize();
    const width=Math.max(.021,Math.sin(Math.PI*(.16+.84*t))**.83);
    for(let k=0;k<sides;k++){
      const a=k*Math.PI*2/sides,q=p.clone().addScaledVector(tangent,Math.cos(a)*width*maxWidth)
        .addScaledVector(radial,Math.sin(a)*width*maxDepth);
      v.push(q.x,q.y,q.z);
      if(j){const l=(j-1)*sides+k,r=(j-1)*sides+(k+1)%sides;ix.push(l,l+sides,r,r,l+sides,r+sides);}
    }
  }
  for(let k=1;k<sides-1;k++)ix.push(0,k,k+1,rings*sides,rings*sides+k+1,rings*sides+k);
  const hair=mesh(head,material,color,v,ix),base=new T.Color(color),pigment=[];
  for(let j=0;j<=rings;j++) for(let k=0;k<sides;k++){
    const a=k*2*Math.PI/sides,shade=.91+.11*Math.max(0,Math.sin(a))+.05*Math.sin(j/rings*Math.PI);
    pigment.push(base.r*shade,base.g*shade,base.b*shade);
  }
  hair.geometry.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  hair.material=hair.material.clone();hair.material.vertexColors=true;hair.material.color.set(0xffffff);hair.userData.ownMaterial=true;
  return hair;
}

export function sculptGuardianPortrait(head,{part,material,group}){
  const faceRows=Array.from({length:35},(_,i)=>{const y=-.175+i*.365/34;return [y,...contour(y)]});
  const face=lathe(head,material,C.skin,34,faceRows,(a,[y,rx,rz,off])=>{
    a-=.43*Math.sin(a); // concentrate samples where the expression lives
    const x=Math.sin(a)*rx,f=Math.cos(a);
    return [x,y,f*rz+off+Math.max(0,f)*cheeks(x,y)];
  });

  // Soft color variation along the jaw is painted into the facial mesh
  // itself, avoiding intersecting beard shells or floating polygon stubble.
  const skinPaint=new T.Color(C.skin),stubble=new T.Color(C.beard),warm=new T.Color('#cf9274');
  const pos=face.geometry.attributes.position,colors=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const edge=-.146+.084*T.MathUtils.smoothstep(Math.abs(x),.045,.125);
    const amount=T.MathUtils.smoothstep(edge-y,-.011,.015)*T.MathUtils.smoothstep(z,-.064,.020);
    const blush=gauss(Math.abs(x)-.09,.038)*gauss(y+.035,.034)*T.MathUtils.smoothstep(z,.035,.09);
    const c=skinPaint.clone().lerp(warm,blush*.28).lerp(stubble,amount*.70);
    colors.set([c.r,c.g,c.b],i*3);
  }
  face.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  face.material=face.material.clone();face.material.vertexColors=true;face.material.color.set(0xffffff);
  face.userData.ownMaterial=true;

  // Sparse tapering stubble strokes conform exactly to the continuous
  // jaw and overlap its soft color transition. They are not a second shell.
  for(let k=0;k<41;k++){
    const a=(k/40*2-1)*1.43,center=-.156+.077*Math.pow(Math.abs(a)/1.43,1.8);
    const len=.002+.003*Math.sin(k*2.31)**2,tilt=.007*Math.sign(a);
    const v=[];
    for(const [angle,y] of [[a-.012,center-.001],[a+.010,center-.001],[a+tilt,center+len]]){
      const [rx,rz,off]=contour(y),x=Math.sin(angle)*rx;
      v.push(x,y,faceZ(x,y)+.0023);
    }
    mesh(head,material,'#a37251',v,[0,1,2]);
  }

  // Ear rims and shallow conchae, kept small and at human eye-to-nose level.
  for(const s of [-1,1]){
    const ear=group(head,[s*.142,-.024,.021]);ear.rotation.y=s*.88;ear.rotation.z=-s*.10;
    const ev=[],ei=[],ec=[],n=20,rings=[[.88,-.013],[1,.002],[.85,.015],[.56,.017],[.30,.003],[.05,.002]];
    for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
      const [r,z]=rings[j],a=i/n*2*Math.PI,y=Math.sin(a)*.043*r,x=Math.cos(a)*.027*r*(1+.12*Math.sin(a));
      ev.push(x,y,z+Math.cos(a)*s*.007);
      const pigment=new T.Color(j>=4?C.ear:C.skin);
      ec.push(pigment.r,pigment.g,pigment.b);
      if(j){const l=(j-1)*n+i,m=(j-1)*n+(i+1)%n;ei.push(l,m,l+n,m,m+n,l+n);}
    }
    const shell=mesh(ear,material,'#ffffff',ev,ei);shell.geometry.setAttribute('color',new T.Float32BufferAttribute(ec,3));
    shell.material=shell.material.clone();shell.material.vertexColors=true;shell.userData.ownMaterial=true;
    sphere(ear,part,C.ear,0,.002,-.002,.018,.025,.005);
    sphere(ear,part,C.skin,-s*.015,-.012,.013,.007,.013,.006);
    // A warm socket/lower lid surrounds the off-white sclera. In contrast
    // to a full black outline, only the upper lid carries a heavy lash.
    eyePatch(head,material,'#c18b68',s,.041,.0185,.0015,.0055);
    eyePatch(head,material,C.white,s,.039,.0175,.004,.0075);
    disc(head,material,C.eyeDark,s*.057,.013,.019,.021,.013,s);
    disc(head,material,C.eye,s*.057,.013,.0165,.019,.0145,s);
    disc(head,material,C.pupil,s*.057,.014,.0098,.0123,.017,s);
    disc(head,material,C.shine,s*.057-.005,.019,.0035,.0034,.019,s);
    disc(head,material,'#d9d59a',s*.057+.009,.003,.0015,.002,.018,s);
    const upper=[[-.039,0,.0009],[-.032,.010,.0027],[-.021,.0155,.0034],
      [0,.0175,.0039],[.021,.0155,.0035],[.032,.010,.0027],[.039,0,.0012]]
      .map(([x,y,w])=>[s*(.059+x),.008+y+x*.14,w,.012]).sort((a,b)=>a[0]-b[0]);
    faceStroke(head,material,C.brow,upper);
    const brow=[[-.040,.037,.0055],[-.031,.041,.0084],[-.011,.046,.0089],
      [.013,.052,.0075],[.029,.048,.0046],[.040,.040,.0011]]
      .map(([x,y,w])=>[s*(.059+x),y,w,.0045]).sort((a,b)=>a[0]-b[0]);
    faceStroke(head,material,C.brow,brow);
    disc(head,material,C.nose,s*.022,-.051,.0049,.0031,.0023);
  }
  faceStroke(head,material,C.mouth,[[-.046,-.086,.0007,.002],[-.032,-.091,.0015,.0028],
    [0,-.094,.0019,.0029],[.030,-.088,.002,.0027],[.046,-.079,.0008,.0021]]);
  faceStroke(head,material,C.lip,[[-.033,-.093,.0005,.002],[-.016,-.097,.0027,.0017],
    [.008,-.097,.0028,.0018],[.032,-.091,.0005,.0015]]);
  // Continuous skull cap descends around the nape and behind both ears.
  lathe(head,material,C.hair,28,[0,.13,.27,.41,.55,.69,.77,.83,.88,.93,1],(a,t)=>{
    const f=(1+Math.cos(a))*.5;
    const edge=-.097+.235*T.MathUtils.smoothstep(Math.cos(a),.10,.83)+.072*gauss(Math.cos(a),.39)+.013*Math.sin(3*a)*Math.max(0,-Math.cos(a));
    const y=edge+(.219-edge)*t;
    const [rx,rz,off]=contour(Math.min(.190,y));
    const top=y>.190?Math.max(.009,Math.cos((y-.190)/.029*Math.PI*.5)):1;
    const extra=.014+.008*Math.sin(t*Math.PI)+.012*gauss(y-.172,.034);
    return [Math.sin(a)*(rx+extra)*top,y,Math.cos(a)*(rz+extra)*top+off];
  });
  // Back and temples: overlapping curved wedges with ends resting on the
  // nape. Different sweep paths replace radial identical spikes.
  for(const [i,o] of [[0,-1],[1,1],[2,-1],[3,1],[4,-1],[5,1]]){
    const row=Math.floor(i/2),s=o;
    const x=s*(.034+row*.044);
    lock(head,material,row===1?C.hairMid:C.hair,
      [[x*.42,.184,-.045],[x,.139,-.126],[x*.94,.063,-.149+row*.018],
        [x*1.16,-.074+row*.02,-.120+row*.019]],.037,.019);
  }
  for(const s of [-1,1]){
    lock(head,material,C.hairMid,[[s*.042,.159,.056],[s*.101,.132,.091],
      [s*.139,.071,.067],[s*.141,-.021,.047]],.031,.021);
    lock(head,material,C.hair,[[s*.063,.179,-.020],[s*.122,.127,.019],
      [s*.149,.068,-.010],[s*.152,.008,-.054]],.036,.022);
  }
  // Loose, staggered temple and nape ends break the cap outline from
  // the rear and profile. Different tip directions preserve the swept part.
  for(const s of [-1,1]){
    lock(head,material,C.hairMid,[[s*.091,.173,-.021],[s*.138,.120,-.054],
      [s*.149,.067,-.086],[s*.167,.039,-.083]],.029,.017);
    lock(head,material,C.hair,[[s*.055,.142,-.098],[s*.087,.093,-.143],
      [s*.097,.011,-.154],[s*.118,-.049,-.146]],.025,.017);
  }
  // Broad swept crown with an asymmetric quiff and a curled frontal lock.
  lock(head,material,C.hairDark,[[-.018,.191,-.051],[-.079,.180,.027],[-.109,.145,.091],[-.145,.107,.082]],.043,.022,true);
  lock(head,material,C.hairMid,[[.038,.181,-.055],[-.012,.202,.032],[-.063,.166,.108],[-.106,.099,.123]],.041,.025,true);
  lock(head,material,C.hairLight,[[.055,.183,-.018],[.014,.214,.049],[-.026,.182,.107],[-.054,.121,.137],[-.026,.088,.154]],.043,.024,true);
  lock(head,material,C.hairMid,[[.002,.204,-.043],[.043,.197,.027],[.088,.154,.099],[.153,.105,.095]],.039,.023,true);
  lock(head,material,C.hair,[[.029,.191,.033],[.079,.162,.103],[.111,.118,.104],[.148,.065,.075]],.035,.020,true);
}
