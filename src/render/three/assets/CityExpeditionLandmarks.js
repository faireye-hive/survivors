// Four landmark silhouettes, designed for the actual slopes in Novo
// Santuário. The authored collision envelope ends behind the road approach.
// Colours, geometry and details are original and shared/batched by Models.
import {group,part,compileModel} from '../Models.js';
const box=(g,c,x,y,z,w,h,d)=>part(g,'box',c,[x,y,z],[w,h,d]);
const stone=(g,c,x,y,z,w,h,d,a=0)=>{
 const o=part(g,'shard',c,[x,y,z],[w,h,d]);o.rotation.set(.08,a,-.09);return o;
};
const beam=(g,c,x,y,z,w,h,d,a=0)=>{const q=box(g,c,x,y,z,w,h,d);q.rotation.z=a;return q;};
const arch=(g,z,r,base,colors,n=13)=>{
 // Individual voussoirs leave a dark real gateway behind the front face.
 for(let i=0;i<n;i++){
  const a=(i+.5)*Math.PI/n;
  beam(g,colors[i%colors.length],r*Math.cos(a),base+r*Math.sin(a),z,r*Math.PI/n*.97,.43,.56,a-Math.PI/2);
 }
};
function mine(){
 const g=group(),earth=['#65584b','#766353','#8d7358','#4c443b'],wood=['#614331','#876144','#a17c53'];
 stone(g,earth[0],0,1.12,-1.68,3.32,2.22,2.68,.12);
 box(g,'#524236',0,-.60,-.45,5.75,1.12,5.6);
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const x=side*(1.93+(i%3)*.45),y=.45+Math.floor(i/3)*.87,z=.44-i*.47;
   stone(g,earth[i%4],x,y,z,.83,1.02,.93,i*.67);
  }
  box(g,wood[0],side*1.20,.95,1.95,.32,2.89,.40);
  beam(g,wood[2],side*1.01,2.02,2.17,.21,.91,.26,-side*.73);
  for(let i=0;i<4;i++)box(g,wood[i%3],side*(1.43+i*.13),2.58-i*.12,1.15-i*.49,.31,.22,.85);
  for(let i=0;i<3;i++)part(g,'crystal','#dba64a',[side*(2.41+i*.28),.26+i*.12,1.35-i*.07],[.16,.31+i*.12,.19]);
  box(g,'#382f2a',side*.50,-.02,1.04,.09,.12,2.44);
 }
 box(g,'#18171a',0,.96,1.71,2.2,2.49,.11);
 box(g,wood[1],0,2.52,1.95,2.85,.35,.45);
 for(let i=0;i<7;i++)box(g,wood[i%3],0,-.015,0.02+i*.36,1.42,.085,.12);
 // Work lamp and a broken wooden cart stand to one side of the tunnel.
 box(g,'#302821',1.72,1.70,2.24,.25,.36,.23);
 box(g,'#e6b350',1.72,1.70,2.36,.18,.23,.035);
 box(g,'#574231',-2.51,.48,1.45,1.14,.46,.71);
 for(const x of [-2.91,-2.11])for(const z of [1.03,1.84]){
  const w=part(g,'cylinder','#4b4741',[x,.18,z],[.23,.12,.23]);w.rotation.z=Math.PI/2;
 }
 return compileModel(g);
}
function abbey(){
 const g=group(),masonry=['#beb19b','#cbbc9f','#a59581','#918979'];
 box(g,'#857968',0,-.6,-.75,6.95,1.2,5.7);
 // Side walls and buttresses remain ruined instead of a complete church.
 box(g,'#5d534a',0,1.3,-2.23,5.5,3.8,.37);
 for(const side of [-1,1]){
  for(let row=0;row<8;row++){
   const y=.14+.4*row,x=side*2.18;
   box(g,masonry[row%4],x,y,.82,1.54,.375,.89);
   for(let i=0;i<4;i++)box(g,masonry[(row+i+1)%4],side*2.86,y,-.13-i*.77,.53,.38,.72);
  }
  box(g,'#9c8c7a',side*3.11,.87,1.26,.49,2.7,1.23);
  box(g,'#c6b59e',side*3.11,2.23,1.26,.65,.22,1.42);
  box(g,'#877662',side*1.39,.65,1.57,.40,1.95,.54);
  stone(g,'#a69b7f',side*2.29,.16,2.06,.40,.23,.34,.41);
 }
 // Rounded Romanesque arch; background is a narrow entrance to the real crypt.
 box(g,'#272324',0,1.14,1.27,2.25,2.82,.18);
 arch(g,1.61,1.38,1.51,masonry);
 for(let i=0;i<6;i++)box(g,masonry[i%4],(i-2.5)*.54,3.16,.91,.51,.40,.82);
 // Belfry: two pillars, a suspended bronze bell, open to the sky.
 for(const side of [-1,1]){
  box(g,'#a99a82',side*.92,3.96,.5,.50,1.42,.84);
  box(g,'#cabc9e',side*.92,4.67,.5,.64,.23,1.03);
  beam(g,'#978570',side*.53,5.0,.5,1.36,.28,1.11,-side*.50);
 }
 box(g,'#513a2d',0,4.63,.52,1.82,.18,.30);
 part(g,'cylinder','#af8b54',[0,4.04,.52],[.43,.68,.43]); // bronze bell body
 part(g,'cylinder','#7b5a31',[0,3.68,.52],[.56,.12,.56]);
 part(g,'sphere','#62482a',[0,3.48,.52],[.11,.15,.11]);
 return compileModel(g);
}
function cistern(){
 const g=group(),masonry=['#667e79','#788d87','#8d9d94','#546e6b'];
 box(g,'#536b66',0,-.50,-.4,7.4,1.12,5.65);
 // Monumental sluice with rusted water gate, relief and flanking channels.
 box(g,'#4d6664',0,1.55,-.65,6.80,3.2,1.36);
 for(const side of [-1,1]){
  for(let i=0;i<7;i++)box(g,masonry[i%4],side*1.95,i*.40+.13,1.04,1.54,.37,1.07);
  for(let i=0;i<3;i++){
   box(g,masonry[i+1],side*3.09,.37+i*.31,.26-i*.83,.99,.30,1.12);
   box(g,'#5a716b',side*3.45,.17,1.70-i*1.03,.40,.80,.91);
  }
  box(g,'#385d57',side*3.05,.35,1.44,.9,.68,1.35);
  box(g,'#4f8f8c',side*3.05,.71,1.44,.70,.035,1.16);
  // A raised pipe mouth, green bronze cap and moss fragments in the stone.
  const pipe=part(g,'cylinder','#7d9e86',[side*2.3,1.96,1.65],[.32,.60,.32]);pipe.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++)box(g,'#5b7956',side*(2.60+i*.13),.33+i*.39,1.59,.30,.13,.08);
 }
 box(g,'#162a2e',0,1.06,1.54,2.3,2.48,.14);
 arch(g,1.70,1.38,1.52,masonry);
 box(g,'#aab4a0',0,3.33,.89,4.35,.35,1.27);
 for(let i=0;i<5;i++)box(g,'#4b716b',(i-2)*.45,3.53,1.15,.19,.22,.12);
 // Brass wheel above the side waterworks, ornamental and noninteractive.
 const wheel=part(g,'ring','#bb9f6d',[2.15,1.91,1.67],[.29,.29,.29]);
 for(let i=0;i<3;i++)beam(g,'#b59c66',2.15,1.91,1.68,.52,.045,.06,i*Math.PI/3);
 return compileModel(g);
}
function estelas(){
 const g=group(),rocks=['#655d56','#82766a','#9c8c75','#494640'];
 box(g,'#635747',0,-.53,-.95,8.48,1.05,6.25);
 // Near-vertical pillars with fractured shoulders, each bearing distinct marks.
 for(const side of [-1,1]){
  stone(g,rocks[3],side*3.45,.78,-1.15,1.18,2.18,2.13,side*.24);
  stone(g,rocks[0],side*3.63,1.85,-2.1,1.12,2.55,1.75,side*.40);
  box(g,rocks[0],side*2.22,.18,2.00,1.64,.52,1.51);
  const p=box(g,rocks[2],side*2.22,2.18,1.99,1.09,3.66,.80);p.rotation.z=-side*.07;
  stone(g,rocks[1],side*2.20,4.10,1.98,.68,.54,.47,side*.43);
  for(let i=0;i<4;i++){
   const y=1.05+i*.68,x=side*(2.24+.05*i);
   beam(g,'#e6bd76',x,y,2.43,.39,.075,.035,side*(i%2?.70:-.70));
   beam(g,'#bfa177',x+side*.10,y+.16,2.43,.24,.055,.035,side*.30);
  }
  for(let i=0;i<5;i++)stone(g,rocks[(i+1)%4],side*(1.8+i*.37),.39+i%2*.25,3.00-i*.51,.45,.60,.42,i*.7);
 }
 box(g,'#242329',0,1.14,-.75,3.01,2.51,.21);
 stone(g,rocks[1],0,3.09,-.88,2.71,1.28,1.59,.04);
 for(let i=0;i<4;i++)box(g,rocks[i],(i-1.5)*.70,.13,1.78,.64,.26,2.10);
 return compileModel(g);
}
const makers={'amber-mine':mine,'abbey-ruins':abbey,'cistern-ruins':cistern,'estelas-pass':estelas};
export function createCityExpeditionLandmark(kind){return makers[kind]?.()??null;}
