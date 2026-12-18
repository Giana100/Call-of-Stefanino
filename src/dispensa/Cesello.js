import { nomi, colori, dati } from '../../assets/matrici.js';
import { M, CREMA, ROSSO, ACCIAIO, ORO, SCURO, LEGNO, TAU } from './Impasto.js';

const { cos, sin, PI } = Math;
const forme = new Map();
function apri() {
  const sorgente = atob(dati);
  let cursor = 0;
  function leggi() {
    let x = 0,
      count = 0,
      b;
    do {
      b = sorgente.charCodeAt(cursor++);
      x |= (b & 127) << count;
      count += 7;
    } while (b & 128);
    return (x >>> 1) ^ -(x & 1);
  }
  for (const nome of nomi) {
    const nv = leggi(),
      nf = leggi();
    const v = new Int16Array(nv * 4),
      i = new Uint16Array(nf);
    for (let axis = 0; axis < 4; axis++) {
      let p = 0;
      for (let j = 0; j < nv; j++) {
        p += leggi();
        v[j * 4 + axis] = p;
      }
    }
    let p = 0;
    for (let j = 0; j < nf; j++) {
      p += leggi();
      i[j] = p;
    }
    forme.set(nome, { v, i });
  }
  if (cursor !== sorgente.length) throw Error('Matrici non valide');
}
// I pezzi vengono uniti direttamente al gruppo animato. Nessun materiale
// o comando di disegno in più per gli intarsi in ottone, i nodi o le erbe.
export function pezzo(g, nome, p, rot = [], scala = 1, tinte = null) {
  if (!g.hi) return;
  if (!forme.size) apri();
  const { v, i } = forme.get(nome);
  const [x, y, z] = typeof scala === 'number' ? [scala, scala, scala] : scala;
  g.locale(p, rot, () => {
    const parte = g.parts[g.part],
      off = parte.p.length / 3;
    for (let j = 0; j < v.length; j += 4) {
      const [color, style] = colori[v[j + 3]];
      const paint = tinte?.[color] ?? color;
      g.v((v[j] * x) / 128, (v[j + 1] * y) / 128, (v[j + 2] * z) / 128, paint, style);
    }
    for (let j = 0; j < i.length; j++) parte.idx.push(off + i[j]);
    g.inserzioni = (g.inserzioni || 0) + 1;
  });
}
// Cornice di ritenuta fresata con giunzioni e piccoli bordi di ottone.
export function collare(g, p, r, lung = 14, c = 0x583427, s = M.pelle, cerniera = false) {
  if (!g.mid) return;
  const [x, y, z] = p;
  g.tubo(p, r + 2.2, r - 3, lung, c, s, 'z', 38);
  if (!g.hi) return;
  for (let side of [-1, 1]) {
    g.anello([x, y, z + side * (lung * 0.5 - 1.1)], r + 2.3, 0.96, ORO, M.ottone, 'z', 38, 5);
  }
  if (cerniera)
    pezzo(g, 'fibbia', [x - 0.95 * (r + 2), y + 0.304 * (r + 2), z], [0, -PI / 2, 1.27], lung / 27.7);
}
export function appoggio(g, p, larg, h, l, legno = 0x64321b) {
  if (!g.mid) return;
  g.locale(p, [], () => {
    g.scatola([0, 0, 0], [larg, h, l], legno, M.legno, Math.min(h * 0.4, 7));
    for (let s of [-1, 1]) {
      g.scatola([s * larg * 0.5, 0, 0], [3.1, h * 0.42, l * 0.93], 0xa55a2d, M.ottone, 1.52);
      if (g.hi)
        for (let a of [-1, 1])
          g.cilindro([s * (larg * 0.5 + 2), 0, a * l * 0.35], 2.64, 3.6, ACCIAIO, M.inox, 'x', 10, 0.85);
    }
  });
}
export function tuboRame(g, points, r = 4.22, c = 0xb56731) {
  if (!g.mid) return;
  g.corda(points, r, c, M.ottone, 12);
  for (let s of [0, points.length - 1]) {
    const a = points[s],
      b = points[s ? points.length - 2 : 1],
      scale = 5 / Math.hypot(...a.map((q, j) => q - b[j]));
    g.corda([a, a.map((q, j) => q + (b[j] - q) * scale)], r * 1.72, ORO, M.ottone, 9);
  }
}
export function scalini(g, p, r, n, a = 0.6, b = 2.49, t = 0) {
  if (!g.hi) return;
  g.locale(p, [t, 0, 0], () => {
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * i) / (n - 1);
      g.locale([0, 0, 0], [0, 0, u], () =>
        g.scatola([r, 0, 0], [i % 4 ? 4 : 8, 1.36, 0.56], i % 4 ? CREMA : 0xffc578, M.smalto, 0.13),
      );
    }
  });
}
export function lente(g, p, r, accent = 0x355657) {
  if (!g.mid) return;
  g.locale(p, [], () => {
    g.tubo([0, 0, 0], r + 3, r - 1.52, 11, 0x4b372a, M.inox);
    g.anello([0, 0, 5.48], r + 1, 1.72, ORO, M.ottone, 'z', 43);
    g.oliva([0, 0, -5], [r, r, 9.6], accent, M.vetro, 35);
    if (g.hi) {
      g.anello([0, 0, 1.89], r * 0.69, 0.57, 0xa2bc97, M.vetro, 'z', 39, 5);
      g.arco(
        (t) => [r * 0.81 * cos(1.78 + 1.11 * t), r * 0.81 * sin(1.78 + 1.11 * t), 0.91],
        1.12,
        0xb7e3d9,
        M.vetro,
        19,
        6,
      );
      g.oliva([-r * 0.41, r * 0.33, 3.61], [2.74, 2.05, 1.01], 0xbfeace, M.luce, 9);
    }
  });
}
export function flangia(g, p, r, d, seg = 6) {
  if (!g.mid) return;
  g.locale(p, [], () => {
    g.tubo([0, 0, 0], r + 3.2, r - 3.31, d, 0x564035, M.inox, 'z', 36);
    g.tubo([0, 0, d * 0.5], r + 3.4, r - 1, 3.4, ORO, M.ottone);
    if (g.hi)
      for (let j = 0; j < seg; j++) {
        const a = (j * TAU) / seg;
        g.cilindro(
          [(r + 1) * cos(a), (r + 1) * sin(a), d * 0.5 + 2.1],
          2.07,
          3.57,
          ACCIAIO,
          M.inox,
          'z',
          7,
        );
      }
  });
}
