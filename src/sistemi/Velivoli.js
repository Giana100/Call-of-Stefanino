import * as T from 'three';
import { Model, group, lit } from './Scena.js';
const { PI, cos, sin } = Math;
const white = 0xe9e5d8,
  blue = 0x214158,
  glass = 0x23323e,
  red = 0xdd392b,
  amber = 0xf2ae3d;
const forward = [PI / 2, 0, 0],
  side = [0, 0, PI / 2];
const skin = new T.MeshLambertMaterial({
  vertexColors: true,
  fog: false,
  emissive: 0x181720,
  side: T.DoubleSide,
});
const lamp = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
const rotor = new T.MeshBasicMaterial({
  color: 0x31434d,
  opacity: 0.15,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
});
function span(m, s, w, z0, z1, a, b, tip, col, y = 0) {
  const v = [0.31 * s, y, z0],
    u = [s * w, y + tip, z0 - a];
  m.quad(v, u, [s * w, y + tip, z0 - a - b], [0.31 * s, y, z1], col);
  m.beam(v, u, 0.13, 0.11, col);
}
function blade(parent, x, y, z, r, n, horizontal) {
  const g = group(parent, 'Passo variabile');
  g.position.set(x, y, z);
  if (!horizontal) g.rotation.x = PI / 2;
  const m = new Model();
  for (let i = 0; i < n; i++) {
    const a = (2 * PI * i) / n,
      b = [sin(a) * r, 0, cos(a) * r];
    m.beam([0, 0, 0], b, 0.041, r * 0.054, glass);
    m.beam(b, [sin(a) * r * 0.89, 0, cos(a) * r * 0.89], 0.05, r * 0.058, amber);
  }
  m.drum([0, 0, 0], r * 0.076, 0.22, blue);
  const mesh = m.mesh(g, skin);
  const film = new T.Mesh(new T.CircleGeometry(r, 36), rotor);
  film.rotation.x = PI / 2;
  g.add(film);
  return mesh;
}
function aircraft(root, m, jet, nav, turn) {
  const col = jet ? blue : red;
  const a = jet ? 11.4 : 2,
    b = jet ? -9.5 : -0.83,
    r = jet ? 1.61 : 0.65,
    W = jet ? 16.84 : 5.63;
  m.pipe([0, 0, b], [0, 0, a], r, white, 18);
  m.pipe([0, 0, b], [0, 0.41, jet ? -16.31 : -4.88], r, white, 18, 0.17);
  m.oval([0, 0, a], [r * 2, r * 2, jet ? 7 : 1.867], white, null, 18);
  m.oval([0, r * 0.53, a + 0.23], [r * 1.877, r * 0.819, jet ? 4.032 : 1.675], glass, null, 16);
  m.beam(
    [0, 0.27, jet ? -13.61 : -4.42],
    [0, jet ? 5.19 : 1.64, jet ? -16.297 : -4.78],
    0.21,
    jet ? 2.81 : 1.17,
    col,
  );
  for (const s of [-1, 1]) {
    span(
      m,
      s,
      W,
      jet ? 4 : 1.61,
      jet ? -2 : 0.01,
      jet ? 7.82 : 0.38,
      jet ? 1.69 : 1.19,
      jet ? 1.29 : 0.18,
      white,
      jet ? -0.81 : 0.62,
    );
    span(
      m,
      s,
      jet ? 6.27 : 2.34,
      jet ? -11.45 : -3.96,
      jet ? -14 : -4.73,
      jet ? 3.61 : 0.184,
      jet ? 1.18 : 0.44,
      0.45,
      col,
      0.41,
    );
    const x = (W - 0.11) * s;
    if (jet) {
      m.beam([x, 0.46, -4.38], [x + s * 0.49, 1.81, -4.79], 0.929, 0.138, col);
      m.box([s * 6, -1.381, 0.342], [0.523, 1.33, 3.31], 0x99a0a2);
      m.drum([s * 6, -2.25, 1.28], 1.205, 3.45, col, forward, 16, 1.287);
      m.drum([s * 6, -2.25, 2.89], 1.307, 0.321, white, forward, 16);
      m.drum([s * 6, -2.25, 3.065], 1.216, 0.07, glass, forward, 16);
      m.drum([s * 6, -2.25, -0.789], 0.723, 0.81, glass, forward, 12, 0.994);
      m.box([s * r, -0.056, 1.212], [0.071, 0.281, 20.79], col);
      for (let k = 0; k < 27; k++)
        m.box([s * r * 0.971, 0.394, 10.912 - 0.744 * k], [0.09, 0.382, 0.244], glass);
    } else {
      m.beam([s * 0.483, -0.412, 0.973], [s * 3.66, 0.65, 1.08], 0.051, 0.052, white);
      m.box([s * 0.614, 0.082, 1.13], [0.08, 0.46, 1.25], glass);
      m.box([s * 0.663, 0.071, 1.24], [0.042, 0.49, 0.061], white);
      m.box([s * 0.64, -0.185, 0.45], [0.039, 0.143, 3.25], col);
      m.beam([s * 0.412, -0.3, 1.27], [s * 1.07, -1.087, 1.24], 0.117, 0.096, red);
      m.drum([s * 1.07, -1.13, 1.24], 0.22, 0.192, glass, side);
    }
    nav.oval([x, jet ? 0.49 : 0.81, jet ? -4.19 : 0.69], [0.25, 0.22, 0.33], s > 0 ? 0xff2823 : 0x36ff98);
  }
  if (!jet) {
    turn.push(blade(root, 0, 0, 3.012, 1.036, 3, false));
    m.oval([0, 0, 3.006], [0.42, 0.42, 0.456], red);
  }
}
function helicopter(root, m, med, nav, turn) {
  const base = med ? 0x244844 : 0xd54d2a;
  m.oval([0, 0, 0.23], [2.53, 2.49, 6.63], base, null, 16);
  m.oval([0, 0.172, 2.033], [2.34, 1.989, 3.57], glass, null, 16);
  m.box([0, 1.059, -0.578], [1.828, 0.627, 3.207], white);
  m.pipe([0, 0.23, -1.624], [0, 0.776, -7.363], 0.673, base, 14, 0.22);
  m.beam([0, 0.766, -7.19], [0, 2.133, -7.73], 0.162, 0.817, white);
  m.drum([0, 1.61, 0], 0.127, 0.982, glass);
  m.beam([0, -0.578, 3.461], [0, 0.61, 3.8], 0.09, 0.09, white);
  m.beam([0, 0.61, 3.8], [0, 1.174, 2.118], 0.09, 0.09, white);
  for (const s of [-1, 1]) {
    m.box([s * 1.14, 0.107, 0.016], [0.23, 1.416, 2.08], base);
    for (let i = -1; i < 2; i++)
      m.box([s * 1.268, 0.307, 0.738 * i], [0.046, 0.72, 0.62], i === -1 && med ? white : glass);
    m.box([s * 1.262, -0.351, -0.196], [0.049, 0.135, 1.774], amber);
    m.box([s * 0.715, 1.22, -1.528], [0.435, 0.47, 1.762], glass);
    m.pipe([s, 0.0, -2], [s, -1.549, -1.246], 0.069, glass);
    m.pipe([s, 0.0, 1.89], [s, -1.549, 1.39], 0.069, glass);
    m.pipe([s, -1.549, -2.16], [s, -1.549, 1.964], 0.088, glass);
    m.pipe([s, -1.549, 1.964], [s, -1.304, 2.349], 0.088, glass);
    m.box([s * 0.824, 0.844, -6.53], [1.681, 0.107, 0.631], white);
    nav.oval([s * 1.661, 0.877, -6.57], [0.206, 0.152, 0.257], s === 1 ? 0xff3222 : 0x28fc9a);
    if (med)
      for (const d of [1, -1])
        m.box([s * 1.318, 0.32, -0.74], [0.05, d > 0 ? 0.58 : 0.15, d < 0 ? 0.49 : 0.144], red);
  }
  nav.oval([0, -0.836, 2.11], [0.44, 0.386, 0.439], 0xffefbb);
  turn.push(blade(root, 0, 2.13, 0, 6.194, 4, true));
  const tail = blade(root, 0.251, 1.164, -7.321, 1.161, 4, true);
  tail.parent.rotation.z = -PI / 2;
  turn.push(tail);
}
function balloon(m, nav) {
  const count = 24,
    levels = [
      [-2.81, 1.648],
      [-0.6, 3.31],
      [3.62, 6.23],
      [6.76, 7.006],
      [9.34, 6.406],
      [11.61, 4.82],
      [13, 2.68],
      [13.55, 0.01],
    ];
  const colors = [0xd74f24, 0xf9bd51, 0xfdebb8, 0x22726c, 0x223f4a, 0x22726c, 0xfdebb8, 0xf9bd51];
  for (let i = 0; i < count; i++) {
    const p = (l, k) => {
      const a = (2 * PI * k) / count,
        [y, r] = levels[l];
      return [r * sin(a), y, r * cos(a)];
    };
    for (let j = 1; j < levels.length; j++) {
      m.quad(
        p(j - 1, i),
        p(j - 1, i + 1),
        p(j, i + 1),
        p(j, i),
        j === 4 ? white : colors[(i + (j === 3 ? 1 : 0)) % 8],
      );
      m.pipe(p(j - 1, i), p(j, i), 0.027, 0x73442e, 4);
    }
    if (i % 6 === 0) m.pipe(p(0, i), [0, -5.674, 0], 0.066, glass);
  }
  m.drum([0, -5.766, 0], 0.839, 1.34, 0x995e36, null, 6, 0.982);
  m.drum([0, -5.133, 0], 1.04, 0.09, 0xe19853, null, 6);
  nav.oval([0, -3.26, 0], [0.638, 1.724, 0.638], 0xffce73);
}
export function aircraftModel(parent, id) {
  const root = group(parent, 'Cielo di Luco · ' + id),
    m = new Model(),
    nav = new Model(),
    turn = [];
  if (id === 'balloon') balloon(m, nav);
  else if (id === 'tour' || id === 'liner') aircraft(root, m, id === 'liner', nav, turn);
  else helicopter(root, m, id === 'night', nav, turn);
  m.mesh(root, skin);
  const lamps = nav.mesh(root, lamp);
  root.visible = false;
  return { root, lamps, turn };
}
export function pigeons() {
  const bird = new Model()
    .oval([0, 0, 0], [0.176, 0.194, 0.438], 0x595864, null, 6)
    .oval([0, 0.082, 0.171], [0.149, 0.176, 0.162], 0x38605f, null, 6)
    .box([0, 0.08, 0.253], [0.052, 0.031, 0.082], amber)
    .box([0, 0.032, -0.241], [0.175, 0.057, 0.202], glass, [-0.12, 0, 0]);
  const wing = new Model()
    .box([0.101, 0, 0], [0.25, 0.054, 0.238], 0x899390)
    .tri([0.214, 0, 0.108], [0.16, 0, -0.103], [0.481, 0.05, -0.144], glass)
    .tri([0.175, 0, -0.111], [0.39, 0.026, -0.177], [0.48, 0.047, -0.139], 0x455363);
  return { bird, wing, skin };
}
