// Original Atlas explorer. Each loft is authored in joint-local metres. This
// is a closed, animated 3D model, including areas not visible from the front.
import {Float32BufferAttribute} from 'three';
import {lathe} from './ExpeditionAtelier.js';
import {sculptGuardianPortrait} from './GuardianPortrait.js';

const C={
  skin:'#d69865', coat:'#51573a', shade:'#454d35', lapel:'#5e6242',
  linen:'#dfc493', linenDark:'#bca079', scarf:'#a64d28', scarfShadow:'#813f24',
  pants:'#967b54', boot:'#543c2e', leather:'#503629', flap:'#694b37',
  edge:'#806045', sole:'#3e3228', brass:'#be8f49', brassLight:'#e5b96e',
  shadow:'#614a33', dark:'#332b24', needle:'#3c6560'
};
const oval=(g,paint,color,sides,rows,shape)=>{
  const geo=lathe(g,paint,color,sides,rows,(a,[y,w,d,ox=0,oz=0],j)=>{
    const s=Math.sin(a),c=Math.cos(a);
    return shape?shape(s,c,y,w,d,ox,oz,j,a):[ox+s*w,y,oz+c*d];
  });
  // Soft value changes around seam lines, not baked light. Tightening a
  // loft at a crease deepens the cloth colour while it stays relightable.
  if([C.pants,C.coat,C.scarf,C.boot,C.flap].includes(color)){
    const tint=new Float32Array(sides*rows.length*3);
    for(let j=0;j<rows.length;j++){
      const prev=rows[Math.max(0,j-1)][1],next=rows[Math.min(rows.length-1,j+1)][1];
      const recess=Math.min(.19,Math.max(0,(prev+next)*.5-rows[j][1])*5);
      for(let i=0;i<sides;i++){
        const a=i/sides*Math.PI*2,fold=.014*(1+Math.cos(a*4+j*.22));
        const shade=.975-recess-fold; tint.set([shade,shade*.995,shade*.986],(j*sides+i)*3);
      }
    }
    geo.geometry.setAttribute('color',new Float32BufferAttribute(tint,3));
  }
  return geo;
};

// A ribbon follows the chest instead of floating on a single flat plane.
// Its raised center and rolled outer edges give it thickness in profile.
function tape(o,paint,color,rows,back=false){
  const geo=lathe(o,paint,color,8,rows.slice().reverse(),(a,[x,y,z,w,t])=>
    [x+w*Math.sin(a),y,z+(back?-1:1)*Math.cos(a)*t]);
  if(back){/* Back-facing strip is still a closed oval; winding is corrected below. */
    const idx=geo.geometry.index.array;
    for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
    geo.geometry.computeVertexNormals();
  }
}
function buckle(o,kit,x,y,z,w,h,angle=0){
  const g=kit.group(o,[x,y,z]);g.rotation.z=angle;
  function bar(u,v,dx,dy){kit.part(g,'box',C.brass,[u,v,0],[dx,dy,.009]);}
  const t=.009;
  bar(0,-h/2,w,t);bar(0,h/2,w,t);bar(-w/2,0,t,h);bar(w/2,0,t,h);
  bar(-w*.19,0,w*.32,t*.66);
}
function leg(model,s,{group,material:paint,part}){
  const hip=group(model,[s*.132,1.025,0]),knee=group(hip,[0,-.466,.014]),foot=group(knee,[0,-.427,-.014]);
  // One tailored trouser volume from hip to patella. Ring phase drives a
  // soft diagonal fold near the knee, rather than a stack of rigid tubes.
  oval(hip,paint,C.pants,12,[[-.485,.071,.07,0,.012],[-.463,.076,.078,0,.013],[-.427,.081,.085,0,.013],[-.394,.089,.095,s*.003,.008],[-.357,.082,.085,s*.004],[-.275,.09,.09,s*.003],[-.16,.107,.107,0,-.008],[-.05,.102,.104,-s*.012,-.008],[.067,.085,.095,-s*.019,-.007]],
    (sin,cos,y,w,d,x,z,j,a)=>[x+sin*w,y+(j>1&&j<5?.024*Math.sin(a+1.1)*s:0),z+cos*d]);
  // Tuck the joint cap *inside* the patella rather than cutting a second
  // horizontal cylinder across it. The diagonal folds live below the joint.
  oval(knee,paint,C.pants,14,[[-.109,.067,.066,s*.003],[-.094,.081,.079,s*.004],[-.079,.089,.085,s*.003],[-.057,.079,.079],[-.03,.080,.081],[-.005,.079,.08],[.022,.073,.073],[.053,.060,.063]],
    (si,co,y,w,d,x,z,j,a)=>[x+w*si,y+(j>0&&j<5?.018*Math.sin(a+.85)*s:0),z+d*co]);
  oval(knee,paint,C.boot,12,[[-.447,.063,.068,0,.015],[-.358,.066,.072],[-.276,.071,.073,0,-.005],[-.172,.085,.087],[-.084,.09,.085],[-.06,.081,.076]]);
  oval(knee,paint,C.flap,12,[[-.162,.095,.092],[-.151,.097,.094],[-.074,.097,.092],[-.058,.091,.087]],
    (si,co,y,w,d,x,z,j)=>[si*w,y+s*.009*si+(j<2?.008*Math.abs(si):0),d*co]);
  oval(knee,paint,C.leather,12,[[-.364,.073,.077,0,.004],[-.331,.073,.078,0,.002]]);
  buckle(knee,{group,part},0,-.348,.08,.047,.033,s*.065);
  // Heel and toe are integrated into a continuous last and sole.
  oval(foot,paint,C.boot,14,[[-.127,.079,.14,0,.045],[-.103,.083,.143,0,.046],[-.066,.082,.14,0,.046],[-.029,.078,.112,0,.029],[.015,.067,.084,0,.012],[.071,.064,.068,0,0]]);
  oval(foot,paint,C.sole,14,[[-.131,.08,.143,0,.045],[-.126,.084,.147,0,.045],[-.103,.085,.147,0,.045],[-.098,.083,.144,0,.045]]);
  // Distinct toe box and instep, with the lapped seam visible from above.
  const vamp=group(foot,[0,-.063,.11]);vamp.rotation.x=-.24;
  oval(vamp,paint,C.flap,12,[[-.027,.072,.073],[-.015,.075,.078],[.007,.071,.075],[.023,.06,.063],[.032,.045,.049]]);
  return {hip,knee,foot};
}
function arm(torso,s,kit){
  const {group,material:paint}=kit;
  const shoulder=group(torso,[s*.238,.689,0]),elbow=group(shoulder,[s*.049,-.302,.009]);
  oval(shoulder,paint,C.coat,12,[[-.31,.066,.065,s*.051,.012],[-.262,.077,.074,s*.043,.012],[-.22,.087,.075,s*.035,.007],[-.186,.08,.084,s*.026],[-.108,.092,.094,s*.016],[0,.10,.10], [.049,.075,.078,-s*.007],[.076,.032,.045,-s*.018]],
    (si,co,y,w,d,x,z)=>{const cover=s===1?Math.min(1,Math.max(0,(y+.14)/.14)):0;return [x+si*w*(1-.38*cover),y-.038*cover,z+co*d*(1-.33*cover)];});
  oval(shoulder,paint,C.linen,12,[[-.322,.067,.067,s*.052,.014],[-.315,.079,.077,s*.051,.013],[-.287,.083,.08,s*.047,.011],[-.255,.08,.078,s*.043,.011],[-.249,.071,.071,s*.043,.01]],
    (si,co,y,w,d,x,z)=>[x+w*si,y-.010*si*s+.004*co,z+d*co]);
  oval(elbow,paint,C.skin,12,[[-.228,.043,.047,s*.023,.013],[-.185,.047,.05,s*.017,.009],[-.117,.061,.064,s*.01,.005],[-.072,.063,.067,s*.006,.004],[.018,.06,.062],[.043,.054,.054]]);
  // Connected cloth with a shallow helical winding. No freestanding
  // rings: grazing views show a continuous line of bandage.
  const wraps=[];
  for(let j=0;j<=12;j++){
    const t=j/12,y=-.245+t*.14,rad=.048+t*.015;
    const relief=[0,.0012,.0027,.0011][j%4];
    wraps.push([y,rad+relief,rad+.003+relief,s*(.024-.015*t),.012-.007*t]);
  }
  oval(elbow,paint,C.linen,12,wraps,(si,co,y,w,d,x,z,j)=>[x+si*w,y+(j>0&&j<12?.008*si*s:0),co*d+z]);
  // Curved fingerless glove. Four subtly unequal fingers hang in a loose arc;
  // they share the rigid hand joint while the elbow still articulates normally.
  const hand=group(elbow,[s*.025,-.232,.013]);
  oval(hand,paint,C.leather,12,[[-.121,.046,.031,s*.014,.004],[-.098,.05,.036,s*.011,.003],[-.062,.046,.039,s*.005],[-.024,.041,.036], [.013,.047,.046]],(si,co,y,w,d,x,z)=>[x+si*w,y,z+co*d]);
  oval(hand,paint,C.flap,12,[[-.034,.047,.042,s*.003],[-.028,.051,.048],[-.008,.053,.048],[.002,.048,.046]]);
  for(let i=0;i<4;i++){
    const fx=s*(-.022+i*.019),len=[.066,.076,.071,.055][i],fz=.007-.006*i;
    oval(hand,paint,C.skin,7,[[-.109-len,.005,.006,fx+s*.008,fz+.019],[-.096-len,.0095,.011,fx+s*.009,fz+.019],[-.116-len*.34,.0108,.013,fx+s*.012,fz+.01],[-.104,.012,.015,fx+s*.009,fz]]);
  }
  const thumb=group(hand,[-s*.027,-.052,.019]);thumb.rotation.z=-s*.29;
  oval(thumb,paint,C.leather,8,[[-.049,.019,.021],[-.026,.022,.024],[.011,.018,.019]]);
  oval(thumb,paint,C.skin,8,[[-.092,.007,.009,-s*.004,.018],[-.082,.014,.016,-s*.005,.018],[-.059,.016,.017,0,.013],[-.04,.018,.02]]);
  if(s===1){
    // The braced shoulder is on the opposite side to the pouch. The cap
    // slopes outward, wraps around the arm, and never covers up the scarf.
    const top=(si,co,y,w,d,x,z)=>[x+si*w,y-.040*si*s-.010*Math.abs(co),z+co*d];
    oval(shoulder,paint,C.brass,14,[[-.092,.102,.108,s*.017],[-.079,.115,.12,s*.015],[-.060,.111,.114,s*.015]],top);
    oval(shoulder,paint,C.flap,14,[[-.079,.111,.118,s*.015],[-.060,.114,.119,s*.014],[-.009,.115,.121,s*.005],[.046,.092,.1,-s*.011],[.078,.041,.073,-s*.028],[.082,.018,.038,-s*.034]],top);
    kit.part(shoulder,'shard',C.brassLight,[-.025,-.015,.114],[.012,.012,.006]);
  }
  return {arm:shoulder,forearm:elbow};
}
function jacket(torso,kit){
  const {group,part,material:paint}=kit;
  oval(torso,paint,C.coat,20,[[.149,.195,.138],[.184,.184,.13],[.28,.173,.126],[.39,.182,.134],[.518,.215,.151],[.602,.236,.143],[.665,.246,.129],[.706,.195,.105],[.732,.112,.084]]);
  // Each coat side is separately cut from the same pattern. The open
  // slits really expose the legs; the cream edge turns upwards into each V.
  for(const s of [-1,1]){
    const pattern=(j,y,w,d,gap,ext=false)=>{
      const a=gap+j*(Math.PI-2*gap);
      const f=Math.cos(a),side=Math.sin(a);
      return [s*side*w,y-.015*side+(ext?.001:0),f*d];
    };
    // Outer cloth goes over the front and back of each thigh.
    const panel=(hues,rows)=>{
      const steps=11,ring=2*(steps+1);
      return lathe(torso,paint,hues,ring,rows,(a,[y,w,d,gap],j,k)=>{
        // Loop around the outer and inner skin of this panel; the reverse
        // order on the mirrored half preserves the outward face winding.
        const i=s===1?k:ring-1-k;
        const outer=i<=steps,t=outer?i/steps:(ring-1-i)/steps;
        return pattern(t,y,w-(outer?0:.005),d-(outer?0:.005),gap,outer);
      });
    };
    panel(C.linen,[[-.092,.253,.163,.154],[-.088,.254,.164,.151],[-.066,.25,.163,.138],[-.043,.248,.162,.134],[.067,.224,.152,.058],[.175,.192,.136,.025]]);
    panel(C.coat,[[-.072,.252,.166,.231],[-.048,.251,.165,.211],[.062,.227,.155,.118],[.174,.195,.139,.051]]);
  }
  const front=[[0,.705,.095,.086],[0,.643,.135,.08],[0,.564,.153,.061],[0,.481,.157,.038],[0,.294,.136,.022],[0,.159,.141,.023]];
  tape(torso,paint,C.linen,front.map(([x,y,z,w])=>[x,y,z,w,.005]));
  for(const s of [-1,1]){
    const upper=group(torso,[0,0,0]);
    tape(upper,paint,C.lapel,[[s*.13,.734,.071,.056,.018],[s*.143,.682,.092,.052,.015],[s*.117,.606,.12,.042,.017],[s*.08,.55,.145,.035,.012],[s*.041,.49,.153,.012,.008]]);
    tape(upper,paint,C.linen,[[s*.126,.794,.055,.042,.011],[s*.137,.779,.072,.052,.013],[s*.141,.732,.091,.041,.012],[s*.117,.65,.122,.037,.012],[s*.091,.598,.142,.014,.005]]);
  }
  // Continuous collar rising along the nape, low and open in front.
  oval(torso,paint,C.linen,16,[[.692,.109,.088],[.723,.126,.093],[.759,.133,.104],[.786,.13,.101]],
    (si,co,y,w,d)=>[si*w,y-.082*Math.max(0,co)**3+.025*Math.max(0,-co),co*d]);
  oval(torso,paint,C.skin,16,[[.712,.077,.071],[.763,.074,.064],[.835,.066,.061,0,.009],[.895,.073,.064,0,.019]]);
  // Asymmetric neckerchief. The deep, folded point is continuous with
  // the rim at the neck (a three-dimensional drape, not a triangular badge).
  const kerchief=(si,co,y,w,d,x,z,j,a)=>{
    const front=Math.max(0,co),fall=(1-j/5)*.102*Math.pow(front,3.3);
    return [si*w+.011*front*(1-j/5),y-fall+.012*si-.006*Math.cos(a*2+.5),co*(d+.025*(1-j/5)*front + .022*Math.max(0,-co))+.012*front];
  };
  oval(torso,paint,C.scarf,22,[[.655,.107,.145],[.676,.115,.146],[.696,.122,.137],[.712,.120,.124],[.73,.112,.108],[.748,.093,.092]],kerchief);
  // The wide back of the same neckerchief turns down over the rear yoke
  // below the pale standing collar instead of clipping through its edge.
  tape(torso,paint,C.scarf,[[0,.744,-.091,.104,.015],[-.003,.722,-.106,.117,.017],[-.004,.695,-.115,.135,.018],[-.003,.675,-.125,.126,.016],[.002,.649,-.137,.073,.012],[.006,.637,-.141,.022,.005]],true);
  const across=[[.169,.723,.073,.029,.009],[.163,.678,.115,.034,.011],[.119,.589,.149,.035,.011],[.037,.499,.168,.035,.012],[-.053,.409,.15,.035,.011],[-.133,.322,.101,.034,.01],[-.168,.279,.061,.029,.008],[-.18,.213,.019,.018,.008]];
  tape(torso,paint,C.leather,across);
  tape(torso,paint,C.leather,[[.169,.718,-.08,.031,.01],[.147,.668,-.122,.034,.01],[.069,.534,-.155,.034,.012],[-.034,.426,-.149,.035,.011],[-.145,.308,-.085,.034,.008],[-.182,.212,-.022,.02,.008]],true);
  buckle(torso,kit,.066,.533,.182,.067,.065,-.74);
  oval(torso,paint,C.leather,18,[[.164,.190,.14],[.174,.194,.144],[.222,.184,.135],[.229,.18,.131]],(si,co,y,w,d)=>[si*w,y+.008*si,co*d]);
  buckle(torso,kit,.009,.193,.15,.084,.059,-.016);
  for(const s of [-1,1]){const loop=group(torso,[s*.108,.195,.112]);loop.rotation.y=s*.67;
    part(loop,'box',C.edge,[0,0,.003],[.017,.075,.014]);}
  const bag=group(torso,[-.169,.09,.099]);bag.rotation.y=-.60;bag.rotation.z=-.10;
  oval(bag,paint,C.leather,10,[[-.084,.052,.029],[-.077,.066,.043],[-.037,.069,.048],[.051,.066,.044],[.073,.062,.038]]);
  tape(bag,paint,C.flap,[[0,.073,.02,.052,.014],[0,.067,.044,.063,.014],[.002,.04,.052,.06,.008],[.004,.008,.051,.04,.008],[.004,-.003,.05,.015,.003]]);
  part(bag,'shard',C.brassLight,[.004,.014,.059],[.009,.009,.005]);
  const compass=group(torso,[-.084,.058,.15]);compass.rotation.z=-.1;
  const discs=[[C.brass,.042,.014,.004],[C.sole,.035,.008,.014],[C.linen,.0305,.006,.019]];
  for(const [color,r,h,z] of discs){const disc=part(compass,'cylinder',color,[0,0,z],[r,h,r]);disc.rotation.x=Math.PI/2;}
  for(const [angle,col] of [[-.42,C.needle],[1.15,C.brass]]){const needle=part(compass,'crystal',col,[0,0,.023],[.005,.028,.003]);needle.rotation.z=angle;}
  part(compass,'box',C.brass,[0,.052,.003],[.016,.032,.012]);
}
function travelSword(torso,forearm,kit){
  const {group,material:paint}=kit;
  const carrier=group(torso,[.222,.176,.082]);carrier.rotation.z=.12;carrier.rotation.x=.32;
  oval(carrier,paint,C.leather,10,[[-.385,.009,.012],[-.357,.029,.015],[-.31,.035,.019],[-.07,.039,.02],[0,.04,.021]]);
  oval(carrier,paint,C.brass,10,[[-.39,.004,.008],[-.377,.019,.013],[-.34,.029,.015]]);
  oval(carrier,paint,C.brass,10,[[-.025,.042,.024],[0,.043,.025]]);
  const sheathed=group(carrier),gear=group(forearm,[.026,-.315,.059]);
  function handle(h){
    oval(h,paint,C.brass,10,[[0,.047,.023],[.01,.051,.024],[.021,.043,.022]]);
    oval(h,paint,C.leather,9,[[.014,.018,.017],[.024,.018,.016],[.151,.015,.014],[.17,.017,.014]]);
    for(let i=0;i<4;i++)oval(h,paint,C.flap,8,[[.04+i*.025,.019-i*.0006,.018-i*.0006],[.046+i*.025,.019-i*.0006,.018-i*.0006]]);
    oval(h,paint,C.brassLight,10,[[.156,.016,.016],[.166,.024,.02],[.182,.022,.019],[.188,.013,.012]]);
  }
  handle(sheathed);const drawn=group(gear,[0,-.088,.007]);drawn.rotation.x=Math.PI;
  handle(drawn);oval(drawn,paint,'#bac2b2',4,[[-.491,.001,.001],[-.415,.031,.007],[-.034,.032,.011],[.003,.028,.009]]);
  gear.visible=false;
  return {gear,sheathed};
}
export function buildAtlasGuardian(kit){
  const {group}=kit,root=group(),model=group(root),torso=group(model,[0,1.008,0]),head=group(torso,[0,1.002,.003]);
  jacket(torso,kit);sculptGuardianPortrait(head,kit);
  const l=leg(model,-1,kit),r=leg(model,1,kit),a=arm(torso,-1,kit),b=arm(torso,1,kit);
  a.arm.rotation.z=-.072;b.arm.rotation.z=.072;
  a.forearm.rotation.x=-.061;b.forearm.rotation.x=-.07;
  // The heritage motion API includes cloak anchors for each class. Only the
  // scarf moves with the torso here; do not conjure a cape absent in the art.
  const cloak=group(torso,[0,.706,-.078]),cloakTip=group(cloak,[0,-.054,-.012]);
  const {gear,sheathed}=travelSword(torso,b.forearm,kit);
  const rig={type:'guardian',torso,head,left:l.hip,right:r.hip,kneeL:l.knee,kneeR:r.knee,footL:l.foot,footR:r.foot,
    armL:a.arm,armR:b.arm,forearmL:a.forearm,forearmR:b.forearm,cloak,cloakTip,scarf:null,gear,sheathed};
  return {root,model,rig};
}
