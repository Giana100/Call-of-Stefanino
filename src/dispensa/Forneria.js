import { M, TAU, CREMA, ORO, ACCIAIO } from './Impasto.js';
import { manico, presa } from './Cucina.js';
import {
  alea,
  seme,
  mescola,
  adesivo,
  avvolgi,
  bullone,
  placca,
  sigillo,
  strumento,
  tessera,
} from './Filiera.js';
const { PI, sin, cos, abs, max, min, sqrt, exp, round, hypot } = Math;
const scuro = 0x723212,
  biscotto = 0xc57328;
function alveolo(a, r) {
  return (
    0.48 * sin(a * 7 + r * 0.23) +
    0.24 * sin(13 * a - r * 0.36) +
    0.19 * cos(a * 23 + r * 0.21) +
    0.087 * sin(32 * a + r * 0.28)
  );
}
function profilo(a, tonda) {
  const p =
    1 +
    0.018 * sin(3 * a + 0.22) +
    0.021 * sin(7 * a + 0.75) +
    0.015 * cos(5 * a) +
    0.009 * sin(17 * a + 0.31);
  return tonda ? p : p * (0.87 + 0.394 * max(0, cos(a * 6 + 0.15)) ** 1.63);
}
function bordo(a) {
  return 16.2 + 4.87 * alveolo(a, 90) + 1.13 * sin(3 * a);
}
function schiacciata(x, z) {
  const h = sin(0.155 * x + 0.108 * z + 0.41 * cos(z * 0.25)),
    v = sin(z * 0.163 - x * 0.113 + 0.58 * sin(0.17 * x));
  return (
    11.1 +
    1.13 * h +
    0.93 * v -
    4.44 * max(0, 1 - 1.09 * (h * h + v * v)) ** 2 +
    0.82 * sin(0.23 * z - 0.044 * x) +
    0.68 * cos(0.3 * x + 0.21 * z)
  );
}
function crosta(g, tonda) {
  const n = g.n(tonda ? 113 : 151, 24);
  let prev;
  const fila = (f) => {
    const row = [];
    for (let j = 0; j < n; j++) row.push(g.v(...f((j * TAU) / n), M.crosta));
    if (prev) g.fasce(prev, row, n);
    prev = row;
  };
  prev = [g.v(0, -10.89, 0, 0xa75522, M.crosta)];
  // Raccordo continuo fra base, bolle di lievitazione, cornicione e centro.
  for (const [r, y, t, co] of tonda
    ? [
        [69, -11, 0, 0xaa511f],
        [85, -10, 0.14, 0x9e4b1f],
        [96, -7, 0.19, 0xca7029],
        [100, -1, 0.4, 0xf1b565],
        [100.5, 5, 0.43, 0xe69644],
        [98, 11, 0.71, 0xd67622],
        [94, 15, 0.91, 0xd7842b],
        [90, 16.4, 1, 0xea963e],
        [86, 14.6, 1, 0xe29337],
        [82, 10, 0.84, 0xe28930],
        [78, 5, 0.41, 0xc56d25],
        [74, 2, 0.04, 0xe1a56a],
      ]
    : [
        [58, -10.95, 0.03, 0xb86229],
        [77, -9, 0.16, 0xa74e17],
        [83, -5, 0.18, 0xaf591e],
        [85, 1, 0.48, 0xe79235],
        [84, 6, 0.52, 0xd78532],
        [82, 8, 0.47, 0xbe6b24],
      ]) {
    fila((a) => {
      const R = r * profilo(a, tonda),
        d = alveolo(a, r),
        tostato = max(0, d + 0.31 * cos(a * 32) - 0.15);
      const altezza = y + t * (tonda ? bordo(a) - 16.2 + d : 0.89 * sin(a * 5) + 1.3 * d);
      return [R * cos(a), altezza, -R * sin(a), mescola(co, scuro, min(0.84, tostato * 0.89))];
    });
  }
  if (!tonda) {
    const m = g.n(37, 7);
    for (let k = m; k > 0; k--) {
      fila((a) => {
        const r = ((k * 80) / m) * profilo(a, false),
          x = r * cos(a),
          z = -r * sin(a),
          y = schiacciata(x, z);
        return [x, y, z, mescola(y < 9 ? 0xf1bd64 : 0xdf9031, 0xa94b13, min(1, max(0, (y - 10) * 0.23)))];
      });
    }
  }
  g.fasce(prev, [g.v(0, tonda ? 2 : schiacciata(0, 0), 0, 0xe39443, M.crosta)], n);
  if (!g.mid) return;
  const rng = alea(tonda ? 45 : 369);
  // La colorazione della bolla schiarisce sulla farina e si brucia in cresta.
  const count = g.hero ? 82 : g.hi ? 54 : 16;
  for (let j = 0; j < count; j++) {
    const a = ((j + rng() * 0.77) * TAU) / count;
    const rad = tonda ? 89.52 + 3.28 * (rng() - 0.5) : 26 + rng() * 51;
    const d = rad * profilo(a, tonda),
      x = cos(a) * d,
      z = -sin(a) * d,
      b = 1.13 + rng() ** 2 * 4.63;
    const alto = tonda ? bordo(a) - 0.4 : schiacciata(x, z) - 0.7;
    const marrone = mescola(0x47200e, 0xb95318, rng());
    seme(
      g,
      'fiordilatte',
      [x, alto - 0.9, z],
      [b * 1.21, b * 0.91, b * 0.46 + 1.25],
      j % 4 === 0 ? marrone : mescola(0x9b4015, 0xdf8e38, rng()),
      M.crosta,
      [-PI / 2, a, 0.011],
      j % 4 === 0 ? 2 : 3,
      j,
    );
    if (g.hi && j % 5 === 1)
      seme(
        g,
        'lardo',
        [x, alto + b * 0.25, z],
        [b * 0.62, b * 0.19 + 0.38, b * 0.51],
        0x512616,
        M.crosta,
        [0, a, 0.03],
        3,
      );
  }
}
function sugo(x, z) {
  return (
    6.5 +
    0.765 * sin(0.21 * x + 0.37 * sin(0.24 * z)) +
    0.71 * cos(0.24 * z + 0.071 * x) +
    0.49 * sin(0.44 * x - 0.21 * z)
  );
}
function pomarola(g) {
  const n = g.n(76, 13),
    m = g.n(19, 4);
  let prev = [g.v(0, 2.31, 0, 0x8f2212, M.pomodoro)];
  for (let j = m + 1; j > 0; j--) {
    const row = [];
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n;
      const r = (j === m + 1 ? 76.83 : (j * 79.45) / m) * profilo(a, true);
      const x = r * cos(a),
        z = -r * sin(a),
        y = j > m ? 1.31 : sugo(x, z);
      row.push(g.v(x, y, z, mescola(0x9b1a0b, 0xe74512, 0.46 + 0.36 * alveolo(a, r)), M.pomodoro));
    }
    g.fasce(prev, row, n);
    prev = row;
  }
  g.fasce(prev, [g.v(0, sugo(0, 0), 0, 0xbe2412, M.pomodoro)], n);
}
function foglia(g, x, y, z, t, l, b) {
  g.locale([x, y, z], [0, t, 0.035], () => {
    seme(g, 'basilico', [0, 0, 0], [b, b * 0.82, l], 0x41721f, M.foglia, [], g.hero ? 0 : 1);
    if (!g.mid) return;
    // Picciolo e nervatura mediana sulla lamina ripiegata.
    g.arco(
      (u) => {
        const v = u * 1.89 - 0.96;
        return [
          0,
          b * 0.82 * (0.36 * v * v + 0.18 * sqrt(max(0, 1 - v * v))),
          v * l,
          0.27 + 0.43 * (1 - u),
        ];
      },
      0.44,
      0x8eaa42,
      M.foglia,
      13,
      5,
    );
    if (g.hi)
      for (const s of [-1, 1])
        for (const t of [-0.54, -0.18, 0.18, 0.51]) {
          g.arco(
            (u) => {
              const v = t + 0.24 * u,
                d = 0.61 * u * sqrt(1 - v * v),
                yy =
                  0.2 * sqrt(max(0, 1 - d * d - v * v)) +
                  0.49 * d +
                  0.36 * v * v +
                  0.09 * d * s * sin(4 * v);
              return [d * s * b * (1 + 0.21 * v), b * 0.82 * yy, l * v, 0.34 - 0.19 * u];
            },
            0.25,
            0x78a134,
            M.foglia,
            6,
            4,
          );
        }
  });
}
const chiazze = [
  [-29, -2, 20, 16, 0.25],
  [30, 31, 21, 16, 1.25],
  [3, -9, 14, 12, -0.75],
  [-18, 48, 21, 15, 0.12],
  [-12, -56, 19, 11, 0.31],
  [50, -22, 16, 9, 0.19],
  [25, -39, 14, 10, -0.39],
  [-49, -32, 13, 10, -1.19],
  [-55, 23, 14, 9, 0.49],
  [6, 55, 7, 6, -1.21],
  [56, 11, 8, 12, 0.27],
  [-8, 21, 13, 11, 0.13],
];
function condimento(g) {
  pomarola(g);
  const rnd = alea(618);
  for (const [i, [x, z, u, v, t]] of chiazze.entries()) {
    g.locale([x, 6.33, z], [0, t, 0], () => {
      const b = 3.7 + rnd() * 2.17;
      seme(
        g,
        'fiordilatte',
        [0, 0, 0],
        [u * 1.15, v * 1.11, b * 1.33],
        mescola(0xf3c16d, 0xffe8ae, rnd()),
        M.fiordilatte,
        [-PI * 0.5, 0, 0],
        g.hi ? 1 : 2,
        i + 2,
      );
      if (g.mid)
        for (let j = 0; j < 3; j++) {
          const a = TAU * rnd(),
            r = 0.54 * rnd(),
            l = 1.8 + rnd() * 2.2;
          seme(
            g,
            'lardo',
            [cos(a) * u * r, b * 1.29 * sqrt(1 - r * r) - 0.29, v * r * sin(a)],
            [l, 0.79, l * 0.7],
            j === 0 ? 0xd68027 : 0xffe6ad,
            M.fiordilatte,
            [0, a, 0.14],
            3,
          );
        }
    });
  }
  // Fili che uniscono i lembi sciolti, ancorati a entrambe le chiazze.
  if (g.mid)
    for (const [i, j] of [
      [0, 2],
      [3, 9],
      [11, 1],
      [5, 6],
    ]) {
      const [x, z] = chiazze[i],
        [u, v] = chiazze[j];
      g.arco(
        (t) => [
          x + t * (u - x),
          8.5 + 1.25 * cos(TAU * t),
          z + t * (v - z) + sin(t * PI) * 2,
          1.45 + 0.59 * cos(TAU * t),
        ],
        1,
        0xffdea1,
        M.fiordilatte,
        14,
        6,
      );
    }
  for (const c of [
    [-28, 12.62, -6, -0.77, 17, 9.22],
    [25, 12.25, 31, 1.13, 19, 10.42],
    [5, 12.15, -9, 0.31, 17.64, 9.43],
    [-22, 12.49, 46, 1.84, 11.72, 6.4],
  ])
    foglia(g, ...c);
  if (!g.mid) return;
  for (let j = 0; j < (g.hero ? 158 : g.hi ? 89 : 25); j++) {
    const a = 2.39994 * j,
      r = sqrt(rnd()) * 74,
      x = cos(a) * r,
      z = r * sin(a),
      y = sugo(x, z);
    if (j % 7 === 0) g.oliva([x, y + 0.15, z], [1.4 + rnd() * 1.6, 0.74, 1.59], 0xdf8b18, M.olio, 9);
    else if (j % 4 === 0)
      seme(
        g,
        'pomodoro',
        [x, y - 1, z],
        [3 + rnd() * 4, 1.93, 2 + rnd() * 3],
        0xb0230c,
        M.pomodoro,
        [0.01, a, 0],
        3,
      );
    else
      seme(
        g,
        'foglia',
        [x, y + 0.26, z],
        [0.92, 1.4, 1.5 + rnd() * 1.82],
        j % 3 ? 0x57451b : 0x556728,
        M.spezia,
        [0, j, 0.22],
        4,
      );
  }
}
function pomodorino(g, p, r, a) {
  g.locale(p, [0, a, 0.067], () => {
    g.giro(
      [0, 0, 0],
      [
        [-4, 0],
        [-3, r * 0.82],
        [-0.5, r],
        [1.5, r],
        [2.8, r * 0.89],
        [2.85, r * 0.76],
        [1.77, r * 0.69],
        [1.6, 0],
      ],
      0xc43513,
      M.pomodoro,
      'y',
      28,
      (a) => 1 + 0.044 * cos(5 * a) + 0.05 * cos(3 * a),
    );
    if (g.mid)
      for (let i = 0; i < 3; i++) {
        const t = (i * TAU) / 3;
        g.locale([0, 0, 0], [0, t], () => {
          seme(
            g,
            'fiordilatte',
            [0.417 * r, 1.8, 0],
            [r * 0.235, r * 0.34, 0.91],
            0xdf6620,
            M.pomodoro,
            [-PI / 2, 0, 0],
            2,
          );
          for (let j = 0; j < 3; j++) {
            const a = (j * TAU) / 3;
            seme(
              g,
              'mandorla',
              [(0.43 + 0.146 * cos(a)) * r, 2.49, sin(a) * r * 0.22],
              [0.73, 0.38, 1.26],
              0xf1c573,
              M.olio,
              [0, a, 0.16],
              4,
            );
          }
        });
      }
    if (g.mid) g.oliva([0, 1.69, 0], [r * 0.28, 1.27, r * 0.22], 0xf4b241, M.pomodoro, 13);
  });
}
function salamoia(g) {
  // Treccia salata a sei punte, rosmarino, sale grosso e cavità piene di olio.
  const rng = alea(9904);
  for (const [x, z, rad, t] of [
    [1, -1, 14, 0.21],
    [35, -37, 10, -0.38],
    [-40, 22, 9, 0.12],
    [23, 43, 9.52, 0.52],
  ])
    pomodorino(g, [x, schiacciata(x, z) + 0.5, z], rad, t);
  for (const [x, z] of [
    [-31, -29],
    [49, 15],
    [-7, 51],
  ]) {
    const y = schiacciata(x, z) + 3.47;
    seme(g, 'oliva', [x, y, z], [6.4, 6.47, 9.36], 0x3a2720, M.frutta, [0.38, x, 0.13], 1, x);
  }
  foglia(g, -14, schiacciata(-14, 0) + 1.49, 0, 0.33, 12, 6.75);
  foglia(g, 28, schiacciata(28, 25) + 1.51, 25, -0.91, 11, 6.18);
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6 - 0.013;
    for (const r of [26, 54, 83]) {
      const x = r * cos(a),
        z = -r * sin(a),
        y = schiacciata(x, z);
      seme(g, 'lardo', [x, y - 0.3, z], [4, 0.83, 2.62], 0xd79919, M.olio, [0, a, 0], 2);
      if (g.mid)
        for (let i = 0; i < 3; i++) {
          const u = x + rng() * 6,
            v = z + (rng() - 0.5) * 8;
          seme(
            g,
            'foglia',
            [u, schiacciata(u, v) + 0.05, v],
            [0.86, 2.69, 4.4 + rng() * 2.76],
            i % 2 ? 0x335022 : 0x49612a,
            M.foglia,
            [0, a + i * 0.81, 0.43],
            3,
          );
        }
    }
  }
  if (!g.mid) return;
  for (let i = 0; i < (g.hi ? 91 : 16); i++) {
    const a = i * 2.4,
      d = 77 * sqrt(rng()) * profilo(a, false),
      x = cos(a) * d,
      z = -sin(a) * d,
      h = schiacciata(x, z);
    seme(
      g,
      i % 3 === 0 ? 'lardo' : 'briciola',
      [x, h - 0.24, z],
      [0.85 + rng() * 0.8, 1.06, 0.78 + rng() * 0.49],
      i % 3 === 0 ? 0xffefd9 : 0xe8ab55,
      i % 3 === 0 ? M.farina : M.crosta,
      [0.3, i, 0.1],
      3,
    );
  }
}
function cartoccio(g, tonda) {
  // Carta antigrasso sotto il prodotto, non sulla guarnizione.
  const r = tonda ? 72 : 63;
  g.cilindro([0, -11.34, 0], r, 1, 0xebc991, M.carta, 'y', 56, 0.18);
  for (const s of [-1, 1])
    adesivo(g, s < 0 ? 'marca' : 'ingredienti', [s * r * 0.429, -11.91, 0], 0.8 * r, 0.8 * r, [
      PI / 2,
      0,
      0,
    ]);
  if (tonda) {
    g.corda(
      [
        [-9, 4, -69,1.52],
        [-13, 52, -69],
      ],
      1.52,
      0xbc813f,
      M.legno,
      9,
    );
    g.locale([-12.5, 40, -69], [0, 0, 0.085], () => {
      g.scatola([16, 0, 0], [33, 15, 0.84], 0xb32b23, M.rosso, 0.33);
      adesivo(g, 'logo', [16, 0, 0.51], 30, 7);
      adesivo(g, 'logo', [16, 0, -0.51], 30, 7, [0, PI, 0]);
    });
  }
}
export function daBanco(g) {
  crosta(g, true);
  condimento(g);
}
function pizzaDaMano(g, tonda) {
  const y = tonda ? -88 : -83,
    z = tonda ? -52 : -51;
  g.end = z - 77;
  g.grip = z;
  g.gruppo(1, () => {
    g.parts[1].fulcro = [0, y, z];
    g.locale([0, y, z], [], () => {
      crosta(g, tonda);
      if (tonda) condimento(g);
      else salamoia(g);
      cartoccio(g, tonda);
    });
  });
}
export const pizza = (g) => pizzaDaMano(g, true),
  schiaccio = (g) => pizzaDaMano(g, false);

// Biscotto di Prato tagliato di sbieco, con sezione a cupola.
// La faccia al taglio è distinta dalla seconda cottura della crosta.
export function bisCotto(g, numero, scala = 1, spessore = 1) {
  const rng = alea(4051 + numero * 1974);
  const w = (41 + 6 * rng()) * scala,
    h = (17.7 + 3.7 * rng()) * scala,
    d = (12.14 + 1.68 * rng()) * scala * spessore;
  const n = g.n(33, 9),
    fase = rng() * PI,
    curvatura = rng() * 0.039 - 0.02;
  const cotto = mescola(0x9e4c1c, 0xd77821, rng());
  let last;
  const coord = (a, k, sp) => {
    const t = cos(a),
      s = sin(a),
      x = w * t * k;
    const bordo = s < 0 ? -h * (1.05 - 0.42 * t ** 6) * min(1, 3.1 * -s) : h * (s ** 0.71 - 0.14);
    const b =
      0.033 * sin(a * 7 + fase + sp * 0.46) + 0.037 * cos(4 * a - fase) + 0.026 * sin(a * 13 - sp * 0.35);
    return [(x + 0.046 * sp * d) * (1 + b * 0.71), bordo * k * (1 + b) + x * curvatura, sp * d + 0.044 * x];
  };
  for (const [k, sp, col] of [
    [0, -1, 0xebbd6f],
    [0.86, -1, 0xe6a959],
    [0.96, -0.968, 0xc88539],
    [1, -0.86, cotto],
    [1, 0.76, cotto],
    [0.96, 0.96, 0xb46328],
    [0.89, 1, 0xe3a24c],
    [0.53, 1, 0xefbd72],
    [0, 1, 0xeebe68],
  ]) {
    const row = [];
    for (let i = 0; i < (k ? n : 1); i++) {
      const a = (TAU * i) / n,
        p = coord(a, k, sp);
      row.push(g.v(...p, mescola(col, 0x924609, 0.077 * (1 + sin(a * 13 + fase))), M.crosta));
    }
    if (last) g.fasce(last, row, n);
    last = row;
  }
  for (const s of [-1, 1]) {
    if (!g.mid && s < 0) continue;
    const count = 3 + (numero % 2);
    for (let i = 0; i < count; i++) {
      const x = w * ((i + 0.5) / count - 0.5) * 1.64,
        y = h * (rng() * 0.48 - 0.31);
      const t = (rng() - 0.5) * 2.48;
      g.locale([x, y, d * s + 0.044 * x], [0, -0.044, t], () => {
        seme(
          g,
          'mandorla',
          [0, 0, 0],
          [5.66 * scala, 8.36 * scala, 1.75 * scala],
          0x8a3917,
          M.crosta,
          [0.044, 0, 0.105],
          2,
          numero + i,
        );
        seme(
          g,
          'mandorla',
          [0, 0, s * scala],
          [4.76 * scala, 7.13 * scala, 1.66 * scala],
          0xf6d592,
          M.mollica,
          [0.023, 0, 0.086],
          2,
          numero + i,
        );
      });
    }
    if (g.hi)
      for (let i = 0; i < 13; i++) {
        const a = rng() * TAU,
          t = rng() * 0.79;
        const [x, y, z] = coord(a, t, s);
        seme(
          g,
          'briciola',
          [x, y, z],
          [rng() * 1.4 + 0.84, rng() * 0.92 + 1.12, 0.62],
          i % 4 ? 0xe6ac59 : 0xa35b24,
          M.mollica,
          [0, 0, a],
          4,
        );
      }
  }
}
function contornoBusta(a) {
  const u = cos(a),
    v = sin(a);
  const t = 1 / (abs(u) ** 11 + abs(v) ** 11) ** (1 / 11);
  return [t * u, -t * v];
}
function sacchetto(g) {
  const n = 4 * g.n(22, 5);
  let last;
  // Sacchetto aperto termosaldato. Fasce concentriche collegate anche al risvolto.
  for (const [k, y] of [
    [0, -31],
    [0.93, -31],
    [1, -29],
    [1, -19],
    [1.015, -7],
    [1, 1],
    [1.047, 6],
    [1.041, 8],
    [1.017, 7],
    [0.989, 1],
    [0.978, -8],
    [0.978, -18],
    [0.99, -28],
    [0, -28],
  ]) {
    const row = [];
    for (let i = 0; i < (k ? n : 1); i++) {
      const a = (i * TAU) / n,
        q = (y + 31) / 39;
      const piega =
        0.86 * sin(a * 11 + q * 0.73) + 0.75 * sin(a * 7 + q * 0.36) + 0.5 * sin(19 * a + q * 0.43);
      const r = k * (1 + q * 0.0091 * piega);
      const [u, v] = contornoBusta(a);
      const x = 56.6 * u * r,
        z = 141 * v * r;
      row.push(
        g.v(
          x,
          y + q * (piega * 2.57 - 12.36),
          -165 + z,
          mescola(0xbd8855, 0xefcca3, 0.57 + 0.19 * sin(13 * a)),
          M.carta,
        ),
      );
    }
    if (last) g.fasce(last, row, n);
    last = row;
  }
  // Labbro piegato e cuciture applicate alla schiena della carta.
  if (g.mid)
    for (const z of [-24, -306]) {
      g.corda(
        [
          [-42, -11, z],
          [-28, -10, z],
          [-4, -8, z],
          [21, -9, z],
          [45, -9, z],
        ],
        1.65,
        0xf1ce96,
        M.carta,
        7,
      );
    }
}
export function cantucci(g) {
  g.end = -373;
  g.grip = -197;
  const legno = 0x824521,
    ferro = 0x4e514d,
    grano = 0xad773b;
  g.scatola([0, -55, -165], [134, 47, 339], legno, M.legno, 8);
  g.scatola([0, -77, -150], [115, 17, 332], ferro, M.inox, 4);
  g.scatola([0, -74, 11], [74, 37, 38], legno, M.legno, 8);
  manico(g, [0, -150, 15], 125, 21, legno, M.legno, -0.14);
  for (const s of [-1, 1]) {
    g.scatola([s * 63.5, -31, -165], [9, 45, 325], grano, M.legno, 3);
    g.cilindro([s * 64, -14, -165], 5.24, 332, ACCIAIO, M.inox, 'z', 20, 1.55);
    for (const z of [-302, -240, -99, -28]) {
      g.scatola([s * 64, -41, z], [11, 63, 15], ferro, M.inox, 3.12);
      for (const y of [-23, -56]) bullone(g, [s * 69.6, y, z], 4.06, [0, (s * PI) / 2, 0], ORO);
    }
    g.locale([s * 68, -40, -164], [0, (s * PI) / 2, 0], () => {
      g.scatola([0, 0, 0], [104, 40, 1.46], 0xecc893, M.carta, 0.56);
      adesivo(g, 'logo', [25, 0, 0.91], 49, 10);
      adesivo(g, s < 0 ? 'marca' : 'ingredienti', [-24, 0, 0.93], 39, 39);
    });
  }
  g.gruppo(1, () => {
    sacchetto(g);
    const rng = alea(4176);
    for (let i = 0; i < 8; i++) {
      const z = -282 + 33.5 * i;
      const y = -4.77 + 1.12 * rng(),
        rot = [-0.491 - 0.061 * rng(), (rng() - 0.5) * 0.018, (rng() - 0.5) * 0.039];
      const p = [(rng() - 0.5) * 5, y, z];
      const crea = () => g.locale(p, rot, () => bisCotto(g, i));
      if (i === 4)
        g.gruppo(4, () => {
          g.parts[4].fulcro = p;
          crea();
        });
      else crea();
    }
    if (g.mid)
      for (let j = 0; j < (g.hi ? 50 : 14); j++) {
        const x = (j % 2 ? 1 : -1) * (46 + 8 * rng()),
          z = -285 + 231 * rng();
        seme(
          g,
          'briciola',
          [x, -27.05, z],
          [1.23 + rng() * 2, 1.46, 2.11],
          0xd38935,
          M.crosta,
          [j, 0.39, j * 0.28],
          3,
        );
      }
  });
  g.gruppo(2, () => {
    g.scatola([0, -91, -197], [117, 21, 123], legno, M.legno, 8.64);
    for (const s of [-1, 1]) {
      g.cilindro([s * 43, -101, -197], 5.7, 117, ACCIAIO, M.inox, 'z', 17, 2);
      g.scatola([s * 59, -89, -197], [8, 27, 103], grano, M.legno, 2.43);
    }
    presa(g, -197, -137, 111, 17.89);
  });
  g.tubo([0, -47, -348], 39, 25, 50, ACCIAIO, M.inox, 'z', 46);
  g.cilindro([0, -47, -338], 27, 5, 0x3b2721, M.gomma, 'z', 29);
  g.anello([0, -47, -367], 38.9, 2.93, ORO, M.ottone, 'z', 38, 6);
  // Il marchio del biscottificio e il selettore di biscottatura.
  placca(g, [0, -46, 5], [], 65);
  sigillo(g, [-49, -44, 4], [0, 0, 0], 13.2);
  strumento(g, [49, -44, 11], [], 13.45, 0.78);
}

// FILO-38. La stessa funzione continua descrive la crosta, le incisioni,
// la reggia di tela e il cartiglio. La suola rimane larga e piatta.
const tagli = [-439, -366, -293, -76, -5];
function leva(a, z) {
  let t = 0;
  const sinA = sin(a);
  if (sinA > 0.12)
    for (const q of tagli) {
      const k = (z - q - 32 * cos(a) + 3 * sin(a * 6 + z * 0.074)) / 13.77;
      if (abs(k) < 3.8) t += exp(-k * k) * min(1, (sinA - 0.12) * 1.73);
    }
  return t;
}
export function formaFilone(a, z, dr = 0) {
  const lungo = (z + 232) / 315;
  const t = leva(a, z),
    punta = max(0, 1 - abs(lungo) ** 5.1) ** 0.496;
  const sop = sin(a);
  const gonfio =
    0.027 * sin(3 * a + 0.034 * z) +
    0.018 * cos(6 * a - 0.018 * z) +
    0.011 * sin(16 * a + 0.22 * z) +
    0.052 * cos(0.021 * z);
  const w = punta * (1 + gonfio - 0.117 * t);
  const r = max(0.001, w);
  const ry = sop < 0 ? 51.3 * (1.411 - 0.398 * sop * sop) : 56.65;
  const x = (63.2 * r + dr) * cos(a) + 2 * sin(z * 0.023);
  const y = -41 + (ry * r + dr) * sop + 1.84 * sin(0.027 * z + a * 0.0);
  return [x, y, z];
}
function pagnottaLunga(g) {
  const n = g.n(65, 10),
    m = g.n(131, 24);
  let last;
  for (let j = 0; j <= m; j++) {
    const row = [],
      z = -232 - 315 * cos((PI * j) / m);
    const pole = j === 0 || j === m;
    for (let i = 0; i < (pole ? 1 : n); i++) {
      const a = (TAU * i) / n;
      const t = leva(a, z);
      const chiazze = 0.5 + 0.23 * sin(6 * a + z * 0.037) + 0.19 * cos(5 * a - 0.026 * z);
      const c = mescola(0x9e4610, 0xefab4a, chiazze);
      const base = sin(a) > 0.22 ? mescola(c, 0xffde99, t) : mescola(c, 0x7a340f, 0.15);
      row.push(g.v(...formaFilone(a, z), base, M.crosta));
    }
    if (last) g.fasce(last, row, n);
    last = row;
  }
  if (!g.mid) return;
  const rng = alea(2236);
  // Labbro rialzato di ciascuna incisione, con fiocchi di mollica.
  for (const z of tagli) {
    for (const s of [-1, 1]) {
      g.arco(
        (t) => {
          const a = 0.37 + 2.39 * t;
          const q = z + 32 * cos(a) + s * 9.26 - 2.31 * sin(a * 6 + z * 0.074);
          return [...formaFilone(a, q, 0.21), 0.61 + 1.81 * sin(t * PI)];
        },
        1.4,
        s === -1 ? 0xb55b1e : 0xeaae61,
        M.crosta,
        32,
        6,
      );
    }
    if (g.hi)
      for (let i = 0; i < 9; i++) {
        const a = 0.64 + rng() * 1.85;
        const q = z + 32 * cos(a) + rng() * 9.6 - 5;
        seme(
          g,
          'briciola',
          formaFilone(a, q, -0.16),
          [2.72 + rng() * 3, 1.72, 2.28],
          i % 4 ? 0xe1a24e : 0xffedba,
          M.mollica,
          [0.14, 0.11, a - PI / 2],
          3,
        );
      }
  }
  if (g.hi)
    for (let i = 0; i < (g.hero ? 156 : 84); i++) {
      const a = 0.17 + rng() * 2.76,
        z = -477 + rng() * 509;
      if ((z < -135 && z > -241) || tagli.some((q) => abs(q + 32 * cos(a) - z) < 14)) continue;
      const r = rng() ** 2 * 3.1 + 0.76;
      seme(
        g,
        'lardo',
        formaFilone(a, z, -0.38),
        [r * 1.31, r * 0.41 + 0.63, r],
        i % 5 === 0 ? 0x7c350e : 0xefba77,
        i % 5 === 0 ? M.crosta : M.farina,
        [0, 0, a - PI * 0.5],
        3,
      );
    }
}
function cintaPane(g, z, larga) {
  const n = g.n(76, 12),
    m = larga > 28 ? g.n(21, 3) : g.n(6, 2);
  let last;
  for (let j = 0; j <= m; j++) {
    const row = [];
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n;
      row.push(
        g.v(
          ...formaFilone(a, z + (j / m - 0.5) * larga, 1.61),
          larga > 28 ? 0xf4dab1 : 0xa8794b,
          larga > 28 ? M.carta : M.tessuto,
        ),
      );
    }
    if (last) g.fasce(last, row, n);
    last = row;
  }
  for (const s of [-1, 1]) {
    g.arco(
      (t) => formaFilone(TAU * t, z + (s * larga) / 2, 1.39),
      1.85,
      larga > 28 ? 0x8d3326 : 0xeacba3,
      M.tessuto,
      75,
      6,
    );
    if (larga > 28)
      tessera(
        g,
        s < 0 ? 'marca' : 'ingredienti',
        (u, v) => formaFilone((s < 0 ? PI : 0) + 1.52 * s * v, z - s * 92 * u, 2.21),
        g.n(20, 4),
        g.n(27, 6),
      );
  }
  if (larga > 28)
    tessera(g, 'logo', (u, v) => formaFilone(PI / 2 - 0.31 * v, z + 89 * u, 2.23), g.n(20, 4), g.n(6, 2));
}
export function filone(g) {
  g.end = -542;
  g.grip = -266;
  const ox = 0x474948,
    legno = 0x834417;
  g.gruppo(1, () => {
    g.parts[1].fulcro = [0, -41, -232];
    pagnottaLunga(g);
    cintaPane(g, -186, 101);
    cintaPane(g, -398, 14);
    cintaPane(g, -38, 14);
  });
  // Nastri di crivellatura dell'impastatrice. I rulli sostengono il pane.
  g.scatola([0, -116, -185], [129, 22, 469], ox, M.inox, 9);
  for (const s of [-1, 1]) {
    g.scatola([s * 66, -97, -179], [17, 45, 458], legno, M.legno, 8);
    g.cilindro([s * 66, -77, -179], 5.24, 461, ACCIAIO, M.inox, 'z', 29, 1.22);
    for (const z of [-374, -263, -132, -42, 23]) {
      g.scatola([s * 69, -101, z], [17, 52, 19], 0x803126, M.rosso, 4.27);
      bullone(g, [s * 77.5, -101, z], 5.81, [0, (s * PI) / 2, 0]);
    }
    if (s < 0) placca(g, [-74, -97, -195], [0, -PI / 2, 0], 77);
    else placca(g, [74, -97, -195], [0, PI / 2, 0], 72, ox, 'attenzione', 32);
  }
  for (const z of [-374, -263, -132, -42, 23]) {
    const y = formaFilone(-PI / 2, z)[1] - 10.1;
    g.cilindro([0, y, z], 11.62, 118, ACCIAIO, M.inox, 'x', 23, 1.54);
    if (g.hi) for (let j = -2; j <= 2; j++) g.anello([j * 20, y, z], 11.46, 1.02, ox, M.gomma, 'x', 22, 5);
  }
  g.scatola([0, -119, 11], [47, 34, 64], legno, M.legno, 7);
  manico(g, [0, -165, 17], 111, 20.45, legno, M.legno, -0.123);
  presa(g, -266, -168, 145, 21);
  // Carrello di spinta su guide laterali e ruota di riscontro.
  g.gruppo(2, () => {
    g.parts[2].fulcro = [0, -107, -344];
    for (const s of [-1, 1]) {
      g.scatola([s * 81.1, -105, -344], [13.72, 32, 66], ox, M.inox, 5);
      g.cilindro([s * 91.3, -105, -344], 16.3, 9.1, ORO, M.ottone, 'x', 24, 1.94);
      bullone(g, [s * 96, -105, -344], 7.13, [0, (s * PI) / 2, 0]);
    }
  });
  g.cilindro([-72, -98, 26], 22, 35, ox, M.inox, 'z', 28, 1.76);
  strumento(g, [-72, -98, 54], [0, 0, 0], 21.2, 0.57);
  if (g.mid) {
    const rng = alea(70194);
    for (let i = 0; i < (g.hi ? 30 : 8); i++) {
      const sign = i % 2 ? 1 : -1,
        z = -372 + rng() * 386;
      seme(
        g,
        'briciola',
        [sign * 65, -72.72, z],
        [1.23 + rng() * 1.4, 1.28, 1.54],
        0xd58939,
        M.crosta,
        [1.3, i, 0.24],
        3,
      );
    }
  }
}
