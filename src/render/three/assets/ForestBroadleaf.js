import * as THREE from 'three';

// Static, vertex-coloured trees: all boughs, wood and foliage of each species
// are baked into one mesh so the terrain renderer can instance them together.
const TAU = Math.PI * 2;
const vec = p => new THREE.Vector3(...p);
const ramp = entries => entries.map(v => new THREE.Color(v));
function makePainter() {
  const positions = [], colors = [];
  const c = new THREE.Color();
  const face = (a,b,d,color,shade=1) => {
    positions.push(...a,...b,...d);
    c.copy(color).multiplyScalar(shade);
    for (let i=0;i<3;i++) colors.push(c.r,c.g,c.b);
  };
  function branch(a,b,r0,r1,tones,sides=7,seed=0) {
    const p=vec(a),q=vec(b),t=q.clone().sub(p).normalize();
    const helper=Math.abs(t.y)>.88?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
    const u=helper.cross(t).normalize(),v=t.clone().cross(u).normalize();
    const ring=(point,radius)=>Array.from({length:sides},(_,i)=>{
      const angle=TAU*i/sides;
      return point.clone().addScaledVector(u,radius*Math.cos(angle)).addScaledVector(v,radius*Math.sin(angle)).toArray();
    });
    const low=ring(p,r0),high=ring(q,r1);
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides, k=(i*3+seed)%tones.length;
      face(low[i],low[j],high[j],tones[k],.93+.09*Math.sin(i*2.65+seed));
      face(low[i],high[j],high[i],tones[(k+(i%4===0?1:0))%tones.length],1.02);
      face(low[j],low[i],a,tones[k],.84);face(high[i],high[j],b,tones[k],.89);
    }
  }
  function crown(cx,cy,cz,rx,ry,rz,tones,seed=0,sides=8) {
    // Different ring phases and asymmetric sides produce curled, interlocking
    // sprays of foliage rather than regular spheres or a flat leaf card.
    const jig=(i,j)=>Math.sin(i*14.827+j*5.035+seed*3.13);
    const rings=[[-.57,.62],[.02,1],[.55,.72]].map(([y,r],j)=>
      Array.from({length:sides},(_,i)=>{
        const a=TAU*i/sides+.36*seed+j*.26+.075*jig(i,j+4),f=r*(1+.12*jig(i,j));
        return [cx+rx*(Math.cos(a)*f+.12*y),cy+ry*(y+.075*jig(i,j+1)),cz+rz*(Math.sin(a)*f-.06*y)];
      })
    );
    const top=[cx+rx*.14,cy+ry*.88,cz-rz*.14];
    const base=[cx-rx*.07,cy-ry*.83,cz+rz*.06];
    for(let i=0;i<sides;i++){
      const n=(i+1)%sides;
      const k=(i*5+seed*7)%tones.length;
      face(base,rings[0][i],rings[0][n],tones[k],.70+.12*jig(i,6));
      for(let j=0;j<2;j++){
        const color=tones[(k+j*2)%tones.length];
        const [a,b]=rings.slice(j,j+2);
        face(a[i],b[i],a[n],color,.93+j*.18+.10*jig(i,j+1));
        face(a[n],b[i],b[n],tones[(k+j*2+1)%tones.length],.95+j*.13-.12*jig(i,j+4));
      }
      face(rings[2][i],top,rings[2][n],tones[(k+2)%tones.length],1.13+.09*jig(i,5));
    }
  }
  function finish(name) {
    const g=new THREE.BufferGeometry();
    g.name=name;
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
  return {branch,crown,finish};
}
function oak(){
  const {branch,crown,finish}=makePainter();
  const bark=ramp(['#644332','#825c41','#77513b','#9d7351','#523a2d','#83603e','#ac8458']);
  const leaf=ramp(['#5a683c','#65783c','#777d3f','#879548','#728543','#a7a84c','#8a974a','#566d42']);
  const crownLight=ramp(['#829150','#93994d','#a7a350','#8a9947','#788843','#b0ac53','#818f43']);
  const trunk0=[-.06,0,.06],trunk1=[-.04,.58,.02],trunk2=[.12,1.55,.01],trunk3=[.03,2.33,-.10];
  branch(trunk0,trunk1,.225,.16,bark,8,0);
  branch(trunk1,trunk2,.16,.118,bark,8,4);
  branch(trunk2,trunk3,.12,.074,bark,7,0);
  branch(trunk3,[-.09,3.45,.10],.08,.018,bark,6,4);
  branch(trunk1,[-.62,1.42,.06],.125,.087,bark,6,1);
  branch([-.62,1.42,.06],[-1.09,2.42,.2],.084,.026,bark,6,2);
  branch(trunk2,[.73,2.03,.03],.10,.072,bark,6,1);
  branch([.73,2.03,.03],[1.06,2.83,-.04],.07,.021,bark,6,5);
  branch(trunk2,[.28,2.60,.78],.074,.027,bark,6,4);
  branch(trunk3,[.29,2.97,-.77],.063,.021,bark,6,1);
  branch([-.075,.27,.07],[-.42,0,.32],.125,.023,bark,6,5);
  branch([-.04,.23,.02],[.38,0,-.21],.117,.026,bark,6,3);
  branch([-.04,.17,.02],[.15,0,.35],.09,.018,bark,6,1);
  crown(-.98,2.67,.13,.63,.65,.57,leaf,2);
  crown(-.63,3.15,-.17,.68,.74,.62,crownLight,6);
  crown(.04,3.57,-.09,.82,.78,.74,crownLight,4,9);
  crown(.76,3.08,-.17,.73,.65,.63,leaf,8);
  crown(.34,2.92,.57,.75,.55,.65,leaf,7);
  crown(.28,3.08,-.57,.60,.59,.60,leaf,3);
  crown(-.32,3.41,.42,.64,.57,.61,crownLight,5);
  crown(.46,3.60,-.15,.58,.55,.52,crownLight,0);
  return finish('Forest · broad oak');
}
function birch(){
  const {branch,crown,finish}=makePainter();
  const pale=ramp(['#dad0b3','#c2b9a5','#efe7d1','#e3d8bc','#62554d','#c3baab','#f6ebd2','#9a8977','#d5d0bf']);
  const tip=ramp(['#888061','#a89e78','#716953','#c0b497','#848474','#ddd1ad']);
  const leaves=ramp(['#b28e3c','#c7a24c','#a28243','#cbb150','#ae9241','#d4b456','#b8a751','#a58f46']);
  const high=ramp(['#c8a645','#d5b451','#c6ac57','#b79950','#dbb553','#d8bd65','#ad8d4f']);
  const a=[.03,0,-.10],b=[.04,.91,-.08],d=[-.05,1.83,-.02],e=[-.24,2.64,.03],f=[-.20,3.57,-.03];
  branch(a,b,.135,.092,pale,9,0);
  branch(b,d,.093,.065,pale,9,3);
  branch(d,e,.067,.050,pale,8,7);
  branch(e,f,.052,.026,pale,7,1);
  branch(f,[-.35,4.47,.02],.03,.006,tip,6,1);
  branch(d,[.42,2.65,-.16],.060,.043,pale,7,1);
  branch([.42,2.65,-.16],[.76,3.87,-.11],.043,.010,tip,6,1);
  branch(e,[-.69,3.13,.24],.038,.022,tip,6,4);
  branch([-.69,3.13,.24],[-.93,3.84,.39],.022,.006,tip,5,5);
  branch(e,[.02,3.39,.56],.036,.013,tip,6,4);
  branch(f,[-.52,4.01,-.45],.031,.008,tip,6,2);
  branch([.42,2.65,-.16],[.57,3.44,-.62],.032,.009,tip,6,3);
  // Low leaf masses stay separate enough to read the trunk's white forks.
  crown(-.76,3.44,.36,.53,.66,.44,leaves,1,7);
  crown(-.27,4.10,-.02,.65,.80,.54,high,5,8);
  crown(.49,3.73,-.14,.67,.66,.57,high,4,8);
  crown(.79,3.42,-.36,.53,.51,.44,leaves,3,7);
  crown(-.45,3.78,-.43,.51,.61,.51,leaves,6,7);
  crown(.04,3.48,.52,.47,.54,.45,high,7,7);
  crown(-.39,4.41,.08,.43,.53,.40,high,2,7);
  return finish('Forest · golden birch');
}

export function createForestBroadleaf() {
  return [{id:'oak',geometry:oak()},{id:'birch',geometry:birch()}];
}
