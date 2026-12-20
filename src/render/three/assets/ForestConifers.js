import * as THREE from 'three';

// All the bark and needle clusters of a tree share a single vertex-coloured
// geometry, so each species can be placed in one instanced draw call.
const TAU = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
function random(seed) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
function mesh() {
  const pos = [], colors = [];
  function triangle(a, b, c, shade, other = shade, last = shade) {
    for (const point of [a, b, c]) pos.push(...point);
    for (const col of [shade, other, last]) colors.push(col.r, col.g, col.b);
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
  return {triangle, finish};
}

function trunk(triangle, rings, sides, palette, rng) {
  const sections = rings.map(([cx,y,cz,radius]) =>
    Array.from({length:sides}, (_,j) => {
      const a = j * TAU / sides, r = radius * (.91 + rng()*.18);
      return [cx+Math.cos(a)*r, y, cz+Math.sin(a)*r];
    })
  );
  for (let i=0;i<sections.length-1;i++) for (let j=0;j<sides;j++) {
    const k=(j+1)%sides;
    const a=sections[i][j], b=sections[i][k], c=sections[i+1][j], d=sections[i+1][k];
    const color=palette[j%palette.length].clone().multiplyScalar(.89+.21*rng());
    triangle(a,c,b,color);
    triangle(b,c,d,color);
  }
  for (let j=0;j<sides;j++) {
    const k=(j+1)%sides,i=sections.length-1;
    triangle(sections[0][j],sections[0][k],rings[0].slice(0,3),palette[1]);
    triangle(sections[i][k],sections[i][j],rings[i].slice(0,3),palette[0]);
  }
  for (let j=0;j<5;j++) {
    const a=(j+rng()*.6)*TAU/5, cos=Math.cos(a), sin=Math.sin(a);
    const radius=rings[0][3], r=radius*(1.6+rng()*1.5), w=radius*.57;
    const l=[cos*.07+sin*w,0,sin*.07-cos*w];
    const q=[cos*.07-sin*w,0,sin*.07+cos*w];
    const edge=[cos*r,0,sin*r], ridge=[cos*.085,.24+rng()*.12,sin*.085];
    triangle(l,ridge,edge,palette[j%palette.length]);
    triangle(edge,ridge,q,palette[(j+1)%palette.length]);
  }
}

function bough(triangle, cx, y, cz, a, reach, width, lift, droop, palette, rng) {
  const cos=Math.cos(a),sin=Math.sin(a);
  const offset=rng()-.5, wave=rng()-.5, bend=rng()-.5;
  const place=(u,h,v)=>[cx+cos*u*reach-sin*v*width, y+h, cz+sin*u*reach+cos*v*width];
  // A plume with several tapered side sprays, a lifted inner spine and
  // a hanging outer tip. Overlapping plumes form a lobed canopy, not cones.
  const contour=[
    [-.17,lift*.32,0], [.07,.02,-.45], [.35,-droop*.16,-.96],
    [.67,-droop*.47,-.69+wave*.18], [.83,-droop*.56,-.55],
    [1,-droop,.04+offset*.40], [.77,-droop*.69,.61],
    [.48,-droop*.32,1+wave*.15], [.24,-droop*.19,.70],
    [.035,.025,.41]
  ].map(p=>place(...p));
  const top=place(.37,lift,.14*bend), bottom=place(.31,-droop*.68-.09,-.17*bend);
  const lit=palette[2].clone().lerp(palette[3],rng()*.71);
  const dark=palette[0].clone();
  for (let i=0;i<contour.length;i++) {
    const j=(i+1)%contour.length;
    const edge=palette[1].clone().lerp(palette[2],clamp(rng()*.72 + (i>=4&&i<=6?.21:0)));
    // The contour is clockwise when viewed from above the XZ plane.
    triangle(top, contour[j], contour[i], lit, edge, edge);
    triangle(bottom, contour[i], contour[j], dark, edge.clone().multiplyScalar(.73), edge.clone().multiplyScalar(.73));
  }
}

function make(kind) {
  const cedar=kind==='cedar',rng=random(cedar?17433:45170),{triangle,finish}=mesh();
  const palette=(cedar?['#203d2c','#345537','#577945','#81954f']:['#1c372d','#294d3d','#3c7054','#5a8763'])
    .map(s=>new THREE.Color(s));
  const bark=(cedar?['#78513b','#563829','#8b6549','#654531']:['#72533c','#4e392c','#8a6b4c','#624638'])
    .map(s=>new THREE.Color(s));
  const stalk=cedar?
    [[0,0,0,.18],[-.048,.25,-.01,.15],[-.05,1.1,-.035,.105],[.063,2.14,-.05,.068],[.12,3.29,-.07,.027]]:
    [[0,0,0,.145],[.033,.28,0,.123],[.006,1.24,-.027,.091],[-.045,2.46,.05,.046],[-.021,3.76,.10,.019]];
  trunk(triangle,stalk,7,bark,rng);
  const layers=cedar?
    [[1.18,1.38,5,.33,.23],[1.79,1.27,5,.37,.28],[2.39,1.01,5,.38,.28],[2.93,.79,4,.41,.25],[3.48,.43,3,.35,.18],[3.79,.23,2,.26,.12]]:
    [[1.33,.94,5,.35,.32],[1.86,.89,5,.36,.38],[2.40,.76,4,.41,.32],[2.94,.63,4,.43,.31],[3.41,.48,3,.38,.24],[3.84,.36,3,.38,.26],[4.18,.16,2,.35,.13]];
  for (let j=0;j<layers.length;j++) {
    const [y,radius,n,lift,droop]=layers[j], roll=(j*1.69)+rng()*.42;
    for(let k=0;k<n;k++){
      const a=roll+k*TAU/n+(rng()-.5)*.21;
      const outward=radius*(.78+.22*rng());
      const w=outward*(cedar?.42:.35)*(.83+.17*rng());
      const cx=cedar?.076*(y/3):-.036*(y/3), cz=(j%2?.051:-.028);
      bough(triangle,cx,y+(rng()-.5)*.177,cz,a,outward,w,lift*(.84+rng()*.23),droop*(.85+rng()*.25),palette,rng);
    }
  }
  return {id:kind,geometry:finish()};
}
export function createForestConifers() {
  return [make('cedar'),make('fir')];
}
