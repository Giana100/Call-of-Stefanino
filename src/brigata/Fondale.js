import { BufferGeometry, BufferAttribute, Color } from 'three';
import { Impasto } from '../dispensa/Impasto.js';
import { pezzo } from '../dispensa/Cesello.js';
import { Model } from '../sistemi/Scena.js';
const { PI, sin, cos } = Math;
export const osso = 0xffedca,
  oro = 0xe6af45,
  rosso = 0xb93824,
  ferro = 0x394441,
  verde = 0x246257,
  legno = 0x905536,
  smalto = 0x183e89,
  denim = 0x2a56a0,
  creta = 0xc08039,
  pino = 0x40583e;
const centro = [0, 0, 0],
  fronte = [PI / 2, 0, 0];
// La stessa figura Blender viene letta in millimetri dal banco e
// in metri dalla scena. Gli arti sono istanze indipendenti.
export function creatura(nome, spettro = false) {
  const g = new Impasto({ number: 1 }, 0);
  pezzo(g, nome, centro);
  const { pos, n, col, idx, pivot } = g.parts[0].finisci();
  const rgb = new Float32Array(pos.length),
    c = new Color();
  for (let i = 0; i < pos.length / 3; i++) {
    c.setRGB(col[i * 4] / 255, col[i * 4 + 1] / 255, col[i * 4 + 2] / 255).convertSRGBToLinear();
    if (spettro) c.setRGB(0.11 + c.r * 0.55, 0.46 + c.g * 0.77, 0.53 + c.b * 0.67);
    c.toArray(rgb, i * 3);
  }
  return new BufferGeometry()
    .setAttribute(
      'position',
      new BufferAttribute(
        pos.map((v, i) => (v + pivot[i % 3]) * 0.001),
        3,
      ),
    )
    .setAttribute('normal', new BufferAttribute(n, 3, true))
    .setAttribute('color', new BufferAttribute(rgb, 3))
    .setIndex(new BufferAttribute(idx, 1));
}
function nave() {
  const m = new Model(),
    azzurro = 0x1c485c;
  m.box([0, 2.4, -4], [16, 5.8, 52], azzurro);
  m.box([0, 0.58, -4], [16.14, 2.35, 52.23], 0xb23822);
  m.box([0, 5.4, -4], [16.38, 0.34, 52.28], osso);
  // Prua affusolata. Colori e sottili strisce sulle giunzioni dei container.
  for (let i = 0; i < 10; i++) {
    const w = 16 - 0.118 * i * i,
      z = 22 + i + 0.5;
    m.box([0, 2.84, z], [w, 5.3 + i * 0.12, 1.09], azzurro);
    m.box([0, 0.65, z], [w + 0.07, 2.21, 1.11], 0xb23822);
    m.box([0, 5.56 + 0.06 * i, z], [w + 0.26, 0.31, 1.09], osso);
  }
  for (let h = 0; h < 3; h++)
    for (let x = -2; x <= 2; x++)
      for (let j = 0; j < (h === 2 ? 4 : 6); j++) {
        const p = [x * 2.83, 6.95 + h * 2.77, -11.2 + j * 6.49];
        const c = [0xad3826, 0x2b5b6a, 0xbb6b25, 0x688764, 0xdecc9a][(x * x + h + h * j + j * 2 + 41) % 5];
        m.box(p, [2.73, 2.69, 6.28], c);
        for (let r of [-1, 1]) {
          m.box([p[0] + r * 1.15, p[1], p[2] + 3.14], [0.084, 2.52, 0.11], 0x312f27);
          if (x === 2 || x === -2)
            m.box([p[0] + Math.sign(x) * 1.36, p[1], p[2] + r * 2.94], [0.1, 2.66, 0.13], ferro);
        }
      }
  m.box([0, 10, -23], [11, 9.7, 10], osso);
  m.box([0, 15.81, -22], [14.77, 3.21, 9.34], osso);
  m.box([0, 18, -22], [15.97, 1.22, 9.73], rosso);
  m.box([0, 15.85, -22], [14.86, 1.27, 9.44], 0x224653);
  for (let i = -4; i <= 4; i++) m.box([i * 1.62, 15.85, -17.21], [0.17, 1.6, 0.2], osso);
  m.drum([0, 21, -21], 0.33, 9, osso);
  m.box([0, 23, -21], [6.8, 0.24, 0.46], osso);
  m.drum([0, 24, -21], 1, 0.77, verde);
  for (let s of [-1, 1]) {
    m.drum([s * 3.6, 18, -26], 1.22, 6.8, rosso);
    m.drum([s * 3.6, 21, -26], 1.25, 0.86, ferro);
    m.pipe([s * 7.22, 6, 21], [s * 4.5, 6.72, 31.45], 0.09, osso);
    for (let z = 0; z < 7; z++) m.drum([s * 8.04, 3.78, z * 7 - 24], 0.48, 0.23, oro, [0, 0, PI / 2], 12);
  }
  return m;
}
function sofà() {
  const m = new Model();
  m.box([0, 0.31, 0], [2.42, 0.36, 0.86], smalto);
  for (let s of [-1, 1]) {
    m.box([s * 0.51, 0.52, 0.04], [1.02, 0.24, 0.79], denim);
    m.oval([s * 0.51, 0.623, 0.04], [1.06, 0.121, 0.84], denim, null, 14);
    m.box([s * 1.13, 0.515, 0], [0.26, 0.51, 0.83], smalto);
    m.drum([s * 1.13, 0.78, 0], 0.16, 0.88, denim, fronte, 18);
    m.drum([s * 1.13, 0.78, 0.45], 0.13, 0.023, oro, fronte, 16);
    m.drum([s * 1.13, 0.78, 0.47], 0.107, 0.027, smalto, fronte, 16);
    for (let z of [-1, 1]) m.drum([1.08 * s, 0.12, z * 0.36], 0.055, 0.24, legno);
  }
  for (let y of [0.28, 0.434]) m.drum([0, y, 0.44], 0.011, 2.42, oro, [0, 0, PI / 2]);
  return m;
}
function schienale() {
  const m = new Model().box([0, 0.35, -0.089], [2.39, 0.72, 0.21], smalto);
  for (let i = 0; i < 4; i++) {
    const x = i * 0.55 - 0.825;
    m.oval([x, 0.35, 0], [0.74, 0.87, 0.22], denim, null, 12);
    for (let y of [0.243, 0.56]) m.oval([x, y, 0.095], [0.051, 0.055, 0.029], oro);
  }
  m.drum([0, 0.732, -0.053], 0.065, 2.4, denim, [0, 0, PI / 2], 15);
  return m;
}
function trampolino() {
  const m = new Model().drum([0, 0.26, 0], 0.79, 0.055, ferro, null, 27);
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8,
      x = cos(a),
      z = sin(a);
    m.pipe(
      [x * 0.78, 0.27, z * 0.78],
      [0.78 * cos(a + 0.39), 0.27, 0.78 * sin(a + 0.39)],
      0.063,
      i % 2 ? oro : rosso,
      9,
    );
    if (i % 2) continue;
    let p = [x * 0.72, 0.04, z * 0.72];
    for (let j = 1; j <= 18; j++) {
      const b = (j * PI) / 3,
        q = [x * 0.72 + 0.056 * cos(b), 0.04 + j * 0.012, z * 0.72 + 0.056 * sin(b)];
      m.pipe(p, q, 0.012, 0xadb9ad, 4);
      p = q;
    }
  }
  m.drum([0, 0.294, 0], 0.36, 0.023, oro, null, 19);
  m.drum([0, 0.314, 0], 0.26, 0.023, rosso, null, 19);
  return m;
}
export function cuscini() {
  return { nave: nave(), divano: sofà(), schienale: schienale(), molla: trampolino() };
}
function tavolo() {
  const m = new Model().box([0, 0.76, 0], [4.29, 0.095, 1.33], osso);
  for (let s of [-1, 1]) {
    for (let z of [-0.48, 0.48]) m.box([s * 1.86, 0.38, z], [0.09, 0.76, 0.09], legno);
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.59,
        k = s * 0.433;
      m.box([x, 0.808, 0], [0.28, 0.007, 1.32], 0xeeb79b);
      m.drum([x, 0.82, k], 0.204, 0.02, 0xf5ecdb, null, 15);
      m.drum([x, 0.837, k], 0.151, 0.022, 0xe0ad51, null, 12);
      m.oval([x, 0.86, k], [0.215, 0.049, 0.197], 0xb9311a, null, 7);
      m.drum([x + 0.19, 0.887, k * 0.53], 0.043, 0.125, 0x793f43, null, 8);
      m.box([x - 0.23, 0.835, k], [0.023, 0.016, 0.246], 0x807764);
      m.box([x, 0.48, s * 0.98], [0.454, 0.081, 0.42], legno);
      m.box([x, 0.827, s * 1.16], [0.457, 0.23, 0.046], legno);
      for (let d of [-1, 1])
        for (let l of [0, 1])
          m.box(
            [x + d * 0.183, l ? 0.46 : 0.23, s * (0.804 + l * 0.36)],
            [0.042, l ? 0.92 : 0.46, 0.042],
            ferro,
          );
    }
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.59;
    if (j % 2 === 0) {
      m.drum([x, 0.954, 0], 0.068, 0.29, pino, null, 10);
      m.drum([x, 0.965, 0], 0.07, 0.121, osso, null, 10);
      m.drum([x, 1.144, 0], 0.03, 0.133, pino);
      m.drum([x, 1.214, 0], 0.036, 0.089, rosso);
    } else {
      m.oval([x, 0.905, 0], [0.403, 0.203, 0.255], creta, null, 11);
      for (let n = -1; n <= 1; n++)
        m.oval([x + n * 0.075, 0.99, 0], [0.026, 0.032, 0.122], osso, [0, 0.45, 0]);
    }
  }
  return m;
}
function babbo() {
  const m = new Model().box([0, 0, -0.19], [1.61, 1.76, 0.11], 0x33221d);
  for (let s of [-1, 1]) {
    m.box([s * 0.76, 0, 0], [0.128, 1.9, 0.21], legno);
    m.box([0, s * 0.84, 0.03], [1.73, 0.125, 0.21], legno);
    m.box([s * 1.235, 0, 0], [0.81, 1.78, 0.128], verde);
    for (let i = -5; i < 6; i++)
      m.box([s * 1.24, i * 0.139, 0.07], [0.68, 0.091, 0.08], pino, [0.22, 0, 0]);
  }
  const pelle = 0xe2a37b;
  m.box([0, -0.87, 0.21], [1.99, 0.12, 0.45], osso);
  m.oval([0, -0.42, 0.14], [0.83, 1.03, 0.43], 0x9d372b, null, 12);
  m.oval([0, 0.226, 0.24], [0.45, 0.55, 0.44], pelle, null, 12);
  m.oval([0, 0.42, 0.212], [0.5, 0.242, 0.48], 0x604b36, null, 11);
  m.oval([0, 0.174, 0.464], [0.19, 0.052, 0.064], 0x33221d);
  for (let s of [-1, 1]) {
    m.oval([s * 0.09, 0.287, 0.441], [0.09, 0.074, 0.044], ferro);
    m.pipe([s * 0.28, -0.19, 0.18], [s * 0.554, -0.6, 0.3], 0.113, rosso, 10);
    m.pipe([s * 0.55, -0.59, 0.32], [s * 0.315, -0.52, 0.68], 0.096, pelle, 10);
  }
  m.drum([0.31, -0.37, 0.72], 0.023, 0.7, legno);
  m.oval([0.31, -0.053, 0.72], [0.18, 0.25, 0.04], creta);
  return m;
}
function corriera() {
  const m = new Model().box([0, 0.82, 0], [1.88, 1.13, 3.65], 0xe79624);
  m.box([0, 1.57, -0.22], [1.73, 1.17, 3.13], 0x304751);
  for (let y of [1.03, 2.14]) m.box([0, y, -0.21], [1.903, 0.187, 3.26], osso);
  for (let s of [-1, 1]) {
    for (let z of [-1.18, 1.15]) {
      m.drum([s * 0.936, 0.356, z], 0.372, 0.215, 0x232120, [0, 0, PI / 2], 17);
      m.drum([s * 1.05, 0.356, z], 0.194, 0.04, osso, [0, 0, PI / 2], 12);
    }
    for (let j = -2; j <= 2; j++) m.box([0.875 * s, 1.59, -0.22 + j * 0.761], [0.118, 1.12, 0.09], oro);
    m.drum([s * 0.72, 0.72, 1.84], 0.112, 0.09, osso, fronte, 12);
  }
  m.box([0, 0.68, 1.86], [0.92, 0.33, 0.05], ferro);
  return m;
}
// Figure leggere per il corteo e per gli infetti che cambiano squadra.
// Le spalle, le gambe e le braccia condividono il colore per istanza.
function torace() {
  const m = new Model().oval([0, 1.185, 0], [0.564, 0.765, 0.382], 0xffffff, null, 12);
  m.drum([0, 0.929, 0], 0.225, 0.12, ferro, null, 9);
  m.oval([0, 1.545, 0], [0.3, 0.34, 0.32], 0x9f9973, null, 10);
  m.oval([0, 1.664, -0.021], [0.33, 0.197, 0.34], 0x403531);
  for (let s of [-1, 1]) m.oval([0.064 * s, 1.57, 0.147], [0.051, 0.039, 0.031], 0xffedaf, null, 7);
  m.box([0, 1.485, 0.135], [0.12, 0.03, 0.021], 0x291810);
  return m;
}
function tortello() {
  const m = new Model()
    .box(centro, [0.72, 0.105, 0.72], 0xf1b453)
    .oval([0, 0.037, 0], [0.615, 0.41, 0.615], 0xe7a644, null, 12);
  for (let s of [-1, 1])
    for (let j = -4; j < 5; j++) {
      m.box([0.339 * s, 0.005, j * 0.077], [0.074, 0.14, 0.048], 0xffd373);
      m.box([j * 0.077, 0.005, 0.338 * s], [0.048, 0.14, 0.074], 0xffd373);
    }
  m.oval([0.03, 0.213, 0.04], [0.281, 0.09, 0.324], 0xa73e1e);
  m.oval([-0.114, 0.234, 0], [0.128, 0.079, 0.228], 0x6b8138, [0, 0.4, 0.42]);
  return m;
}
function pagnotta() {
  const m = new Model().oval([0, 0.59, 0], [0.784, 1.26, 0.713], 0xb76d25, null, 14);
  for (let i = -2; i <= 2; i++)
    m.oval([0, 0.56 + i * 0.17, 0.299 - i * i * 0.017], [0.57, 0.097, 0.123], 0xffdb91, [0, 0, 0.34], 10);
  for (let s of [-1, 1]) m.oval([s * 0.12, 0.981, 0.251], [0.064, 0.059, 0.051], 0x422420, null, 7);
  return m;
}
export function figuranti() {
  return {
    babbo: babbo(),
    tavola: tavolo(),
    corriera: corriera(),
    persona: torace(),
    tortello: tortello(),
    pagnotta: pagnotta(),
    gamba: new Model()
      .pipe([0, 0, 0], [0, -0.72, 0], 0.103, ferro)
      .oval([0, -0.729, 0.049], [0.22, 0.162, 0.329], 0x282221),
    braccio: new Model()
      .pipe([0, 0, 0], [0, -0.35, 0.013], 0.081, 0xffffff)
      .pipe([0, -0.35, 0], [0, -0.5, 0.288], 0.068, 0x9f9973),
    lettera: new Model()
      .box(centro, [0.56, 0.392, 0.026], osso)
      .pipe([-0.26, 0.19, 0.016], [0, 0, 0.016], 0.007, legno)
      .pipe([0.26, 0.19, 0.016], [0, 0, 0.016], 0.007, legno)
      .drum([0, 0, 0.022], 0.05, 0.02, rosso, fronte, 10),
    mancino: new Model()
      .box(centro, [0.13, 0.134, 0.572], legno)
      .drum([0, 0, 0.37], 0.049, 0.48, ferro, fronte)
      .box([0, -0.108, -0.143], [0.062, 0.175, 0.062], legno),
    luce: new Model().oval(centro, [1, 1, 1], 0xffffff, null, 7),
    lastra: new Model().box(centro, [1, 1, 1], 0xffffff),
    filo: new Model().drum(centro, 0.024, 1, 0xffffff, fronte, 6),
  };
}
