import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PELLE, CAPELLI, TESSUTO, DENTI, OCCHIO } from '../render/ritratto.js';
import { faceModel } from '../avatar.js';
import { stream } from '../sistemi/bilanciamento.js';
import { smooth } from './Archivio.js';
import { V } from './Appoggi.js';
const { sin, cos, min, max, abs, PI, pow } = Math;
const color = (v, k = 1) => new T.Color(v).multiplyScalar(k);
const P = V(),
  N = V(),
  D = V(),
  Q = new T.Quaternion(),
  M = new T.Matrix4(),
  C = new T.Color(),
  euler = new T.Euler();
const up = V(0, 1),
  zero = [0, 0, 0],
  cube = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 1, 0.132);
const oval = new T.SphereGeometry(1, 12, 8),
  orb = new T.SphereGeometry(1, 8, 5),
  pipe = new T.CylinderGeometry(1, 1, 1, 7);
export const rig = [
  ['Bacino', -1, 0, 0, 0],
  ['Dorso', 0, 0, 0.063, 0],
  ['Capo', 3, 0, 0.738, 0],
  ['Collo', 1, 0, 0.49, 0],
  ['Braccio D', 1, -0.191, 0.499, 0],
  ['Braccio S', 1, 0.191, 0.499, 0],
  ['Avambraccio D', 4, -0.191, 0.2, 0],
  ['Avambraccio S', 5, 0.191, 0.2, 0],
  ['Polso D', 6, -0.191, -0.066, 0],
  ['Polso S', 7, 0.191, -0.066, 0],
  ['Femore D', 0, -0.095, 0, 0],
  ['Femore S', 0, 0.095, 0, 0],
  ['Tibia D', 10, -0.095, -0.417, 0],
  ['Tibia S', 11, 0.095, -0.417, 0],
  ['Scarpone D', 12, -0.095, -0.835, 0],
  ['Scarpone S', 13, 0.095, -0.835, 0],
  ['Punta D', 14, -0.095, -0.89, 0.137],
  ['Punta S', 15, 0.095, -0.89, 0.137],
  ['Mandibola', 2, 0, 0.7, -0.013],
  ['Rima labiale', 2, 0, 0.668, 0.091],
];
for (let i = 0; i < 2; i++) {
  const g = i ? 1 : -1;
  for (let [name, h, d, y, z] of [
    ['Palpebra', 2, 0.0326, 0, 0.073],
    ['Pupilla', 0, 0.0326, 0, 0.073],
    ['Sopracciglio', 2, 0.032, 0.013, 0.079],
    ['Guancia', 2, 0.041, -0.033, 0.073],
    ['Labbro', 2, 0.021, -0.069, 0.084],
  ]) {
    rig.push([name + (i ? ' S' : ' D'), h || rig.length - 1, d * g, 0.738 + y, z]);
  }
}
for (let i = 0; i < 2; i++)
  for (let j = 0; j < 5; j++) {
    const g = i ? 1 : -1,
      thumb = j === 4;
    const x = g * (thumb ? 0.169 : 0.191),
      z = thumb ? 0.043 : 0.033 - 0.021 * j,
      y = thumb ? -0.106 : -0.147 + 0.004 * abs(j - 1);
    for (let l = 0; l < 2; l++)
      rig.push([
        ['Indice', 'Medio', 'Anulare', 'Mignolo', 'Pollice'][j] + (i ? ' S' : ' D') + (l ? ' 2' : ' 1'),
        l ? rig.length - 1 : 8 + i,
        x,
        y - 0.038 * l,
        z,
      ]);
  }
export const riposo = rig.map(([, , x, y, z]) => V(x, y, z));
const tmp = V(),
  tr = new T.Matrix4(),
  normal = new T.Matrix3();
class Pelle {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
    this.w = [];
    this.h = [];
    this.a = [];
    this.section = 0;
  }
  point(p, n, c, j, f = 1, b = 0) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.c.push(c.r, c.g, c.b);
    this.i.push(j, b, 0, 0);
    this.w.push(f, 1 - f, 0, 0);
    this.h.push(this.section);
  }
  // Ossa e posizioni sono tutte nello stesso spazio di riposo. La conversione viene fatta una volta.
  geo(g, col, j, origin, scale, rot, weights) {
    const v = g.attributes,
      idx = g.index,
      start = this.h.length;
    if (origin?.isMatrix4) M.copy(origin);
    else {
      if (rot?.isQuaternion) Q.copy(rot);
      else Q.setFromEuler(euler.set(...(rot || zero), 'YXZ'));
      M.compose(tmp.copy(riposo[j]).add(D.fromArray(origin)), Q, N.fromArray(scale));
    }
    normal.getNormalMatrix(M);
    for (let i = 0; i < v.position.count; i++) {
      P.fromBufferAttribute(v.position, i).applyMatrix4(M);
      N.fromBufferAttribute(v.normal, i).applyMatrix3(normal).normalize();
      C.set(col);
      if (v.color) C.multiply(tint.fromBufferAttribute(v.color, i));
      if (weights) weights(this, P, N, C, j);
      else this.point(P, N, C, j);
    }
    if (idx) for (let i = 0; i < idx.count; i++) this.a.push(start + idx.getX(i));
    else for (let i = 0; i < v.position.count; i++) this.a.push(start + i);
  }
  box(j, xyz, dim, col, r = null, soft = false) {
    this.geo(soft ? round : cube, col, j, xyz, dim, r);
  }
  ball(j, xyz, dim, col, r = null, fine = false) {
    this.geo(fine ? oval : orb, col, j, xyz, dim, r);
  }
  tube(j, a, b, r, c) {
    D.fromArray(b).sub(P.fromArray(a));
    const d = D.length();
    P.addScaledVector(D, 0.5);
    if (d > 1e-5) this.geo(pipe, c, j, P.toArray(), [r, d, r], Q.setFromUnitVectors(up, D.normalize()));
  }
  // Profili di sezione dal basso verso l'alto. Il sesto valore è il peso di un osso adiacente.
  rings(j, rows, col, n = 16, fold = 0.0, other = 0, ex = 1) {
    const start = this.h.length;
    for (let i = 0; i < rows.length; i++) {
      const [y, a, d, z = 0, x = 0, along = 0, b = other, shade = 1] = rows[i],
        lo = rows[max(0, i - 1)],
        hi = rows[min(rows.length - 1, i + 1)];
      for (let k = 0; k < n; k++) {
        const t = (k * 2 * PI) / n,
          si = sin(t),
          co = cos(t),
          r = 1 + fold * (0.27 * sin(t * 7 + y * 43) + 0.63 * cos(t * 4 - y * 26) + 0.24 * cos(2 * t));
        P.set(
          x + a * pow(abs(si), ex) * Math.sign(si) * r,
          y + fold * 0.028 * sin(t * 3 + y * 10),
          z + d * pow(abs(co), ex) * Math.sign(co) * r,
        ).add(riposo[j]);
        const slope =
          (si * si * (hi[1] - lo[1]) + co * co * (hi[2] - lo[2]) + (hi[3] || 0) * co - (lo[3] || 0) * co) /
          max(0.004, hi[0] - lo[0]);
        N.set((si * d) / a, -slope, co).normalize();
        C.set(col).multiplyScalar(shade * (0.982 + 0.11 * sin((i + k) * 1.6) * min(fold * 36, 1)));
        this.point(P, N, C, j, 1 - along, b);
        if (i) {
          const e = start + (i - 1) * n + k,
            f = start + (i - 1) * n + ((k + 1) % n);
          this.a.push(e, f, e + n, f, f + n, e + n);
        }
      }
    }
    const end = start + (rows.length - 1) * n;
    for (let k = 2; k < n; k++) this.a.push(start, start + k, start + k - 1, end, end + k - 1, end + k);
  }
  finish() {
    const g = new T.BufferGeometry();
    for (const [name, key, n] of [
      ['position', 'p', 3],
      ['normal', 'n', 3],
      ['color', 'c', 3],
      ['skinWeight', 'w', 4],
      ['zona', 'h', 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(this[key], n));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.i, 4));
    g.setIndex(this.a);
    g.boundingSphere = new T.Sphere(V(0, 0.87), 1.78);
    return g;
  }
}
const tint = new T.Color();
function volto(b, p) {
  const head = new T.Group(),
    mat = {};
  for (const [k, c] of Object.entries({
    skin: p.skin,
    rubber: 0x202525,
    iron: 0x626767,
    hair: color(p.hairColor, 0.74),
    web: p.vest,
    accent: p.accent,
    shirt: p.cloth,
    black: 0x151818,
    rib: color(p.cloth, 0.67),
    loop: color(p.vest, 1.48),
    seam: color(p.cloth, 1.45),
    ivory: 0xebe4d5,
    bound: color(p.vest, 0.53),
    tag: 0xd2c9af,
  }))
    mat[k] = new T.MeshStandardMaterial({ color: c });
  const lids = faceModel(head, p, mat, stream(21801 + p.face * 33), false);
  head.scale.setScalar(0.01);
  head.position.y = riposo[2].y;
  head.updateMatrixWorld(true);
  const materials = new Set(Object.values(mat));
  head.traverse((o) => {
    if (!o.isMesh) return;
    materials.add(o.material);
    const eye = lids.indexOf(o.parent),
      eyebrow = o.material === mat.hair && o.geometry.attributes.position.count === 130;
    b.section =
      o.material.userData.ritratto ??
      (eye >= 0
        ? OCCHIO
        : o.material === mat.web || o.material === mat.shirt || o.material === mat.seam
          ? TESSUTO
          : PELLE);
    b.geo(o.geometry, o.material.color, 2, o.matrixWorld, null, null, (b, v, n, c) => {
      const x = abs(v.x),
        y = v.y - 0.738,
        z = v.z,
        side = 20 + (v.x > 0 ? 5 : 0);
      if (eye >= 0) {
        const f = side + 1;
        const shift = smooth((0.0157 - abs(x - 0.0326)) / 0.008);
        b.point(v, n, c, f, shift, side);
      } else if (eyebrow) b.point(v, n, c, side + 2);
      else if (y < -0.058 && z > 0.003 && x < 0.064) {
        const jaw = smooth((-0.066 - y) / 0.012),
          mouth =
            smooth((0.015 - abs(x - 0.021)) / 0.012) *
            smooth((0.017 - abs(y + 0.07)) / 0.012) *
            smooth((z - 0.066) / 0.012);
        if (mouth > 0.07) b.point(v, n, c, side + 4, mouth, jaw > 0.5 ? 18 : 2);
        else b.point(v, n, c, 18, jaw, 2);
      } else if (y > -0.055 && y < -0.008 && z > 0.043) {
        b.point(
          v,
          n,
          c,
          side + 3,
          smooth((0.025 - abs(x - 0.04)) / 0.015) * smooth((0.025 - abs(y + 0.03)) / 0.019),
          2,
        );
      } else if (y > 0.001 && z > 0.048 && abs(x - 0.034) < 0.025) {
        b.point(
          v,
          n,
          c,
          side + 2,
          0.55 * smooth((0.017 - abs(y - 0.012)) / 0.014) * smooth((0.025 - abs(x - 0.034)) / 0.017),
          2,
        );
      } else b.point(v, n, c, 2);
    });
    o.geometry.dispose();
  });
  for (const m of materials) m.dispose();
  b.section = PELLE;
  b.ball(19, [0, 0, 0.00007], [0.0217, 0.0091, 0.00472], 0x37161a, null, true);
  b.ball(19, [0, -0.0039, 0.0021], [0.0121, 0.0041, 0.00344], 0x8b4240, null, true);
  b.section = DENTI;
  for (let k = 0; k < 6; k++) {
    const d = k - 2.5,
      x = d * 0.00596;
    const y = 0.00471 + 0.00034 * Math.abs(d);
    const z = 0.00431 - 0.00029 * d * d;
    b.box(
      19,
      [x, y, z],
      [0.00586 - 0.00017 * Math.abs(d), 0.00612 - 0.00051 * Math.abs(d), 0.00334],
      k === 0 || k === 5 ? 0xccbfa9 : 0xe7dbbf,
      [0.078, d * 0.109, 0.033 * d],
      true,
    );
  }
  b.section = CAPELLI;
  if (p.chignon) {
    b.ball(2, [0, 0.076, -0.097], [0.063, 0.058, 0.066], p.hairColor, null, true);
    for (let j = 0; j < 9; j++) {
      const a = (j * PI * 2) / 9;
      b.ball(
        2,
        [0.041 * cos(a), 0.078 + 0.036 * sin(a), -0.114],
        [0.023, 0.027, 0.044],
        color(p.hairColor, 0.711 + j * 0.056),
        [0, 0.12, j * 0.41],
      );
    }
    b.section = TESSUTO;
    b.ball(2, [0, 0.092, -0.082], [0.056, 0.013, 0.049], p.apron);
    for (const g of [-1, 1]) b.ball(2, [0.078 * g, -0.046, 0.013], [0.006, 0.009, 0.004], 0xc89048);
  }
  if (p.occhiali) {
    b.section = TESSUTO;
    const bronzo = 0x443123;
    for (const g of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const point = (u) => [
          g * (0.034 + 0.0275 * cos(u)),
          0.001 + 0.0217 * sin(u),
          0.095 - 0.008 * cos(u),
        ];
        b.tube(2, point(i * PI * 0.1), point((i + 1) * PI * 0.1), 0.00142, bronzo);
      }
      b.tube(2, [g * 0.061, 0.005, 0.088], [g * 0.077, 0.009, 0.006], 0.0017, bronzo);
      b.tube(2, [g * 0.077, 0.009, 0.006], [g * 0.076, -0.008, -0.009], 0.00191, bronzo);
    }
    b.tube(2, [-0.008, 0.006, 0.102], [0.008, 0.006, 0.102], 0.00187, bronzo);
  }
  b.section = CAPELLI;
  if (p.coda) {
    b.ball(2, [0, -0.017, -0.104], [0.055, 0.057, 0.04], p.hairColor, null, true);
    b.ball(2, [0.022, -0.098, -0.107], [0.039, 0.099, 0.032], p.hairColor, [0.13, 0, 0.28], true);
  }
  if (p.baffi)
    for (const g of [-1, 1])
      b.ball(2, [g * 0.013, -0.061, 0.088], [0.018, 0.0055, 0.007], p.hairColor, [0, g * 0.22, -g * 0.184]);
}

function busto(b, p) {
  const { vest, cloth, accent, skin, civile, outfit } = p,
    edge = color(vest, 1.44),
    band = color(vest, 0.72),
    metal = 0x747775;
  const wide = p.girovita || 1,
    civ = !!civile,
    pants = p.pants || color(cloth, 0.74);
  b.rings(
    0,
    [
      [-0.087, 0.133, 0.094],
      [-0.05, 0.169, 0.128],
      [-0.012, 0.174, 0.131],
      [0.043, 0.17, 0.119],
      [0.096, 0.156, 0.114],
    ],
    pants,
    20,
    0.033,
  );
  b.rings(
    1,
    [
      [-0.038, 0.175 * wide, 0.127, -0.002, 0, 0.92],
      [0.016, 0.159 * wide, 0.117, 0, 0, 0.82],
      [0.067, 0.16 * wide, 0.122, 0, 0, 0.56],
      [0.103, 0.158 * wide, 0.118, 0, 0, 0.34],
      [0.162, 0.161 * wide, 0.116, 0, 0, 0.15],
      [0.226, 0.169 * wide, 0.121],
      [0.312, 0.191, 0.124, 0.005],
      [0.379, 0.198, 0.121, 0.008],
      [0.438, 0.191, 0.105, 0],
      [0.464, 0.167, 0.081, 0],
      [0.49, 0.081, 0.06, -0.002],
    ],
    cloth,
    24,
    0.036,
  );
  b.section = 2;
  b.rings(
    3,
    [
      [-0.017, 0.071, 0.067],
      [0.06, 0.062, 0.067],
      [0.103, 0.058, 0.061, 0.003, 0, 0.21],
      [0.148, 0.055, 0.057, -0.002, 0, 0.48],
      [0.176, 0.049, 0.05, -0.009, 0, 0.69],
    ],
    skin,
    16,
    0,
    2,
  );
  b.section = 0;
  b.rings(
    1,
    [
      [0.43, 0.101, 0.091],
      [0.47, 0.088, 0.076],
      [0.487, 0.083, 0.075],
      [0.493, 0.076, 0.072],
    ],
    civ ? color(cloth, 0.66) : band,
    18,
    0.021,
  );
  b.rings(
    0,
    [
      [0.033, 0.174 * wide, 0.132],
      [0.04, 0.179 * wide, 0.136],
      [0.078, 0.174 * wide, 0.133],
      [0.084, 0.17 * wide, 0.129],
    ],
    band,
    22,
  );
  b.box(0, [0, 0.056, 0.136], [0.082, 0.05, 0.011], metal, null, true);
  b.box(0, [0, 0.056, 0.143], [0.058, 0.029, 0.005], band);
  for (let k = 0; k < 8; k++) {
    const t = ((k + 0.5) * PI) / 4;
    b.box(0, [0.172 * wide * sin(t), 0.06, 0.125 * cos(t)], [0.023, 0.073, 0.015], color(pants, 0.81), [
      0,
      t,
      0,
    ]);
  }
  if (civ) {
    // L'abito e il grembiule condividono il rig del busto.
    const c = p.apron || color(cloth, 0.74);
    if (p.apron) {
      b.rings(
        1,
        [
          [-0.129, 0.209, 0.16, 0, 0, 0.96],
          [-0.062, 0.195, 0.149, 0, 0, 0.86],
          [0.042, 0.194 * wide, 0.15, 0, 0, 0.4],
          [0.145, 0.18 * wide, 0.134, 0.004],
          [0.219, 0.188 * wide, 0.136, 0.006],
          [0.285, 0.204, 0.141, 0.007],
          [0.33, 0.218, 0.149, 0.006],
        ],
        c,
        24,
        0.018,
      );
      b.rings(
        1,
        [
          [0.317, 0.219, 0.152, 0.006],
          [0.331, 0.219, 0.152, 0.006],
        ],
        color(c, 0.826),
        24,
        0.013,
      );
      for (const g of [-1, 1]) {
        b.tube(1, [g * 0.074, 0.316, 0.146], [g * 0.097, 0.424, 0.111], 0.0131, c);
        b.tube(1, [g * 0.097, 0.424, 0.111], [g * 0.106, 0.476, 0.064], 0.0134, c);
        b.tube(1, [g * 0.106, 0.476, 0.064], [g * 0.101, 0.489, -0.012], 0.013, c);
        b.tube(1, [g * 0.101, 0.489, -0.012], [g * 0.105, 0.44, -0.093], 0.012, c);
        b.tube(1, [g * 0.105, 0.44, -0.093], [g * 0.072, 0.319, -0.137], 0.012, c);
        b.ball(1, [g * 0.074, 0.319, 0.153], [0.0067, 0.0067, 0.005], 0xad843e);
        b.tube(1, [g * 0.026, 0.399, 0.133], [g * 0.083, 0.474, 0.082], 0.0051, color(cloth, 0.849));
        b.box(
          1,
          [g * 0.053, 0.442, 0.109],
          [0.062, 0.065, 0.017],
          color(cloth, 1.084),
          [-0.593, g * 0.147, -g * 0.724],
          true,
        );
        b.tube(1, [g * 0.091, 0.086, 0.148], [g * 0.091, 0.159, 0.152], 0.0021, color(c, 0.671));
        b.box(1, [g * 0.048, 0.122, 0.141], [0.087, 0.065, 0.017], color(c, 0.84), [0, g * 0.141, 0]);
      }
      b.tube(1, [0, 0.32, 0.158], [0, 0.422, 0.118], 0.0043, color(cloth, 0.717));
      for (let j = 0; j < 3; j++)
        b.ball(1, [0, 0.344 + 0.028 * j, 0.151 - 0.011 * j], [0.0058, 0.0058, 0.0038], accent);
      b.box(1, [-0.061, 0.274, 0.145], [0.066, 0.032, 0.007], accent, [0, -0.114, 0], true);
      b.box(1, [-0.059, 0.265, 0.149], [0.053, 0.003, 0.002], c, [0, -0.114, 0]);
      for (let j = 0; j < 6; j++)
        b.box(
          1,
          [-0.075 + j * 0.006, 0.277, 0.15 + j * 0.00071],
          [0.0038, 0.007 + 0.002 * (j % 3), 0.002],
          0x332519,
        );
    } else {
      for (let j = 0; j < 6; j++)
        b.ball(1, [0, 0.088 + j * 0.058, 0.126 + 0.009 * (j > 3)], [0.004, 0.004, 0.004], edge);
      for (const g of [-1, 1])
        b.box(
          1,
          [g * 0.045, 0.425, 0.104],
          [0.071, 0.089, 0.017],
          color(cloth, 1.15),
          [-0.37, g * 0.35, -g * 0.37],
          true,
        );
    }
    return;
  }
  const pad = outfit === 3 || outfit === 4,
    hood = outfit === 4 || outfit === 7;
  b.rings(
    1,
    [
      [0.079, 0.145 * wide, 0.129, 0, 0, 0.26],
      [0.098, 0.164 * wide, 0.145, 0, 0, 0.194],
      [0.184, 0.174 * wide, 0.146],
      [0.254, 0.189, 0.149, 0.002],
      [0.324, 0.181, 0.148, 0.008],
      [0.375, 0.151, 0.143, 0.005],
      [0.407, 0.134, 0.124, 0.007],
    ],
    vest,
    18,
    0.011,
    0,
    0.73,
  );
  for (let k = 0; k < 6; k++) {
    const t = 0.117 + 0.043 * k;
    b.box(
      1,
      [0, t, 0.149 + (t > 0.24 ? 0.009 : 0)],
      [0.294, 0.023, 0.009],
      k % 2 === 0 ? band : edge,
      [-0.047, 0, 0],
    );
    for (let i = -3; i <= 3; i++)
      b.box(1, [i * 0.036, t, 0.155 + (t > 0.24 ? 0.009 : 0)], [0.0034, 0.023, 0.004], edge);
  }
  for (const g of [-1, 1]) {
    b.box(1, [g * 0.134, 0.413, 0.097], [0.063, 0.152, 0.037], band, [-0.674, 0.085 * g, -0.195 * g], true);
    b.box(1, [g * 0.137, 0.383, 0.134], [0.053, 0.08, 0.029], edge, [-0.4, 0.15 * g, -0.11 * g], true);
    b.box(1, [g * 0.135, 0.365, 0.15], [0.061, 0.018, 0.024], 0x202427, [-0.47, 0, 0], true);
    b.box(1, [g * 0.136, 0.448, -0.02], [0.071, 0.054, 0.184], band, [0.16, 0, -0.24 * g], true);
    b.box(1, [g * 0.089, 0.197, 0.157], [0.086, 0.146, 0.052], band, [0, 0.21 * g, -g * 0.035], true);
    b.box(1, [g * 0.089, 0.23, 0.177], [0.087, 0.055, 0.038], edge, [0.045, 0.217 * g, -g * 0.035], true);
    b.box(1, [g * 0.089, 0.188, 0.198], [0.018, 0.065, 0.01], band, [0, 0.21 * g, 0]);
    b.box(1, [g * 0.089, 0.162, 0.196], [0.025, 0.018, 0.014], 0x242c2b, [0, 0.21 * g, 0]);
    b.box(0, [g * 0.161, 0.035, 0.073], [0.06, 0.092, 0.094], vest, [0, g * 0.33, 0.04], true);
    b.box(0, [g * 0.162, 0.057, 0.08], [0.066, 0.041, 0.102], edge, [0, g * 0.33, 0], true);
  }
  b.box(1, [0, 0.16, 0.157], [0.067, 0.091, 0.061], vest, null, true);
  b.box(1, [0, 0.192, 0.179], [0.069, 0.043, 0.038], edge, null, true);
  b.box(1, [0, 0.333, 0.17], [0.157, 0.039, 0.01], 0x1e2728);
  for (let i = -3; i < 4; i++)
    b.box(1, [0.017 * i, 0.33, 0.177], [0.011, 0.014 + (i % 2) * 0.004, 0.003], i < 2 ? 0xdfdabf : accent);
  b.box(1, [0, 0.252, -0.148], [0.286, 0.328, 0.123], band, [0.077, 0, 0], true);
  b.box(1, [0, 0.205, -0.194], [0.25, 0.165, 0.09], edge, [0.088, 0, 0], true);
  if (hood || pad) {
    b.rings(
      1,
      [
        [0.404, 0.119, 0.123, 0.013],
        [0.43, 0.127, 0.119, 0.011],
        [0.47, 0.108, 0.107, 0],
        [0.51, 0.09, 0.096, -0.005],
        [0.528, 0.072, 0.077],
      ],
      pad ? cloth : color(cloth, 0.65),
      22,
      0.052,
    );
    b.ball(1, [0, 0.431, -0.124], [0.162, 0.086, 0.081], cloth);
  }
  if (p.gear !== 1) {
    b.box(1, [0.119, 0.318, 0.158], [0.059, 0.089, 0.039], band, [0, 0.19, -0.196], true);
    for (let i = 0; i < 5; i++)
      b.box(1, [0.12, 0.303 + i * 0.008, 0.181], [0.046, 0.004, 0.003], 0x262927, [0, 0.19, -0.196]);
    b.tube(1, [0.123, 0.339, 0.16], [0.14, 0.444, 0.082], 0.006, 0x242827);
  }
  if (p.gear === 2 || outfit === 8)
    for (const g of [-1, 1]) {
      b.box(1, [g * 0.117, 0.287, 0.158], [0.048, 0.021, 0.009], accent);
      b.box(1, [g * 0.117, 0.287, 0.164], [0.012, 0.043, 0.009], 0xe0ded4);
    }
}

function gamba(b, p, k) {
  const g = k ? 1 : -1,
    h = 10 + k,
    n = h + 2,
    j = h + 4;
  const { cloth, civile, vest, accent } = p,
    c = p.pants || color(cloth, 0.74),
    hem = color(c, 0.71),
    seam = color(c, 1.43);
  const boot = p.boot || color(vest, 0.6),
    lace = color(boot, 1.9);
  b.rings(
    h,
    [
      [-0.472, 0.054, 0.051, 0, 0, 0.91],
      [-0.422, 0.065, 0.067, 0.009, 0, 0.53],
      [-0.382, 0.066, 0.071, 0, 0, 0.236],
      [-0.354, 0.072, 0.081, 0, 0, 0.024],
      [-0.34, 0.071, 0.076],
      [-0.312, 0.074, 0.079],
      [-0.268, 0.078, 0.082],
      [-0.213, 0.081, 0.088, 0.004],
      [-0.142, 0.083, 0.095, 0.005],
      [-0.093, 0.086, 0.103, 0, 0, 0.06, 0],
      [-0.057, 0.089, 0.108, -0.006, 0, 0.16, 0],
      [0.006, 0.096, 0.107, 0, 0, 0.55, 0],
      [0.038, 0.069, 0.071, 0, 0, 0.91, 0],
    ],
    c,
    18,
    0.042,
    n,
  );
  b.rings(
    n,
    [
      [-0.377, 0.051, 0.049],
      [-0.353, 0.056, 0.055],
      [-0.314, 0.057, 0.058],
      [-0.286, 0.054, 0.054],
      [-0.253, 0.057, 0.06],
      [-0.19, 0.062, 0.075, -0.006],
      [-0.122, 0.068, 0.079, -0.013],
      [-0.088, 0.063, 0.072, -0.009],
      [-0.037, 0.064, 0.063, 0, 0, 0.077],
      [0, 0.066, 0.068, 0.002, 0, 0.43],
      [0.033, 0.067, 0.069, 0.002, 0, 0.754],
      [0.054, 0.059, 0.06, 0, 0, 0.94],
    ],
    c,
    16,
    0.054,
    h,
  );
  b.tube(h, [g * 0.084, -0.101, 0.009], [g * 0.074, -0.343, 0.005], 0.0021, seam);
  if (!civile) {
    b.box(h, [g * 0.076, -0.215, 0.024], [0.04, 0.166, 0.117], hem, [0.09, 0, -g * 0.042], true);
    b.box(h, [g * 0.079, -0.155, 0.022], [0.05, 0.062, 0.139], c, [0.098, 0.056, -g * 0.049], true);
    b.box(h, [g * 0.103, -0.181, 0.028], [0.009, 0.04, 0.021], p.accent);
    b.rings(
      h,
      [
        [-0.298, 0.077, 0.087],
        [-0.264, 0.08, 0.089],
      ],
      hem,
      14,
    );
    for (const dy of [-0.092, -0.15])
      b.rings(
        n,
        [
          [dy - 0.01, 0.069, 0.084, -0.012],
          [dy + 0.01, 0.069, 0.083, -0.012],
        ],
        hem,
        12,
      );
    b.ball(n, [0, -0.011, 0.049], [0.069, 0.108, 0.045], hem, [0.113, 0, 0], true);
    b.box(n, [0, -0.012, 0.079], [0.108, 0.137, 0.038], vest, [0.109, 0, 0], true);
    for (let r = -1; r <= 1; r++)
      b.box(n, [0, -0.004 + r * 0.028, 0.099], [0.076, 0.009, 0.007], hem, [0.109, 0, 0]);
  }
  const ankle = civile ? 0.048 : 0.125;
  b.rings(
    j,
    [
      [-0.072, 0.059, 0.143, 0.071],
      [-0.052, 0.062, 0.145, 0.071],
      [-0.031, 0.063, 0.143, 0.066],
      [-0.009, 0.059, 0.124, 0.051],
      [0.027, 0.053, 0.071, 0.003],
      [ankle, 0.055, 0.061, 0, 0, 0.13],
    ],
    boot,
    20,
    0.011,
    n,
    0.76,
  );
  b.rings(
    j,
    [
      [-0.081, 0.061, 0.142, 0.071],
      [-0.075, 0.067, 0.15, 0.071],
      [-0.056, 0.066, 0.149, 0.072],
    ],
    0x202423,
    18,
    0.005,
    0,
    0.65,
  );
  b.rings(
    j,
    [
      [ankle - 0.023, 0.057, 0.064],
      [ankle - 0.004, 0.059, 0.068],
      [ankle + 0.006, 0.056, 0.064],
    ],
    lace,
    14,
    0.028,
  );
  b.ball(j, [0, -0.027, 0.156], [0.059, 0.033, 0.058], color(boot, 0.87), null, true);
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const a = 0.005 + 0.016 * i,
        t = 0.115 - 0.013 * i;
      if (a > ankle - 0.005) continue;
      b.tube(j, [s * 0.024, a - 0.004, t], [-s * 0.024, a + 0.008, t - 0.014], 0.0036, lace);
      b.ball(j, [s * 0.026, a, t], [0.005, 0.004, 0.006], 0x282c2d);
    }
  for (let i = 0; i < 7; i++) b.box(j, [0, -0.079, -0.036 + i * 0.034], [0.104, 0.005, 0.016], 0x191c1b);
}
function braccio(b, p, k) {
  const g = k ? 1 : -1,
    j = k + 4,
    n = j + 2,
    h = j + 4,
    { cloth, skin, accent, civile, vest } = p;
  const fore = p.corto ? skin : cloth,
    hand = civile ? skin : p.gloves,
    border = color(cloth, 0.6);
  b.rings(
    j,
    [
      [-0.341, 0.041, 0.041, 0, 0, 0.86],
      [-0.297, 0.051, 0.052, 0, 0, 0.45],
      [-0.255, 0.054, 0.061, 0, 0, 0.145],
      [-0.215, 0.059, 0.067],
      [-0.159, 0.066, 0.068],
      [-0.082, 0.071, 0.078],
      [-0.034, 0.071, 0.083],
      [0, 0.068, 0.076, 0, 0, 0.113, 1],
      [0.025, 0.059, 0.067, 0, -g * 0.009, 0.26, 1],
      [0.043, 0.046, 0.048, 0, -g * 0.014, 0.53, 1],
      [0.056, 0.026, 0.021, 0, -g * 0.02, 0.62, 1],
    ],
    cloth,
    16,
    0.031,
    n,
  );
  b.rings(
    n,
    [
      [-0.26, 0.033, 0.03],
      [-0.208, 0.036, 0.042],
      [-0.154, 0.042, 0.048],
      [-0.089, 0.05, 0.056],
      [-0.054, 0.054, 0.055],
      [-0.021, 0.05, 0.052, 0, 0, 0.08],
      [0.007, 0.05, 0.055, 0, 0, 0.537],
      [0.035, 0.047, 0.051, 0, 0, 0.87],
    ],
    fore,
    14,
    p.corto ? 0.004 : 0.033,
    j,
  );
  b.rings(
    n,
    [
      [-0.286, 0.032, 0.03, 0, 0, 0.41],
      [-0.26, 0.033, 0.035],
      [-0.211, 0.038, 0.04],
    ],
    p.corto ? skin : border,
    12,
    0.006,
    h,
  );
  if (!civile) {
    b.box(j, [g * 0.061, -0.115, 0], [0.039, 0.135, 0.121], vest, [0.127, 0.015, -0.036 * g], true);
    b.box(j, [g * 0.081, -0.094, 0], [0.006, 0.051, 0.082], border);
    for (let a = -1; a <= 1; a++)
      b.box(j, [g * 0.086, -0.092, 0.023 * a], [0.005, 0.04, 0.021], [0x28724d, 0xe5dfca, 0xa03f34][a + 1]);
    b.box(n, [0, -0.028, -0.042], [0.099, 0.135, 0.047], color(vest, 0.85), [0.12, 0, 0], true);
    if (k === 1) {
      b.rings(
        n,
        [
          [-0.23, 0.04, 0.043],
          [-0.199, 0.041, 0.048],
        ],
        0x1d2425,
        12,
      );
      b.box(n, [0.037, -0.211, 0], [0.022, 0.046, 0.048], 0x363d40, null, true);
      b.box(n, [0.049, -0.211, 0], [0.004, 0.03, 0.019], accent);
    }
  }
  b.ball(h, [0, -0.042, 0], [0.026, 0.064, 0.048], hand, null, true);
  b.ball(h, [-g * 0.015, -0.046, 0.029], [0.019, 0.038, 0.024], hand, [-0.23, g * 0.17, -g * 0.154], true);
  b.ball(h, [0, -0.016, 0], [0.028, 0.03, 0.032], hand);
  for (let l = 0; l < 5; l++) {
    const a = 30 + k * 10 + 2 * l,
      len = [0.041, 0.047, 0.044, 0.032, 0.034][l];
    b.ball(a, [0, -0.018, 0], [0.012, 0.03, 0.011], hand);
    b.ball(a + 1, [0, -len * 0.38, 0], [0.0108, len * 0.61, 0.0104], hand);
    if (!civile) b.ball(a, [g * 0.006, -0.009, 0], [0.01, 0.016, 0.009], color(hand, 1.43));
  }
}
export function costume(p) {
  const b = new Pelle();
  busto(b, p);
  for (let i = 0; i < 2; i++) gamba(b, p, i);
  const soggettiva = b.a.length;
  b.section = 1;
  for (let i = 0; i < 2; i++) braccio(b, p, i);
  b.section = 2;
  volto(b, p);
  const g = b.finish();
  g.userData.soggettiva = soggettiva;
  return g;
}

// Proiezione di vertici in celle solidali con le singole ossa. Si riusano
// le coordinate originali e i pesi per non perdere l'aggancio del vestiario.
function indici(g, passo) {
  const zone = g.attributes.zona.array;
  const pos = g.attributes.position.array,
    ossa = g.attributes.skinIndex.array;
  const vertici = new Map(),
    rif = new Uint32Array(zone.length);
  for (let i = 0; i < zone.length; i++) {
    const x = Math.round(pos[i * 3] / passo) + 512,
      y = Math.round(pos[i * 3 + 1] / passo) + 512,
      z = Math.round(pos[i * 3 + 2] / passo) + 512;
    const chiave = x + 1024 * (y + 1024 * (z + 1024 * (ossa[i * 4] + 64 * zone[i])));
    const j = vertici.get(chiave);
    if (j === undefined) {
      vertici.set(chiave, i);
      rif[i] = i;
    } else rif[i] = j;
  }
  const old = g.index.array,
    idx = new old.constructor(old.length);
  let count = 0;
  for (let i = 0; i < old.length; i += 3) {
    const x = rif[old[i]],
      y = rif[old[i + 1]],
      z = rif[old[i + 2]];
    if (x === y || y === z || z === x) continue;
    idx[count++] = x;
    idx[count++] = y;
    idx[count++] = z;
  }
  const copy = new T.BufferGeometry();
  for (const k in g.attributes) copy.setAttribute(k, g.attributes[k]);
  copy.setIndex(new T.BufferAttribute(idx.slice(0, count), 1));
  copy.boundingSphere = g.boundingSphere;
  return copy;
}
function sagoma(p, n) {
  const b = new Pelle(),
    c = p.cloth,
    stoffa = p.civile ? p.apron || p.cloth : p.vest,
    pants = p.pants || color(p.cloth, 0.741);
  b.rings(
    0,
    [
      [-0.086, 0.159, 0.121],
      [0.081, 0.176, 0.129],
    ],
    pants,
    n,
  );
  b.rings(
    1,
    [
      [-0.04, 0.168, 0.124],
      [0.163, 0.178, 0.143],
      [0.35, 0.205, 0.152],
      [0.444, 0.182, 0.117],
      [0.488, 0.083, 0.071],
    ],
    stoffa,
    n,
  );
  b.section = 2;
  b.rings(
    3,
    [
      [0.031, 0.066, 0.061],
      [0.201, 0.053, 0.054],
    ],
    p.skin,
    n,
  );
  b.rings(
    2,
    [
      [-0.114, 0.047, 0.061, 0.014],
      [-0.056, 0.068, 0.092],
      [0.049, 0.079, 0.099, -0.009],
      [0.102, 0.052, 0.061, -0.011],
    ],
    p.skin,
    n,
  );
  b.section = 5;
  const hat = p.outfit >= 3;
  b.rings(
    2,
    [
      [0.044, 0.081, 0.107, -0.009],
      [0.081, 0.078, 0.1, -0.012],
      [hat ? 0.137 : 0.121, 0.038, 0.046, -0.01],
    ],
    hat ? p.vest : p.hairColor,
    n,
  );
  if (hat && (p.outfit === 7 || p.outfit === 5)) b.box(2, [0, 0.042, 0.112], [0.141, 0.009, 0.116], p.vest);
  for (let i = 0; i < 2; i++) {
    b.section = 1;
    b.rings(
      4 + i,
      [
        [-0.315, 0.055, 0.051],
        [-0.119, 0.061, 0.063],
        [0.026, 0.076, 0.079],
      ],
      c,
      n,
    );
    b.rings(
      6 + i,
      [
        [-0.271, 0.037, 0.034],
        [-0.213, 0.048, 0.044],
        [-0.002, 0.057, 0.051],
      ],
      p.corto ? p.skin : c,
      n,
    );
    b.rings(
      8 + i,
      [
        [-0.142, 0.029, 0.047],
        [-0.037, 0.035, 0.05],
        [0.009, 0.031, 0.043],
      ],
      p.civile ? p.skin : p.gloves,
      n,
    );
    b.section = 0;
    b.rings(
      10 + i,
      [
        [-0.445, 0.068, 0.063],
        [-0.153, 0.089, 0.101],
        [0.012, 0.088, 0.113],
      ],
      pants,
      n,
    );
    b.rings(
      12 + i,
      [
        [-0.406, 0.059, 0.064],
        [-0.171, 0.076, 0.083],
        [0.018, 0.068, 0.067],
      ],
      pants,
      n,
    );
    b.rings(
      14 + i,
      [
        [-0.071, 0.063, 0.14, 0.061],
        [-0.019, 0.067, 0.144, 0.058],
        [0.062, 0.062, 0.072],
      ],
      0x312e2b,
      n,
    );
  }
  return b.finish();
}
export function guardaroba(g, p) {
  return [g, indici(g, 0.0065), indici(g, 0.0185), sagoma(p, 9), sagoma(p, 5)];
}
