// Authored in metres, with +Z forward. These shaped volumes use the same
// joint-local batching and ownership rules as the rest of the playable rig.
import * as T from 'three';

function mesh(parent,paint,color,pos,indices) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
  g.setIndex(indices);g.computeVertexNormals();
  const m=new T.Mesh(g,paint(color));
  m.userData.ownGeometry=true;m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
// Rings can vary in height, eccentricity, depth and outline for each angle.
// Start and end rings are closed and use the same winding as the outside.
export function lathe(parent,paint,color,count,rows,shape) {
  const v=[],ix=[];
  for(let j=0;j<rows.length;j++) for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count;
    const [x,y,z]=shape(a,rows[j],j,i);
    v.push(x,y,z);
    if(j){const l=(j-1)*count+i,r=(j-1)*count+(i+1)%count;ix.push(l,r,l+count,r,r+count,l+count);}
  }
  const end=(rows.length-1)*count;
  for(let i=1;i<count-1;i++)ix.push(0,i+1,i,end,end+i,end+i+1);
  return mesh(parent,paint,color,v,ix);
}
// A folded fabric panel or carved hair lock with a raised middle ridge,
// defined by successive cross-sections [x, y, z, width, relief].
export function ribbon(parent,paint,color,rows,flip=false){
  const v=[],ix=[];
  rows.forEach(([x,y,z,w,r],i)=>{
    v.push(x-w,y,z,x,y,z+r,x+w,y,z);
    if(i){const k=(i-1)*3;
      for(let h=0;h<2;h++){const a=k+h,b=a+1,c=a+3,d=b+3;ix.push(a,c,b,b,c,d);}}
  });
  // Vertical rows run top to bottom; the first triangles face +Z.
  if(flip)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  return mesh(parent,paint,color,v,ix);
}

export const EXPEDITION_COLORS = {
  guardian:{skin:'#b98161',shadow:'#835449',hair:'#302a2b',hairLight:'#594035',ink:'#202b30',eyes:'#427c77',cloth:'#235052',clothLight:'#567674',dark:'#263d3d',boot:'#533d31',metal:'#5c7875',shine:'#c8b786',trim:'#c89551',rim:'#865635',glow:'#8ddfc7',scarf:'#a55136',line:'#e6c18a'},
  ranger:{skin:'#ae7555',shadow:'#814e3c',hair:'#332b28',hairLight:'#684731',ink:'#26312a',eyes:'#8aab63',cloth:'#505d37',clothLight:'#839262',dark:'#334136',boot:'#563e32',metal:'#777d55',shine:'#d3c691',trim:'#c19961',rim:'#855a3d',glow:'#d6ec9a',scarf:'#b7743f',line:'#ded4ac'},
  mage:{skin:'#a9756b',shadow:'#7d4f4c',hair:'#6b5667',hairLight:'#b097a1',ink:'#2e263b',eyes:'#709eaf',cloth:'#51485f',clothLight:'#847388',dark:'#373545',boot:'#483b46',metal:'#77738e',shine:'#d1c6b0',trim:'#c4a281',rim:'#775668',glow:'#9ce0d5',scarf:'#6a8687',line:'#ead5b1'}
};
export function expeditionHead(head,p,part,group,paint,type,carving){
  // A cheek-led, tapered jaw with a flattened plane for inset eyes.
  lathe(head,paint,p.skin,16,[[-.235,.073,.079,.05],[-.191,.148,.132,.048],[-.124,.211,.173,.028],[-.045,.245,.196,.017],[.035,.247,.21,.012],[.142,.239,.224,0],[.223,.209,.20,-.006],[.285,.143,.156,-.01],[.31,.035,.04,-.01]],
    (a,[y,x,z,off])=>[Math.sin(a)*x,y,Math.min(.89,Math.cos(a))*z+off]);
  for(const s of [-1,1]) {
    const ear=part(head,'round',p.skin,[s*.228,-.03,-.028],[.049,.077,.047]);ear.rotation.z=-s*.21;
    part(head,'round',p.shadow,[s*.251,-.039,-.005],[.021,.039,.025]);
    // Kept small: bright whites and oversized dots read as a mask at distance.
    const mage=type==='mage',scout=type==='ranger';
    const eye=group(head,[s*(mage?.101:scout?.094:.09),mage?.032:.026,.195]);
    eye.rotation.y=s*.23;eye.rotation.z=s*(scout?.105:mage?.078:-.018);
    eye.scale.set(mage?1.09:scout?.96:1,mage?1.11:scout?.84:.88,1);
    const almond=[[-.053,.003],[-.032,.024],[.024,.024],[.056,.007],[.036,-.012],[-.026,-.017]];
    carving(eye,paint,p.ink,almond,0,.008,.001);
    carving(eye,paint,'#dfd4b8',[[-.044,.001],[-.025,.013],[.026,.014],[.045,.004],[.025,-.008],[-.024,-.01]],.009,.003,0);
    part(eye,'round',p.eyes,[0,.003,.014],[.016,.017,.004]);part(eye,'round',p.ink,[-.002,.006,.018],[.008,.012,.003]);
    part(eye,'shard','#f6dec1',[-.006,.009,.022],[.003,.003,.002]);
    const brow=group(head,[s*.096,.074,.195]);brow.rotation.y=s*.27;brow.rotation.z=s*(mage?.035:scout?.22:.12);brow.scale.y=mage?.68:scout?.82:1.2;
    carving(brow,paint,p.hair,[[-.057,-.01],[-.045,.012],[.015,.023],[.061,.001],[.032,.003],[-.021,.003]],0,.014,.001);
    const cheek=group(head,[s*.152,-.064,.16]);cheek.rotation.y=s*.44;
    for(let i=0;i<(scout?5:0);i++)part(cheek,'shard',p.shadow,[(i-1)*.016,(i%2)*.009,0],[.004,.003,.003]);
  }
  ribbon(head,paint,p.skin,[[0,.044,.19,.028,.015],[.001,-.043,.19,.021,.035],[.001,-.073,.19,.029,.044],[.002,-.084,.185,.025,.018]]);
  carving(head,paint,p.shadow,[[-.044,-.14],[-.015,-.141],[.006,-.138],[.047,-.132],[.027,-.145],[-.013,-.15]],.186,.009,.001);
  // The scalp descends to the nape, not across the face. Locks lie on its
  // tangent plane instead of reading as floating flat polygons in profile.
  lathe(head,paint,p.hair,16,[0,.33,.63,.85,1],(a,t)=>{
    const f=(1+Math.cos(a))*.5,edge=-.18+.349*f*f;
    const taper=1-.2*Math.max(0,-Math.cos(a))*(1-t)**3;
    const r=Math.cos(t*Math.PI*.485)*taper,y=edge+( .339-edge)*Math.sin(t*Math.PI*.5);
    return [Math.sin(a)*.259*r,y,Math.cos(a)*.229*r-.017];
  });
  for(const s of [-1,1]) {
    const lock=group(head,[s*.211,.111,.07]);lock.rotation.y=s*.93;
    ribbon(lock,paint,p.hair,[[0,.091,0,.048,.018],[s*.008,-.012,.024,.043,.024],[s*.019,-.129,.019,.032,.016],[s*.017,-.191,.009,.004,0]]);
  }
  for(let i=0;i<4;i++){const x=-.15+i*.086*(type==='ranger'?.87:1);
    ribbon(head,paint,i===1?p.hairLight:p.hair,[[x+.087,.171,.134,.036,.012],[x+.043,.151,.177,.049,.019],[x-.003,.127,.207,.044,.016],[x-.03,.089+(i%2)*.028,.209,.003,0]]);
  }
  if(type==='guardian'){
    // Short russet beard sculpted around the jaw; it dips below the mouth
    // in front, rises along the ears and silhouettes the chin from profile.
    lathe(head,paint,'#524034',20,[0,.38,.76,1],(a,t)=>{
      const f=Math.max(0,Math.cos(a)),top=-.042-.119*f**3;
      const y=-.248+(top+.248)*t;
      const radii=.091+.17*Math.sin(t*Math.PI*.48);
      return [Math.sin(a)*radii,y,Math.cos(a)*(.087+.107*t)+.036];
    });
    for(const j of [-1,1]){
      const stache=group(head,[j*.035,-.111,.195]);stache.rotation.y=j*.25;stache.rotation.z=-j*.19;
      ribbon(stache,paint,'#584032',[[0,.012,.003,.026,.008],[0,.003,.011,.038,.008],[j*.004,-.011,.005,.027,.006]]);
    }
    const chin=group(head,[.016,-.2,.195]);chin.rotation.z=-.08;
    ribbon(chin,paint,'#766452',[[0,.015,.001,.006,.002],[0,-.008,-.009,.006,.002],[0,-.029,-.031,.002,.001]]);
    // Three subtle tapered ridges prevent the nape from reading as a
    // cylinder in the back view. Back-facing ribbons stay under the brim.
    const nape=group(head,[0,.026,-.226]);nape.rotation.y=Math.PI;
    for(let i=-1;i<=1;i++){
      const x=i*.084;
      ribbon(nape,paint,i===0?'#423732':'#3e3231',[[x+.022,.089,.012,.021,.006],[x+.012,.027,.015,.027,.007],[x-.006,-.075,.007,.023,.006],[x-.012,-.158,-.008,.002,.002]]);
    }
  }else if(type==='mage'){
    for(const j of [-1,1]){
      const hanging=group(head,[j*.254,-.102,.043]);hanging.rotation.y=j*.5;
      part(hanging,'crystal',p.trim,[0,0,0],[.019,.021,.016]);
      part(hanging,'crystal',p.glow,[0,-.051,0],[.022,.05,.014]);
    }
  }
  if(type==='ranger'){
    // The scout wraps a loden cowl around the head and neck. Its folded
    // crown and left temple pin contrast with the guardian's wide hat.
    lathe(head,paint,p.clothLight,20,[0,.23,.47,.64,.79,.91,1],(a,t)=>{
      const f=(1+Math.cos(a))*.5,edge=-.25+.422*f*f*f;
      const y=edge+(.382-edge)*t;
      const u=Math.max(0,(y-.136)/.246),r=Math.sqrt(Math.max(.002,1-u*u));
      return [Math.sin(a)*.292*r-.035*t*t,y,Math.cos(a)*.264*r-.02-.051*t*t];
    });
    lathe(head,paint,p.dark,16,[[0,.283,.259],[1,.285,.261]],(a,[t,x,z])=>{
      const f=(1+Math.cos(a))*.5;
      return [Math.sin(a)*x,-.25+.422*f*f*f+t*.027,Math.cos(a)*z-.026];
    });
    const pin=group(head,[-.229,.149,.105]);pin.rotation.z=.62;pin.rotation.y=-.75;
    ribbon(pin,paint,p.trim,[[-.012,.162,.01,.002,.001],[-.005,.11,.018,.022,.009],[.006,.055,.023,.028,.01],[.007,0,.021,.009,.003]]);
    part(pin,'crystal',p.glow,[.006,-.003,.026],[.021,.023,.009]);
  }else if(type==='mage'){
    // Pointed night-hood, broad at the back with an open face.
    lathe(head,paint,p.cloth,20,[0,.23,.44,.62,.78,.9,1],(a,t)=>{
      const f=(1+Math.cos(a))*.5,bd=-.292+.527*f**3;
      const y=bd+(.462-bd)*t,u=Math.max(0,(y-.144)/.318);
      const r=Math.sqrt(Math.max(.002,1-u*u));
      return [Math.sin(a)*.311*r+t*t*.045,y,Math.cos(a)*.284*r-.012-t*t*.065];
    });
    for(const side of [-1,1]){
      const g=group(head,[side*.215,.054,.124]);g.rotation.y=side*.69;
      ribbon(g,paint,p.clothLight,[[0,.162,0,.044,.015],[side*.012,.05,.066,.046,.022],[side*.013,-.14,.054,.043,.011],[side*.025,-.238,.034,.009,0]]);
    }
  }else{
    // A weather-beaten field hat for the guardian, a turned-up scout brim
    // for the ranger. Its underside is actual geometry visible from below.
    const n=24;
    const brim=(a,t)=>{const s=Math.sin(a),c=Math.cos(a),w=t[0];return [s*(.237+.185*w),.15 + .035*c + w*(.102*Math.max(0,-s)**2-.058*Math.max(0,c)+.018*s)-t[1],c*(.216+.153*w)-.013]};
    lathe(head,paint,'#493b31',n,[[0,.02],[1,.02],[1,0],[0,0]],brim);
    lathe(head,paint,p.trim,n,[[.948,.017],[1.002,.017],[1.002,.005],[.948,.005]],brim);
    lathe(head,paint,'#71533b',n,[[.17,.24,.226],[.235,.229,.215],[.335,.201,.188],[.367,.144,.121],[.356,.035,.024]],(a,[y,x,z])=>[Math.sin(a)*x-.011,y-.022*Math.cos(2*a)+.012*Math.sin(a),Math.cos(a)*z-.021]);
    lathe(head,paint,p.rim,n,[[.178,.246,.23],[.215,.239,.225],[.226,.234,.221]],(a,[y,x,z])=>[Math.sin(a)*x-.011,y+.018*Math.cos(a),Math.cos(a)*z-.021]);
    const adorn=group(head,[-.226,.21,.031]);adorn.scale.setScalar(.66);adorn.rotation.z=.72;adorn.rotation.y=-.67;
    ribbon(adorn,paint,'#86988b',[[0,.281,-.009,.002,0],[-.012,.187,.027,.042,.02],[-.003,.104,.02,.041,.016],[.008,.028,0,.024,.014],[.005,-.031,0,.003,0]]);
    part(adorn,'crystal',p.trim,[.007,.023,.028],[.027,.035,.011]);
  }
}

export function expeditionCoat(torso,p,part,group,paint,type,profile,carving) {
  const ranger=type==='ranger',mage=type==='mage';
  // Four large value groups: shoulder yoke, fitted coat, leather waist,
  // and split skirt. No decal textures or alpha sorting.
  profile(torso,[[-.18,.265,.157],[-.10,.292,.171],[.1,.251,.165],[.34,.28,.178],[.54,.326,.186],[.655,.285,.157],[.72,.131,.103]],paint,p.cloth,14);
  const skirt=(a,[y,rx,rz],j)=>{const side=Math.sin(a),front=Math.cos(a),fold=1+.037*Math.cos(7*a);return [side*rx*fold,y+(j===0?.105*Math.abs(front)**9:0),front*rz*fold];};
  lathe(torso,paint,p.cloth,16,[[mage?-.435:-.252,.325,.199],[-.099,.303,.179],[.075,.249,.153]],skirt);
  lathe(torso,paint,p.clothLight,16,[[mage?-.436:-.253,.328,.201],[mage?-.410:-.232,.325,.20]],(a,row)=>skirt(a,row,0));
  // Wound scarf / hood collar, with one accent and an asymmetric knot.
  lathe(torso,paint,p.scarf,16,[[.553,.249,.172],[.616,.236,.184],[.679,.206,.158],[.737,.158,.127]],(a,[y,x,z])=>[Math.sin(a)*x,y+.037*Math.sin(a+.52)+.014*Math.cos(2*a),Math.cos(a)*z+.018]);
  const scarf=group(torso,[.145,.604,.128]);scarf.rotation.y=.32;
  ribbon(scarf,paint,p.scarf,[[0,.049,.025,.074,.018],[.011,-.033,.061,.061,.027],[.028,-.14,.073,.05,.014],[.048,-.23,.067,.03,.012],[.056,-.245,.06,.006,.003]]);
  // Cross-woven lapel, button placket and flapped breast pocket: subtle
  // tailoring rather than luminous armour on a walking cartographer.
  ribbon(torso,paint,p.clothLight,[[.104,.531,.151,.04,.013],[.076,.465,.18,.042,.01],[.018,.349,.19,.034,.009],[-.064,.145,.166,.014,.006]]);
  for(const [x,y,z] of [[-.008,.29,.193],[-.041,.207,.179],[-.066,.131,.169]])
    part(torso,'round',p.trim,[x,y,z],[.012,.012,.006]);
  const pocket=group(torso,[.151,.34,.151]);pocket.rotation.y=.48;pocket.rotation.z=-.065;
  ribbon(pocket,paint,p.clothLight,[[0,.061,0,.067,.008],[0,.015,.014,.064,.009],[.004,-.052,.009,.055,.004]]);
  ribbon(pocket,paint,p.cloth,[[0,.058,.01,.069,.009],[0,.032,.023,.067,.009],[.001,.009,.02,.02,.004]]);
  const clasp=part(torso,'crystal',p.trim,[-.167,.559,.167],[.047,.052,.027]);clasp.rotation.z=.25;
  // Crossbody harness follows the curvature of the chest; the fold faces
  // the camera while the strap edges tuck beneath the sash.
  ribbon(torso,paint,p.boot,[[-.243,.636,.106,.047,.008],[-.19,.538,.158,.051,.009],[-.078,.413,.189,.054,.009],[.054,.286,.189,.054,.008],[.16,.179,.153,.05,.011],[.241,.08,.084,.04,.005]]);
  const buckle=group(torso,[-.064,.397,.21]);buckle.rotation.z=-.76;
  carving(buckle,paint,p.trim,[[-.053,-.04],[.053,-.04],[.053,.04],[-.053,.04]],0,.012,0);
  carving(buckle,paint,p.boot,[[-.036,-.023],[.036,-.023],[.036,.023],[-.036,.023]],.013,.004,0);
  profile(torso,[[-.018,.287,.187],[.038,.291,.193],[.09,.272,.18]],paint,p.boot,14);
  const bag=group(torso,[.227,-.038,.099]);bag.rotation.y=.62;bag.rotation.z=-.14;
  profile(bag,[[-.109,.087,.043],[-.073,.111,.057],[.059,.106,.052],[.087,.083,.032]],paint,p.rim,10);
  carving(bag,paint,p.boot,[[-.091,.064],[.091,.064],[.082,-.011],[.013,-.052],[-.077,-.02]],.04,.013,.003);
  part(bag,'crystal',p.trim,[.015,-.024,.065],[.014,.014,.007]);
  // Standing collar, class-specific stitched motif or enamel details.
  for(const side of [-1,1]){
    const tab=group(torso,[side*.214,.296,.095]);tab.rotation.y=side*.72;
    ribbon(tab,paint,p.clothLight,[[0,.119,0,.036,.006],[side*.021,.045,.014,.031,.006],[side*.034,-.302,.022,.024,.005],[side*.043,-.451,.014,.008,.002]]);
  }
  if(mage){
    // A contrasting full-length stole, folded over the robe and shorter
    // than the legs. This keeps the three figures distinct in silhouette.
    for(const side of [-1,1]){
      const strip=group(torso,[side*.183,.152,.111]);strip.rotation.y=side*.44;
      ribbon(strip,paint,'#857189',[[0,.401,.021,.064,.015],[-side*.03,.242,.064,.057,.013],[-side*.021,.033,.066,.046,.009],[side*.024,-.253,.05,.046,.009],[side*.046,-.463,.041,.043,.009],[side*.047,-.492,.047,.002,.002]]);
      ribbon(strip,paint,p.trim,[[side*.037,-.363,.062,.005,.002],[side*.049,-.428,.06,.005,.002],[side*.048,-.457,.063,.009,.003]]);
    }
  }
  if(ranger){
    const wrap=group(torso,[-.169,.504,-.019]);wrap.rotation.z=-.24;
    profile(wrap,[[-.124,.135,.166],[-.035,.182,.197],[.053,.141,.176],[.101,.107,.153]],paint,'#829169',12);
  }
  if(mage){const brooch=group(torso,[.129,.411,.164]);brooch.rotation.y=.23;
    part(brooch,'crystal',p.trim,[0,0,0],[.057,.069,.015]);part(brooch,'crystal',p.glow,[0,0,.014],[.034,.048,.014],true);}
  // Only the ranger's long end is articulated separately (legacy rig API).
  return ranger?scarf:null;
}

export function expeditionCloak(torso,p,group,paint,type,part) {
  const cloak=group(torso,[0,.61,-.138]),cloakTip=group(cloak,[0,-.395,-.041]);
  const mage=type==='mage',ranger=type==='ranger';
  // A continuous open bell from the clavicles around the back; unlike a
  // flat trapezoid it reads in silhouette from the side and above.
  function drape(parent,rows){
    const n=16,pos=[],idx=[];
    for(let j=0;j<rows.length;j++){const [y,w,d,f,t]=rows[j];
      for(let i=0;i<=n;i++){const a=(i/n-.5)*Math.PI*1.19;
        const ripple=Math.cos(a*6+.4)*.022*f,arch=Math.abs(Math.sin(a));
        pos.push(Math.sin(a)*(w+ripple),y+.055*t*arch+.015*t*Math.cos(a*4),
          -Math.cos(a)*(d+ripple)-.006+arch*.05);
        if(i&&j){const b=j*(n+1)+i;idx.push(b-n-2,b-n-1,b,b-n-2,b,b-1);}
      }}
    // Double authored faces: back is visible walking away; inside is visible
    // between legs and when the cloth twists. Normals stay correct on both.
    const half=pos.length/3,front=idx.slice();pos.push(...pos);
    for(let k=0;k<front.length;k+=3)idx.push(front[k]+half,front[k+2]+half,front[k+1]+half);
    return mesh(parent,paint,p.dark,pos,idx);
  }
  const w=mage?.398:ranger?.342:.37;
  drape(cloak,[[.064,.174,.078,0,0],[-.028,.308,.118,.28,.29],[-.16,.325,.148,.68,.64],[-.395,w,.194,1,1]]);
  drape(cloakTip,[[0,w,.153,1,1],[-.14,w+.014,.182,1.2,1],[mage?-.522:-.323,w*.965,.221,1.4,1.6]]);
  // Signatures seen from behind: worn leather pack with folded flap,
  // rolled map/bedroll, and contrasting lashings; all batch into one joint.
  const pack=group(cloak,[.035,-.173,-.163]);pack.rotation.y=Math.PI;pack.rotation.z=-.08;
  const rings=[[-.177,.115,.053],[-.14,.151,.076],[.075,.152,.08],[.123,.13,.068]];
  lathe(pack,paint,p.boot,10,rings,(a,[y,x,z])=>[Math.sin(a)*x,y,Math.cos(a)*z]);
  ribbon(pack,paint,p.rim,[[0,.12,.052,.127,.018],[0,.082,.083,.137,.012],[0,.007,.097,.13,.012],[0,-.034,.095,.082,.008]]);
  for(const s of [-1,1]){ribbon(pack,paint,p.boot,[[s*.083,.092,.092,.016,.006],[s*.081,-.116,.081,.016,.006],[s*.078,-.138,.069,.016,.004]]);
    part(pack,'box',p.trim,[s*.082,-.058,.094],[.04,.021,.011]);}
  const roll=group(pack,[0,.16,.018]);roll.rotation.z=Math.PI*.5+.07;
  part(roll,'cylinder',mage?p.clothLight:'#a79c74',[0,0,0],[.065,.385,.065]);
  for(const s of [-1,1]){part(roll,'cylinder',p.boot,[0,s*.118,0],[.069,.025,.069]);part(roll,'cylinder',p.rim,[0,s*.195,0],[.034,.006,.034]);}
  return {cloak,cloakTip};
}
