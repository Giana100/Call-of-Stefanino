import * as T from 'three';
import { Model, group, place, lit, steel, V, distance2 } from './Scena.js';
import { SHOPS } from './ShopManager.js';
import { placeNear } from './InteractionManager.js';
import access from './accessi.json' with { type: 'json' };

const { PI, cos, sin, atan2, hypot, min, max } = Math;
const cap = [PI / 2, 0, 0];
const tar = 0x202828,
  cream = 0xffedcb,
  brass = 0xd2a257,
  wood = 0x7f5137;
export function signboard(text, ink, bg, width, height, small = '') {
  if (typeof document === 'undefined') return new T.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.ceil((height / width) * 768);
  const w = canvas.width,
    h = canvas.height;
  const a = canvas.getContext('2d');
  a.fillStyle = bg;
  a.fillRect(0, 0, w, h);
  a.lineWidth = 4;
  a.strokeStyle = ink;
  a.strokeRect(9, 9, w - 18, h - 18);
  a.fillStyle = ink;
  a.textAlign = 'center';
  a.textBaseline = 'middle';
  a.font = '800 ' + Math.round(h * (small ? 0.63 : 0.83)) + 'px barlow-condensed, sans-serif';
  a.fillText(text, w / 2, h * (small ? 0.37 : 0.47), w - 74);
  if (small) {
    a.font = '500 ' + Math.round(h * 0.163) + 'px ibm-plex-mono,monospace';
    a.fillText(small, w / 2, h * 0.788, w - 57);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false });
  return new T.Mesh(new T.PlaneGeometry(width, height), mat);
}
function counter(store, i) {
  const m = new Model(),
    accent = store.color;
  const base = [0x234b3f, 0x81342a, 0x315061][i];
  m.box([0, 0.38, 0.36], [1.935, 1.006, 0.619], wood);
  for (let j = 0; j < 14; j++)
    m.box([(j - 6.5) * 0.135, 0.425, 0.674], [0.13, 0.917, 0.039], j % 3 ? base : tar);
  m.box([0, 0.838, 0.36], [1.991, 0.059, 0.681], brass);
  m.box([0, 0.904, 0.36], [2.107, 0.093, 0.712], 0xb69a6d);
  for (const sign of [-1, 1]) {
    m.box([sign * 0.935, 1.091, 0.257], [0.063, 2.345, 0.063], tar);
    m.box([sign * 0.93, 0.772, 0.704], [0.064, 1.1, 0.054], 0x765236);
    m.pipe([sign * 0.934, 1.461, 0.261], [sign * 0.935, 2.12, 0.858], 0.02, brass);
    m.drum([sign * 0.932, 1.864, 0.295], 0.082, 0.157, cream);
    m.drum([sign * 0.932, 1.998, 0.295], 0.096, 0.124, brass, null, 10, 0.039);
    m.drum([sign * 0.932, 1.758, 0.295], 0.089, 0.056, tar);
  }
  m.box([0, 2.228, 0.175], [2.197, 0.092, 1.525], base);
  for (let j = 0; j < 15; j++) {
    m.box([(j - 7) * 0.148, 2.317, 0.305], [0.146, 0.057, 1.515], j % 2 ? base : cream, [0.12, 0, 0]);
    m.box([(j - 7) * 0.148, 2.147, 1.053], [0.149, 0.166, 0.055], j % 2 ? base : cream);
  }
  m.box([0, 2.479, 0.989], [1.797, 0.465, 0.108], tar);
  m.box([0, 0.431, 0.72], [1.59, 0.414, 0.036], accent);
  if (i === 0) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = s * (0.457 + j * 0.105);
        m.oval([x, 1.024, 0.46], [0.099, 0.128, 0.27], j % 2 ? 0xc4792a : 0xecaa57, [0.09, 0.08, 0]);
        m.box([x, 1.073, 0.46], [0.019, 0.025, 0.112], 0xfbc289, [0, -0.03, 0]);
      }
      m.box([s * 0.65, 0.991, 0.596], [0.526, 0.074, 0.049], wood);
    }
  } else if (i === 1) {
    for (let j = 0; j < 6; j++) {
      const x = j < 3 ? -0.825 + j * 0.133 : 0.438 + (j - 3) * 0.13;
      m.drum([x, 1.08, 0.448], 0.052, 0.278, 0x244235);
      m.drum([x, 1.246, 0.448], 0.053, 0.064, 0x224337, null, 8, 0.025);
      m.drum([x, 1.328, 0.448], 0.025, 0.105, 0x224337);
      m.drum([x, 1.389, 0.448], 0.027, 0.018, brass);
      m.drum([x, 1.084, 0.448], 0.054, 0.124, j % 3 ? cream : 0xc1302d);
    }
  } else {
    for (let j = 0; j < 6; j++)
      for (const side of [-1, 1]) {
        const col = [cream, 0x9cbeca, 0xec9376, 0xbbb999, cream, 0x83a9bf][j];
        m.box([side * 0.6, 0.981 + j * 0.026, 0.411], [0.39, 0.024, 0.412], col, [0, sin(j) * 0.073, 0]);
        m.box([side * 0.59, 1.127, 0.423], [0.33, 0.004, 0.101], tar);
      }
    m.pipe([0.93, 2.345, -0.051], [0.93, 3.38, -0.051], 0.016, tar);
    for (let j = 0; j < 3; j++)
      m.box([0.93, 3.31 - 0.117 * j, -0.051], [0.51 - j * 0.1, 0.013, 0.023], 0x9ea5a3);
  }
  return m;
}
function person(parent, v, i) {
  const ada = i === 0,
    nello = i === 2;
  const skin = [0xda9771, 0xbc7654, 0xd89d7b][i],
    shade = [0xaf6c55, 0x884b32, 0xb56848][i];
  const hair = [0xaf9a84, 0x37251a, 0xccc4ae][i],
    coat = [0xe6d3a9, 0x364043, 0x676858][i],
    apron = [0x457664, 0x9a4127, 0x3e566a][i];
  const body = group(parent, v.clerk);
  const b = new Model();
  b.oval([0, 1.206, 0], [0.464, 0.61, 0.313], coat, null, 12);
  b.oval([0, 1.041, 0.052], [0.496, 0.488, 0.321], apron, null, 12);
  b.box([0, 1.24, 0.155], [0.294, 0.243, 0.029], apron);
  b.box([-0.064, 1.269, 0.171], [0.091, 0.043, 0.013], cream);
  b.drum([0, 1.484, 0], 0.092, 0.172, skin);
  for (const side of [-1, 1]) {
    b.pipe([side * 0.121, 1.353, 0.155], [side * 0.141, 1.466, 0.037], 0.021, apron);
    b.oval([side * 0.194, 1.338, 0], [0.181, 0.189, 0.229], coat);
    b.pipe([side * 0.179, 1.453, 0.03], [side * 0.061, 1.419, 0.108], 0.042, coat);
    b.pipe([side * 0.226, 1.367, 0], [side * 0.274, 1.124, 0.126], 0.078, coat, 9, 0.062);
    b.pipe([side * 0.263, 1.179, 0.098], [side * 0.285, 1.122, 0.143], 0.072, cream, 9);
  }
  b.mesh(body);
  const face = new Model();
  face.oval([0, 0.058, 0], [0.289, 0.329, 0.279], skin, null, 14);
  face.oval([0, -0.019, 0.02], [0.255, 0.242, 0.261], skin, null, 13);
  face.oval([0, -0.081, 0.043], [0.162, 0.146, 0.174], skin);
  face.oval([0, 0.003, 0.151], [0.05, 0.076, 0.057], skin);
  face.oval([0, -0.018, 0.151], [0.052, 0.023, 0.054], shade);
  face.oval([0, -0.069, 0.139], [0.083, 0.015, 0.012], 0x773f37);
  face.oval([0, 0.138, -0.056], [0.322, 0.232, 0.272], hair, null, 12);
  for (const ss of [-1, 1]) {
    face.oval([ss * 0.143, 0.016, -0.001], [0.041, 0.093, 0.061], skin);
    face.oval([ss * 0.057, 0.045, 0.13], [0.054, 0.02, 0.017], 0xe0d0ae);
    face.oval([ss * 0.057, 0.046, 0.139], [0.018, 0.021, 0.013], 0x392f1e);
    face.box([ss * 0.058, 0.078, 0.126], [0.074, 0.013, 0.023], nello ? hair : 0x4e3021, [
      0,
      0.28 * ss,
      -0.104 * ss,
    ]);
    face.oval([ss * 0.131, 0.105, -0.014], [0.056, 0.167, 0.111], hair, [0.12, 0, 0]);
    if (ada || nello) {
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6,
          k = j * (PI / 6) + PI / 6;
        face.pipe(
          [ss * 0.061 + 0.05 * cos(a), 0.046 + 0.037 * sin(a), 0.149],
          [ss * 0.061 + 0.05 * cos(k), 0.046 + 0.037 * sin(k), 0.149],
          0.0047,
          tar,
          5,
        );
      }
      face.box([0, 0.051, 0.148], [0.028, 0.01, 0.008], tar);
      face.pipe([ss * 0.111, 0.052, 0.145], [ss * 0.142, 0.065, 0.014], 0.0046, tar);
    }
    if (ada) {
      face.drum([ss * 0.143, -0.025, 0.019], 0.014, 0.018, brass);
      face.oval([ss * 0.069, 0.174, 0.049], [0.191, 0.128, 0.186], hair, [0, 0, ss * 0.26]);
    } else {
      face.oval([ss * 0.029, -0.048, 0.143], [0.071, 0.032, 0.023], hair, [0, 0.13 * ss, -0.26 * ss]);
      if (!nello)
        face.oval([ss * 0.084, -0.068, 0.064], [0.092, 0.174, 0.121], hair, [0, 0.17, ss * -0.41]);
    }
  }
  if (ada) {
    face.oval([0, 0.213, -0.103], [0.203, 0.186, 0.172], hair);
    face.drum([0, 0.186, -0.05], 0.106, 0.056, apron);
  } else {
    if (!nello) face.oval([0, -0.119, 0.075], [0.177, 0.089, 0.135], hair);
    face.oval([0, 0.194, 0], [0.362, 0.139, 0.329], apron, [0, 0, nello ? 0.19 : 0.06], 12);
    face.oval([0, 0.134, 0.099], [0.343, 0.039, 0.234], nello ? tar : apron, [0.07, 0, 0]);
    face.box([0, 0.192, 0.162], [0.07, 0.043, 0.013], cream);
  }
  const head = face.mesh(body);
  head.position.y = 1.63;
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new Model();
    arm.pipe([0, 0, 0], [-side * 0.066, -0.076, 0.23], 0.059, skin, 10, 0.041);
    arm.oval([-side * 0.068, -0.085, 0.26], [0.093, 0.069, 0.124], skin);
    for (let j = 0; j < 4; j++)
      arm.pipe(
        [-0.101 * side + 0.019 * j * side, -0.091, 0.265],
        [-0.103 * side + 0.019 * j * side, -0.113, 0.336],
        0.011,
        skin,
      );
    const mesh = arm.mesh(body);
    mesh.position.set(side * 0.27, 1.123, 0.131);
    arms.push(mesh);
  }
  body.position.z = -0.04;
  return { head, body, arms };
}
export class Botteghe {
  constructor(c) {
    this.c = c;
    this.stores = [];
    const root = (this.root = group(c.root, 'Botteghe del paese'));
    access.negozi.forEach(([x, z, n, m], i) => {
      const spec = SHOPS[i],
        h = c.level.alt(x, z);
      const face = new T.Ray(V(x, h + 0.56, z), V(0, -1, 0));
      const y = c.level.hit(face, 0.9)?.point.y ?? h;
      const node = group(root, spec.name);
      node.position.set(x, y, z);
      node.rotation.y = atan2(n, m);
      const base = counter(spec, i).mesh(node, undefined, true);
      const personaggio = person(node, spec, i);
      place(node, signboard(spec.name.toUpperCase(), spec.color, '#142022', 1.74, 0.426), 0, 2.478, 1.046);
      place(
        node,
        signboard(
          ['PROVVISTE', 'GASTRONOMIA', 'RADIO LUCO'][i],
          '#142022',
          spec.color,
          1.51,
          0.357,
          'S T E F A N I N I',
        ),
        0,
        0.43,
        0.742,
      );
      const lights = new Model();
      for (let j = 0; j < 8; j++)
        lights.oval([j * 0.263 - 0.919, 2.024, 1.05], [0.046, 0.075, 0.046], 0xffe296);
      lights.mesh(node, lit);
      const store = c.interactions.add({
        id: spec.id,
        name: spec.name,
        x,
        z,
        y,
        n,
        m,
        w: 2.05,
        d: 1.54,
        h: 1.61,
        solid: true,
        label: 'Parla con ' + spec.clerk + ' · ' + spec.name,
        reach: 3.28,
        aim: 1.34,
        kind: 'store',
        spec,
        base,
        ...personaggio,
        node,
        use: () => {
          store.wave = 1.35;
          c.run.discover(spec.name);
          c.gui.buyAt(spec.id);
        },
      });
      this.stores.push(store);
    });
  }
  tick(dt, s) {
    const t = this.c.run.time;
    for (const a of this.stores) {
      const dist = distance2(s, a);
      a.node.visible = dist < (this.c.low ? 57 : 104) ** 2 && !s.indoor && s.layer >= 0;
      if (!a.node.visible) continue;
      const close = dist < 19 ** 2;
      a.body.visible = close;
      if (!close) continue;
      const dx = s.x - a.x,
        dz = s.z - a.z;
      a.wave = max(0, (a.wave || 0) - dt);
      a.head.rotation.y =
        0.046 * sin(t * 1.33) + max(-0.82, min(0.82, atan2(dx * a.m - dz * a.n, dx * a.n + dz * a.m)));
      a.head.rotation.x = 0.027 * cos(t * 3.72) + 0.15 * a.wave * sin(t * 4);
      a.body.position.y = 0.005 * sin(t * 3.5);
      a.arms[0].rotation.x = sin(t * 2.38) * 0.051;
      a.arms[1].rotation.x = -0.091 - 0.054 * cos(t * 2.1) - max(0, a.wave) * 0.633;
      a.arms[1].rotation.y = sin(t * 7) * a.wave * 0.33;
    }
  }
}
