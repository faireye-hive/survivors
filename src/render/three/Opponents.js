import * as T from 'three';

const SHADOW = '#211b2b';
const BONE = '#d8c6a0';
const ember = '#f9936f';

function line(part, root, a, b, width, color, kind = 'box', glow = false) {
  const at = new T.Vector3(...a), to = new T.Vector3(...b);
  const axis = to.clone().sub(at);
  const length = axis.length();
  const piece = part(root, kind, color, at.lerp(to, .5).toArray(), [width, length, width], glow);
  piece.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.divideScalar(length));
  return piece;
}

function skull(part, parent) {
  part(parent, 'sphere', '#ae987a', [0, .015, -.03], [.285, .27, .25]);
  part(parent, 'sphere', BONE, [0, .085, .015], [.285, .235, .24]);
  part(parent, 'box', '#ad997c', [0, -.14, .105], [.27, .13, .28]);
  part(parent, 'box', SHADOW, [0, -.107, .226], [.20, .052, .045]);
  for (const side of [-1, 1]) {
    const socket = part(parent, 'shard', '#26202b', [side * .114, .036, .215], [.083, .073, .046]);
    socket.rotation.z = side * .16;
    part(parent, 'shard', ember, [side * .113, .046, .255], [.028, .023, .014], true);
    const brow = part(parent, 'box', '#eee3c6', [side * .11, .106, .203], [.133, .042, .078]);
    brow.rotation.z = side * .25;
    part(parent, 'box', '#f0dfb9', [side * .036, -.12, .248], [.037, .043, .02]);
  }
  part(parent, 'crystal', SHADOW, [0, -.034, .25], [.037, .04, .015]);
}

function skeleton(root, model, {group, part}) {
  const spine = '#87756c', wrap = '#62405b';
  const left = group(model, [-.18, .76, 0]), right = group(model, [.18, .76, 0]);
  const armL = group(model, [-.31, 1.39, 0]), armR = group(model, [.31, 1.39, 0]);
  const head = group(model, [0, 1.84, .015]);
  for (const leg of [left, right]) {
    line(part, leg, [0, -.031, .012], [0, -.32, .075], .106, BONE);
    part(leg, 'shard', '#bdac89', [0, -.34, .06], [.104, .10, .095]);
    line(part, leg, [-.035, -.35, .04], [-.05, -.63, -.006], .039, '#ac987a');
    line(part, leg, [.04, -.35, .054], [.05, -.64, -.018], .055, BONE);
    part(leg, 'box', '#bba786', [0, -.677, .075], [.18, .13, .255]);
  }
  for (const [side, arm] of [[-1, armL], [1, armR]]) {
    part(arm, 'sphere', BONE, [0, -.025, 0], [.141, .14, .15]);
    line(part, arm, [0, -.05, 0], [side * .055, -.27, .03], .092, BONE);
    part(arm, 'shard', spine, [side * .055, -.27, .03], [.081, .078, .076]);
    line(part, arm, [side * .053, -.285, .034], [side * .071, -.50, .114], .073, BONE);
    part(arm, 'box', wrap, [side * .07, -.44, .089], [.124, .122, .135]);
    part(arm, 'box', '#cdbc99', [side * .066, -.53, .122], [.14, .136, .116]);
  }
  part(model, 'sphere', wrap, [0, .77, -.015], [.255, .17, .17]);
  part(model, 'box', spine, [0, 1.15, -.025], [.115, .65, .13]);
  for (let n = 0; n < 4; n++) {
    const y = .97 + n * .12, width = .172 + n * .03;
    for (const s of [-1, 1]) {
      line(part, model, [s * .028, y + .015, .17], [s * width, y + .063, .121], .045, BONE);
      line(part, model, [s * width, y + .063, .121], [s * width * .67, y + .065, -.104], .044, '#b3a087');
    }
  }
  part(model, 'box', '#c0ab88', [0, 1.48, .02], [.44, .09, .16]);
  part(model, 'box', '#c0ab88', [0, 1.6, .0], [.09, .215, .1]);
  const sash = part(model, 'box', wrap, [.116, .78, .17], [.12, .325, .045]);
  sash.rotation.z = -.28;
  skull(part, head);
  root.userData.rig = {left, right, armL, armR, head, type: 'skeleton'};
}

function colossus(root, model, {group, part}) {
  const obsidian = '#2e2a37', bronze = '#664357', rock = '#536472', rockDark = '#384755';
  const fire = '#ffad64', ash = '#87949d';
  const left = group(model, [-.235, .83, 0]), right = group(model, [.235, .83, 0]);
  const armL = group(model, [-.58, 1.47, 0]), armR = group(model, [.58, 1.47, 0]);
  const head = group(model, [0, 1.98, .025]);
  for (const [side, leg, arm] of [[-1, left, armL], [1, right, armR]]) {
    part(leg, 'sphere', rockDark, [0, -.22, -.025], [.218, .379, .245]);
    const greave = part(leg, 'box', rock, [side * .02, -.37, .14], [.26, .34, .17]);
    greave.rotation.z = side * .10;
    part(leg, 'box', obsidian, [0, -.61, .11], [.345, .235, .47]);
    part(leg, 'crystal', ember, [0, -.41, .232], [.039, .106, .018], true);
    part(arm, 'sphere', rock, [side * .045, -.026, -.02], [.33, .342, .333]);
    const plate = part(arm, 'box', ash, [side * .073, .103, .082], [.462, .139, .48]);
    plate.rotation.z = side * -.21;
    part(arm, 'sphere', rockDark, [side * .085, -.43, .04], [.24, .36, .24]);
    part(arm, 'box', obsidian, [side * .095, -.66, .045], [.34, .25, .35]);
    part(arm, 'box', bronze, [side * .087, -.44, .225], [.215, .255, .09]);
    const seam = part(arm, 'crystal', fire, [side * .09, -.425, .28], [.048, .12, .023], true);
    seam.rotation.z = side * .38;
  }
  part(model, 'sphere', obsidian, [0, 1.2, 0], [.53, .57, .37]);
  part(model, 'sphere', rock, [0, 1.35, -.125], [.542, .37, .31]);
  part(model, 'box', rockDark, [0, .89, .055], [.78, .19, .42]);
  part(model, 'crystal', bronze, [0, 1.37, .28], [.266, .338, .159]);
  part(model, 'crystal', '#382837', [0, 1.38, .388], [.186, .273, .075]);
  part(model, 'crystal', fire, [0, 1.4, .437], [.109, .218, .048], true);
  part(model, 'crystal', '#ffe4ad', [-.028, 1.437, .474], [.034, .118, .022], true);
  for (const side of [-1, 1]) {
    const plate = part(model, 'box', ash, [side * .327, 1.47, .234], [.266, .13, .20]);
    plate.rotation.z = side * -.4;
    const cheek = part(head, 'box', rock, [side * .212, -.041, .082], [.127, .245, .27]);
    cheek.rotation.z = side * -.20;
    const crown = part(head, 'cone', rock, [side * .215, .237, -.027], [.116, .462, .144]);
    crown.rotation.z = side * -.34;
    part(head, 'box', fire, [side * .103, .022, .222], [.102, .039, .038], true);
  }
  part(head, 'sphere', obsidian, [0, .04, -.043], [.273, .24, .266]);
  part(head, 'box', ash, [0, .099, .182], [.391, .097, .112]);
  part(head, 'box', rock, [0, -.112, .156], [.213, .128, .23]);
  root.scale.setScalar(1.8);
  root.userData.healthHeight = 2.63;
  root.userData.rig = {left, right, armL, armR, head, type: 'colossus'};
}

function slime(root, model, {part}) {
  part(model, 'sphere', '#41272e', [0, .165, 0], [.53, .193, .484]);
  part(model, 'round', '#77505b', [.016, .365, -.018], [.479, .399, .432]);
  part(model, 'sphere', '#9b6971', [-.042, .49, -.051], [.38, .26, .35]);
  for (const [x, y, z, s] of [[-.46, .135, .09, .153], [.397, .128, .228, .142], [.188, .12, -.418, .119]]) {
    part(model, 'shard', '#693b53', [x, y, z], [s, s * .69, s]);
  }
  part(model, 'shard', '#e3a290', [-.172, .632, .134], [.16, .042, .112]);
  part(model, 'shard', '#ba8699', [.12, .66, -.199], [.115, .035, .078]);
  for (const s of [-1, 1]) {
    const frame = part(model, 'shard', '#32222e', [s * .152, .418, .367], [.113, .09, .065]);
    frame.rotation.z = s * .25;
    const eye = part(model, 'shard', ember, [s * .146, .427, .416], [.054, .026, .024], true);
    eye.rotation.z = s * .30;
  }
}

function bat(root, model, {group, part, material}) {
  part(model, 'sphere', '#32263c', [0, .94, 0], [.21, .252, .17]);
  part(model, 'sphere', '#624464', [0, 1.115, .033], [.20, .155, .177]);
  part(model, 'sphere', '#9a5573', [0, .953, .140], [.139, .163, .045]);
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = group(model, [side * .174, 1.033, 0]);
    const ear = part(model, 'cone', '#86607e', [side * .124, 1.298, .016], [.094, .236, .079]);
    ear.rotation.z = side * -.28;
    part(model, 'shard', '#ffae82', [side * .078, 1.132, .180], [.036, .026, .021], true);
    // A thin solid membrane stays readable both from the camera and from below.
    const points = [[0, .14], [.26, .25], [.46, .28], [.76, .11], [.63, -.27], [.46, -.113], [.393, -.34], [.279, -.184], [.175, -.255], [.07, -.102], [0, -.115]];
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(side * x, -z)));
    const membrane = new T.ExtrudeGeometry(shape, {depth: .033, bevelEnabled: false});
    membrane.rotateX(-Math.PI / 2);
    const sheet = new T.Mesh(membrane, material('#74435f'));
    sheet.userData.ownGeometry = true;
    sheet.castShadow = true;
    wing.add(sheet);
    const joints = [[.25, .13], [.465, .253], [.728, .101], [.626, -.241], [.394, -.303], [.173, -.220]];
    const a = [side * .245, .043, .129];
    for (const [x, z] of joints.slice(1)) {
      line(part, wing, a, [side * x, .043, z], .026, '#bd6d83');
    }
    line(part, wing, [0, .048, .025], a, .047, '#a95b75');
    wings.push(wing);
  }
  root.userData.wings = wings;
}

function spider(root, model, {part}) {
  const shell = '#70415b', leg = '#513951', knee = '#af6384';
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = -.35 + i * .204, reach = .68 + (i % 3 === 0 ? .07 : .11), sweep = -.31 + i * .21;
    const a = [side * .24, .267, z], b = [side * reach * .75, .396, z + sweep * .31], end = [side * reach, .055, z + sweep];
    line(part, model, a, b, .066, leg);
    line(part, model, b, end, .06, leg);
    part(model, 'shard', knee, b, [.062, .061, .066]);
  }
  part(model, 'sphere', '#452939', [0, .327, -.143], [.399, .301, .427]);
  part(model, 'sphere', shell, [0, .421, -.19], [.366, .25, .375]);
  part(model, 'crystal', '#a15273', [0, .639, -.152], [.105, .041, .17]);
  part(model, 'crystal', '#de8c9e', [0, .638, -.165], [.044, .046, .10]);
  part(model, 'sphere', '#825069', [0, .28, .295], [.261, .193, .231]);
  for (const s of [-1, 1]) {
    part(model, 'shard', '#f6a584', [s * .108, .31, .480], [.06, .046, .026], true);
    const fang = part(model, 'cone', '#b58b91', [s * .114, .163, .493], [.049, .17, .044]);
    fang.rotation.x = -2.88;
  }
}

function spore(root, model, {part}) {
  part(model, 'sphere', '#6f554b', [0, .181, 0], [.26, .21, .23]);
  part(model, 'sphere', '#c09d87', [0, .45, 0], [.216, .484, .179]);
  part(model, 'sphere', '#594056', [0, .765, -.011], [.56, .112, .49]);
  part(model, 'round', '#ae685e', [0, .966, -.024], [.559, .251, .493]);
  part(model, 'sphere', '#d5906e', [-.047, 1.042, -.058], [.417, .174, .385]);
  for (const [x, y, z, r] of [[-.25, 1.148, .119, .08], [.103, 1.211, .060, .068], [.264, 1.113, -.10, .075], [-.127, 1.111, -.329, .053], [.33, 1.063, .218, .05], [-.369, 1.03, -.104, .044]]) {
    part(model, 'shard', '#f1c298', [x, y, z], [r, r * .22, r * .79]);
  }
  for (const side of [-1, 1]) part(model, 'shard', '#693a4d', [side * .087, .539, .153], [.048, .064, .035]);
  part(model, 'crystal', '#d68874', [0, .383, .186], [.03, .045, .021]);
}

function wraith(root, model, {part}) {
  const robe = '#594169', dark = '#35273e', seam = '#8f6b9d';
  part(model, 'cone', dark, [0, .9, -.04], [.35, 1.16, .285]);
  part(model, 'sphere', robe, [0, 1.19, -.033], [.38, .398, .27]);
  part(model, 'sphere', robe, [0, 1.52, -.029], [.337, .381, .263]);
  part(model, 'sphere', '#231a2c', [0, 1.492, .187], [.219, .229, .119]);
  for (const s of [-1, 1]) {
    const shroud = part(model, 'crystal', seam, [s * .238, 1.427, .134], [.091, .261, .092]);
    shroud.rotation.z = s * -.16;
    part(model, 'shard', '#ffafd1', [s * .077, 1.52, .282], [.05, .025, .028], true);
    const arm = part(model, 'cone', robe, [s * .422, .95, .045], [.143, .62, .15]);
    arm.rotation.z = s * .46;
  }
  for (const [x, y, z, angle] of [[-.219, .602, -.032, .18], [.11, .508, .086, -.2], [.266, .581, -.133, -.21], [-.068, .411, -.262, .12]]) {
    const rag = part(model, 'crystal', seam, [x, y, z], [.092, .344, .048]);
    rag.rotation.z = angle;
  }
  const hood = part(model, 'cone', robe, [0, 1.878, -.075], [.196, .345, .157]);
  hood.rotation.x = -.21;
}

const models = {slime, bat, skeleton, spore, spider, wraith, colossus};
const opponentTemplates = new Map();
const pickupTemplates = new Map();

// Compile once per visual type. Spawned actors have independent pivots and
// transforms, but share the rigid geometry and materials with their template.
function instantiate(template) {
  const links = new Map();
  function copy(source) {
    const target = source.isMesh
      ? new T.Mesh(source.geometry, source.material)
      : new T.Group();
    target.position.copy(source.position);
    target.quaternion.copy(source.quaternion);
    target.scale.copy(source.scale);
    target.castShadow = source.castShadow;
    target.receiveShadow = source.receiveShadow;
    links.set(source, target);
    for (const child of source.children) target.add(copy(child));
    return target;
  }
  const root = copy(template);
  const {model, type, rig, wings, item, pickupKind, healthHeight} = template.userData;
  Object.assign(root.userData, {type, pickupKind, healthHeight});
  if (model) root.userData.model = links.get(model);
  if (item) root.userData.item = links.get(item);
  if (wings) root.userData.wings = wings.map(wing => links.get(wing));
  if (rig) {
    root.userData.rig = {type: rig.type};
    for (const key of ['left', 'right', 'armL', 'armR', 'head']) root.userData.rig[key] = links.get(rig[key]);
  }
  return root;
}

export function buildOpponent(type, tools) {
  const key = Object.hasOwn(models, type) ? type : 'wraith';
  if (!opponentTemplates.has(key)) {
    const root = tools.group(), model = tools.group(root);
    root.userData.model = model;
    root.userData.type = key;
    models[key](root, model, tools);
    opponentTemplates.set(key, tools.compileModel(root));
  }
  return instantiate(opponentTemplates.get(key));
}

function glint(part, parent, color, x, y, z, size) {
  return part(parent, 'crystal', color, [x, y, z], [size, size * 2, size], true);
}

function makePickup(drop, {group, part, compileModel}) {
  const root = group(), item = group(root, [0, .215, 0]);
  const value = drop.value > 30 ? 1.3 : 1;
  if (drop.kind === 'heal') {
    part(item, 'sphere', '#822749', [0, .008, 0], [.234, .169, .234]);
    part(item, 'sphere', '#da617b', [0, .040, 0], [.203, .162, .203], true);
    part(item, 'box', '#fff3d9', [0, .187, 0], [.073, .027, .275], true);
    part(item, 'box', '#fff3d9', [0, .187, 0], [.275, .027, .073], true);
  } else if (drop.kind === 'relic') {
    part(item, 'crystal', '#dc8d34', [0, .077, 0], [.235, .276, .235], true);
    part(item, 'crystal', '#ffe8a1', [0, .194, 0], [.14, .188, .14], true);
    const crown = part(item, 'ring', '#c6974b', [0, .045, 0], [.313, .313, .313], true);
    crown.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const spike = glint(part, item, '#ffe8a1', Math.cos(a) * .292, .018, Math.sin(a) * .292, .07);
      spike.rotation.y = -a;
      spike.rotation.z = Math.PI / 2;
    }
  } else if (drop.kind === 'wood') {
    for (const [x, y, z, angle] of [[-.05, -.03, .075, -.17], [.02, .045, -.047, .18]]) {
      const log = group(item, [x, y, z]);log.rotation.y = angle;
      const bark = part(log, 'cylinder', '#a16d45', [0, 0, 0], [.108, .37, .108]);bark.rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        const end = part(log, 'cylinder', '#e2ba7b', [side * .19, 0, 0], [.083, .027, .083]);end.rotation.z = Math.PI / 2;
        const heart = part(log, 'cylinder', '#936142', [side * .207, 0, 0], [.04, .009, .04]);heart.rotation.z = Math.PI / 2;
      }
    }
  } else if (drop.kind === 'stone') {
    part(item, 'sphere', '#8c9a9a', [-.09, .016, .037], [.149, .128, .14]);
    const main = part(item, 'crystal', '#c0c8bd', [.045, .072, -.029], [.165, .174, .155]);
    main.rotation.z = .35;
    part(item, 'crystal', '#7d9195', [.155, .008, .092], [.104, .122, .105]);
  } else {
    item.scale.setScalar(value);
    part(item, 'crystal', '#73e7df', [0, .078, 0], [.152, .279, .144], true);
  }
  root.userData.item = item;
  root.userData.pickupKind = drop.kind;
  compileModel(root);
  root.traverse(node => { node.castShadow = false; node.receiveShadow = false; });
  return root;
}

export function buildPickup(drop, tools) {
  const key = ['heal', 'wood', 'stone', 'relic'].includes(drop.kind) ? drop.kind
    : drop.value > 30 ? 'xp-large' : 'xp';
  if (!pickupTemplates.has(key)) pickupTemplates.set(key, makePickup(drop, tools));
  return instantiate(pickupTemplates.get(key));
}

export function disposeOpponentResources() {
  for (const cache of [opponentTemplates, pickupTemplates]) {
    for (const root of cache.values()) {
      root.traverse(node => { if (node.userData.ownGeometry) node.geometry.dispose(); });
    }
    cache.clear();
  }
}
