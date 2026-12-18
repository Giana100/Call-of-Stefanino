import {
  M,
  ROSSO,
  ACCIAIO,
  ORO,
  LEGNO,
  pezzo,
  presa,
  collare,
  su,
  sx,
  dx,
  ferro,
  nero,
  rame,
  noce,
  canapa,
  osso,
  targhetta,
  bollino,
  leva,
  corona,
  fune,
} from './Bottega.js';
const { PI, cos, sin, sqrt } = Math;
// Mandrino autocentrante con tre griffe scalettate e fori per chiave.
// Il volantino sul fianco sinistro è solidale alla slitta portautensili.
function tornio(g) {
  g.end = -369;
  g.grip = -156;
  const giada = 0x357069;
  g.scatola([0, -56, -59], [134, 121, 178], giada, M.smalto, 15);
  g.scatola([0, -101, -127], [143, 27, 342], 0x374140, M.inox, 6);
  leva(g, -164, 18, nero, M.gomma);
  g.cilindro([0, -147, -156], 22, 145, LEGNO, M.legno, 'x', 21, 4);
  for (let s of [-1, 1]) {
    g.scatola([s * 58, -126, -156], [14, 62, 21], ferro, M.inox, 4);
    g.cilindro([s * 51, -62, -220], 12, 159, ACCIAIO, M.inox, 'z', 20, 2);
  }
  g.gruppo(1, () => {
    g.scatola([0, -78, -175], [157, 38, 61], giada, M.smalto, 6);
    g.cilindro([-87, -76, -176], 18, 34, ACCIAIO, M.inox, 'x', 19, 3);
    g.anello([-102, -76, -176], 30, 5, nero, M.gomma, 'x', 27);
    corona(g, [-103, -76, -176], 3, 17, () => g.cilindro([0, 0, 0], 4.1, 24, ACCIAIO, M.inox, 'y', 10), sx);
    pezzo(g, 'manovella', [-108, -76, -176], sx, 0.8);
    pezzo(g, 'vite', [80, -76, -167], dx, 1.7);
  });
  g.cilindro([0, -40, -186], 41, 134, ferro, M.inox, 'z', 34, 4);
  g.gruppo(2, () => {
    g.giro(
      [0, -40, -266],
      [
        [-57, 18],
        [-57, 66],
        [-51, 72],
        [-33, 72],
        [-27, 67],
        [-24, 72],
        [19, 72],
        [25, 68],
        [25, 57],
        [32, 57],
        [37, 43],
        [37, 18],
        [-57, 18],
      ],
      ACCIAIO,
      M.inox,
      'z',
      42,
    );
    for (let r of [26, 48, 62]) g.anello([0, -40, -323], r, 1.34, ferro, M.inox, 'z', 32, 5);
    g.cilindro([0, -40, -281], 16, 6, nero, M.gomma);
    corona(g, [0, -40, -303], 3, 46, () => {
      g.scatola([0, 0, -27], [27, 53, 28], ferro, M.inox, 3);
      for (let j = 0; j < 3; j++)
        g.scatola(
          [0, 15 - j * 16, -48 + j * 6],
          [24, 16, 36 - j * 6],
          j % 2 ? 0x736552 : ACCIAIO,
          M.inox,
          3,
        );
      if (g.hi)
        for (let i = 0; i < 5; i++) g.scatola([0, -28, -39 + i * 3], [23, 2, 1.5], nero, M.inox, 0.61);
      g.cilindro([0, 25, 30], 11, 5, nero, M.inox, 'y', 16, 1);
      g.cilindro([0, 28, 30], 6, 4, ORO, M.ottone, 'y', 6);
    });
  });
  bollino(g, [-68, -59, -56], sx, 111, 88);
  targhetta(g, [0, 5, -60], su, 91);
  pezzo(g, 'quadrante', [-29, -41, 37], [], 1.24);
  pezzo(g, 'sfiato', [32, -33, 31], [], 0.92);
  g.cilindro([35, -77, 34], 19, 12, 0xe79824, M.smalto, 'z', 24, 3);
  g.cilindro([35, -77, 46], 15, 21, ROSSO, M.rosso, 'z', 24, 4);
  if (g.hi)
    for (let i = 0; i < 3; i++)
      g.arco(
        (t) => [-40 + i * 34 + 6 * cos(t * 25), -77 + 7 * sin(t * 25), -245 + t * 23],
        1.3,
        rame,
        M.ottone,
        28,
        5,
      );
}
// Due pezzi di schiacciata con mollica a vista nel taglio. L'incavo
// della dentatura appartiene al pezzo che rimane in mano.
function undici(g) {
  g.end = -564;
  g.grip = -93;
  const crosta = 0xd48a33;
  g.cilindro([0, -127, -30], 21, 208, noce, M.legno, 'z', 21, 4);
  for (let z of [59, 34, -88, -119]) collare(g, [0, -127, z], 21, 14, ORO, M.ottone);
  g.oliva([0, -127, 81], [32, 32, 31], ORO, M.ottone, 18);
  pezzo(g, 'fiore', [0, -127, 110], [], 1.29);
  g.gruppo(2, () => {
    g.arco((t) => [0, -127 + 246 * (t - 0.5), -138 + 27 * sin(PI * t)], 14, 0x875027, M.legno, 17);
    for (let s of [-1, 1]) {
      g.oliva([0, -127 + s * 119, -138], [18, 17, 19], ORO, M.ottone, 14);
      pezzo(g, 'spiga', [-15, -127 + s * 85, -124], [0, -1.57, s > 0 ? 0.07 : 3.03], 1.15);
    }
    g.cilindro([0, -127, -129], 42, 47, ORO, M.ottone, 'x', 28, 3);
    g.cilindro([0, -127, -129], 36, 49, ROSSO, M.rosso, 'x', 28, 3);
    g.timbro([-24.8, -127, -129], 49, 39, sx);
    pezzo(g, 'medaglia', [25, -127, -129], dx, 1.28);
  });
  for (let i = 0; i < 2; i++)
    g.gruppo(i, () => {
      let a = i ? -566 : -347,
        b = i ? -345 : -128;
      g.giro(
        [0, -127, 0],
        [
          [a, 0],
          [a, i ? 5 : 19, i ? 14 : 56],
          [a + 8, i ? 11 : 21, i ? 25 : 59],
          [a + 31, i ? 18 : 22, i ? 43 : 61],
          [a + 88, 22, 57],
          [a + 155, 23, 59],
          [b - 24, 21, 60],
          [b, 20, 56],
          [b, 0],
        ],
        crosta,
        M.crosta,
        'z',
        27,
        (q, d) => 1 + 0.059 * sin(4 * q + d * 0.01) + 0.037 * sin(11 * q + d * 0.09),
      );
      if (g.mid)
        for (let s of [-1, 1])
          for (let k = 0; k < (g.hi ? 42 : 11); k++) {
            const z = a + 52 + g.rnd() * 146,
              y = (g.rnd() - 0.5) * 78;
            if (!i && z > -274 && z < -165) continue;
            const q = Math.atan2(y / 58, s * sqrt(1 - (y / 58) ** 2));
            const x =
              s *
              (20.71 + 0.51 * Math.sin(0.021 * (z - a)) - (i ? Math.max(0, 98 - z + a) * 0.058 : 0)) *
              (1 + 0.047 * sin(4 * q + z * 0.01) + 0.028 * sin(11 * q + z * 0.09)) *
              sqrt(1 - (y / 58) ** 2);
            const colore = k % 5 === 0 ? osso : k % 4 ? 0x974b20 : 0xf1b24c;
            g.oliva(
              [x, -127 + y, z],
              k % 5 ? [2, 3 + g.rnd() * 5, 4 + g.rnd() * 7] : [2, 2, 2.1],
              colore,
              k % 5 ? M.crosta : M.mollica,
              8,
            );
          }
      if (g.hi)
        for (let k = 0; k < 3; k++)
          pezzo(
            g,
            'rametto',
            [-21, -146 + g.rnd() * 23, a + 64 + 50 * k],
            [0, -1.54, 0.57 + k * 0.28],
            0.67,
          );
    });
  g.cilindro([0, -127, -348], 20, 5, 0xffd68d, M.mollica, 'z', 17);
  g.giro(
    [0, -127, -345],
    [
      [-3, 0],
      [-3, 19, 54],
      [3, 20, 55],
      [3, 0],
    ],
    0xf1c079,
    M.mollica,
    'z',
    19,
  );
  for (let j = 0; j < 6; j++)
    g.oliva([0, -170 + j * 17, -344], [17, 11, 6 + (j % 2) * 7], 0xf0bd6e, M.mollica, 12);
  g.gruppo(3, () => pezzo(g, 'dente', [0, -71, -241], [], 0.75));
  g.locale([0, -127, -220], [0, 0, 0.01], () => {
    g.scatola([0, 0, 0], [53.6, 129, 97], 0xe3bd7e, M.carta, 11);
    bollino(g, [-24, 0, 0], sx, 88, 92);
    targhetta(g, [0, 62, 0], [-PI / 2, 0, 1.57], 79, 19, 1);
  });
}
function funeDoppia(g) {
  g.end = -432;
  g.grip = -223;
  g.scatola([0, -64, -99], [46, 67, 267], 0x8c4827, M.legno, 9);
  leva(g, -148, 21);
  presa(g, -223, -136, 132, 20);
  g.scatola([0, -93, -222], [48, 35, 146], ferro, M.inox, 8);
  for (let s of [-1, 1]) {
    g.cilindro([s * 33, -56, -209], 17, 335, 0xb37c3c, M.ottone, 'z', 23, 2);
    for (let z of [-301, -224, -79]) {
      if (s < 0) g.scatola([0, -56, z], [107, 41, 15], ferro, M.inox, 6);
      pezzo(g, 'vite', [s * 42, -35, z], su, 0.83);
    }
    g.gruppo(s < 0 ? 1 : 2, () => {
      g.giro(
        [33 * s, -56, -390],
        [
          [-43, 0],
          [2, 19],
          [1, 9],
          [28, 8],
          [30, 13],
          [48, 11],
          [49, 0],
        ],
        ACCIAIO,
        M.inox,
        'z',
        16,
      );
      for (let d of [-1, 1])
        g.corda(
          [
            [s * 33, -56+(g.hi?0:.48*d), -400, 9],
            [s * 33, -56 + 23 * d, -380, 5],
            [s * 33, -56 + 27 * d, -367, 1],
          ],
          5,
          ferro,
          M.inox,
          8,
        );
      g.cilindro([s * 33, -56, -367], 14, 13, s < 0 ? ROSSO : 0x2b5a8c, M.smalto, 'z', 20, 2);
    });
    g.cilindro([s * 47, -57, -8], 46, 46, canapa, M.tessuto, 'x', 25, 3);
    for (let t of [24, 71]) g.cilindro([s * t, -57, -8], 54, 6, LEGNO, M.legno, 'x', 27, 2);
    if (g.mid)
      for (let i = 0; i < 7; i++)
        g.anello([s * (28 + i * 6), -57, -8], 46, 3.4, i % 2 ? canapa : 0x9b6a40, M.tessuto, 'x', 26, 6);
    fune(
      g,
      [
        [s * 44, -17, -27],
        [s * 55, -12, -74],
        [s * 39, -34, -149],
        [s * 39, -31, -335],
        [s * 33, -46, -366],
      ],
      4.3,
    );
  }
  bollino(g, [-75, -57, -8], sx, 72, 58);
  targhetta(g, [0, -30, -143], su, 114, 28, 1);
  pezzo(g, 'moschettone', [0, -38, -287], su, 1.13);
  pezzo(g, 'nodo', [0, -51, 34], [], 1.19);
}
export const podere = { tornio, undici, fune: funeDoppia };
