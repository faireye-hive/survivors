import * as T from 'three';

const MAUVE = new T.Color(0x8c5d99), NAVY = new T.Color(0x100d31);
const TAU = 2 * Math.PI;
const materials = {
  basalt: [0x242039, 0.93, 0], edge: [0x4f475c, 0.85, 0.06],
  quartz: [0xc4b0b9, 0.78, 0.06], pearl: [0xf0d8c6, 0.68, 0.1],
  rose: [0xb37369, 0.71, 0.16], sand: [0x968286, 0.83, 0.04],
  lapis: [0x3d386e, 0.65, 0.18], dark: [0x40324a, 0.8, 0.04],
  gild: [0xc29454, 0.52, 0.51], pale: [0x8fdcca, 0.58, 0.14, 0x479cba, 1.18],
  starlight: [0xffecc4, 0.56, 0, 0xffbb6d, 1.12],
};
const clamp = T.MathUtils.clamp;
function owned(mesh) {
  mesh.userData.ownGeometry = mesh.userData.ownMaterial = true;
  return mesh;
}
function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const noiseGLSL = `
float hash(vec3 p) {
  p=fract(p*.3183099+vec3(.1,.17,.33));p*=17.;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float noise3(vec3 p){
  vec3 i=floor(p), b=fract(p); b=b*b*(3.-2.*b);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),b.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),b.x),b.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),b.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),b.x),b.y),b.z);
}
`;
const colorChunks = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

function sky(scene, centerY, far) {
  const dome = owned(new T.Mesh(new T.SphereGeometry(far * 0.985, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { low: { value: MAUVE }, high: { value: NAVY } },
    vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `
      varying vec3 v; uniform vec3 low,high;
      ${noiseGLSL}
      void main(){
        vec3 p=normalize(v);
        float height=smoothstep(-.035,.59,p.y);
        float band=exp(-abs(dot(p,normalize(vec3(.15,.91,.47)) ))*9.);
        float cloudy=noise3(p*9.)*.74+noise3(p*23.)*.26;
        vec3 c=mix(low*.57,high,height);
        c+=vec3(.12,.062,.14)*(band*cloudy+pow(max(.0,-p.z),7.)*.18);
        gl_FragColor=vec4(c,1.);
        ${colorChunks}
      }
    `,
  })));
  dome.renderOrder = -20;
  dome.position.y = centerY;
  scene.add(dome);

  const rand = randomSource(4107);
  const pts = [], tint = [], sizes = [], distance = far * 0.92;
  for (let i = 0; i < 1050; i++) {
    const h = rand() * 0.94 + 0.03;
    const a = TAU * rand(), r = Math.sqrt(1 - h * h);
    pts.push(Math.sin(a) * r * distance, centerY + h * distance, Math.cos(a) * r * distance);
    const cool = rand(), luminosity = 0.69 + rand() * 0.31;
    tint.push(luminosity * (1 - cool * 0.3), luminosity * (0.79 + cool * 0.16), luminosity * (0.78 + cool * 0.22));
    sizes.push(i % 23 === 0 ? 3.4 + rand() * 2.2 : 1.3 + rand() * 1.6);
  }
  const pGeo = new T.BufferGeometry();
  pGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  pGeo.setAttribute('tint', new T.Float32BufferAttribute(tint, 3));
  pGeo.setAttribute('size', new T.Float32BufferAttribute(sizes, 1));
  scene.add(owned(new T.Points(pGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 tint;attribute float size;varying vec3 v;void main(){v=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}`,
    fragmentShader: `varying vec3 v;void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float glint=exp(-12.*min(abs(p.x),abs(p.y)))*exp(-8.*r);gl_FragColor=vec4(v,(1.-smoothstep(0.,.46,r))*.47+glint*.3);${colorChunks}}`,
  }))));

  function body(x, y, z, radius, hue, shadow, style, rings = false) {
    const globe = owned(new T.Mesh(new T.SphereGeometry(radius, 56, 36), new T.ShaderMaterial({
      uniforms: {
        bright: { value: new T.Color(hue) }, dark: { value: new T.Color(shadow) },
        bodyStyle: { value: style },
      },
      vertexShader: `
        varying vec3 v; varying vec3 nv; varying vec3 vv;
        void main(){v=normal;nv=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vv=-p.xyz;gl_Position=projectionMatrix*p;}
      `,
      fragmentShader: `
        uniform vec3 bright,dark; uniform float bodyStyle; varying vec3 v,nv,vv;
        ${noiseGLSL}
        void main(){
          vec3 p=normalize(v);
          float solar=clamp(dot(p,normalize(vec3(-.61,.78,.68))),.0,1.);
          float rim=pow(1.-max(.0,dot(normalize(nv),normalize(vv))),2.4);
          float waves=noise3(p*6.)*.66+noise3(p*15.)*.24+noise3(p*38.)*.1;
          float bands=.5+.5*sin((p.y+waves*.18)*43.);
          float surface=mix(waves,mix(waves,bands,.55),step(.5,bodyStyle));
          if(bodyStyle>1.5) surface=mix(waves,1.-pow(abs(sin((p.y+waves*.4)*21.)),2.),.24);
          if(bodyStyle<.5){
            float basin=smoothstep(.04,.20,length(p-vec3(.19,.31,.93)));
            float basin2=smoothstep(.035,.125,length(p-vec3(-.6,.2,.77)));
            float basin3=smoothstep(.027,.13,length(p-vec3(.37,-.55,.74)));
            surface*=mix(.44,1.,basin*basin2*basin3);
            surface+=.13*exp(-abs(length(p-vec3(.19,.31,.93))-.17)*42.);
          }
          vec3 c=mix(dark,bright,.19+surface*.67)*(.38+.68*pow(solar,.57));
          c+=bright*rim*(bodyStyle<.5?.18:.3)*(.38+solar);
          gl_FragColor=vec4(c,1.);
          ${colorChunks}
        }
      `,
    })));
    globe.position.set(x, y, z);
    scene.add(globe);
    if (rings) {
      const color = new T.Color(hue).lerp(new T.Color(0xffd6ab), .46);
      const ring = owned(new T.Mesh(new T.RingGeometry(radius * 1.28, radius * 2.08, 120, 5), new T.ShaderMaterial({
        side: T.DoubleSide, transparent: true, depthWrite: false,
        uniforms: { tint: { value: color }, radius: { value: radius } },
        vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform vec3 tint;uniform float radius;
        void main(){float t=(length(v)/radius-1.28)/.80;
        float lanes=.38+.39*sin(37.*t)+.16*cos(131.*t);
        float edge=smoothstep(.0,.13,t)*(1.-smoothstep(.85,1.,t));
        gl_FragColor=vec4(tint*(.70+.29*lanes),edge*(.27+.56*lanes));${colorChunks}}`,
      })));
      ring.position.copy(globe.position);
      ring.rotation.set(1.02, .22, x < 0 ? -.47 : .24);
      scene.add(ring);
    }
    return globe;
  }
  // Nearby celestial bodies have visible angular diameters even in first person.
  const moon = body(-5, centerY + 52, -143, 21, 0xf4d5c8, 0x57517d, 0);
  moon.name = 'Northern Moon';
  body(70, centerY + 57, -119, 11.4, 0xe9a581, 0x514168, 1, true);
  body(-62, centerY + 39, -104, 8.2, 0xaaa9fb, 0x452569, 2, true);
  body(47, centerY + 28, -145, 4.2, 0x8cdcea, 0x274d76, 1);
  body(-88, centerY + 44, -132, 3.9, 0xe9a478, 0x7c405a, 1);
  // Each side exit looks toward the matching destination above its shrine.
  body(-146,centerY+37,2,18,0xb1eff3,0x37579d,2,true);
  body(148,centerY+44,-3,20,0xf9a25d,0x743e5a,1,true);
  body(30, centerY + 31, 62, 9.2, 0xafd5d8, 0x6f63ae, 2, true);
  return moon;
}

function clouds(scene, floor, length) {
  const time = { value: 0 };
  for (let i = 0; i < 2; i++) {
    const material = new T.ShaderMaterial({
      transparent: i === 1, side: T.DoubleSide, depthWrite: i === 0,
      uniforms: { time, layer: { value: i }, peach: { value: new T.Color(0xd4a9b4) }, violet: { value: new T.Color(0x715f9b) } },
      vertexShader: `varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `
        uniform float layer,time; uniform vec3 peach,violet; varying vec3 p;
        ${noiseGLSL}
        float cloud(vec3 q){return .57*noise3(q)+.28*noise3(q*2.29)+.15*noise3(q*4.62);}
        void main(){
          vec3 q=vec3(p.x*.043+time*.012,layer*8.23,p.z*.057+time*.006);
          float n=cloud(q), shifted=n + .57*(noise3(q+vec3(-.27,.0,.25))-noise3(q));
          float crest=smoothstep(.31,.71,n)+(n-shifted)*1.29;
          vec3 c=mix(violet,peach,clamp(.17+crest*.75,.0,1.));
          float range=length(p-cameraPosition);
          c=mix(c,vec3(.36,.27,.46),smoothstep(70.,190.,range)*.56);
          float a=layer<.5?1.:smoothstep(.46,.64,n)*.79;
          gl_FragColor=vec4(c,a);
          ${colorChunks}
        }
      `,
    });
    const plane = owned(new T.Mesh(new T.PlaneGeometry(length, length), material));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = floor + i * 3.3;
    plane.renderOrder = -16 + i;
    scene.add(plane);
  }
  return time;
}

export function createCelestialScenery(layout) {
  const root = new T.Group();
  root.name = 'Templos da Lua';
  if (!Array.isArray(layout) || !layout.length) return root;
  const elevations = layout.map(p => p.y);
  const templeIndices = layout.filter(p => p.kind === 'temple');
  const centerY = templeIndices[0]?.y ?? layout[0].y;
  const moon = sky(root, centerY, 224);
  moon.visible = !templeIndices.length;
  const cloudTime = clouds(root, Math.min(...elevations) - 14, 405);
  const rand = randomSource(117);
  const batches = new Map();
  const temp = new T.Object3D();
  function insert(shape, finish, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, layer = 'base') {
    if (![x, y, z, sx, sy, sz, rx, ry, rz].every(Number.isFinite)) return;
    const key = `${layer}:${shape}:${finish}`;
    if (!batches.has(key)) batches.set(key, { layer, shape, finish, matrices: [] });
    temp.position.set(x, y, z);
    temp.scale.set(sx, sy, sz);
    temp.rotation.set(rx, ry, rz);
    temp.updateMatrix();
    batches.get(key).matrices.push(temp.matrix.clone());
  }
  const b = (m, x, y, z, w, h, d, yaw = 0, roll = 0, layer = 'base') =>
    insert('box', m, x, y, z, w, h, d, 0, yaw, roll, layer);
  const cy = (m, x, y, z, r, h, yaw = 0, layer = 'base') =>
    insert('column', m, x, y, z, r, h, r, 0, yaw, 0, layer);

  function rim(p, thickness, trim) {
    const { x, y, z, width: w, depth: d } = p;
    b('basalt', x, y - thickness / 2 - 0.045, z, w, thickness, d);
    b(trim, x, y - .19, z, w + .035, .28, d + .035);
    b('gild', x, y - .34, z, w + .058, .038, d + .058);
    b('edge', x, y - .44, z, w - .08, .15, d - .08);
    for (let i = 0; i < (w > 5 ? 16 : 4); i++) {
      const a = rand() * TAU, radius = .25 + rand() * .24;
      const terrainDepth = thickness * (1.3 + rand() * 2.0);
      insert('rock', i % 3 === 0 ? 'edge' : 'basalt',
        x + Math.cos(a) * w * radius, y - thickness - terrainDepth * .39, z + Math.sin(a) * d * radius,
        w * (.18 + rand() * .14), terrainDepth, d * (.21 + rand() * .21),
        (rand() - .5) * .37, rand() * 6.28, (rand() - .5) * .43);
    }
  }

  function stepping(p, i) {
    const { x, y, z, width: w, depth: d } = p;
    const border=p.route==='nimbo'?'pale':p.route==='ambar'?'rose':'gild';
    rim(p, clamp(w * .34, .65, 2.5), i % 2 ? 'sand' : 'quartz');
    b(i % 3 === 1 ? 'quartz' : 'sand', x, y - .055, z, w, .11, d);
    b('dark', x, y - .009, z, w * .74, .022, d * .7);
    for (let a = 0; a < 4; a++) {
      const an = a * TAU / 4;
      b('starlight', x + Math.sin(an) * w * .26, y + .008, z + Math.cos(an) * d * .26, .043, .024, .17, an + Math.PI / 2);
    }
    insert('ring', border, x, y + .012, z, Math.min(w, d) * .44, Math.min(w, d) * .44, .12, -Math.PI / 2);
  }

  function temple(p, i) {
    const { x, y, z, width: w, depth: d } = p;
    const halfW = w / 2, halfD = d / 2;
    const height = clamp(Math.min(w, d) * .53, 8, 15);
    const front = z - (halfD - 3), back = z + (halfD - 3);
    const sideX = halfW - 2;
    const doorWidth = 7.70, doorRadius = doorWidth / 2;
    const wallDepth = .92, spring = height * .42;
    const roof = 'roof';
    rim(p, clamp(w * .20, 2.1, 6), 'quartz');
    b('dark', x, y - .052, z, w, .1, d);
    const nx = Math.ceil(w / 2.4), nz = Math.ceil(d / 2.5);
    for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
      const tw = w / nx, td = d / nz;
      const px = x - halfW + tw * (ix + .5), pz = z - halfD + td * (iz + .5);
      b((ix + iz) % 5 === 1 ? 'pearl' : (ix + iz) % 4 === 0 ? 'sand' : 'quartz', px, y - .073, pz,
        tw - .022, .146, td - .023);
    }
    for (const side of [-1, 1]) {
      b('dark', x + side * doorRadius * .72, y + .007, z, .21, .016, d * .968);
      b('gild', x + side * doorRadius * .72, y + .0155, z, .048, .014, d * .968);
    }
    for (const rad of [.66, .49, .44]) {
      const rr = doorWidth * rad;
      insert('ring', rad === .49 ? 'lapis' : 'gild', x, y + .019, z, rr, rr, .13, -Math.PI / 2);
    }
    for (let j = 0; j < 16; j++) {
      const a = j * TAU / 16, radius = doorWidth * .294;
      b(j % 4 ? 'gild' : 'pale', x + Math.cos(a) * radius, y + .024, z + Math.sin(a) * radius, .39, .028, .055, -a);
    }
    // Building envelope. A deep arcade with a giant open arch at north.
    const mainW = (2 * sideX - doorWidth) / 2;
    for (const s of [-1, 1]) {
      const sx = x + s * sideX;
      if(p.id==='arrival'){
        const tone=s<0?'pale':'rose';
        for(const dir of [-1,1]){
          const sideLength=(back-front)/2-3.65;
          b('quartz',sx,y+height*.485,z+dir*(3.65+sideLength/2),wallDepth,height*.97,sideLength);
          b('edge',sx,y+.45,z+dir*(3.65+sideLength/2),wallDepth+.19,.85,sideLength);
          b('pearl',sx,y+3.65,z+dir*3.72,wallDepth+1.05,7.3,.37);
        }
        b('quartz',sx,y+(8+height)/2,z,wallDepth,height-8,7.3);
        b(tone,sx,y+8,z,wallDepth+1.03,.30,7.85);
        for(let r=0;r<4;r++){
          b(tone,x+s*(5.6+r*2.4),y+.019,z,.46,.027,.13);
        }
      }else{
        b('quartz', sx, y + height * .485, (front + back) / 2, wallDepth, height * .97, back - front);
        for (const wy of [.49, height * .71, height * .92]) {
          b(wy < 1 ? 'edge' : 'pearl', sx, y + wy, (front + back) / 2, wallDepth + .19, .35, back - front + .18);
        }
      }
      for (let j = 0; j < 5; j++) {
        const posZ = front + (back - front) * (j + .37) / 5;
        if(p.id==='arrival'&&Math.abs(posZ-z)<4.7)continue;
        const cx = x + s * (sideX - .91);
        const columnH = height * .72;
        cy('edge', cx, y + .225, posZ, 1.42, .45, .196);
        cy('pearl', cx, y + .54, posZ, 1.28, .19, .196);
        cy('quartz', cx, y + .64 + columnH / 2, posZ, .91, columnH, .196);
        cy('gild', cx, y + .72 + columnH, posZ, 1.03, .16, .196);
        cy('pearl', cx, y + 1.0 + columnH, posZ, 1.39, .42, .196);
        b('pearl', cx, y + 1.35 + columnH, posZ, 1.55, .22, 1.57);
        if (j % 2 === 0) {
          b('lapis', sx - s * .48, y + height * .47, posZ + (back - front) * .08, .056, height * .27, .56);
          b('gild', sx - s * .52, y + height * .62, posZ + (back - front) * .08, .16, .07, .77);
          insert('gem', 'pale', cx - s * .75, y + height * .36, posZ, .29, .63, .29, 0, .3, .05);
          b('gild', cx - s * .70, y + height * .32, posZ, .57, .16, .51);
        }
      }
    }
    for (const [wallZ, outward] of [[front, -1], [back, 1]]) {
      if(p.id==='arrival'&&outward===1){
        b('quartz',x,y+height*.48,wallZ,sideX*2,height*.96,wallDepth);
        b('edge',x,y+.42,wallZ,sideX*2,.84,wallDepth+.18);
        b('rose',x,y+height*.54,wallZ-.49,5.9,height*.66,.12);
        continue;
      }
      for (const s of [-1, 1]) {
        const wx = x + s * (doorRadius + mainW / 2);
        b('quartz', wx, y + height * .48, wallZ, mainW, height * .96, wallDepth);
        b('edge', wx, y + .38, wallZ + outward * .028, mainW, .76, wallDepth + .12);
        b('pearl', wx, y + height * .78, wallZ, mainW, .33, wallDepth + .12);
      }
      // Each upper infill strip is above the arc (no invisible wall in the door).
      const top = y + height;
      const archSegments = 18;
      for (let j = 0; j < archSegments; j++) {
        const rad = doorRadius / archSegments;
        const center = -doorRadius + rad * (2 * j + 1);
        const lower = y + spring + Math.sqrt(Math.max(0, doorRadius ** 2 - Math.max(0, Math.abs(center) - rad) ** 2)) - .08;
        const hh = top - lower;
        if (hh > .027) b('quartz', x + center, lower + hh / 2, wallZ, 2 * rad + .004, hh, wallDepth);
      }
      // Carved pilasters and dark inlaid panels give scale to the sheer walls.
      for (const s of [-1, 1]) {
        const margin=sideX-doorRadius;
        for (const fraction of [.28,.88]) {
          const colX=x+s*(doorRadius+fraction*margin);
          const faceZ=wallZ+outward*.56;
          b('edge',colX,y+.32,faceZ,1.20,.64,.76);
          b('quartz',colX,y+height*.445,faceZ,.60,height*.80,.47);
          b('pearl',colX,y+height*.84,faceZ,.88,.34,.72);
          b('gild',colX,y+height*.865,faceZ,.87,.13,.76);
        }
        const panelX=x+s*(doorRadius+.59*margin),panelZ=wallZ+outward*.49;
        b('lapis',panelX,y+height*.48,panelZ,margin*.25,height*.41,.15);
        b('gild',panelX,y+height*.275,panelZ+outward*.04,margin*.30,.12,.17);
        insert('gem','pale',panelX,y+height*.56,panelZ+outward*.17,.34,.71,.23,0,.28);
        b('pearl', x + s * doorRadius, y + spring / 2, wallZ + outward * .05, .47, spring, 1.27);
        b('gild', x + s * (doorRadius + .31), y + spring / 2, wallZ + outward * .69, .11, spring, .068);
        b('edge', x + s * doorRadius, y + .31, wallZ + outward * .03, .69, .62, 1.47);
      }
      for (let j = 0; j < archSegments; j++) {
        const a = Math.PI * (j + .5) / archSegments;
        const r = doorRadius + .099;
        const px = x + Math.cos(a) * r, py = y + spring + Math.sin(a) * r;
        b(j % 2 ? 'quartz' : 'pearl', px, py, wallZ + outward * .073, .48, Math.PI * r / archSegments + .041, 1.22, 0, a);
        b('gild', px, py, wallZ + outward * .70, .069, Math.PI * r / archSegments - .013, .076, 0, a);
      }
    }

    // Solid ceiling blocks the sky from inside. Tiered crown sits above it.
    b('dark', x, y + height - .05, (front + back) / 2, sideX * 2 + .74, .42, back - front + 1.16, 0, 0, roof);
    for (let j = 0; j < 5; j++) {
      const nx = (j - 2) * sideX * .42;
      b('sand', x + nx, y + height - .304, (front + back) / 2, .24, .24, back - front + .53, 0, 0, roof);
      b('gild', x + nx, y + height - .435, (front + back) / 2, .09, .028, back - front + .53, 0, 0, roof);
    }
    for (let j = 0; j < 3; j++) {
      b(j === 1 ? 'lapis' : 'pearl', x, y + height + .25 + j * .32, (front + back) / 2,
        sideX * 2 + 1.22 - j * .61, .33, back - front + 1.69 - j * .69, 0, 0, roof);
    }
    for (const s of [-1, 1]) {
      for (const f of [-1, 1]) {
        const spireX = x + s * (sideX - .75), spireZ = f < 0 ? front + .81 : back - .81;
        cy('quartz', spireX, y + height + 1.62, spireZ, 1.37, 1.55, .25, roof);
        cy('gild', spireX, y + height + 2.44, spireZ, 1.06, .18, .25, roof);
        insert('spire', 'lapis', spireX, y + height + 3.29, spireZ, 1.24, 1.73, 1.24, 0, .25, 0, roof);
        insert('gem', 'starlight', spireX, y + height + 4.31, spireZ, .29, .54, .29, 0, .35, 0, roof);
      }
    }
    const crownZ = (front + back) / 2;
    cy('lapis', x, y + height + 1.52, crownZ, Math.min(w * .4, 8.4), 1.35, .18, roof);
    cy('gild', x, y + height + 2.24, crownZ, Math.min(w * .3, 6.0), .18, .18, roof);
    insert('spire', 'pearl', x, y + height + 3.19, crownZ, Math.min(w * .26, 5.2), 2, Math.min(d * .29, 5.8), 0, .18, 0, roof);
    insert('gem', i ? 'pale' : 'starlight', x, y + height + 4.32, crownZ, .62, 1.17, .62, 0, .25, 0, roof);
  }
  function shrine(p){
    const {x,y,z,width:w,depth:d}=p;
    const icy=p.route==='nimbo',tone=icy?'pale':'starlight',trim=icy?'lapis':'rose';
    rim(p,4.6,trim);
    b('quartz',x,y-.057,z,w,.114,d);
    b(trim,x,y+.016,z,w*.72,.032,d*.76);
    for(const az of [-1,1])for(const ax of [-1,1]){
      const cx=x+ax*(w*.29),cz=z+az*(d*.31),h=icy?8.7:10.1;
      b('edge',cx,y+.16,cz,1.75,.32,1.75);
      cy('pearl',cx,y+h/2,cz,.92,h,.17);
      cy('gild',cx,y+h,cz,1.3,.26,.17);
      insert(icy?'spire':'gem',tone,cx,y+h+1.1,cz,1.08,2.4,1.08,.0,.21,.0);
      b(trim,cx,y+h-.34,z,.63,.65,d*.70);
    }
    if(!icy){
      for(const dir of [-1,1]){
        b('gild',x,y+10.3,z+dir*d*.31,w*.66,.44,.85);
        b('rose',x,y+10.92,z+dir*d*.31,w*.50,.81,.55);
      }
    }
    insert('ring','gild',x,y+.105,z,6.8,6.8,.20,-Math.PI/2);
  }
  let index = 0;
  for (const p of layout) {
    if (p.kind === 'temple') temple(p, index++);
    else if(p.kind==='shrine'){shrine(p);index++;}
    else stepping(p, index++);
  }

  const architecture = new T.Group();
  architecture.name = 'Floating masonry';
  const roofs = new T.Group();
  roofs.name = 'Temple crowns'; roofs.userData.hideInOverview = true;
  architecture.add(roofs);
  root.add(architecture);
  const geo = {
    box: () => new T.BoxGeometry(1, 1, 1),
    column: () => new T.CylinderGeometry(.44, .50, 1, 10),
    ring: () => new T.TorusGeometry(.5, .033, 6, 48),
    rock: () => new T.DodecahedronGeometry(.51, 0),
    gem: () => new T.OctahedronGeometry(.5, 0),
    spire: () => new T.ConeGeometry(.5, 1, 8),
  };
  for (const { layer, shape, finish, matrices } of batches.values()) {
    const [color, roughness, metalness, emissive, emissiveIntensity] = materials[finish];
    const mat = new T.MeshStandardMaterial({
      color, roughness, metalness, ...(emissive ? { emissive, emissiveIntensity } : {}),
      fog: false,
    });
    const mesh = owned(new T.InstancedMesh(geo[shape](), mat, matrices.length));
    mesh.name = `Moon temple ${layer} ${shape} ${finish}`;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.receiveShadow = layer === 'base' && !emissive;
    (layer === 'roof' ? roofs : architecture).add(mesh);
  }
  root.userData.update = (seconds, reducedMotion = false, viewer = null) => {
    cloudTime.value = reducedMotion ? 0 : Number.isFinite(seconds) ? seconds : 0;
    if (viewer && Number.isFinite(viewer.x) && Number.isFinite(viewer.z)) {
      const home = templeIndices[0];
      moon.visible = !home || Math.abs(viewer.x - home.x) >= home.width / 2 - 2
        || Math.abs(viewer.z - home.z) >= home.depth / 2 - 3;
    }
  };
  return root;
}
