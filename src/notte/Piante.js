import { luoghi } from '../quartieri/Luoghi.js';
import geo from '../geo.json' with { type: 'json' };

// Quote e ascisse in metri lungo il prospetto del catasto. Gli interni
// sono allestimenti di gioco. A destra aumenta u, verso la strada aumenta v.
const banchi = [
  [
    'valeri',
    '103761',
    2,
    4.46,
    0.85,
    6.78,
    5.18,
    [
      [2.37, 1.56, 'window'],
      [5.22, 1.39, 'door'],
    ],
  ],
  [
    'jimmy',
    '104405',
    3,
    -4.76,
    5.54,
    12.46,
    5.42,
    [
      [7.48, 1.91, 'shutter'],
      [10.49, 1.9, 'window'],
    ],
  ],
  [
    'edicola',
    '104453',
    0,
    -6.6,
    5.98,
    14.9,
    4.34,
    [
      [7.5, 1.46, 'window'],
      [13.58, 1.42, 'door'],
    ],
  ],
];
// Attraversamenti con uscita fra le corti, dalle case centrali alle coloniche.
// Foglio, spigolo, asse del varco, quota, profondità e tempo di apertura.
const fondi = [
  ['104237', 3, 3.14, -1.19, 10.87, 0],
  ['104079', 0, 2.3, 0.74, 9.68, 72],
  ['104061', 3, 10.64, 1.38, 10.68, 180],
  ['103979', 7, 2.28, 1.54, 9.84, 108],
  ['104319', 2, 2.14, -2.51, 9.84, 0],
  ['104033', 2, 4.14, 0.57, 9.68, 288],
  ['103566', 3, 2.64, 6.01, 9.39, 0],
  ['103858', 1, 11.14, 3.57, 8.89, 396],
  ['104408', 6, 2.14, -5.22, 8.71, 144],
  ['104309', 1, 24.65, -3.66, 6.61, 252],
  ['-908', 3, 15.67, 9.86, 10.37, 216],
  ['104806', 2, 5.66, -7.69, 10.02, 324],
  ['104816', 2, 8.14, -18.18, 9.94, 0],
  ['103294', 0, 6.14, 12.41, 4.64, 0],
  ['104723', 1, 25, -10.03, 9.12, 180],
  ['105026', 1, 3.14, 10.22, 10.31, 360],
  ['104999', 2, 11.14, -12.25, 10.54, 540],
  ['104420', 1, 2.14, -13.22, 7.7, 72],
  ['105214', 1, 4.72, -16.04, 9.79, 0],
  ['1638027', 2, 2.64, 6.21, 7.65, 0],
  ['105141', 5, 8.14, -21.06, 10.17, 0],
];
function piano(name, id, i, y, left, right, depth, entrate, apreA = 0, tipo = 0) {
  const { p } = geo.buildings.find((b) => b.id === id);
  const [x, z] = p[i],
    [X, Z] = p[i + 1];
  const d = Math.hypot(X - x, Z - z),
    n = (z - Z) / d,
    m = (X - x) / d;
  const porte = entrate.map(([u, w, kind, v = 0]) => {
    const finestra = kind === 'window',
      h = finestra ? 2.49 : 2.29,
      low = finestra ? 0.702 : 0;
    return {
      u,
      v,
      w,
      h,
      low,
      kind,
      n,
      m,
      x: x + m * u + n * v,
      z: z - n * u + m * v,
      hw: w * 0.5,
      hd: 0.49,
      bottom: y + low - (finestra ? 0.005 : 0.18),
      top: y + h,
    };
  });
  const mid = (left + right) * 0.5;
  return { name, id, x, z, n, m, y, left, right, depth, mid, apreA, tipo, porte };
}
export const ambienti = banchi.map((b) => piano(...b));
for (const [i, [id, edge, u, y, d, apreA]] of fondi.entries()) {
  const a = apreA > 0 ? 'blocco' : i % 3 ? 'door' : 'libera';
  const b = apreA > 0 ? 'blocco' : i % 2 ? 'shutter' : 'libera';
  ambienti.push(
    piano(
      'fondo',
      id,
      edge,
      y,
      u - 1.92,
      u + 1.92,
      d,
      [
        [u, 1.86, a],
        [u, 1.86, b, -d],
      ],
      apreA,
      i % 4,
    ),
  );
}
export const tagli = ambienti.flatMap((a) => a.porte);

export const pubblici = luoghi.map((s) => ({
  ...piano(s.nome, s.id, s.lato, s.y, s.a, s.b, s.fondo, s.aperture),
  contrada: s,
}));
export const varchiPubblici = pubblici.flatMap((s) => s.porte);
ambienti.push(...pubblici);
const insieme = [...varchiPubblici, ...tagli];

export function tagliato(x, y, z, notte = true) {
  for (const a of notte ? insieme : varchiPubblici) {
    if (y < a.bottom || y > a.top) continue;
    const u = x - a.x,
      v = z - a.z;
    if (Math.abs(u) > a.hw + a.hd || Math.abs(v) > a.hw + a.hd) continue;
    if (Math.abs(u * a.m - v * a.n) < a.hw && Math.abs(u * a.n + v * a.m) < a.hd) return true;
  }
  return false;
}
