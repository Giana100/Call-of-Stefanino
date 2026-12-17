import { M, ORO, CREMA, ROSSO, ACCIAIO, SCURO, TAU } from './Impasto.js';
import { manico, spago, fascia, bollo, marchio } from './Cucina.js';
import { pezzo, collare, appoggio, tuboRame } from './Cesello.js';
const { PI, cos, sin, sqrt } = Math,
  su = [-PI / 2, 0, 0],
  sx = [0, -PI / 2, 0];
const paglia = 0xdeaf62;
// Spruzzatore da pasticceria azionato con il pollice. Smalto viola,
// tracce di mosto e fascetta con more ancora attaccate al ramo.
function viola(g) {
  g.end = -108;
  g.grip = -46;
  const z = -18;
  g.gruppo(1, () => {
    g.giro(
      [0, 0, z],
      [
        [-211, 0],
        [-211, 33],
        [-209, 38],
        [-204, 43],
        [-192, 44],
        [-51, 44],
        [-35, 41],
        [-28, 34],
        [-21, 20],
        [-18, 14],
        [-18, 0],
      ],
      0x572658,
      M.smalto,
      'y',
      48,
    );
    g.cilindro([0, -115, z], 45, 87, 0xdebd88, M.avorio, 'y', 48);
    g.stampa([0, -115, z + 46], 111, 83, [], false, 46);
    if (g.mid) g.stampa([0, -115, z - 46], 111, 83, [0, PI, 0], true, 46);
    for (const y of [-198, -158, -72, -44])
      g.anello([0, y, z], y === -44 ? 42 : 44, 2.74, y === -198 ? ACCIAIO : ORO, M.ottone, 'y', 46, 7);
    if (g.hi)
      for (let i = 0; i < 24; i++) {
        const angle = (i * TAU) / 24,
          x = 44 * cos(angle),
          zz = z + 44 * sin(angle);
        g.oliva([x, -176, zz], [2.25, 11, 2.25], i % 2 ? 0x904370 : 0x753858, M.smalto, 9);
        if (i % 3 !== 0) continue;
        const h = 7 + g.rnd() * 20;
        g.oliva([x, -42 - h * 0.452, zz], [3.38, h * 0.5, 3.53], 0xa64188, M.liquido, 11);
      }
    pezzo(g, 'nodo', [-40, -45, -2], [0.1, -1.1, -0.25], 0.72);
    pezzo(g, 'ulivo', [-38, -46, -4], [-0.23, -1.04, 0.48], 0.98);
    if (g.mid)
      for (let i = 0; i < 18; i++) {
        const phi = i * 2.4,
          r = 3.6 + 4 * sin((i * PI) / 18);
        g.oliva(
          [-46 + r * cos(phi), -42 - i * 1.34, r * sin(phi)],
          [5, 4.7, 5],
          i % 3 ? 0x452041 : 0x792f59,
          M.frutta,
          8,
        );
      }
  });
  g.cilindro([0, -19, z], 21, 12, ORO, M.ottone, 'y', 36, 2);
  g.cilindro([0, -14, z], 12, 18, ACCIAIO, M.inox, 'y', 36, 2);
  g.gruppo(2, () => {
    g.scatola([0, -4, z + 7], [32, 23, 57], 0x5c3a27, M.legno, 5);
    g.giro(
      [0, -4, z],
      [
        [-91, 0],
        [-91, 5],
        [-89, 9],
        [-81, 10],
        [-78, 7],
        [-32, 8],
        [-20, 13],
        [-7, 13],
        [-7, 0],
      ],
      0xc88038,
      M.ottone,
      'z',
      26,
    );
    g.cilindro([0, -4, z - 91], 3, 2, 0x341b26, M.gomma);
    if (g.mid)
      for (let i = 0; i < 4; i++) g.anello([0, -4, z - 84 + i * 9], i ? 8 : 10, 1.5, ORO, M.ottone);
    g.oliva([0, 8, z + 14], [14, 7, 22], 0x783276, M.rosso);
    pezzo(g, 'fiore', [0, 13, z + 14], su, 0.67);
  });
  g.arco((t) => [0, -19 - 53 * t, z + 15 + sin(PI * t) * 23 + 23 * t], 4.5, 0xa6753d, M.ottone, 12);
  pezzo(g, 'vite', [0, -18, z + 19], [], 0.7);
}
// Noce sul ramo, finiture a corteccia, tacca a V e correggia avvolta.
function fionda(g) {
  g.end = -87;
  g.grip = -10;
  const legno = 0x9d5b28;
  g.corda(
    [
      [3, -227, -2, 18],
      [-1, -218, -1, 21],
      [0, -126, -12, 20],
      [-6, -97, -24, 24],
      [0, -66, -36, 18],
    ],
    17,
    legno,
    M.legno,
    28,
  );
  g.locale([0, -161, -8], [0.12, 0, 0], () => {
    g.cilindro([0, 0, 0], 22, 85, 0x643821, M.pelle, 'y', 24, 4);
    if (g.mid)
      g.arco(
        (t) => [22.44 * cos(8 * TAU * t), -39 + 78 * t, 22.44 * sin(8 * TAU * t)],
        2.1,
        paglia,
        M.tessuto,
        120,
        6,
      );
    for (let h of [-45, 46]) g.anello([0, h, 0], 21, 2.5, ORO, M.ottone, 'y');
  });
  for (const s of [-1, 1]) {
    g.corda(
      [
        [0, -90, -28, 22],
        [s * 22, -58, -35, 18],
        [s * 51, -45, -52, 14],
        [s * 73, -16, -67, 14],
        [s * 78, 13, -77, 13],
        [s * 77, 39, -78, 12],
      ],
      14,
      legno,
      M.legno,
      20,
    );
    g.cilindro([s * 77, 39, -78], 11, 2, 0xe4b472, M.legno, 'y');
    g.cilindro([s * 78, 14, -76], 15, 24, 0x91452e, M.pelle, 'y', 20, 2);
    for (let h of [2, 25]) g.anello([s * 78, h, -76], 14, 2.4, paglia, M.tessuto, 'y', 23);
    g.gruppo(2, () => {
      for (let j of [-1, 1])
        g.corda(
          [
            [s * 77, 14 + j * 5, -75],
            [s * 64, 11 + j * 6, -53],
            [s * 24, -8 + j * 7, 70],
            [s * 16, -9 + j * 8, 80],
          ],
          3.33,
          j === 1 ? 0xc44b30 : 0x88361f,
          M.gomma,
          12,
        );
    });
    if (g.hi) g.arco((t) => [s * (19 + 54 * t), -63 + 50 * t, -19 - t * 37], 2.04, 0x62321c, M.legno, 18);
  }
  pezzo(g, 'nodo', [-77, 14, -62], [], 0.71);
  pezzo(g, 'ulivo', [-77, 14, -70], [-0.25, 0, 0.89], 1.29);
  pezzo(g, 'rametto', [76, 10, -74], [0, 0, -0.87], 0.63);
  g.gruppo(1, () => {
    g.oliva([0, -8, 70], [17, 21, 18], 0xb8682e, M.frutta, 21);
    g.oliva([0, -21, 72], [15, 10, 15], 0xe1b473, M.legno, 18);
    g.corda(
      [
        [-25, -9, 68],
        [-18, -10, 82],
        [0, -12, 91],
        [18, -10, 82],
        [25, -9, 68],
      ],
      9,
      0x5e281c,
      M.pelle,
      11,
    );
    pezzo(g, 'rivetto', [0, -11, 99], [], 1.3);
  });
  g.corda(
    [
      [-22, -64, -27],
      [-53, -75, -14],
      [-62, -93, 1],
    ],
    1.75,
    0xdab16b,
    M.tessuto,
  );
  g.cartellino([-66, -118, 4], [0.05, -0.29, -0.15], 75);
  pezzo(g, 'medaglia', [-4, -81, -9], [], 0.68);
}

// Impagliatura a coste alterne, cuciture, cappio di trasporto e tappo di sughero.
function chianti(g) {
  g.end = -195;
  g.grip = -88;
  g.locale([0, -99, -84], [-0.38, 0, 0], () => {
    const p = [0, 0, 0];
    g.giro(
      p,
      [
        [-90, 0],
        [-89, 49],
        [-84, 64],
        [-65, 77],
        [-36, 87],
        [-6, 88],
        [21, 84],
        [46, 74],
        [65, 60],
        [81, 36],
        [94, 23],
        [104, 21],
        [203, 19],
        [213, 23],
        [224, 22],
        [225, 15],
        [205, 13],
        [103, 16],
        [97, 0],
      ],
      0x254534,
      M.vetro,
      'y',
      58,
    );
    g.cilindro([0, 210, 0], 15, 13, 0x842641, M.liquido, 'y', 25);
    g.gruppo(2, () => {
      g.cilindro([0, 228, 0], 15.6, 43, 0xba8a56, M.pelle, 'y', 28, 2);
      g.cilindro([0, 244, 0], 18, 12, 0xaa2529, M.rosso, 'y', 32, 1.6);
      pezzo(g, 'sigillo', [0, 249, 0], su, 0.84);
    });
    const bordo = [
      [-106, 0],
      [-106, 63],
      [-100, 69],
      [-93, 71],
      [-81, 71],
      [-67, 80],
      [-37, 91],
      [-15, 92],
      [13, 91],
      [37, 82],
      [41, 77],
      [39, 72],
    ];
    g.giro(p, bordo, 0xb98136, M.tessuto, 'y', 64, (a, y) => 1 + 0.019 * cos(30 * a));
    if (g.mid) {
      const n = g.hi ? 66 : 26;
      for (let i = 0; i < n; i++) {
        const t = (i * TAU) / n;
        const path = bordo.slice(1, -1).map(([y, r], j) => {
          const a = t + (0.082 * (y + 68)) / 106;
          const rho = r - 1 + 0.83 * cos(PI * (j + i));
          return [rho * cos(a), y, rho * sin(a), g.hi ? (j < 4 ? 3.29 : 4.29) : 5.1];
        });
        g.corda(path, 4.1, [0xd9ac5d, 0xebc886, 0xc58c3e, 0xe2b65c, 0xcca359][i % 5], M.tessuto, 7);
      }
      for (const [h, r, t] of [
        [-103, 67, 5],
        [-94, 73, 4],
        [-86, 73, 4],
        [-78, 77, 4],
        [32, 87, 4],
        [39, 82, 5],
        [44, 78, 3],
      ]) {
        g.anello([0, h, 0], r, t, paglia, M.tessuto, 'y', 56, 8);
        if (g.hi) g.anello([0, h + 1.7, 0], r + t - 1, 1.62, 0xa37335, M.tessuto, 'y', 56, 6);
      }
    }
    g.stampa([0, -18, 98], 124, 88, [], false, 98);
    if (g.mid) g.stampa([0, -18, -98], 124, 88, [0, PI, 0], true, 98);
    g.cilindro([0, 155, 0], 22, 68, 0x8e1932, M.rosso, 'y', 32, 1);
    for (let h of [115, 126, 183, 196])
      g.anello([0, h, 0], 22.1, 2.1, h === 115 ? paglia : ORO, M.ottone, 'y', 32, 6);
    g.stampa([0, 155, 23], 59, 37, [], false, 23);
    g.arco(
      (t) => [-16 - 82 * t - 33 * sin(PI * t), 116 - 112 * t + 35 * sin(PI * t), -4 + 6 * sin(PI * t)],
      6.3,
      paglia,
      M.tessuto,
      29,
    );
    if (g.hi)
      for (let i = 0; i < 3; i++)
        g.arco(
          (t) => [
            -16 - 82 * t - 33 * sin(PI * t) + 5 * cos(t * TAU * 7 + i * 2),
            116 - 112 * t + 35 * sin(PI * t) - 3 * cos(t * TAU * 7 + i * 2),
            -4 + 6 * sin(PI * t) + 5 * sin(t * TAU * 7 + i * 2),
          ],
          2.13,
          i ? 0xefca81 : 0xb57b34,
          M.tessuto,
          90,
          6,
        );
    g.gruppo(1, () => {
      g.anello([0, 103, 0], 23, 3.43, 0xa02827, M.rosso, 'y', 32);
      pezzo(g, 'fiocco', [-7, 105, 23], [-0.04, -0.25, 0.05], 1.16);
      pezzo(g, 'ulivo', [-14, 110, 22], [-0.34, -0.25, 0.89], 1.13);
      g.corda(
        [
          [-6, 106, 24],
          [22, 104, 26],
          [43, 73, 38],
        ],
        1.66,
        paglia,
        M.tessuto,
      );
      pezzo(g, 'sigillo', [43, 66, 43], [-0.52, 0.5, 0.31], 0.87);
    });
  });
}
function balestra(g) {
  g.end = -461;
  g.grip = -181;
  manico(g, [0, -144, 27], 144, 23, 0x654027, M.legno, -0.27);
  manico(g, [0, -121, -190], 111, 21, 0x94532b, M.legno, 0.12);
  g.scatola([0, -61, -159], [63, 52, 447], 0x985229, M.legno, 11);
  appoggio(g, [0, -75, -136], 71, 22, 297);
  for (const s of [-1, 1]) {
    g.scatola([s * 20, -30, -159], [19, 14, 437], 0xc78444, M.legno, 3);
    if (g.mid) {
      g.cilindro([s * 16, -25, -151], 2.8, 420, ORO, M.ottone, 'z', 10);
      g.scatola([s * 31, -58, -208], [3.8, 12, 296], 0xe1b769, M.ottone);
    }
    const ramo = (u, d = 0) => [
      s * (19 + 254 * u),
      -39 + 10 * sin(u * PI) + d,
      -356 + 142 * u * u - 51 * sin(PI * u),
      17 - 9 * u,
    ];
    g.arco((t) => ramo(t), 14, 0x81512b, M.legno, 26, 14);
    g.arco((t) => ramo(t, 10).map((x, j) => (j === 3 ? x * 0.61 : x)), 7, 0xdeac5a, M.legno, 23, 10);
    for (const i of [0.17, 0.85, 1]) {
      const p = ramo(i);
      g.oliva(p, [20 - i * 8, 22 - i * 9, 21 - i * 8], i === 1 ? 0x914024 : 0x54351b, M.pelle, 16);
      pezzo(g, 'vite', [p[0], p[1] + 21 - i * 9, p[2]], su, 1.37);
    }
    g.gruppo(2, () => {
      for (let y of [-22, -16])
        g.corda(
          [
            [s * 273, -36, -213],
            [s * 267, -24, -207],
            [s * 12, y, 12],
            [0, y, 14],
          ],
          2.35,
          paglia,
          M.tessuto,
          8,
        );
      g.cilindro([0, -34, 13], 11, 47, SCURO, M.inox, 'y', 16, 1.6);
    });
  }
  g.scatola([0, -42, -355], [92, 35, 56], 0x67361d, M.legno, 8);
  pezzo(g, 'mirino', [0, -16, -354], [], 1.44);
  pezzo(g, 'leva', [-30, -78, -30], [0.17, -1.54, -0.29], 1.32);
  pezzo(g, 'manovella', [-33, -55, 4], [0.27, -1.5, 0.02], 0.84);
  pezzo(g, 'spiga', [-39, -56, -52], [0.04, -1.57, 1.57], 1.35);
  g.gruppo(1, () => {
    g.giro(
      [0, -12, -213],
      [
        [-252, 0],
        [-248, 7],
        [-230, 12],
        [-165, 12.5],
        [145, 11.75],
        [209, 12],
        [216, 10],
        [220, 0],
      ],
      0xcf812f,
      M.crosta,
      'z',
      24,
      (a, z) => 1 + 0.056 * sin(5 * a + z * 0.06),
    );
    if (g.mid)
      for (let j = 0; j < 52; j++) {
        const a = j * 2.4;
        g.oliva(
          [12 * cos(a), -12 + 12 * sin(a), -439 + 8.14 * j],
          [1.72, 1.48, 3.78],
          j % 3 ? 0xffdfa7 : 0x9a541e,
          M.crosta,
          8,
        );
      }
    for (let s of [-1, 1])
      g.locale([s * 14, -11, -40], [0, 0, s * 0.53], () =>
        g.scatola([0, 0, 0], [20, 3.2, 67], 0xa13430, M.rosso, 1),
      );
  });
  g.locale([-32, -56, -226], [0, -PI / 2, 0], () => {
    g.scatola([0, 0, 0], [122, 39, 4], CREMA, M.carta, 1);
    g.stampa([0, 0, 2.3], 118, 37);
  });
  g.stampa([32.2, -56, -226], 104, 32, [0, PI / 2, 0], true);
}

// Ciotola smaltata con bordo ripreso e tre tacche, una per porzione.
function brodo(g) {
  g.end = -183;
  g.grip = -88;
  const p = [0, -75, -79];
  g.locale(p, [], () => {
    g.giro(
      [0, 0, 0],
      [
        [-73, 0],
        [-73, 55],
        [-68, 65],
        [-61, 67],
        [-51, 85],
        [-32, 102],
        [-2, 112],
        [6, 112],
        [9, 110],
        [8, 105],
        [-2, 105],
        [-23, 91],
        [-55, 62],
        [-59, 0],
      ],
      0xf6e4bb,
      M.ceramica,
      'y',
      54,
    );
    for (let [y, r] of [
      [7, 112],
      [-6, 111],
      [-64, 67],
    ])
      g.anello([0, y, 0], r, y === 7 ? 4 : 2.4, 0x1f535a, M.smalto, 'y', 51);
    for (const s of [-1, 1])
      g.arco(
        (t) => [s * (99 + 45 * sin(PI * t)), -15 - 10 * sin(t * PI), 44 * cos(PI * t)],
        7.16,
        0x2a5154,
        M.smalto,
        24,
        11,
      );
    g.stampa([0, -31, 104], 103, 36, [0.55, 0, 0], false, 104);
    if (g.mid) g.stampa([0, -31, -104], 103, 36, [-0.55, PI, 0], true, 104);
    for (let i = 0; i < 3; i++)
      pezzo(g, 'fiore', [-76 + i * 10, -27 - 11 * i, 65 - i * 3], [-0.44, -0.76, 0.36 + i], 0.43);
    g.gruppo(1, () => {
      g.cilindro([0, -13, 0], 105, 17, 0xc4651b, M.liquido, 'y', 48, 3);
      g.oliva([0, 8, 0], [89, 27, 88], 0xc47129, M.crosta, 32);
      const n = g.hi ? 26 : g.mid ? 15 : 7;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          r = 70 + 13 * cos(i * 1.77);
        g.locale([r * cos(a), 31 + 6 * cos(i * 2), r * sin(a)], [0.3, -a, 0.37], () => {
          g.oliva([0, 0, 0], [18, 17, 18], i % 2 ? 0x9a492a : 0x722e18, M.carne, 14);
          g.oliva(
            [4, 9, 3],
            [16, 9, 11],
            i % 3 === 1 ? 0xcb8853 : 0x596221,
            i % 3 === 1 ? M.formaggio : M.foglia,
            11,
          );
        });
      }
      for (let i = 0; i < 7; i++) {
        const a = (i * TAU) / 7;
        g.locale([51 * cos(a), 65 + 3 * cos(i * 2), 51 * sin(a)], [0, -a, -0.245], () => {
          g.oliva([0, 0, 0], [43, 30, 26], i % 2 ? 0xcf792d : 0xda923a, M.crosta, 23);
          if (g.hi) g.oliva([-3, 26, 0], [26, 5, 19], 0xe6b663, M.mollica, 14);
        });
      }
      g.oliva([0, 79, 0], [38, 28, 35], 0xf1cb80, M.crosta, 24);
      pezzo(g, 'peperone', [-39, 42, 79], [-0.56, -0.5, -0.7], 1.1);
      pezzo(g, 'basilico', [6, 43, 83], [-0.33, 0.17, -1.09], 1.27);
      pezzo(g, 'basilico', [-26, 90, 2], [-1.34, -0.54, 1], 1.38);
      if (g.mid)
        for (let j = 0; j < (g.hi ? 48 : 19); j++) {
          const a = j * 2.4;
          g.oliva(
            [99 * cos(a), -5, 99 * sin(a)],
            [3.3, 2.49, 4],
            j % 3 ? 0xfdd16e : 0x498740,
            j % 3 ? M.liquido : M.foglia,
            8,
          );
        }
    });
    g.gruppo(2, () => {
      g.anello([0, 132, 0], 78, 3.86, 0xf3b62e, M.ottone, 'y', 54);
      if (g.mid) g.anello([0, 134, 0], 70, 1.46, 0xffc92d, M.luce, 'y', 51);
      for (let j = 0; j < 9; j++) {
        const a = (TAU * j) / 9;
        g.locale([78 * cos(a), 132, 78 * sin(a)], [0.2, -a, 0.68], () =>
          g.scatola([0, 0, 0], [11, 11, 11], 0xfbc840, M.luce, 2),
        );
      }
    });
  });
}
export const storiche = { viola, fionda, chianti, balestra, brodo };
