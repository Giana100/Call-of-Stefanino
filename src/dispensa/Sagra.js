import { seme as botanica } from './Filiera.js';
import { M, ORO, CREMA, LEGNO, ROSSO, ACCIAIO, TAU } from './Impasto.js';
import {
  forma,
  acino,
  occhi,
  fiocco,
  petalo,
  girandola,
  innesta,
  ciliegia,
  goccia,
  cornetto,
  tentacolo,
  cavatappo,
  fetta,
  tasto,
  miele,
  menta,
  panna,
  rubino,
  mosto,
} from './Fiera.js';
const { sin, cos, PI } = Math;
const su = [-PI / 2, 0, 0],
  sx = [0, -PI / 2, 0],
  basilico = 0x679c22,
  nero = 0x261d22,
  rosa = 0xf78582,
  farina = 0xffdf83;
const due = [-1, 1];
function bandiera(g, p, rot, w, c) {
  g.locale(p, rot, () => {
    g.cilindro([0, 0, 0], 2.9, 2 * w, LEGNO, M.legno, 'y', 8);
    g.corda(
      [
        [0, 0.61 * w, 0, w * 0.38],
        [0.44 * w, 0.58 * w, -0.08 * w, w * 0.35],
        [w, 0.64 * w, 0.1 * w, w * 0.19],
        [w * 1.44, 0.55 * w, 0, 0.2],
      ],
      1,
      c,
      M.tessuto,
      4,
    );
  });
}
function girasole(g, p, r) {
  g.locale(p, [-0.45, -0.08, 0.12], () => {
    for (let i = 0; i < 8; i++)
      g.locale([0, 0, 0], [0, 0, (i * TAU) / 8], () =>
        g.oliva([0, r * 0.71, 0], [r * 0.228, r * 0.51, r * 0.105], i % 2 ? miele : 0xffdc35, M.foglia, 10),
      );
    g.oliva([0, 0, 2], [r * 0.51, r * 0.51, r * 0.32], 0x723614, M.crosta, 14);
  });
}
function spiga(g, p, r, rot) {
  g.locale(p, rot, () => {
    g.corda(
      [
        [0, 0, 0],
        [2, r * 0.62, 0],
        [5, r * 1.23, 0],
      ],
      r * 0.041,
      0xc18327,
      M.legno,
      7,
    );
    for (let i = 0; i < (g.hi ? 8 : 5); i++) {
      const d = i % 2 ? 1 : -1;
      g.locale([r * 0.094 * d + 2, r * (0.46 + 0.103 * i), 0], [0.04, 0, -0.48 * d], () =>
        g.oliva([0, 0, 0], [r * 0.081, r * 0.163, r * 0.104], i % 2 ? miele : farina, M.pasta, 9),
      );
    }
  });
}
function waffle(g, p, rot, r) {
  g.locale(p, rot, () => {
    g.cilindro([0, 0, 0], r * 0.98, r * 0.24, 0xd88228, M.crosta, 'z', 22, 3);
    if (g.mid)
      for (let i = -2; i <= 2; i++)
        for (let d of due) {
          const j = i * r * 0.32,
            q = r * Math.sqrt(0.87 - 0.1024 * i * i);
          g.locale([0, 0, 0], [0, 0, d * 0.785], () =>
            g.corda(
              [
                [j, -q, r * 0.12],
                [j, q, r * 0.12],
              ],
              0.059 * r,
              0xf6b34f,
              M.crosta,
              5,
            ),
          );
        }
  });
}
// Cucina e forno. Le aggiunte sono solidali al cibo anche durante il lancio.
const menu = {
  rigatoni(g) {
    g.corda(
      [
        [-48, 0, -147],
        [-83, 13, -106],
        [-90, 32, -55],
        [-74, 46, -37],
      ],
      7,
      ACCIAIO,
      M.inox,
      10,
    );
    ciliegia(g, [-59, 44, -27], 30, 0xd32216);
    for (const d of due)
      petalo(g, [-58 + d * 21, 61, -37], [0, d * 0.42, -d * 1.1], 31, basilico, M.foglia);
    innesta(g, 1, () => {
      for (const d of due) goccia(g, [d * 33, -17, 20], d > 0 ? 11 : 16, d > 0 ? 21 : 33, 0xe84b12);
    });
  },
  pistacchio(g) {
    innesta(g, 1, () => {
      occhi(g, [-14, -12, 51], 14, [0, -0.34, 0.04], 1);
      g.corda(
        [
          [-10, -43, 37, 18],
          [-18, -56, 67, 17],
          [-32, -78, 65, 14],
          [-38, -84, 58, 9],
        ],
        11,
        rosa,
        M.crema,
        11,
      );
      for (const d of due) petalo(g, [d * 22, 28, -54], [0.16, 0, -d * 0.62], 34, 0xabc037, M.foglia);
    });
  },
  dado(g) {
    // Un trofeo di fortuna sulla sommità del d20.
    g.cilindro([-3, 7, -88], 20, 12, ORO, M.ottone, 'y', 17);
    for (let j = 0; j < 5; j++)
      g.locale([-3, 12, -88], [0, (TAU * j) / 5, 0], () => {
        g.corda(
          [
            [0, 0, 14, 11],
            [0, 21, 20, 1.3],
          ],
          4,
          miele,
          M.smalto,
          6,
        );
        g.oliva([0, 21, 20], [4, 4, 4], j % 2 ? menta : rubino, M.vetro, 8);
      });
  },
  pastina(g) {
    // Il dosatore ha la forma della stellina da brodo.
    innesta(g, 1, () => {
      occhi(g, [0, -33, -19], 14, [0.1, 0.1, 0.07]);
      fiocco(g, [2, -72, -33], [0, 0, 0.13], 26, menta);
    });
  },
  comune(g) {
    g.corda(
      [
        [-22, -32, -114],
        [-61, 11, -111],
        [-88, 8, -98],
        [-101, -7, -86],
      ],
      6,
      nero,
      M.gomma,
      9,
    );
    g.cilindro([-101, -17, -86], 15, 23, ORO, M.ottone, 'y', 16);
    g.oliva([-101, -40, -86], [26, 28, 26], 0xffb320, M.luce, 17);
    for (let i = 0; i < 3 && g.mid; i++)
      g.anello([-101, -7 - 6 * i, -86], 15, 2, ACCIAIO, M.inox, 'y', 15, 5);
  },
  nonci(g) {
    innesta(g, 2, () => {
      g.cilindro([0, 28, -126], 12, 28, LEGNO, M.legno, 'y', 12);
      tasto(g, [0, 49, -126], su, 38, rubino);
      for (const d of due)
        g.corda(
          [
            [-16, 60, -126 + d * 16],
            [16, 60, -126 - d * 16],
          ],
          4,
          panna,
          M.porcellana,
          6,
        );
    });
  },
  cannolo(g) {
    innesta(g, 1, () => {
      g.corda(
        [
          [0, -33, 63],
          [21, -20, 85],
          [26, 20, 78],
          [14, 35, 56],
        ],
        3,
        basilico,
        M.foglia,
        7,
      );
      petalo(g, [31, 30, 62], [0.28, 0, -1.08], 23, 0x72a530, M.foglia);
      for (const d of due)
        g.corda(
          [
            [d * 18, -20, 62, 5],
            [d * 35, 2, 67, 8],
            [d * 62, 13, 48, 4],
            [d * 54, 25, 43, 2],
          ],
          3,
          0xf68513,
          M.frutta,
          9,
        );
    });
  },
  proloco(g) {
    g.cilindro([75, -22, -129], 34, 10, panna, M.porcellana, 'y', 20);
    g.oliva([75, -14, -129], [28, 13, 28], farina, M.pasta, 13);
    ciliegia(g, [75, -3, -129], 12);
    g.corda(
      [
        [88, -10, -122],
        [109, 37, -118],
      ],
      4,
      ACCIAIO,
      M.inox,
      6,
    );
  },
  spicchi(g) {
    g.corda(
      [
        [-59, 3, -65],
        [-69, 53, -104],
        [-74, 86, -114],
        [-118, 91, -118],
      ],
      6,
      menta,
      M.smalto,
      12,
    );
    g.cilindro([-101, 52, -50], 2.6, 87, LEGNO, M.legno, 'y', 8);
    g.giro(
      [-101, 79, -50],
      [
        [0, 0],
        [0, 48],
        [16, 32],
        [28, 3],
        [28, 0],
      ],
      rubino,
      M.rosso,
      'y',
      12,
    );
    if (g.mid)
      for (let i = 0; i < 6; i++)
        g.locale([-101, 79, -50], [0, (i * TAU) / 6, 0], () =>
          g.corda(
            [
              [0, 28, 0],
              [0, 16, 32],
              [0, 0, 48],
            ],
            2,
            panna,
            M.avorio,
            5,
          ),
        );
  },
  vinsanto(g) {
    // Un cantuccio incastrato nel fondo del fiasco.
    innesta(g, 1, () => {
      g.locale([-26, -35, 66], [0.07, -0.28, 0.53], () => {
        g.scatola([0, 0, 0], [35, 108, 21], 0xdf8c3b, M.crosta, 9);
        for (let i = -1; i < 2; i++) g.oliva([i * 6, 29 * i, 11], [7, 12, 3], panna, M.mollica, 11);
      });
      goccia(g, [0, -69, 70], 12, 23, 0xb56411, M.liquido);
    });
  },
  mulino(g) {
    innesta(g, 2, () => girasole(g, [0, -42, 65], 31));
    for (const d of due) spiga(g, [d * 55, 67, -295], 52, [0, 0, -d * 0.55]);
  },
  usucapione(g) {
    g.scatola([-57, -19, -71], [58, 36, 39], panna, M.smalto, 4);
    for (const d of due)
      g.locale([-57 + d * 16, 7, -71], [0, 0, -d * 0.49], () =>
        g.scatola([0, 0, 0], [41, 8, 51], rubino, M.rosso),
      );
    g.scatola([-58, -26, -50], [13, 23, 4], menta, M.smalto);
    bandiera(g, [-83, 1, -71], [0, 0, 0.32], 27, farina);
  },
  magnum(g) {
    waffle(g, [0, -63, 66], [0, 0, 0.24], 49);
    goccia(g, [17, -79, 74], 9, 20, 0x4c1b11);
    goccia(g, [-8, -62, 74], 13, 31, 0x582812);
  },
  lasagna(g) {
    for (let i = -3; i <= 3; i++)
      goccia(
        g,
        [i * 22, 14 - (i % 2 ? 24 : 9), 41],
        13,
        i % 2 ? 32 : 21,
        i === 2 ? 0xb9240b : 0xffc84a,
        M.formaggio,
      );
    innesta(g, 2, () => {
      for (let d of due) petalo(g, [d * 20, 43, 5], [-0.76, 0.4, -d * 1.3], 40, basilico, M.foglia);
      ciliegia(g, [28, 49, 12], 18);
    });
  },
  teseo(g) {
    // Salvagente e vela cucita al bompresso.
    g.anello([-30, -62, -44], 37, 11, rubino, M.rosso, 'x', 23, 7);
    for (let i = 0; i < 4; i++)
      g.locale([-30, -62, -44], [(i * TAU) / 4, 0, 0], () =>
        g.cilindro([0, 37, 0], 12, 17, panna, M.avorio, 'z', 12),
      );
    innesta(g, 2, () => {
      g.cilindro([0, 0, -320], 3, 98, LEGNO, M.legno, 'y', 9);
      forma(g, 'pinna', [-23, 10, -320], [29, 44, 22], panna, M.tessuto, [0, 0.18, 1.66], true);
    });
  },
  pane(g) {
    innesta(g, 1, () => {
      // Miccia con scintilla di peperoncino, inconfondibile anche a terra.
      for (const d of due)
        g.arco(
          (t) => {
            const a = PI * t,
              x = d * 43.8 * sin(a),
              y = 75 * cos(a),
              z = 66.33 * sin(a);
            const b = Math.atan2(y, x),
              u = -Math.asin(z / 81);
            const k =
              1 + 0.025 * cos(b * 7 + u * 4) + 0.019 * sin(b * 3 + u * 6) + 0.018 * cos(b * 9 + u * 7);
            return [x * k, -74 + Math.max(-70, y * k), -53 + z];
          },
          4.9,
          rubino,
          M.rosso,
          15,
          6,
        );
      g.corda(
        [
          [0, -7, -53],
          [17, 21, -50],
          [37, 22, -48],
        ],
        4.4,
        0x472316,
        M.tessuto,
        7,
      );
      for (let i = 0; i < 5; i++)
        g.locale([38, 23, -48], [0, 0, (i * TAU) / 5], () =>
          g.corda(
            [
              [0, 0, 0, 6],
              [0, 22, 0, 1],
            ],
            4,
            miele,
            M.luce,
            5,
          ),
        );
    });
  },
  schiaccio(g) {
    innesta(g, 1, () => {
      for (let i = 0; i < 6; i++)
        g.locale([0, -74, -51], [0, (i * TAU) / 6, 0], () => {
          petalo(g, [21, 3, 57], [-1.37, 0.4, 0.55], 23, 0x618124, M.foglia);
          g.oliva([2, 7, 51], [10, 8, 14], i % 2 ? 0x493127 : 0x829427, M.frutta, 11);
        });
      tasto(g, [0, -69, -51], su, 17, 0xcc3f15);
    });
  },
  pizza(g) {
    innesta(g, 1, () => {
      // Un bordo di mozzarella fusa, due corni di peperoncino.
      for (const d of due) cornetto(g, [d * 44, -63, -44], [0.02, 0.4, -0.38 * d], 12);
      for (let i = -2; i <= 2; i++)
        goccia(g, [i * 19, -89, 46 - i * i * 1.9], 8, 16 + (i % 2 ? 3 : 0), panna, M.formaggio);
    });
  },
  filone(g) {
    innesta(g, 1, () => {
      g.oliva([0, -41, 79], [19, 14, 13], nero, M.vetro, 13);
      occhi(g, [-5, -13, 73], 10);
      for (const d of due) petalo(g, [d * 54, 16, 8], [-0.41, 0.31, -d * 0.44], 36, 0x9c4316, M.crosta);
      goccia(g, [8, -77, 79], 12, 21, rosa);
    });
  },
  mortadella(g) {
    innesta(g, 1, () => {
      for (const d of due) {
        forma(g, 'pinna', [d * 89, 83, 5], [26, 47, 65], rosa, M.carne, [0.35, 0.37, d * 2.55], true);
        g.oliva([d * 19, -34, 70], [9, 14, 6], 0x641916, M.salume, 10);
      }
      g.oliva([0, -34, 50], [52, 36, 23], rosa, M.salume, 19);
      occhi(g, [-2, 28, 48], 19, [], 1);
    });
  },
  gorgonzola(g) {
    // Maggiorana e muffe trasformate in tentacoli.
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.45;
      g.locale([0, 0, -94], [0, a, 0], () => {
        const y = -24 + 21 * cos(j * 3.4);
        goccia(g, [0, y, 101], 17, y < -20 ? 49 : 22, j % 2 ? 0x56a379 : 0xaccb58, M.formaggio);
        if (g.mid)
          g.corda(
            [
              [0, 15, 97],
              [6, 19, 79],
              [8, 17, 52],
            ],
            8,
            basilico,
            M.formaggio,
            7,
          );
      });
    }
    for (const d of due)
      g.corda(
        [
          [64 * d, 16, -58, 10],
          [83 * d, 27, -56, 6],
          [88 * d, 46, -53, 4],
          [76 * d, 56, -50, 10],
        ],
        6,
        0x85bf68,
        M.formaggio,
        9,
      );
  },
  pala(g) {
    // La pizza da banco condivide lo stampo della Pizzetta, senza cartoccio.
  },
  ceci(g) {
    innesta(g, 1, () => {
      // Il cece si è preso per un pulcino.
      botanica(g, 'cece', [0, 13, -66], [41, 42, 41], 0xe1a14a, M.mollica, [0.06, -0.1, 0], 0);
      occhi(g, [-1, 23, -28], 10);
      for (const d of due) petalo(g, [d * 42, 4, -63], [0, 0.67 * d, 1.1 * d], 26, farina, M.foglia);
      g.corda(
        [
          [0, 12, -28, 11],
          [0, 8, -2, 0.42],
        ],
        4,
        0xff7214,
        M.smalto,
        7,
      );
      forma(g, 'cresta', [0, 53, -66], [11, 16, 33], rubino, M.crema, [0, 0.97, 0], true);
    });
  },
  cantucci(g) {
    for (const d of due)
      g.corda(
        [
          [d * 59, -48, 0],
          [d * 79, -21, 21],
          [d * 65, 17, 34],
          [d * 42, 36, 17],
          [d * 28, 28, 0],
        ],
        8,
        rubino,
        M.rosso,
        10,
      );
    g.corda(
      [
        [-65, -45, 12],
        [-38, -58, 21],
        [38, -58, 21],
        [65, -45, 12],
      ],
      11,
      0xb7794e,
      M.legno,
      9,
    );
    fiocco(g, [0, -53, 28], [0.04, -0.12, 0.14], 32);
  },
  pecorino(g) {
    innesta(g, 1, () => {
      g.locale([0, -30, -57], su, () => {
        g.oliva([0, -1, 6], [27, 35, 16], 0x713520, M.pelle, 15);
        for (const d of due) {
          g.arco(
            (t) => [
              d * (36 - (28 - 21 * t) * cos(6.75 * t)),
              14 + (28 - 21 * t) * sin(6.75 * t),
              6,
              12 - 7 * t,
            ],
            9,
            0xe4a13b,
            M.crosta,
            23,
            8,
            9,
          );
          g.oliva([d * 14, 18, 11], [15, 15, 13], panna, M.crema, 10);
        }
        occhi(g, [0, 0, 21], 8);
      });
    });
  },

  grissini(g) {
    // La forcella da fonduta si è portata via il formaggio.
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4;
      goccia(g, [29 * sin(a), -50 + 30 * cos(a), 95], 14, 19 + i * 5, 0xffba39, M.formaggio);
    }
    for (let d of due)
      g.corda(
        [
          [d * 29, -30, 84],
          [d * 14, -37, 94],
          [0, -24, 101],
        ],
        4,
        farina,
        M.formaggio,
        7,
      );
  },
  prosciutto(g) {
    innesta(g, 1, () => {
      // Finale a pinne per il ritorno del boomerang.
      for (const d of due)
        forma(g, 'pinna', [d * 26, -96, 0], [25, 56, 62], 0xcc6738, M.pelle, [0.33, 0, -d * 1.19], true);
      fiocco(g, [-2, -49, -42], [-0.52, 0.12, -0.11], 34, menta);
    });
  },
  zuppa(g) {
    innesta(g, 1, () => {
      // Cavolo nero, doppia carota affondata nel tegame.
      for (const d of due) {
        g.corda(
          [
            [d * 44, 2, -166, 7],
            [d * 76, 56, -147, 18],
            [d * 82, 68, -146, 16],
          ],
          9,
          0xe85b16,
          M.frutta,
          10,
        );
        for (let i = -1; i <= 1; i++)
          petalo(g, [d * 82 + i * 9, 77, -147], [-0.26, i * 0.54, -i * 0.82], 22, basilico, M.foglia);
      }
    });
    goccia(g, [-21, -10, 13], 12, 24, 0xbb6b27, M.crema);
  },
  salame(g) {
    // Condivide la presa originale. Una coppia di corna e la coda di spago ne fanno un toro da fiera.
    innesta(g, 1, () =>
      g.locale([0, -139, 34], [0.457, 0, 0], () => {
        for (const d of due)
          g.corda(
            [
              [d * 23, 7, -294, 13],
              [d * 48, 20, -295, 11],
              [d * 58, 38, -299, 7],
              [d * 51, 59, -302, 0.5],
            ],
            6,
            panna,
            M.mollica,
            11,
          );
        occhi(g, [0, 33, -293], 13, [-1.03, 0, 0.06]);
        g.oliva([0, 39, -258], [22, 9, 15], rosa, M.salume, 14);
        for (const d of due) g.oliva([d * 8, 47, -259], [3, 2, 6], nero, M.gomma, 8);
        fiocco(g, [-9, 44, -192], [-1.13, 0.06, -0.24], 35, rubino);
      }),
    );
  },
  fagioli(g) {
    innesta(g, 1, () => {
      // Una marmitta con baffi a manubrio e due orecchie da pentola.
      for (let d of due) {
        g.arco((t) => [d * (76 + 43 * sin(PI * t)), -40 + 97 * t, -61], 9, menta, M.smalto, 15, 8);
        g.arco(
          (t) => [d * (3 + t * 73), -35 + 10 * cos(t * 5) + 21 * t ** 6, 25 - t * t * 28, 14 - 10 * t],
          7,
          0x53251b,
          M.pelle,
          11,
          7,
        );
        goccia(g, [d * 34, 59, 18], 11, 24, 0xae3914, M.crema);
      }
      occhi(g, [-2, 1, 20], 20, [0, 0, -0.03], 1);
    });
  },
  caffe(g) {
    // Una tazzina sul vassoio laterale con il manico e la crema.
    g.cilindro([-94, -21, -26], 49, 6, 0x167c83, M.porcellana, 'y', 20);
    g.giro(
      [-94, -18, -26],
      [
        [0, 0],
        [0, 20],
        [16, 31],
        [46, 37],
        [48, 33],
        [41, 31],
        [39, 0],
      ],
      panna,
      M.porcellana,
      'y',
      19,
    );
    g.cilindro([-94, 23, -26], 32, 3, 0x8a4116, M.liquido, 'y', 19);
    g.anello([-129, 8, -26], 16, 5, panna, M.porcellana, 'z', 18, 6);
    if (g.mid)
      g.arco(
        (t) => [
          -94 + cos(t * 15) * t * 26,
          25,
          -26 + sin(t * 15) * t * 26,
          1.15 + 1.65 * Math.min(1, 6 * t),
        ],
        2.8,
        farina,
        M.crema,
        23,
        5,
      );
  },
  lambrusco(g) {
    innesta(g, 2, () => {
      for (const d of due) {
        g.corda(
          [
            [0, -22, -61],
            [d * 68, 12, -52],
            [d * 80, 43, -59],
          ],
          4.5,
          ORO,
          M.ottone,
          7,
        );
        acino(g, [d * 80, 45, -56], 18, d > 0 ? 0xcc5ece : mosto, 0.21, true);
      }
      g.corda(
        [
          [-73, 45, -56],
          [-49, 58, -60],
          [-51, 29, -52],
          [-20, 33, -53],
          [-21, 7, -43],
        ],
        4,
        0xc4a0ff,
        M.luce,
        5,
      );
    });
  },
  parmigiano(g) {
    // Un topolino di cantina che sbircia dal bordo.
    g.oliva([108, 50, -82], [39, 42, 29], 0xa38569, M.tessuto, 15);
    for (let d of due) {
      g.oliva([108 + d * 27, 76, -79], [17, 20, 11], 0xb59378, M.tessuto, 10);
      g.oliva([108 + d * 27, 76, -73], [12, 15, 6], rosa, M.crema, 9);
    }
    occhi(g, [108, 62, -58], 9);
    g.oliva([108, 48, -54], [9, 6, 6], nero, M.gomma, 9);
    g.arco((t) => [112 + 44 * sin(t * 6.28), 18 - t * 67, -83 + 17 * t], 3, rosa, M.pelle, 18, 6);
  },
  lampredotto(g) {
    innesta(g, 1, () => {
      // Il panino ha dato un morso per primo.
      for (let d of due) {
        g.corda(
          [
            [d * 49, -37, 31, 10],
            [d * 44, -69, 33, 7],
            [d * 39, -85, 34, 1],
          ],
          4,
          panna,
          M.porcellana,
          10,
        );
        cornetto(g, [d * 62, -43, -96], [-0.29, -d * 0.44, -d * 0.35], 14);
      }
      goccia(g, [3, -85, 44], 23, 28, rosa, M.salume, [0, 0, 0.18]);
    });
  },
  doppi(g) {
    for (const d of due)
      innesta(g, d < 0 ? 2 : 1, () => {
        g.locale([d * 131, -30, 50], [0, d * 0.13, 0], () => {
          occhi(g, [0, 17, 11], 10, [], -d);
          for (const q of due)
            g.corda(
              [
                [0, -12, 15, 7],
                [q * 26, -17, 16, 10],
                [q * 42, -15, 14, 4],
                [q * 47, 0, 8, 1],
              ],
              6,
              0x422021,
              M.crema,
              8,
            );
        });
      });
  },
  spuma(g) {
    innesta(g, 1, () => {
      fetta(g, [-39, -20, 48], [-0.18, -0.49, 0.25], 41, 0xffc134, 0xff8014);
      for (const d of due)
        g.corda(
          [
            [d * 17, 5, -50],
            [d * 28, 31, -63],
            [d * 57, 57, -41],
          ],
          5,
          d > 0 ? rubino : menta,
          M.smalto,
          8,
        );
    });
  },
  mimetico(g) {
    innesta(g, 1, () => {
      // Cresta di foglie sul camaleonte.
      for (let j = 0; j < 5; j++)
        petalo(
          g,
          [6 - j, j === 0 ? 14 : 19, -41 - j * 11.7],
          [j * 0.085, 0.22, 0],
          15 + 7 * sin(j * 0.8),
          j % 2 ? miele : 0x60ca23,
          M.foglia,
        );
    });
    g.corda(
      [
        [0, -61, -350],
        [-9, -59, -365],
        [-27, -44, -405],
        [-42, -32, -402],
      ],
      6,
      rosa,
      M.salume,
      8,
    );
    g.oliva([-43, -32, -401], [12, 9, 11], rosa, M.crema, 10);
  },
  meganavi(g) {
    // Antenna nautica e campana meccanica delle notifiche.
    g.corda(
      [
        [-33, -9, -68],
        [-67, 16, -56],
        [-90, 28, -46],
        [-105, 24, -45],
      ],
      5,
      ACCIAIO,
      M.inox,
      7,
    );
    g.giro(
      [-101, -7, -42],
      [
        [-24, 0],
        [-24, 29],
        [-18, 31],
        [-12, 22],
        [16, 18],
        [23, 11],
        [28, 0],
      ],
      miele,
      M.ottone,
      'y',
      22,
    );
    g.oliva([-101, -34, -42], [10, 11, 10], rubino, M.rosso, 11);
    for (let d of due)
      g.arco((t) => [-101 + d * (24 + 18 * sin(t * PI)), t * 35 - 24, -42], 3, 0x7eff91, M.luce, 8, 5);
  },
  popcorn(g) {
    // Due rotelle di pellicola e il nastro dentellato.
    for (let d of due) {
      g.cilindro([d * 65, -17, 57], 36, 19, 0x374043, M.inox, 'z', 19, 2);
      g.corda(
        [
          [d * 65, -17, 57],
          [d * 31, -26, -25],
        ],
        7,
        ORO,
        M.ottone,
        7,
      );
      for (let i = 0; i < 5; i++)
        g.cilindro(
          [d * 65 + 19 * sin((i * TAU) / 5), -17 + 19 * cos((i * TAU) / 5), 67],
          9,
          2,
          farina,
          M.smalto,
          'z',
          9,
        );
    }
    g.corda(
      [
        [-65, -51, 57],
        [-34, -63, 59],
        [59, -51, 57],
      ],
      5,
      nero,
      M.gomma,
      6,
    );
  },
  tortello(g) {
    // Un tortello di piatto con il bordo schiacciato dai rebbi.
    g.locale([0, -37, 34], [-0.26, -0.03, 0.13], () => {
      forma(g, 'cresta', [0, 0, 0], [58, 55, 134], farina, M.pasta);
      g.oliva([0, 0, 8], [29, 29, 20], 0xf6ae39, M.pasta, 17);
      petalo(g, [-23, 4, 17], [0.12, -0.24, 0.57], 24, basilico, M.foglia);
    });
  },
  fune(g) {
    fiocco(g, [0, -28, -65], [-0.78, 0.2, 0.12], 47, rubino);
    for (let d of due) bandiera(g, [d * 28, -43, -177], [0, 0, -d * 0.39], 27, d > 0 ? menta : rubino);
  },
  cavatappi(g) {
    innesta(g, 2, () => {
      g.cilindro([0, -51, -411], 47, 73, 0xb07636, M.crosta, 'z', 20, 5);
      for (let j of [-442, -430]) g.anello([0, -51, j], 47, 4, miele, M.smalto, 'z', 16, 5);
    });
    innesta(g, 1, () => fiocco(g, [0, 11, -57], [0, 0, 0.24], 39, mosto));
  },
  pepe(g) {
    innesta(g, 2, () => {
      for (let d of due)
        cornetto(g, [d * 41, -33, 45], [0.15, d, 0.27 * d], 20, d > 0 ? 0xae1e19 : 0x6fb543);
      g.corda(
        [
          [-42, -27, 57],
          [-26, 25, 41],
          [29, 21, 38],
          [46, -31, 43],
        ],
        3,
        0x93a942,
        M.foglia,
        7,
      );
    });
  },
  pinguino(g) {
    innesta(g, 1, () => {
      // Sciarpa rossa portata dal vento.
      g.anello([0, 17, -147], 34, 7, rubino, M.rosso, 'y', 18, 6);
      g.corda(
        [
          [-24, 16, -144],
          [-55, 8, -128],
          [-81, 22, -103],
          [-83, 13, -69],
        ],
        10,
        rubino,
        M.tessuto,
        7,
      );
      g.cilindro([-63, 7, -138], 5, 53, LEGNO, M.legno, 'y', 8);
      g.corda(
        [
          [-61, -15, -141],
          [-31, 0, -144],
        ],
        5,
        nero,
        M.gomma,
        7,
      );
      fetta(g, [-67, 37, -135], [0, -0.38, 0], 19, 0xa5e9ff, 0x5cd3f7);
    });
  },
  foto(g) {
    // Flash al magnesio a petali.
    g.cilindro([-61, 14, -79], 7, 54, ACCIAIO, M.inox, 'y', 10);
    g.giro(
      [-61, 43, -79],
      [
        [-18, 0],
        [-13, 16],
        [3, 41],
        [11, 46],
        [12, 40],
        [0, 22],
        [-9, 0],
      ],
      ACCIAIO,
      M.inox,
      'z',
      22,
    );
    g.oliva([-61, 43, -72], [16, 16, 15], 0xffeb8a, M.luce, 13);
  },
  yogurt(g) {
    innesta(g, 1, () => {
      for (const [a, h] of [
        [-0.79, 46],
        [0.05, 31],
        [0.49, 40],
      ]) {
        g.arco(
          (t) => [
            (73 + t * 2.1) * sin(a),
            45 - t * h,
            -56 + (73 + t * 2.1) * cos(a),
            5 + 2.4 * cos(t * 6.2),
          ],
          5,
          0xfff3d6,
          M.crema,
          11,
          9,
        );
        g.oliva([75 * sin(a), 45 - h, -56 + 75 * cos(a)], [7.71, 9.64, 7.52], 0xfff5da, M.crema, 13);
      }
      g.corda(
        [
          [41, 38, -62],
          [71, 78, -42],
          [92, 105, -30],
        ],
        6,
        ACCIAIO,
        M.inox,
        8,
      );
      petalo(g, [99, 113, -28], [0, 0.25, -0.64], 25, ACCIAIO, M.inox);
      ciliegia(g, [-27, 45, -21], 18, mosto);
    });
  },
  reggiano(g) {
    // I riccioli escono dalla faccia posteriore della grattugia.
    for (let j = -1; j <= 1; j++)
      cavatappo(g, [j * 30, -3, 8], [2.57, j * 0.14, j * 0.14], 11, 2.04, 56, farina, M.formaggio);
  },
  olio(g) {
    innesta(g, 1, () => {
      for (let d of due) petalo(g, [d * 18, 9, 8], [-0.59, 0.31, -d * 0.76], 44, basilico, M.foglia);
      for (let i = -2; i <= 2; i++)
        g.oliva(
          [i * 24, -11 + 12 * cos(i * 2.04), 39],
          [11, 14, 13],
          i % 2 ? 0x4b5118 : 0x3b2428,
          M.frutta,
          12,
        );
      goccia(g, [-21, -25, 41], 7, 22, 0xd3b016, M.liquido);
    });
  },
  occhio(g) {
    innesta(g, 2, () => {
      // Una palpebra di biscotto e ciglia di cioccolato.
      for (let j = -3; j <= 3; j++)
        g.locale([0, 42, 26], [0, 0, j * 0.34], () =>
          g.corda(
            [
              [0, 41, 0, 5],
              [0, 62, 8, 2],
              [3, 70, 13, 0.6],
            ],
            2,
            0x541712,
            M.crema,
            6,
          ),
        );
    });
  },
  balsamico(g) {
    innesta(g, 2, () => {
      for (let i = 0; i < 3; i++)
        goccia(g, [-40 + i * 23, -58 - i * 9, 62], 9 + i * 2, 26 + i * 6, 0x54182a, M.liquido);
    });
  },

  retro(g) {
    // Clessidra con due bolle e sabbia, infilata nella spalla del cannocchiale.
    g.locale([-52, -31, 7], [0, -0.38, -0.23], () => {
      for (const d of due) {
        g.cilindro([0, d * 45, 0], 27, 8, ORO, M.ottone, 'y', 13);
        g.locale([0, 0, 0], [0, 0, d > 0 ? 0 : PI], () => {
          g.giro(
            [0, 0, 0],
            [
              [1, 3],
              [19, 15],
              [26, 21],
              [35, 21],
              [40, 15],
              [40, 0],
            ],
            d > 0 ? 0x7dbdc1 : 0xf5b14d,
            M.vetro,
            'y',
            13,
          );
        });
        g.cilindro([d * 22, 0, 0], 3, 91, LEGNO, M.legno, 'y', 8);
      }
    });
    g.corda(
      [
        [0, -53, -12],
        [-56, -66, 0],
      ],
      9,
      ORO,
      M.ottone,
      7,
    );
  },
  divano(g) {
    // Telecomando con le pile al posto del caricatore.
    innesta(g, 2, () => {
      g.locale([-12, -36, 23], [0.12, -0.12, -0.41], () => {
        g.scatola([0, 0, 0], [38, 89, 14], nero, M.gomma, 6);
        for (let i = 0; i < 8; i++)
          g.cilindro(
            [i % 2 ? 8 : -8, 31 - (i >> 1) * 15, 8],
            5.1,
            4,
            [rubino, menta, miele, 0x40aaff, panna][Math.min(4, i)],
            M.smalto,
            'z',
            9,
          );
      });
    });
    innesta(g, 1, () => {
      g.locale([0, 6, -92], [-0.27, 0.56, -0.15], () =>
        g.scatola([0, 0, 0], [87, 33, 65], 0xf5aa2b, M.tessuto, 15),
      );
    });
  },
  guidato(g) {
    innesta(g, 1, () => {
      for (let d of due)
        forma(
          g,
          'pinna',
          [d * 123, 30, -279],
          [28, 53, 35],
          0xf75131,
          M.pasta,
          [0.16, -0.31, -d * 2.8],
          true,
        );
      occhi(g, [0, 24, -145], 16);
    });
    girandola(g, [0, -67, 42], 4, 48, menta, miele);
  },
  nofly(g) {
    // Mosca intrappolata nel reticolo.
    innesta(g, 2, () => {
      g.oliva([25, 44, -127], [9, 13, 16], 0x2b3138, M.gomma, 12);
      for (let d of due)
        petalo(g, [25 + d * 14, 53, -128], [-0.14, 0.01, -d * 0.94], 16, 0x90c9e7, M.vetro);
      occhi(g, [26, 43, -112], 5.3, [0.13, 0.06, 0.25]);
    });
  },
  quattordici(g) {
    // Due sfoglie attorcigliate attorno alle ghiere.
    for (let d of due) {
      forma(g, 'fiocco', [d * 54, -22, -120], [39, 35, 28], farina, M.pasta, [0, d * 1.43, -0.32], true);
      g.cilindro([d * 54, -22, -120], 12, 23, 0xe09029, M.pasta, 'x', 12);
    }
    g.arco(
      (t) => [47 * cos(t * 12), -29 + 47 * sin(t * 12), 14 - t * 172],
      6,
      0xebb547,
      M.pasta,
      42,
      6,
      12,
    );
  },
  panettone(g) {
    // Pacco di Natale con una coccarda e tre ugelli da razzo nella base.
    innesta(g, 1, () => {
      g.anello([0, 26, -150], 131, 12, rubino, M.rosso, 'y', 35, 7);
      fiocco(g, [1, 25, -16], [0.15, 0, 0.26], 72, rubino);
      for (let d of due) petalo(g, [d * 28, -11, -22], [0.28, 0.11, d * 2.68], 51, 0x91221b, M.tessuto);
    });
    innesta(g, 2, () => {
      for (let i = 0; i < 3; i++)
        g.locale([0, -84, -150], [0, (i * TAU) / 3, 0], () =>
          g.giro(
            [0, 0, 89],
            [
              [-55, 22],
              [-55, 39],
              [-13, 19],
              [0, 18],
            ],
            ORO,
            M.ottone,
            'y',
            15,
          ),
        );
    });
  },
  cinghiale(g) {
    for (const d of due) {
      // Zanne intorno al manometro di scarico.
      g.corda(
        [
          [d * 35, -86, 38, 14],
          [d * 58, -73, 51, 12],
          [d * 68, -41, 57, 7],
          [d * 61, -16, 61, 0.53],
        ],
        8,
        panna,
        M.porcellana,
        11,
      );
      g.tubo([d * 61, -16, -134], 13, 9, 119, ACCIAIO, M.inox, 'y', 14);
    }
  },
  cacciucco(g) {
    innesta(g, 1, () => {
      forma(g, 'pinna', [59, 79, -128], [55, 59, 58], 0xfc5427, M.frutta, [0.04, -0.25, -0.69]);
      occhi(g, [-35, 42, -56], 15, [-0.35, -0.33, 0.08], 1);
    });
    for (let d of due)
      g.arco(
        (t) => tentacolo(d,t),
        12,
        0xd04263,
        M.salume,
        22,
        7,
      );
  },
  nduja(g) {
    innesta(g, 1, () => {
      for (const d of due) cornetto(g, [d * 39, -12, -7], [0.17, d * 0.54, -d * 0.2], 26);
      g.corda(
        [
          [-39, -69, 23],
          [-22, -83, 38],
          [0, -79, 42],
          [27, -82, 38],
          [38, -64, 23],
        ],
        4,
        0x621714,
        M.gomma,
        7,
      );
      goccia(g, [4, -92, 40], 12, 21, 0xff7d18, M.luce);
    });
  },
  gelato(g) {
    innesta(g, 1, () => {
      for (let d of due) goccia(g, [d * 51, 9, -8], 12, 27, d < 0 ? rosa : menta);
      waffle(g, [-74, 80, -66], [-0.3, -0.72, 0.12], 40);
      ciliegia(g, [21, 129, -40], 17);
    });
  },
  prosecco(g) {
    // Coppa d'ottone, cannucce e perle d'aria.
    innesta(g, 1, () => {
      g.cilindro([-6, -40, 57], 35, 22, 0x408569, M.vetro, 'z', 18, 5);
      for (let i = 0; i < 7; i++) {
        const r = 8 + i * 1.41;
        g.oliva(
          [-55 + 11 * cos(i * 2), -41 + 14 * i, 24 - 9 * sin(i * 1.6)],
          [r, r, r],
          i % 2 ? 0xffd86c : 0x7fdfc8,
          M.vetro,
          12,
        );
      }
    });
    tasto(g, [0, -41, 70], [], 23, miele);
  },
  miele(g) {
    // Ape regina sul vasetto.
    g.oliva([0, -29, 51], [29, 40, 26], miele, M.smalto, 17);
    for (let j = 0; j < 2; j++) g.cilindro([0, -38 - j * 15, 51], 28 - j * 3, 10, nero, M.gomma, 'y', 15);
    for (let d of due) petalo(g, [d * 34, -21, 53], [0.21, 0, -d * 1.12], 32, 0xb0e9e6, M.vetro);
    occhi(g, [0, -16, 72], 11);
    goccia(g, [41, -84, 45], 10, 27, miele, M.liquido);
  },
  mozzarella(g) {
    innesta(g, 1, () => {
      for (let i = 0; i < 6; i++)
        g.locale([0, -71, -47], [(i * TAU) / 6, 0, 0], () => {
          petalo(g, [0, 57, 0], [0.01, 0.27, 1.25], 26, basilico, M.foglia);
          g.oliva([0, g.uso === 5 && i % 3 === 0 ? 51.6 : 61, 18], [10, 11, 10], rubino, M.frutta, 11);
        });
    });
  },
  uovo(g) {
    innesta(g, 1, () => {
      occhi(g, [0, -67, 10], 10);
      for (const d of due)
        g.corda(
          [
            [d * 3, -55, 15],
            [d * 23, -47, 8],
          ],
          3,
          nero,
          M.gomma,
          5,
        );
      g.corda(
        [
          [0, -81, 11, 13],
          [0, -86, 35, 1],
        ],
        7,
        miele,
        M.smalto,
        7,
      );
      forma(g, 'cresta', [0, -15, -37], [17, 24, 72], rubino, M.crema, [0, 1.34, 0.29], true);
    });
  },
  farina(g) {
    innesta(g, 1, () => {
      for (const d of due) spiga(g, [d * 29, -17, -49], 61, [0, 0, -d * 0.41]);
      fiocco(g, [0, -39, -1], [0.05, -0.21, -0.28], 44, 0x4b89a3);
    });
  },
  burrata(g) {
    innesta(g, 1, () => {
      for (const d of due) petalo(g, [d * 31, -5, -51], [0.01, 0.12, -d * 1.244], 40, basilico, M.foglia);
      for (let i = -1; i <= 1; i++) goccia(g, [i * 22, -75, 11 - i * i * 4], 10, 36 + i * 8, 0xfff8e3);
      occhi(g, [-4, -52, 13], 13, [-0.33, 0, 0.06]);
    });
  },
  gazzosa(g) {
    innesta(g, 1, () => {
      fetta(g, [-26, -65, -4], [0, -0.62, 0.17], 42, 0xffdf34, 0x8db615);
      g.corda(
        [
          [17, 5, -51],
          [30, 60, -69],
          [48, 74, -63],
          [69, 78, -53],
        ],
        5,
        rubino,
        M.rosso,
        8,
      );
    });
  },
  anguria(g) {
    innesta(g, 1, () => {
      // La polpa a vista è un quadrante con i semi come numeri.
      g.locale([-24, -42, 20], [0.02, -0.256, -0.18], () => {
        g.cilindro([0, 0, -5], 59, 14, panna, M.mollica, 'z', 22, 2);
        g.cilindro([0, 0, 3], 51, 6, 0xe53233, M.pomodoro, 'z', 52);
        for (let i = 0; i < 12; i++)
          g.locale([0, 0, 6], [0, 0, (i * TAU) / 12], () =>
            g.oliva([0, 42, 0], [3.8, 7, 2.3], nero, M.gomma, 7),
          );
        g.corda(
          [
            [-17, 18, 8],
            [0, 0, 8],
            [16, 30, 8],
          ],
          3.4,
          panna,
          M.avorio,
          7,
        );
      });
    });
  },

  undici(g) {
    // La guardia della spada è una moneta con le olive incastonate.
    tasto(g, [-22, -102, -122], sx, 46, miele);
    for (let i = 0; i < 6; i++)
      g.oliva(
        [-33, -102 + 34 * cos((i * TAU) / 6), -122 + 34 * sin((i * TAU) / 6)],
        [9, 8, 9],
        i % 2 ? 0x573314 : 0x77901c,
        M.frutta,
        10,
      );
  },
  tornio(g) {
    innesta(g, 2, () => {
      g.cilindro([0, -34, -351], 37, 24, LEGNO, M.legno, 'z', 17, 4);
      for (let i = 0; i < 3; i++)
        g.locale([0, -34, -331], [0, 0, (i * TAU) / 3], () =>
          cavatappo(g, [0, 18, 0], [0, 0.12, -0.38], 12, 1.58, 46, miele, M.ottone),
        );
    });
    tasto(g, [-61, -46, -56], sx, 26, rubino);
  },
  mattarello(g) {
    innesta(g, 2, () => {
      g.locale([0, -139, 34], [0.27, 0, 0], () => {
        g.arco(
          (t) => [56 * sin(t * TAU * 2.8), 56 * cos(t * TAU * 2.8), -380 + 240 * t],
          9,
          farina,
          M.pasta,
          71,
          7,
        );
        for (let j = 0; j < 3; j++)
          forma(
            g,
            'fiocco',
            [0, 57, -333 + j * 88],
            [34, 38, 56],
            j % 2 ? rubino : menta,
            M.pasta,
            [-1.44, 0.37, 0],
            true,
          );
      });
    });
  },
  padella(g) {
    // Il tuorlo si accorge di essere in padella.
    innesta(g, 1, () =>
      g.locale([0, -139, 34], [0.315, 0, 0], () =>
        g.locale([0, 10, -338], [0, 0, 0.476], () =>
          g.locale([0, -15, 0], [-PI / 2, 0, 0.1], () => {
            occhi(g, [-23, 23, 26], 12, [0, 0, -0.03], 1);
            g.oliva([-22, -1, 24], [8, 10, 3], nero, M.gomma, 9);
            for (let d of due)
              g.arco((t) => [d * 47 + 8 * sin(t * 12), -42 + t * 73, 11], 6, 0xc6401e, M.salume, 18, 7);
          }),
        ),
      ),
    );
  },
  cinque(g) {
    innesta(g, 1, () =>
      g.locale([0, -139, 34], [0.39, 0, 0], () => {
        for (let j = 0; j < 5; j++) {
          const a = (j - 2) * 0.56;
          g.cilindro([76 * sin(a), 76 * cos(a), -162 + j * 8], 19, 24, 0xa9bc42, M.frutta, 'z', 11, 5);
          g.oliva([76 * sin(a), 76 * cos(a), -147 + j * 8], [13, 14, 9], 0x667226, M.frutta, 9);
        }
        g.anello([0, 0, -286], 87, 9, menta, M.smalto, 'z', 24, 6);
      }),
    );
  },
  sondaggio(g) {
    // Una mano di legno che sta già per votare.
    g.corda(
      [
        [68, -96, -84],
        [98, -49, -42],
        [97, 7, -56],
      ],
      7,
      ORO,
      M.ottone,
      8,
    );
    g.oliva([96, 11, -52], [23, 26, 12], 0xd58139, M.legno, 11);
    for (let j = -1; j <= 2; j++)
      g.cilindro(
        [89 + j * 10, 33 + (j === 0 ? 11 : 0), -53],
        5.4,
        j === 0 ? 45 : 20,
        0xe9964e,
        M.legno,
        'y',
        9,
        4,
      );
    g.corda(
      [
        [88, 14, -52],
        [75, 28, -52],
      ],
      7,
      0xd18d46,
      M.legno,
      7,
    );
  },
  cucchiaio(g) {
    g.locale([0, -139, 34], [0.38, 0, 0], () =>
      g.locale([0, 0, -402], [0, 0, 0.375], () => {
        g.oliva([0, -7, 0], [69, 13, 79], 0xc63413, M.crema, 17);
        for (let j = 0; j < 3; j++)
          g.oliva([36 * cos(j * 2.1), 1, 43 * sin(j * 2.1)], [24, 22, 27], 0x793219, M.carne, 13);
        petalo(g, [-13, 18, -12], [-1.16, 0.38, -0.8], 34, basilico, M.foglia);
        goccia(g, [-76, -34, 14], 13, 28, 0xbd381b);
      }),
    );
  },
  mucca(g) {
    g.cilindro([0, 5, 16], 41, 18, 0xe9959a, M.salume, 'z', 17, 6);
    for (let d of due) g.oliva([d * 17, 5, 27], [7, 11, 6], nero, M.pelle, 11);
    occhi(g, [0, 48, 11], 13, [0, 0, 0.09]);
    for (let d of due) petalo(g, [d * 85, 62, -69], [0, 0, -d * 1.77], 47, 0xc3865d, M.pelle);
  },
  forno(g) {
    // Parete sinistra, cestino della legna e ciuffo di fiamme.
    for (let j = 0; j < 3; j++)
      g.cilindro([-133, -80 + j * 24, -123], 16, 220, j === 1 ? 0xac582d : 0x67411f, M.legno, 'z', 10, 3);
    innesta(g, 2, () => {
      for (let j = -1; j <= 1; j++)
        goccia(g, [j * 19, -52, 70], 12, j ? 25 : 39, j ? 0xff7217 : 0xffce3b, M.luce, [0, 0, j * 0.28]);
    });
  },
  sagra(g) {
    innesta(g, 2, () => {
      g.arco((t) => [-110 + 220 * t, 78 - 22 * sin(PI * t), 55], 2.3, panna, M.tessuto, 18, 6);
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * 31,
          y = 77 - 22 * sin(((j + 0.5) * PI) / 7);
        g.corda(
          [
            [x, y, 55, 14],
            [x, y - 37, 57, 0.6],
          ],
          1,
          [menta, farina, rubino][j % 3],
          M.tessuto,
          4,
        );
        g.oliva([x, y + 3, 54], [6, 7, 6], miele, M.luce, 7);
      }
    });
    for (let d of due) g.cilindro([d * 84, -79, 37], 34, 16, LEGNO, M.legno, 'z', 16, 3);
  },
  cinta(g) {
    innesta(g, 1, () => {
      // Un elmetto da fattoria di vera paglia.
      g.cilindro([0, 72, -13], 76, 9, 0xe5ae47, M.tessuto, 'y', 23, 3);
      g.cilindro([0, 87, -13], 46, 36, 0xf1bb51, M.tessuto, 'y', 20, 4);
      g.anello([0, 83, -13], 46, 6, rubino, M.rosso, 'y', 21, 6);
      petalo(g, [-49, 97, -18], [0.08, -0.3, 0.75], 36, basilico, M.foglia);
    });
  },
  viola(g) {
    innesta(g, 1, () => {
      // Una grossa mora con colature di vernice al posto del manicotto.
      for (let j = 0; j < 10; j++) {
        const t = j * 2.4,
          r = 11 * Math.sqrt(j);
        acino(
          g,
          [r * cos(t) - 7, -112 + r * sin(t), 23 - 3 * (j % 3)],
          17,
          j % 2 ? 0xa13eb2 : 0x602379,
          t,
          true,
        );
      }
      pampinoViola(g);
      goccia(g, [-16, -159, 27], 9, 27, 0xad47cf, M.liquido);
    });
  },
  fionda(g) {
    innesta(g, 1, () => {
      occhi(g, [0, -7, 97], 8);
      petalo(g, [16, 14, 78], [0.28, 0, -0.75], 16, basilico, M.foglia);
    });
    fiocco(g, [-81, 1, -44], [0.18, 0.26, 0.27], 24, rubino);
  },
  chianti(g) {
    for (let d of due) spiga(g, [d * 65, -53, -81], 68, [0.15, 0.22, -d * 0.47]);
    g.locale([0, -99, -84], [-0.38, 0, 0], () => {
      g.anello([0, 140, 0], 22.73, 2.41, panna, M.tessuto, 'y', 22, 6);
      fiocco(g, [0, 141, 25], [0, 0, -0.14], 42, rubino);
      for (const d of due)
        g.corda(
          [
            [0, 141, 20],
            [d * 19, 118, 23],
            [d * 36, 88, 19],
          ],
          3,
          panna,
          M.tessuto,
          7,
        );
    });
  },
  balestra(g) {
    // Spaghetto arrotolato e pomodorini alla cintura.
    for (let d of due) {
      g.corda(
        [
          [d * 13, -29, -118],
          [d * 54, -17, -118],
          [d * 63, 2, -102],
        ],
        5,
        farina,
        M.pasta,
        8,
      );
      ciliegia(g, [d * 63, 0, -101], 19);
    }
    innesta(g, 1, () =>
      forma(g, 'pinna', [0, -10, -42], [21, 45, 55], basilico, M.foglia, [1.44, 0, 0], true),
    );
  },
  brodo(g) {
    // Due alette sulla corona del coperchio.
    innesta(g, 2, () => {
      for (let d of due)
        forma(g, 'pinna', [d * 92, 62, -79], [19, 34, 50], miele, M.smalto, [0, 0.05, -d * 0.95], true);
    });
    innesta(g, 1, () => {
      for (let d of due) goccia(g, [d * 37, -61, 16], 13, 22, 0xa95c2e, M.crema);
    });
  },
};
function pampinoViola(g) {
  forma(g, 'pampino', [-21, -72, 20], [31, 31, 26], basilico, M.foglia, [-0.33, 0.12, 0.66], true);
}
export function arricchisci(g) {
  menu[g.w.key]?.(g);
}
