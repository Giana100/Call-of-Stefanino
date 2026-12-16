// Overlay sportivo. Le quote di questo spazio di animazione sono in millimetri.
import * as T from 'three';
import { luci } from './catalogo.js';
import { proiettore } from './forme7.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const V = T.Vector3,
  PI = Math.PI,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const edge = 0x41494c,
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

// Il monitor e le due targhette usano una sola mappa. Il gruppo si può
// nascondere quando il catalogo mostra il profilo di una scoperta segreta.
function display(badge, back, color, spec) {
  if (typeof document === 'undefined') return () => {};
  const board = document.createElement('canvas');
  board.width = 512;
  board.height = 384;
  const ctx = board.getContext('2d');
  if (!ctx) return () => {};
  const map = new T.CanvasTexture(board);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  // Il bordo della cella copre la fascia inferiore della targhetta sinistra.
  const panel = new T.BufferGeometry(),
    pos = [],
    uv = [],
    index = [];
  function face(left, right, y, h, low, high) {
    const start = pos.length / 3;
    for (const [x, z] of [left, right, right, left]) {
      const bottom = pos.length / 3 - start < 2;
      pos.push(x, y + (bottom ? -h : h), z);
    }
    uv.push(0, low, 1, low, 1, high, 0, high);
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  face([-28, back + 0.15], [28, back + 0.15], -64, 14, 1 / 3, 1);
  face([-47.15, -61], [-47.15, 28], -49.5, 7, 1 / 8, 1 / 3);
  face([47.15, 28], [47.15, -61], -54, 10, 0, 1 / 3);
  panel.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  panel.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  panel.setIndex(index);
  mesh(badge, panel, new T.MeshBasicMaterial({ map, toneMapped: false }));
  const serial = String(spec.id + 1).padStart(2, '0');
  ctx.fillStyle = '#1b2020';
  ctx.fillRect(0, 256, 512, 128);
  ctx.fillStyle = '#' + color.getHexString();
  ctx.fillRect(12, 279, 8, 82);
  ctx.fillStyle = '#e1e1d4';
  ctx.font = 'bold 60px monospace';
  ctx.fillText(spec.name, 37, 328, 455);
  ctx.fillStyle = '#b2b7ac';
  ctx.font = 'bold 25px monospace';
  ctx.fillText('LUCO   /   ' + serial + '   •   ' + spec.family.toUpperCase(), 38, 359, 415);
  let prev = '';
  return (n, max, loading) => {
    const key = 4 * (n * 1000 + max) + Number(loading);
    if (prev === key) return;
    prev = key;
    const ink = loading ? '#effdfa' : n <= max * 0.23 ? '#ff693f' : '#' + color.getHexString();
    ctx.fillStyle = '#0d1314';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = ink;
    ctx.font = 'bold 42px monospace';
    ctx.fillText(spec.name, 21, 55, 362);
    ctx.fillStyle = '#e3eee9';
    ctx.font = 'bold 165px monospace';
    ctx.fillText(loading ? '••' : String(n).padStart(2, '0'), 11, 191, 296);
    ctx.fillStyle = '#98a6a0';
    ctx.font = 'bold 40px monospace';
    ctx.fillText(serial, 430, 55);
    ctx.font = 'bold 56px monospace';
    ctx.fillText('/ ' + max, 335, 188, 145);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i < Math.ceil((16 * n) / Math.max(1, max)) ? ink : '#273234';
      ctx.fillRect(20 + i * 30, 212, 24, 17);
    }
    map.needsUpdate = true;
  };
}

export function device(rig, small, id = +small) {
  const spec = luci[id];
  const root = group(rig),
    badge = group(root),
    cell = group(root),
    slide = group(root),
    rotor = group(root);
  root.name = spec.name;
  const core = batch(),
    leds = batch(),
    moving = batch(),
    cap = batch(),
    wheel = batch(),
    prism = batch();
  const { end, grip, watch, back, pane } = proiettore({ core, leds, moving, cap, wheel, prism, spec });
  const color = new T.Color(spec.color),
    glow = led(color),
    coating = mat(0.26, 0.53);
  // Vernice granulosa in coordinate locali, senza texture aggiuntive.
  coating.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 panelUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npanelUV=position;');
    shader.fragmentShader =
      'varying vec3 panelUV;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          'vec2 metalUV = panelUV.zx + panelUV.y * vec2(.79,-.442);',
          'float patina = fract(52.982*fract(dot(floor(metalUV*1.38),vec2(.06711,.005837))));',
          'float brushing = sin((metalUV.y+sin(metalUV.x*.004)) * 2.);',
          'float grain = 1. - smoothstep(.8, 2.5, length(fwidth(metalUV)));',
          'diffuseColor.rgb *= 1. + grain * (.16 * (patina - .5) + .032 * brushing);',
        ].join('\n'),
      );
  };
  core.finish(root, coating);
  leds.finish(root, glow);
  moving.finish(slide, coating);
  cap.finish(cell, coating);
  rotor.position.set(0, -83, end + 0.15);
  wheel.finish(rotor, coating);
  prism.finish(rotor, glow);
  const ret = batch();
  ret.cyl(0xffffff, 0, 0, 0, 1.5, 1, 'z', 12);
  for (const d of [-1, 1]) ret.box(0xffffff, d * 11, 0, 0, 5, 1, 1);
  ret.box(0xffffff, 0, -11, 0, 1, 5, 1);
  const aim = ret.finish(root, led(0xff4e25));
  const glass = mesh(
    root,
    pane,
    new T.MeshBasicMaterial({
      color: 0x88abb1,
      opacity: 0.078,
      transparent: true,
      depthWrite: false,
    }),
  );
  glass.position.z = -1;
  const band = mesh(cell, new T.BoxGeometry(21, 3, 1.3), glow);
  band.position.set(-4, 13, 26.4);
  const bar = mesh(root, new T.BoxGeometry(1.4, 3, small ? 56 : 98), glow);
  bar.position.set(-50.4, -58, watch);
  const monitor = display(badge, back, color, spec);
  return { root, badge, rotor, monitor, color, cell, slide, aim, end, grip, bar, watch };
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
