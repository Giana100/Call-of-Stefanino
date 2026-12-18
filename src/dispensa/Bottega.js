import { M, CREMA, ROSSO, ACCIAIO, ORO, SCURO, LEGNO, TAU } from './Impasto.js';
import { manico } from './Cucina.js';
import { pezzo } from './Cesello.js';
export { M, CREMA, ROSSO, ACCIAIO, ORO, SCURO, LEGNO, TAU, manico, pezzo };
export { spago, marchio, latta, bollo, fascia, presa, bottiglia } from './Cucina.js';
export { flangia, collare, appoggio, tuboRame, scalini, lente } from './Cesello.js';
export const su = [-Math.PI / 2, 0, 0],
  sx = [0, -Math.PI / 2, 0],
  dx = [0, Math.PI / 2, 0],
  giu = [Math.PI / 2, 0, 0],
  fronte = [0, Math.PI, 0],
  ferro = 0x3c4041,
  nero = 0x202426,
  rame = 0xb3603a,
  noce = 0x61311d,
  canapa = 0xd3a669,
  osso = 0xffedcd;
const { cos, sin } = Math;
export function targhetta(g, p, rot, w, h = 0, quadro = 0, c = ORO) {
  h = h || w * (quadro ? 0.226 : 0.56);
  const k = Math.min(1, 29 / w, 17 / h);
  w *= k;
  h *= k;
  g.locale(p, rot, () => {
    g.scatola([0, 0, 0], [w + 5, h + 5, 3], c, M.ottone, 1.45);
    g.timbro([0, 0, 1.7], w, h, [], quadro);
    if (g.hi)
      for (let s of [-1, 1]) g.cilindro([s * (w * 0.5 + 1), 0, 1.42], 1.21, 1.4, ACCIAIO, M.inox, 'z', 8);
  });
}
export function bollino(g, p, rot, w, h = w * 0.81) {
  g.locale(p, rot, () => {
    if (g.hi) g.cilindro([0, 0, 0], Math.min(8, w * 0.25, h * 0.25), 3.5, ORO, M.ottone, 'z', 12, 1);
  });
}
// Impugnature di utensili agricoli. Ponticello in tondino fra le due flange.
export function leva(g, y = -148, z = 20, c = noce, s = M.legno) {
  manico(g, [0, y, z], 127, 21, c, s, -0.22);
  if (g.mid) {
    g.corda(
      [
        [0, y + 72, z - 62],
        [0, y + 27, z - 61],
        [0, y + 20, z - 57],
        [0, y + 20, z - 20],
      ],
      3.71,
      ORO,
      M.ottone,
    );
    pezzo(g, 'leva', [0, y + 60, z - 35], sx, 0.92);
    for (let i of [-1, 1]) pezzo(g, 'vite', [i * 19, y + 2, z], [0, i * Math.PI * 0.5, 0], 1.3);
  }
}
export function corona(g, p, n, r, fn, rot = []) {
  g.locale(p, rot, () => {
    for (let i = 0; i < n; i++)
      g.locale([0, 0, 0], [0, 0, (i * TAU) / n], () => g.locale([0, r, 0], [], () => fn(i)));
  });
}
export function fune(g, p, c = canapa, r = 4, filamenti = 3) {
  g.corda(p, r, c, M.tessuto, 10);
  if (!g.hi) return;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i],
      v = b.map((x, k) => x - a[k]);
    const l = Math.hypot(...v),
      unit = v.map((x) => x / l);
    let x = [unit[2], 0, -unit[0]],
      q = Math.hypot(...x);
    x = q < 0.001 ? [1, 0, 0] : x.map((y) => y / q);
    const [j, k, h] = unit,
      y = [k * x[2] - h * x[1], h * x[0] - j * x[2], j * x[1] - k * x[0]];
    for (let f = 0; f < filamenti; f++)
      g.arco(
        (t) => {
          const u = (f / filamenti + (t * l) / (r * 7)) * TAU;
          return v.map((z, e) => a[e] + t * z + 0.68 * r * (cos(u) * x[e] + sin(u) * y[e]));
        },
        r * 0.48,
        f === 0 ? 0xb68647 : c,
        M.tessuto,
        Math.ceil((l / r) * 1.9),
        5,
      );
  }
}
export function posteriore(g, z, y, c = LEGNO, taglia = 1) {
  const p = [0, y, z];
  g.corda([p, [0, y - 31, z + 83 * taglia, 23], [0, y - 28, z + 147 * taglia, 34]], 20, c, M.legno, 21);
  g.scatola([0, y - 32, z + 158 * taglia], [49, 92, 33], c, M.legno, 12);
  g.scatola([0, y - 32, z + 175 * taglia], [45, 89, 11], ferro, M.gomma, 4);
  for (let i of [-1, 1]) pezzo(g, 'rivetto', [0, y - 32 + 28 * i, z + 180 * taglia], [], 1.22);
}
export function pinguinotto(g, p, rot, scala) {
  g.locale(p, rot, () => {
    pezzo(g, 'pinguino', [0, 0, 0], [], scala);
    if (!g.hi) {
      for(const d of [-1,1])g.oliva([d*12*scala,0,6*scala],[12*scala,10*scala,22*scala],0xdf9126,M.crosta,13);
      g.oliva([0, 48 * scala, 0], [32 * scala, 48 * scala, 32 * scala], nero, M.pelle, 13);
      g.oliva([0, 44 * scala, 12 * scala], [27 * scala, 41 * scala, 28 * scala], osso, M.porcellana, 10);
      g.oliva([0, 91 * scala, 5 * scala], [33 * scala, 29 * scala, 31 * scala], nero, M.pelle, 13);
      g.anello([0, 69 * scala, 0], 29 * scala, 6 * scala, ROSSO, M.rosso, 'y', 20, 6);
      g.oliva([0, 84 * scala, 36 * scala], [13 * scala, 7 * scala, 15 * scala], 0xff9933, M.crosta, 9);
    }
    for (let s of [-1, 1]) pezzo(g, 'zampa_arancio', [s * 14 * scala, 0, 6 * scala], [], scala);
  });
}
export function bottoni(g, p, rot, n, long, spazio = 9) {
  if (!g.mid) return;
  g.locale(p, rot, () => {
    for (let i = 0; i < n; i++)
      g.scatola(
        [(i - (n - 1) * 0.5) * spazio, 0, 0],
        [spazio * 0.69, long, 3.5],
        i === n - 1 ? 0xd53e24 : 0xd9ceaf,
        i === n - 1 ? M.rosso : M.smalto,
        0.94,
      );
  });
}
