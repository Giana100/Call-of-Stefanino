// Overlay sportivo. Le quote di questo spazio di animazione sono in millimetri.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const V = T.Vector3,
  PI = Math.PI,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const coal = 0x1a2024,
  edge = 0x41494c,
  steel = 0x858987,
  black = 0x0d1114;
const xyz = new V(),
  axis = new V(0, 0, 1);
function group(p) {
  let o = new T.Group();
  p.add(o);
  return o;
}
function mesh(p, g, m) {
  let o = new T.Mesh(g, m);
  p.add(o);
  return o;
}
function mat(m = 0.18, r = 0.57) {
  return new T.MeshStandardMaterial({ vertexColors: true, metalness: m, roughness: r });
}
function led(c) {
  return new T.MeshBasicMaterial({ color: c, toneMapped: false });
}

// Raggruppa le parti rigide. Per ogni vertice mantiene gli indici delle ossa
// e la tinta di base, così le modifiche al profilo non ricreano le geometrie.
function batch() {
  const pos = [],
    nor = [],
    rgb = [],
    indices = [],
    bones = [],
    weights = [],
    swatches = [];
  function put(geo, c, x, y, z, rot = [0, 0, 0], bone = 0, scale = [1, 1, 1]) {
    const id = pos.length / 3,
      m = new T.Matrix4().compose(
        new V(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(...rot)),
        new V(...scale),
      );
    geo.applyMatrix4(m);
    const a = geo.attributes,
      k = Array.isArray(c) ? c : [c, 1],
      col = new T.Color(typeof k[0] === 'string' ? 0xffffff : k[0]).multiplyScalar(k[1]);
    for (let i = 0; i < a.position.count; i++) {
      pos.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
      nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      rgb.push(col.r, col.g, col.b);
      if (typeof bone === 'function') {
        let n = bone(a.position.getZ(i)),
          b = Math.floor(n);
        bones.push(b, b + 1, 0, 0);
        weights.push(1 - (n - b), n - b, 0, 0);
      } else {
        bones.push(bone, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    if (typeof k[0] === 'string') swatches.push([id, pos.length / 3, k[0], k[1]]);
    for (let i = 0; i < (geo.index?.count ?? a.position.count); i++)
      indices.push(id + (geo.index ? geo.index.getX(i) : i));
    geo.dispose();
  }
  function box(c, x, y, z, w, h, d, r = 0, rot, b) {
    put(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, rot, b);
  }
  function cyl(c, x, y, z, r, h, dir = 'z', n = 16, b, r2 = r) {
    put(
      new T.CylinderGeometry(r, r2, h, n),
      c,
      x,
      y,
      z,
      dir === 'z' ? [PI / 2, 0, 0] : dir === 'x' ? [0, 0, -PI / 2] : [0, 0, 0],
      b,
    );
  }
  function ring(c, x, y, z, r, t, dir = 'z', n = 24, b) {
    put(
      new T.TorusGeometry(r, t, 6, n),
      c,
      x,
      y,
      z,
      dir === 'z' ? [0, 0, 0] : dir === 'x' ? [0, PI / 2, 0] : [PI / 2, 0, 0],
      b,
    );
  }
  function oval(c, x, y, z, w, h, d, b, rot) {
    put(new T.SphereGeometry(1, 12, 8), c, x, y, z, rot, b, [w, h, d]);
  }
  function finish(parent, material, joints) {
    const geo = new T.BufferGeometry();
    const attr = (name, arr, n) => geo.setAttribute(name, new T.Float32BufferAttribute(arr, n));
    attr('position', pos, 3);
    attr('normal', nor, 3);
    attr('color', rgb, 3);
    geo.setIndex(indices);
    let obj;
    if (joints) {
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4));
      attr('skinWeight', weights, 4);
      obj = new T.SkinnedMesh(geo, material);
      obj.add(joints[0]);
      obj.bind(new T.Skeleton(joints));
      obj.frustumCulled = false;
      parent.add(obj);
    } else obj = mesh(parent, geo, material);
    const tint = new T.Color();
    obj.recolor = (p) => {
      const a = geo.attributes.color;
      for (const [from, to, k, v] of swatches) {
        tint.set(p[k]).multiplyScalar(v);
        for (let i = from; i < to; i++) a.setXYZ(i, tint.r, tint.g, tint.b);
      }
      a.needsUpdate = true;
    };
    return obj;
  }
  return { put, box, cyl, ring, oval, finish };
}
function bones() {
  const list = [];
  function joint(name, parent, x, y, z) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent >= 0) list[parent].add(b);
    return list.push(b) - 1;
  }
  return { joint, list };
}
function arm(scene, rig, side) {
  const left = side < 0,
    g = 'gloves',
    a = 'accent',
    s = 'cloth';
  const textile = mat(0.025, 0.86),
    palm = batch(),
    fingers = bones();
  const { box, oval } = palm;
  fingers.joint('Carpo', -1, 0, 0, 0);
  // Palmo, dorso anatomico, protezione sulle nocche, pollice opponibile.
  oval(g, side * 33, 0, 0, 22, 44, 40);
  oval([g, 0.75], side * 42, -3, 21, 25, 34, 28);
  box([g, 1.22], side * 49, 2, 2, 18, 66, 54, 8, [0, -side * 0.22, 0]);
  box('vest', side * 58, 3, 1, 6, 51, 37, 2, [0, -side * 0.22, 0]);
  for (let j = -1; j < 2; j++) box([g, 1.7], side * 61, 1 + j * 11, 1, 4, 5, 26, 1, [0, -side * 0.22, 0]);
  box(a, side * 60, 26, 1, 5, 3, 20, 1);
  const thumb = fingers.joint('Pollice', 0, side * 32, 24, 23);
  oval([g, 1.2], side * 36, 32, 17, 15, 19, 29, thumb, [0.5, 0, 0]);
  oval(g, side * 35, 47, -7, 13, 14, 25, thumb, [0.26, 0, 0]);
  box([g, 0.62], side * 46, 51, -10, 5, 10, 23, 2, [0.26, 0, 0], thumb);
  const knuckles = [];
  for (let j = 0; j < 4; j++) {
    const y = 28 - j * 18,
      d = [0, -2, -1, 3][j],
      size = j === 3 ? 0.89 : 1;
    const b = fingers.joint('Falange ' + j, 0, side * 33, y, -19 + d);
    const q = fingers.joint('Falange distale ' + j, b, -side * 23, 0, -14);
    knuckles.push([b, q]);
    oval([g, 1.07], side * 24, y, -30 + d, 20, 10 * size, 12, b, [0, -side * 0.45, 0]);
    box('vest', side * 40, y, -26 + d, 12, 16 * size, 17, 5, [0, side * 0.47, 0], b);
    oval([g, 1.32], -side * 6, y, -36 + d, 22, 9 * size, 10, q, [0, side * 0.16, 0]);
    oval([g, 0.88], -side * 24, y, -29 + d, 11, 8.9 * size, 13, q);
  }
  const hand = palm.finish(rig, textile, fingers.list);
  hand.name = left ? 'Guanto sinistro' : 'Guanto destro';
  const sleeve = batch(),
    fore = bones();
  fore.joint('Polso', -1, 0, 0, 0);
  fore.joint('Radio', 0, 0, 0, 117);
  fore.joint('Gomito', 1, 0, 0, 151);
  function shape(pts, c) {
    const geo = new T.LatheGeometry(
      pts.map(([z, r]) => new T.Vector2(r, z)),
      24,
    );
    sleeve.put(geo, c, 0, 0, 0, [PI / 2, 0, 0], (z) => clamp(z / 139, 0, 1.999), [1, 1, 0.92]);
  }
  shape(
    [
      [-17, 1],
      [-15, 27],
      [0, 32],
      [41, 35],
      [55, 34],
      [58, 1],
    ],
    g,
  );
  shape(
    [
      [12, 33],
      [14, 35],
      [31, 36],
      [34, 34],
    ],
    'vest',
  );
  shape(
    [
      [22, 36],
      [24, 36.3],
    ],
    a,
  );
  shape(
    [
      [38, 30],
      [46, 37],
      [64, 37],
      [69, 41],
      [75, 43],
      [81, 41],
      [86, 45],
      [93, 43],
      [101, 47],
      [126, 50],
      [149, 56],
      [163, 55],
      [179, 57],
      [188, 60],
      [193, 56],
      [202, 59],
      [224, 58],
      [236, 62],
      [248, 59],
      [270, 63],
      [290, 60],
      [328, 50],
      [328, 0],
    ],
    s,
  );
  shape(
    [
      [42, 35],
      [44, 39],
      [59, 40],
      [64, 37],
    ],
    [s, 0.63],
  );
  for (let k of [47, 56])
    shape(
      [
        [k, 40],
        [k + 1.5, 40],
      ],
      [s, 1.55],
    );
  sleeve.box('vest', 0, 33, 23, 27, 9, 23, 4);
  sleeve.box(edge, 0, 38, 23, 21, 5, 18, 3);
  for (let j = 0; j < 3; j++) sleeve.box(a, -6 + j * 5, 41, 23, 2.8, 1, 9 - j * 1.2);
  shape(
    [
      [68, 41],
      [69, 41.5],
    ],
    [s, 0.65],
  );
  // Rinforzo in tessuto cucito sul lato esterno del polso.
  for (let i = -3; i <= 3; i++) {
    const f = i * 0.225;
    sleeve.box([g, 1.35], Math.sin(f) * 37, Math.cos(f) * 34, 13, 5, 1.75, 3, 0.8, [0, 0, -f]);
  }
  const fabric = mat(0.02, 0.87);
  const pattern = { value: 0 };
  fabric.onBeforeCompile = (shader) => {
    shader.uniforms.uniformStyle = pattern;
    shader.vertexShader =
      'varying vec3 sleevePosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsleevePosition=position;',
      );
    shader.fragmentShader =
      'varying vec3 sleevePosition; uniform float uniformStyle;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec3 vp=sleevePosition;
   float leather=sin(3.5*vp.x+vp.y*2.)*sin(3.5*vp.z-vp.y*2.);
   diffuseColor.rgb*=.94+.045*leather+.09*fract(sin(dot(floor(vp.xyz*1.5),vec3(3.21,18.32,53.71)))*346.25);
   if(sleevePosition.z>65. && uniformStyle!=1.){
    vec3 p=sleevePosition;
    float rip=sin(p.z*1.55)*sin((p.x+p.y)*1.6);
    float grain=fract(52.982*fract(dot(floor(p.xz*2.),vec2(.06711,.005837))));
    float seam=abs(p.x*.64+p.y*.77+sin(p.z*.037)*2.8);
    float shadow=1.-.29*exp(-seam*.5)+.15*exp(-abs(seam-3.))*(.5+.5*sin(p.z*1.6));
    diffuseColor.rgb *= (.95+.05*rip+.09*grain)*shadow;
    if(uniformStyle==2.||uniformStyle==5.||uniformStyle==7.){
     vec3 v=uniformStyle==5.?p*.04:floor(p*.2)*.32;
     float f=sin(v.x+sin(v.z*1.4))+sin(v.z+v.x*.42)*cos(v.y)+.45*cos(v.x*3.-v.z*2.);
     diffuseColor.rgb *= f<-.79?vec3(.42,.49,.44):f>.44?vec3(1.72,1.42,1.07):vec3(.83,.88,.71);
    }
   }
  `,
      );
  };
  const part = sleeve.finish(scene, fabric, fore.list);
  part.name = left ? 'Avambraccio sinistro' : 'Avambraccio destro';
  const wrist = new V(),
    dir = new V(),
    elbow = new V();
  function pose(x, y, z, open, reach, fire, run, t) {
    hand.position.set(x, y, z);
    hand.rotation.set(-0.07 + reach * 0.21, side * (0.05 + reach * 0.24), -side * 0.065 - reach * 0.18);
    fingers.list[thumb].rotation.x = 0.26 * open - 0.04 * fire;
    fingers.list[thumb].rotation.y = -side * 0.18 * open;
    for (let j = 0; j < 4; j++) {
      let [i, k] = knuckles[j],
        f = open * (1 - j * 0.06);
      if (!left && j === 0) f = 0.2 - 0.26 * fire;
      fingers.list[i].rotation.y = side * (0.89 * f + 0.013 * Math.sin(t * 3 + j));
      fingers.list[k].rotation.y = side * 0.57 * f;
    }
    wrist
      .set(side * 52, -7, 24)
      .applyQuaternion(hand.quaternion)
      .add(hand.position)
      .applyQuaternion(rig.quaternion)
      .add(rig.position);
    elbow.set(side * (left ? 350 : 322), -277 - 52 * run, -194 + (left ? 26 : 86));
    elbow.x += 0.34 * wrist.x;
    elbow.y += (wrist.y + 179) * 0.59;
    dir.subVectors(elbow, wrist);
    part.position.copy(wrist);
    part.scale.z = clamp(dir.length() / 278, 0.44, 1.95);
    part.quaternion.setFromUnitVectors(axis, dir.normalize());
    fore.list[0].rotation.z = side * 0.42 - reach * 0.56;
    fore.list[1].rotation.z = reach * 0.37;
    fore.list[2].rotation.x = 0.08 + run * 0.14;
  }
  function customize(p) {
    pattern.value = Number(p.outfit) || 0;
    hand.recolor(p);
    part.recolor({ ...p, cloth: p.outfit == 1 ? p.skin : p.cloth });
  }
  return { pose, customize };
}

import { luci } from './catalogo.js';
function display(root, small, color, spec) {
  const board = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!board) return () => {};
  board.width = 512;
  board.height = 256;
  const ctx = board.getContext('2d'),
    map = new T.CanvasTexture(board);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  const panel = mesh(
    root,
    new T.PlaneGeometry(56, 28),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  panel.position.set(0, -64, small ? 79.1 : 106.1);
  let prev = '';
  return (n, max, loading) => {
    const key = 4 * (n * 1000 + max) + Number(loading);
    if (prev === key) return;
    prev = key;
    const ink = loading ? '#effdfa' : n <= max * 0.23 ? '#ff693f' : '#' + color.getHexString();
    ctx.fillStyle = '#091416';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = ink;
    ctx.font = 'bold 45px monospace';
    ctx.fillText(spec.name, 28, 64, 402);
    ctx.fillStyle = '#e1f3eb';
    ctx.font = 'bold 146px monospace';
    ctx.fillText(loading ? '••' : String(n).padStart(2, '0'), 21, 191);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i < Math.ceil((12 * n) / max) ? ink : '#273234';
      ctx.fillRect(29 + i * 38, 207, 31, 23);
    }
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#203436';
    ctx.beginPath();
    ctx.arc(385, 109, 69, 0, PI * 2);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.arc(385, 109, 69, -PI / 2, PI * ((2 * n) / max - 0.5));
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = 'bold 73px monospace';
    ctx.fillText(String(spec.id + 1), 362, 135, 80);
    map.needsUpdate = true;
  };
}
export function device(rig, small, id = +small) {
  const spec = luci[id];
  const root = group(rig),
    core = batch(),
    leds = batch(),
    cell = group(root),
    cap = batch(),
    slide = group(root),
    moving = batch();
  const color = new T.Color(spec.color);
  root.name = spec.name;
  const glow = led(color),
    coating = mat(0.36, 0.42),
    base = small ? 0x444955 : 0x384144;
  const shell = spec.shell,
    accent = id > 1 ? new T.Color(spec.color).multiplyScalar(0.54).getHex() : small ? 0x318484 : 0xbb6430;
  coating.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 panelUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npanelUV=position;');
    shader.fragmentShader =
      'varying vec3 panelUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 metalUV = panelUV.zx + panelUV.y * vec2(.79,-.442);
    float patina = fract(52.982*fract(dot(floor(metalUV*1.6),vec2(.06711,.005837))));
    float brushing = sin((metalUV.y+sin(metalUV.x*.004)) * 2.);
    diffuseColor.rgb *= .945+.105*patina+.025*brushing;
  `,
      );
  };
  const end = small ? -283 : -466,
    back = small ? 79 : 106,
    grip = small ? -134 : -227;
  const { box, cyl, ring } = core;
  // Guscio a doppia parete e impugnature con nervature gommate.
  box(coal, 0, -86, -28, 76, 86, 200, 15);
  box(base, 0, -81, -34, 79, 71, 190, 11);
  box(coal, 0, -150, 35, 44, 105, 61, 12, [-0.17, 0, 0]);
  box(black, 0, -149, 33, 47, 73, 56, 9, [-0.17, 0, 0]);
  box(edge, 0, -201, 46, 49, 15, 66, 6);
  box(edge, -10, -119, grip + 5, 69, 36, 68, 11, [0, 0, -0.3]);
  box(black, -22, -157, grip, 42, 84, 47, 11);
  box(base, -22, -190, grip, 48, 14, 58, 6);
  for (let j = 0; j < 5; j++) box(coal, -22, -132 - j * 12, grip, 45, 6, 49, 2);
  // Vano posteriore rastremato, monitor protetto.
  box(coal, 0, -83, back - 34, 81, 79, 60, 13);
  box(base, 0, -70, back - 20, 78, 55, 38, 9);
  box(black, 0, -65, back - 6, 65, 37, 12, 5);
  box(steel, 0, -46, back - 12, 58, 2, 10, 1);
  if (!small) {
    box(coal, 0, -116, 146, 61, 51, 120, 11, [0.23, 0, 0]);
    box(base, 0, -108, 161, 67, 27, 78, 9, [0.23, 0, 0]);
    for (let i = 0; i < 5; i++) box(black, 0, -92 - i * 2, 138 + i * 10, 52, 5, 6, 2, [0.23, 0, 0]);
  } else {
    box(black, 0, -101, 73, 56, 23, 38, 6);
    box(shell, 0, -103, 91, 48, 17, 7, 3);
  }
  // Scocca sfaccettata sul dorso. Il canale luminoso rimane libero.
  const reach = -end - 45;
  cyl(black, 0, -83, end + reach / 2 + 17, 35, reach, 'z', 12);
  cyl(accent, 0, -83, end + 73, 36, 77, 'z', 12);
  cyl(black, 0, -83, end + 39, 41, 18, 'z', 12);
  cyl(base, 0, -83, end + 19, 39, 29, 'z', 12);
  cyl(coal, 0, -83, end + 6, 40, 10, 'z', 12);
  leds.cyl(0xffffff, 0, -83, end + 31, 40, 5, 'z', 12);
  for (const j of [53, 65, 77, 89]) {
    cyl(coal, 0, -83, end + j, 38, 7, 'z', 16);
    leds.ring(0xffffff, 0, -83, end + j + 5, 35, 1.7);
  }
  if (!small) {
    box(edge, 0, -74, -220, 73, 71, 247, 14);
    box(black, 0, -82, -212, 77, 43, 235, 12);
    box(shell, 0, -62, -228, 81, 43, 203, 10);
    box(coal, 0, -49, -212, 41, 21, 258, 6);
    for (let j = 0; j < 12; j++) box(base, 0, -38, -122 - j * 18, 39, 7, 12, 2);
  } else {
    box(shell, 0, -68, -129, 82, 72, 116, 16);
    box(black, 0, -57, -113, 40, 33, 115, 8);
    for (let j = 0; j < 5; j++) box(edge, 0, -41, -81 - j * 18, 32, 7, 12, 2);
  }
  for (const sign of [-1, 1]) {
    box(coal, sign * 36, -69, -23, 19, 50, 144, 7);
    box(shell, sign * 39, -61, -18, 18, 33, 143, 6);
    box(black, sign * 47, -63, -20, 4, 14, 87, 2);
    for (let j = 0; j < 7; j++) box(base, sign * 49, -63, -56 + j * 12, 3, 12, 7, 1, [0.3, 0, 0]);
    box(accent, sign * 36, -62, 61, 14, 41, 19, 5);
    box(edge, sign * 35, -67, back - 8, 5, 33, 10, 2);
    cyl(steel, sign * 33, -47, back - 4, 3, 6, 'z', 8);
    box(black, sign * 42, -75, small ? -134 : -231, 5, 26, small ? 81 : 180, 2);
    for (let i = 0; i < (small ? 4 : 9); i++) {
      box(edge, sign * 45, -67, -110 - i * 19, 5, 21, 9, 2, [0.43, 0, 0]);
      leds.box(0xffffff, sign * 45, -81, -110 - i * 19, 4, 3, 13);
    }
    for (const at of [-83, 43]) {
      cyl(black, sign * 48, -63, at, 5, 2, 'x', 10);
      cyl(steel, sign * 49, -63, at, 3.2, 2.2, 'x', 6);
    }
    moving.box(shell, sign * 30, -54, -54, 16, 24, 87, 5);
    for (let i = 0; i < 3; i++) moving.box(accent, sign * 30, -42, -48 + i * 12, 14, 2, 6);
  }
  box(coal, 0, -42, -19, 65, 14, 122, 6);
  box(black, 0, -37, 3, 52, 12, 58, 4);
  // Giunto laterale e indicatore continuo della riserva energetica.
  const watch = small ? -134 : -206;
  box(black, -42, -61, watch, 8, 23, small ? 76 : 122, 3);
  box(steel, -46, -57, watch, 2, 1.6, small ? 72 : 115);
  box(steel, -46, -66, watch, 2, 1.6, small ? 72 : 115);
  const bar = mesh(root, new T.BoxGeometry(3, 4, small ? 56 : 98), glow);
  bar.position.set(-47.5, -61, watch);
  for (let i = -2; i <= 2; i++) box(coal, -49.4, -61, watch + i * (small ? 11 : 19), 1.15, 13, 2);
  for (const w of [-1, 1]) {
    const h = small ? 31 : 53;
    cyl(edge, -47, -61, watch + w * h, 3, 3.4, 'x', 8);
    cyl(black, -49, -61, watch + w * h, 1.6, 2, 'x', 6);
  }
  for (let i = 0; i < 4; i++) box(steel, -30, -44, 50 + i * 6, 6, 1.2, 2);
  box(black, 0, -39, back - 37, 52, 4, 13, 1);
  for (const q of [-1, 1]) box(edge, q * 22, -40, back - 37, 6, 11, 12, 2);

  // Mirino ad anello sospeso con punto sul centro ottico.
  const radius = small ? 33 : 36;
  const fac = [16, 8, 6, 12, 24, 10, 8, 18, 9, 6, 18, 12, 6, 24, 10][id];
  for (const z of [-23, 4, 20]) ring(z === 4 ? base : coal, 0, 0, z, radius + 2, z === 4 ? 5 : 6, 'z', fac);
  for (let k = 0; k < fac; k++) {
    const f = (PI * 2 * (k + 0.5)) / fac;
    box(
      base,
      (radius + 3) * Math.sin(f),
      (radius + 3) * Math.cos(f),
      -2,
      (2 * PI * (radius + 4)) / fac,
      7,
      44,
      1,
      [0, 0, -f],
    );
  }
  ring(edge, 0, 0, 23, radius + 2, 3, 'z', fac);
  ring(black, 0, 0, 24, radius - 1, 2.4, 'z', fac);
  if (!small) {
    cyl(coal, 38, -3, -3, 13, 16, 'x', 16);
    cyl(edge, 47, -3, -3, 12, 8, 'x', 16);
    for (let i = 0; i < 12; i++)
      box(steel, 49, -3 + 11 * Math.sin((i * PI) / 6), -3 + 11 * Math.cos((i * PI) / 6), 5, 1.4, 2);
  }
  for (const sign of [-1, 1]) {
    box(coal, sign * 25, -29, 3, 9, 25, 45, 3, [0, 0, sign * 0.26]);
    leds.box(0xffffff, sign * 25, -26, 26, 3, 7, 2, 0, [0, 0, sign * 0.26]);
  }
  // Moduli di diffrazione. La gabbia, le pale e le scie ruotano attorno al fascio.
  const rotor = group(root);
  rotor.position.set(0, -83, end + (small ? 57 : 93));
  if (id > 1) {
    const wheel = batch(),
      prism = batch(),
      n = [0, 0, 3, 12, 5, 4, 6, 7, 5, 3, 9, 8, 6, 11, 4][id];
    const rad = 44 + (id % 4) * 3,
      length = small ? 64 : 102;
    for (let j of [-1, 1]) {
      const z = j * length * 0.5;
      wheel.ring(shell, 0, 0, z, rad - 5, 6, 'z', fac);
      prism.ring(0xffffff, 0, 0, z + 2, rad + 1, 1.3, 'z', fac);
    }
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n;
      const x = Math.cos(a),
        y = Math.sin(a),
        rot = [0, ((id % 3) - 1) * 0.2, a];
      switch (id) {
        case 2:
        case 7:
        case 13:
          wheel.cyl(coal, x * rad, y * rad, 9, id === 2 ? 15 : 9, length, 'z', 8);
          prism.cyl(0xffffff, x * rad, y * rad, 0, id === 2 ? 11 : 7, length * 1.25, 'z', 8);
          break;
        case 4:
        case 6:
        case 9:
        case 12:
          wheel.box(accent, x * rad, y * rad, 0, 19, 23, length + 8, 3, rot);
          for (let k = -1; k <= 1; k++)
            prism.box(0xffffff, x * (rad + 10), y * (rad + 10), k * 18, 3, 16, 6, 1, [0, 0, a]);
          break;
        case 3:
        case 8:
        case 11:
          wheel.oval(shell, x * rad, y * rad, 0, 18, 10, length * 0.76, 0, rot);
          prism.oval(0xffffff, x * (rad + 14), y * (rad + 14), 0, 6, 4, length * 0.51, 0, rot);
          break;
        default:
          for (let k = -4; k <= 4; k++) {
            const p = a + k * 0.136;
            wheel.box(
              id === 10 ? steel : shell,
              Math.cos(p) * rad,
              Math.sin(p) * rad,
              (k * length) / 9,
              10,
              22,
              14,
              2,
              [0, 0, p],
            );
            prism.box(
              0xffffff,
              Math.cos(p) * (rad + 5),
              Math.sin(p) * (rad + 5),
              (k * length) / 9,
              4,
              12,
              9,
              1,
              [0, 0, p],
            );
          }
      }
    }
    wheel.finish(rotor, coating);
    prism.finish(rotor, glow);
    for (const j of [-1, 1])
      for (let i = 0; i < (id % 5) + 2; i++)
        box(i % 2 ? accent : shell, 44 * j, -80, 40 - i * 13, 7, 57, 9, 2, [0.2, 0, 0]);
  }
  core.finish(root, coating);
  leds.finish(root, glow);
  moving.finish(slide, coating);
  const ret = batch();
  ret.cyl(0xffffff, 0, 0, 0, 1.75, 1, 'z', 12);
  for (const d of [-1, 1]) ret.box(0xffffff, d * 12, 0, 0, 6, 1, 1);
  ret.box(0xffffff, 0, -12, 0, 1, 6, 1);
  const aim = ret.finish(root, led(0xff4e25));
  const pane = mesh(
    root,
    new T.CircleGeometry(radius - 3, fac),
    new T.MeshBasicMaterial({
      color: small ? 0x3e97aa : 0xc4af78,
      opacity: 0.095,
      transparent: true,
      depthWrite: false,
    }),
  );
  pane.position.z = 3;
  // Cellula a innesto magnetico, spie di stato e corona scanalata.
  cap.box(coal, 0, 0, 0, 37, 61, 54, 9);
  cap.box(shell, -7, 0, 0, 28, 60, 49, 6);
  cap.box(accent, -3, 10, 0, 40, 16, 55, 5);
  cap.box(black, -4, -19, 0, 39, 8, 52, 2);
  for (let i = 0; i < 3; i++) cap.box(steel, -6, -14 + i * 7, 26, 19, 2, 2);
  cap.finish(cell, coating);
  const band = mesh(cell, new T.BoxGeometry(16, 6, 2), glow);
  band.position.set(-4, 10, 28);
  const monitor = display(root, small, color, spec);
  return { root, rotor, monitor, color, cell, slide, aim, end, grip, bar, watch };
}

function burst() {
  const size = 64,
    rgba = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / 32 - 1,
        y = (j + 0.5) / 32 - 1;
      const r = Math.hypot(x, y),
        f = Math.atan2(y, x);
      let a =
        Math.max(0, 1 - r) ** 2 * (0.75 + Math.pow(Math.abs(Math.sin(f * 4)), 15)) +
        0.75 * Math.exp(-r * r * 36);
      rgba.set([255, 255, 255, Math.min(255, 255 * a)], 4 * (j * size + i));
    }
  const tex = new T.DataTexture(rgba, size, size);
  tex.needsUpdate = true;
  tex.magFilter = T.LinearFilter;
  return new T.Sprite(
    new T.SpriteMaterial({
      map: tex,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
}

export function createViewmodel() {
  const camera = new T.PerspectiveCamera(54, 16 / 9, 8, 2300);
  const scene = new T.Scene(),
    rig = group(scene),
    muzzle = new V();
  scene.name = 'Prima persona';
  rig.name = 'Attrezzatura';
  const hemi = new T.HemisphereLight(0xf8fbff, 0xb19170, 1.34);
  const sun = new T.DirectionalLight(0xfff1d8, 2.74);
  sun.position.set(-0.66, 0.85, 0.32);
  const rim = new T.DirectionalLight(0xabc8ed, 2.05);
  rim.position.set(0.51, 0.33, -0.88);
  const flare = burst(),
    pulse = new T.PointLight(0xffb035, 0, 550, 1.7);
  flare.renderOrder = 25;
  scene.add(hemi, sun, rim, pulse, flare);
  const kits = [device(rig, false), device(rig, true)];
  const left = arm(scene, rig, -1),
    right = arm(scene, rig, 1);
  function customize(profile = {}) {
    const p = {
      skin: '#c68a63',
      cloth: '#48554a',
      vest: '#293533',
      gloves: '#23292a',
      accent: '#eab259',
      ...profile,
    };
    for (const [key, value] of Object.entries(p))
      if (typeof value === 'string' && /^[a-f0-9]{6}$/i.test(value)) p[key] = '#' + value;
    left.customize(p);
    right.customize(p);
  }
  function resize(aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  let swayX = 0,
    swayY = 0,
    prevFlash = 0;
  const darkSun = new T.Color(0xffa35b),
    daySun = new T.Color(0xfff1d8);
  let evening = 0;
  function update(dt, state) {
    const {
      time = 0,
      ads = 0,
      speed = 0,
      sprint = 0,
      strafe = 0,
      forward = 0,
      phase = 0,
      bob = 1,
      land = 0,
      air = 0,
      crouch = 0,
      prone = 0,
      vault = 0,
      lookX = 0,
      lookY = 0,
      kick = 0,
      flash = 0,
      reload = -1,
      empty = false,
      swap = 0,
      weapon = 0,
      wall = 0,
      ammo = 0,
      maxAmmo = 30,
    } = state;
    const active = +luci[weapon].compact;
    const kit = (kits[weapon] ??= device(rig, !!active, weapon));
    for (const k of kits) if (k) k.root.visible = k === kit;
    kit.rotor.rotation.z = time * (0.13 + weapon * 0.037) + kick * 0.44 + Math.max(reload, 0) * PI * 2;
    const { root, grip, cell, slide, end } = kit;
    const fade = 1 - Math.exp(-dt * 15),
      den = Math.max(dt, 0.004);
    swayX = mix(swayX, clamp(lookX / den, -4, 4), fade);
    swayY = mix(swayY, clamp(lookY / den, -4, 4), fade);
    evening = mix(evening, state.evening ? 1 : 0, 1 - Math.exp(-dt * 5));
    sun.intensity = 2.74 - evening * 1.12;
    sun.color.copy(daySun).lerp(darkSun, evening);
    hemi.intensity = 1.34 - evening * 0.58;
    rim.intensity = 2.05 - evening * 0.77;
    const ease = (a, b) => smooth(a, b, reload);
    // Posa con curve d'ingresso e di uscita distinte per mano e dispositivo.
    const busy = ease(0.0, 0.22) - ease(empty ? 0.81 : 0.72, 1);
    const reach = ease(0.036, 0.245) - ease(empty ? 0.86 : 0.78, 0.99);
    const take = ease(0.26, 0.345) - ease(0.61, 0.706);
    const away = ease(0.31, 0.46) - ease(0.49, 0.652);
    const emptyTrip = empty ? ease(0.75, 0.79) - ease(0.8, 0.875) : 0;
    const palm =
      ease(0.045, 0.109) -
      ease(0.185, 0.248) +
      ease(empty ? 0.835 : 0.719, empty ? 0.887 : 0.803) -
      ease(0.915, 0.985);
    const aim = ads * (1 - busy) * (1 - swap) * (1 - vault) * (1 - wall);
    const hip = 1 - aim,
      s = sprint * hip * (1 - busy);
    const drift = hip * hip;
    const gait = speed * bob * hip;
    const xWave = Math.sin(phase),
      yWave = Math.sin(phase * 2 - 0.52),
      zWave = Math.cos(phase);
    const breathing = Math.sin(time * 2.42) * 1.24 + Math.sin(time * 1.57) * 0.54;
    const lift = land * (0.35 + 0.65 * bob);
    const bounce = (5 + s * 7) * yWave * gait;
    const narrow = clamp(camera.aspect / 1.42, 0.52, 1);

    rig.position.set(
      ((139 - 10 * active) * narrow + strafe * 10 - swayX * 2.4 + Math.sin(time * 1.79) * 1.65) * drift +
        gait * (9 + 8 * s) * xWave +
        22 * busy +
        43 * swap +
        25 * wall +
        16 * vault,
      (-58 + 3 * active + breathing - 3 * strafe * strafe + air * 7 - 7 * crouch + 5 * prone) * hip +
        swayY * 2.2 * drift +
        bounce -
        28 * s -
        193 * swap -
        51 * wall -
        70 * vault -
        15 * lift -
        3 * kick +
        5 * busy,
      -406 +
        active * 25 +
        aim * (61 - 12 * active) +
        gait * (zWave * 6 + forward * 5) +
        wall * 60 +
        swap * 33 +
        busy * 13 +
        kick * (22 - 8 * aim) +
        14 * s,
    );
    const pitch =
      0.091 * hip +
      0.007 * breathing * drift +
      0.008 * swayY * drift +
      kick * (0.078 - 0.047 * aim) +
      0.019 * gait * yWave +
      0.07 * busy -
      0.071 * emptyTrip -
      0.105 * swap -
      0.57 * wall -
      0.39 * vault -
      0.034 * lift -
      0.061 * air * hip;
    const yaw =
      0.151 * hip +
      0.009 * swayX * drift +
      0.015 * strafe * hip +
      0.016 * gait * xWave +
      0.49 * s +
      0.29 * busy +
      0.33 * wall +
      0.27 * swap +
      0.15 * vault +
      0.009 * kick * Math.sin(time * 35);
    const bank =
      -0.095 * drift -
      0.054 * strafe * hip +
      0.02 * gait * zWave -
      0.029 * swayX * drift -
      0.29 * s -
      0.49 * busy -
      0.18 * wall -
      0.31 * swap +
      0.29 * vault -
      0.065 * prone * hip;
    const check = Math.sin(PI * (state.inspect || 0)) ** 2 * (1 - aim) * (1 - busy);
    rig.position.y += check * 61;
    rig.position.x += check * 28;
    rig.rotation.set(
      pitch + 0.09 * check,
      yaw + check * (0.63 + weapon * 0.013),
      bank + check * (-0.52 + 0.18 * Math.cos(time * 3 + weapon)),
      'YXZ',
    );
    slide.position.z = 12 * kick + 22 * emptyTrip + 3 * busy;
    kit.aim.visible = aim > 0.27;
    cell.position.set(
      -51 - 57 * take - 41 * away,
      -85 - 22 * take - 213 * away,
      -34 + 138 * away + 18 * take,
    );
    cell.rotation.set(0.55 * away, 0.22 * take, -0.4 * away);
    const replacing = reload >= 0.27 && reload < 0.72;
    const fraction = replacing ? 0.01 : clamp(ammo / Math.max(1, maxAmmo), 0.01, 1);
    kit.bar.scale.z = fraction;
    kit.bar.position.z = kit.watch + (1 - fraction) * (active ? 28 : 49);
    kit.monitor(ammo, maxAmmo, replacing);
    // La mano libera accompagna la cella nel suo arco. Le dita si chiudono
    // prima del distacco e si riaprono solo dopo la restituzione.
    const curve = Math.sin(PI * reach);
    const reset = empty ? ease(0.715, 0.756) - ease(0.812, 0.856) : 0;
    left.pose(
      mix(-22, cell.position.x, reach) - 45 * curve - 15 * reset,
      mix(-144, cell.position.y - 5, reach) - 31 * curve + 29 * reset,
      mix(grip, cell.position.z, reach) - 15 * curve + 48 * reset,
      palm + 0.44 * reset,
      reach,
      0,
      s,
      time,
    );
    right.pose(0, -147, 35, 0, 0, kick, s, time);
    muzzle.set(0, -83, end).applyQuaternion(rig.quaternion).add(rig.position);
    flare.visible = flash > 0.006;
    if (flare.visible) {
      if (flash > prevFlash) flare.material.rotation = Math.random() * PI;
      flare.position.copy(muzzle);
      flare.material.color.copy(kit.color);
      flare.material.opacity = flash * (0.88 - 0.48 * aim);
      flare.scale.setScalar((active ? 130 : 192) * (0.68 + 0.32 * flash));
    }
    pulse.color.copy(kit.color);
    pulse.intensity = flash * 19500;
    pulse.position.copy(muzzle);
    pulse.position.y += 48;
    pulse.position.z += 40;
    muzzle.multiplyScalar(0.001);
    prevFlash = flash;
  }
  customize();
  update(0, {});
  return { scene, camera, update, customize, resize, muzzle };
}
