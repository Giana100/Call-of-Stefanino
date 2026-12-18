import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
import {
  fascia,
  manico,
  spago,
  bollo,
  latta,
  pacco,
  marchio,
  presa,
  sigillo,
  bottiglia,
} from './Cucina.js';
import { seme } from './Ingredienti.js';
const { PI, max, min, sin, cos, sqrt } = Math;
function pistacchio(g) {
  g.end = -231;
  manico(g, [0, -132, -12], 119, 22, 0x708443, M.smalto);
  g.gruppo(1, () =>
    g.oliva(
      [0, -38, -89],
      [72, 73, 146],
      0x89a341,
      M.frutta,
      44,
      (a, z) => 1 + 0.023 * sin(a * 7 + 0.056 * z),
    ),
  );
  for (const sign of [-1, 1]) {
    g.gruppo(sign < 0 ? 0 : 2, () =>
      g.locale([sign * 50, -33 + sign * 14, -85], [0, -sign * 0.22, sign * 0.052], () => {
        g.oliva(
          [0, 0, 0],
          [24, 69, 149],
          0xd4ac6c,
          M.crosta,
          44,
          (a, z) => 1 + 0.018 * sin(a * 13 + 0.018 * z),
        );
        g.oliva([-sign * 4, 0, 0], [21, 67, 145], 0xf7da95, M.mollica, 34);
        if (g.mid)
          g.arco((t) => [0, 65 * sin(t * TAU), 142 * cos(t * TAU)], 3.6, 0xffdfab, M.crosta, 54, 7);
        if (g.hi)
          for (let j = -3; j <= 3; j++)
            g.arco(
              (t) => [sign * 21.4 * sin(PI * t), j * 16 * sin(t * PI), 130 * cos(t * PI)],
              1.42,
              0xd8b36d,
              M.crosta,
              27,
              5,
            );
      }),
    );
  }
  fascia(g, [0, -32, -81], 84, 64);
  for (let j = 0; j < 5; j++)
    seme(g, [-66, -1, -95 - j * 20], 13, j % 2 ? 0x739542 : 0xb3bd53, 'pistacchio');
  g.gruppo(2, () => {
    for (let i = -1; i <= 1; i++) seme(g, [i * 19, 21, -56 + i * 8], 14, 0x899c45, 'pistacchio');
  });
}
function ceci(g) {
  g.end = -208;
  manico(g, [0, -126, 1], 119, 23);
  g.locale([0, -65, -67], [0, -PI * 0.54, 0], () => latta(g, [0, 0, 0], 61, 105, 0xb66c37, true, true));
  g.gruppo(1, () => {
    for (let i = 0; i < (g.hi ? 37 : g.mid ? 14 : 5); i++) {
      const a = i * 2.4,
        d = 45 * sqrt(i / (g.hi ? 37 : g.mid ? 14 : 5));
      g.oliva(
        [d * cos(a), -6 - 13 * (d / 45) ** 2, -67 + d * sin(a)],
        [13, 12, 12.5],
        i % 2 ? 0xb76827 : 0xe4a258,
        M.crosta,
        13,
        (t, h) => 1 + 0.131 * sin(3 * t + h * 0.13),
      );
    }
  });
  g.cilindro([0, -53, -161], 41, 96, ORO, M.ottone, 'z', 12, 2);
  g.tubo([0, -53, -209], 36, 27, 14, 0x774027, M.inox);
  g.gruppo(2, () => {
    g.cilindro([0, -58, 37], 19, 104, ACCIAIO, M.inox);
    g.cilindro([0, -58, 89], 29, 27, LEGNO, M.legno, 'z', 18, 4);
    for (const j of [-1, 1]) g.oliva([j * 30, -58, 89], [18, 11, 10], LEGNO, M.legno, 14);
  });
  if (g.mid) g.arco((t) => [65 + 27 * sin(t * PI), -68 - 50 * cos(t * PI), -65], 4, ORO, M.ottone);
}
function spicchi(g) {
  g.end = -209;
  manico(g, [0, -148, -8], 128, 24, 0x486736, M.smalto);
  g.gruppo(1, () => {
    g.giro(
      [0, -35, -68],
      [
        [-125, 0],
        [-119, 49],
        [-102, 71],
        [-65, 84],
        [-16, 92],
        [21, 91],
        [58, 85],
        [77, 77],
        [78, 0],
      ],
      0xe47c12,
      M.frutta,
      'z',
      54,
      (t) => 1 - 0.035 * cos(6 * t),
    );
    g.cilindro([0, -35, 11], 76, 3, 0xfce2ad, M.mollica, 'z', 46);
    for (let i = 0; i < 6; i++)
      g.locale([0, -35, 14], [0, 0, (TAU * i) / 6], () => {
        for (let n = 0; n < 6; n++) {
          const y = 11 + n * 9.4;
          g.oliva([0, y, 0], [Math.min(y * 0.59, 26), 10, 7], i % 2 ? 0xea7610 : 0xf6a42a, M.liquido, 14);
        }
        if (g.mid)
          for (let j = 0; j < 14; j++) {
            const y = 22 + (38 * (j % 5)) / 4;
            g.oliva(
              [y * 0.356 * (Math.floor(j / 5) - 1), y, 6.54],
              [2.6, 7, 1.9],
              j % 2 ? 0xfeb23c : 0xf69b20,
              M.frutta,
              9,
            );
          }
      });
    g.oliva([0, -35, 20], [13, 13, 4], CREMA, M.mollica);
  });
  g.cilindro([0, -35, -197], 28, 25, 0x6b702d, M.foglia, 'z', 21, 4);
  g.gruppo(2, () => {
    g.corda(
      [
        [0, 49, -61],
        [-15, 84, -62],
        [-45, 90, -45],
      ],
      4,
      0x585524,
      M.legno,
    );
    g.locale([-33, 80, -55], [0.28, 0.62, -0.4], () =>
      g.oliva([0, 0, 0], [48, 5, 21], 0x548332, M.foglia, 23),
    );
  });
  g.locale([-91, 23, -38], [0, -PI * 0.5, 0.18], () => sigillo(g, [0, 0, 0], [0, 0, 0.11], 65));
  if (g.mid)
    for (let i = 0; i < 2; i++)
      g.anello([0, -35, -74 + i * 12], 86 + i * 2.1, 2.7, ORO, M.ottone, 'z', 52, 8);
  g.locale([31, 73, -67], [0, 0.24, -0.56], () => g.oliva([0, 0, 0], [39, 5, 16], 0x3f6c20, M.foglia, 19));
}
function cannolo(g, due) {
  g.end = -261;
  for (const sign of due ? [-1, 1] : [1]) {
    const x = due ? sign * 117 : 0;
    g.gruppo(due && sign < 0 ? 2 : 0, () =>
      g.locale([x, -32, -96], [0.01, due ? sign * 0.097 : 0, sign * 0.032], () => {
        manico(g, [0, -101, 88], 134, 20, 0x854521, M.legno);
        g.tubo([0, 0, 0], 55, 47, 247, 0xb16123, M.crosta, 'z', 42);
        g.arco((t) => [54 * cos(3.1 * t), 54 * sin(3.1 * t), -118 + 231 * t], 5, 0xd3823e, M.crosta, 37, 7);
        if (g.mid)
          for (let i = 0; i < (g.hi ? 86 : 17); i++) {
            const a = g.rnd() * TAU,
              z = 231 * g.rnd() - 115,
              r = 2 + g.rnd() * 4.5;
            g.oliva(
              [53 * cos(a), 53 * sin(a), z],
              [r, r, r * 1.18],
              i % 2 ? 0xd98438 : 0xe1a951,
              M.crosta,
              8,
            );
          }
        fascia(g, [0, 0, 0], 60, 94);
        g.gruppo(due && sign < 0 ? 2 : 1, () => {
          for (const j of [-1, 1]) {
            g.oliva(
              [0, 0, 117 * j],
              [47, 47, 48],
              0xffedcd,
              M.crema,
              33,
              (a, z) => 1 + 0.081 * sin(7 * a + z * 0.087),
            );
            if (g.mid)
              for (let i = 0; i < (g.hi ? 39 : 13); i++) {
                const a = i * 2.39,
                  h = g.rnd() * 1.39,
                  s = 46 * sin(h);
                g.scatola(
                  [s * cos(a), s * sin(a), j * (117 + 47 * cos(h))],
                  [7, 6, 7],
                  i % 4 ? 0x809038 : 0x4e291a,
                  M.frutta,
                  1.76,
                );
              }
            g.oliva([0, 0, j * 161], [16, 15, 13], j === 1 ? 0xad2013 : 0xcc512a, M.frutta, 20);
          }
        });
      }),
    );
  }
}
function pinoli(g) {
  g.end = -318;
  manico(g);
  g.giro(
    [0, -57, -132],
    [
      [-184, 0],
      [-181, 26],
      [-128, 37],
      [-41, 52],
      [46, 55],
      [137, 45],
      [172, 17],
      [177, 0],
    ],
    0x82522c,
    M.legno,
  );
  g.gruppo(1, () => {
    for (let i = 0; i < (g.hi ? 7 : g.mid ? 6 : 3); i++) {
      const n = g.hi ? 11 : g.mid ? 8 : 5;
      for (let j = 0; j < n; j++) {
        const q = ((j + 0.5 * (i % 2)) * TAU) / n,
          d = 37 + 20 * sin((PI * i) / 8);
        g.locale([0, -57, 20 - i * (g.mid ? 29 : 69)], [0, 0, q], () => {
          g.locale([0, d, 0], [0.5, 0, 0], () =>
            g.oliva([0, 0, 0], [19, 13, 28], j % 2 ? 0x9c6432 : 0xa87532, M.legno, g.hi ? 12 : 9),
          );
        });
      }
    }
  });
  fascia(g, [0, -57, -175], 66, 77);
  g.gruppo(2, () => {
    for (let i = 0; i < 4; i++) seme(g, [(i - 1.5) * 14, -13, -230], 8, CREMA, 'pinolo');
  });
  bollo(g, [0, -57, 48], 34);
}
export const leggere = {
  pistacchio,
  ceci,
  spicchi,
  cannolo: (g) => cannolo(g, false),
  doppi: (g) => cannolo(g, true),
  pinoli,
};

function pastina(g) {
  g.end = -361;
  g.scatola([0, -89, -14], [67, 42, 121], 0x792f1e, M.legno, 12);
  manico(g);
  presa(g, -229, -119, 108, 17);
  g.locale([0, -30, -83], [0, -0.41, -0.03], () => {
    g.gruppo(1, () => {
      g.locale([0, 0, 0], [0, 0.41, 0.03], () => {
        g.giro(
          [0, 0, 0],
          [
            [-67, 0],
            [-62, 53],
            [-43, 76],
            [43, 76],
            [58, 59],
            [62, 0],
          ],
          0xffb220,
          M.pasta,
          'z',
          g.hi ? 50 : 40,
          (a) => 0.81 + 0.21 * sin(5 * a),
        );
        g.cilindro([0, 0, 56], 38, 9, 0xfece50, M.pasta, 'z', 20, 2);
      });
    });
    for (const j of [-1, 1]) g.scatola([j * 58, -113, 0], [16, 69, 88], ROSSO, M.rosso, 5);
  });
  g.cilindro([0, -71, -235], 49, 221, 0xd9a449, M.ottone, 'z', 17, 5);
  g.gruppo(2, () => {
    for (let j = 0; j < 6; j++) {
      g.locale([0, -71, 0], [0, 0, (j * PI) / 3], () =>
        g.cilindro([31, 0, -295], 13, 123, 0xdfb363, M.pasta, 'z', 14, 2),
      );
    }
    for (const z of [-261, -336]) g.anello([0, -71, z], 49, 5, ACCIAIO, M.inox, 'z', 28, 7);
  });
  for (let i = 0; i < (g.hi ? 14 : g.mid ? 7 : 3); i++) {
    const x = i % 2 ? 1 : -1,
      y = i * 19.1;
    const r = 8 + (i % 3) * 2;
    g.giro(
      [x * 17, -18, -142 - y * 0.71],
      [
        [-4, r * 0.25],
        [-3, r],
        [3, r],
        [4, r * 0.25],
        [-4, r * 0.25],
      ],
      0xf7c65f,
      M.pasta,
      'y',
      30,
      (a) => 0.8 + 0.21 * cos(5 * a),
    );
  }
}
function spuma(g) {
  g.scatola([0, -84, 16], [48, 37, 52], 0x9c6a37, M.ottone, 7);
  g.end = -386;
  manico(g, [0, -139, 28], 148, 19, 0x7b2621, M.rosso);
  g.gruppo(1, () => bottiglia(g, [0, -48, -116], 333, 66, 0x9a5514));
  g.gruppo(2, () => {
    g.giro(
      [0, -48, -264],
      [
        [-67, 0],
        [-67, 19],
        [-46, 19],
        [-25, 38],
        [5, 38],
        [12, 31],
        [12, 0],
      ],
      ACCIAIO,
      M.inox,
    );
    g.corda(
      [
        [0, -48, -330],
        [0, -48, -353],
        [0, -35, -372],
        [0, -30, -385],
      ],
      13,
      ACCIAIO,
      M.inox,
      16,
    );
    g.corda(
      [
        [0, -51, -260],
        [0, 14, -267],
        [0, 39, -254],
        [0, 54, -212],
        [0, 57, -161],
      ],
      9,
      ACCIAIO,
      M.inox,
      16,
    );
    g.scatola([0, 56, -176], [27, 17, 76], ROSSO, M.rosso, 8);
  });
  g.arco(
    (t) => [-57 - 24 * sin(PI * t), -41 - 64 * sin(t * PI), -226 + 149 * t],
    8.6,
    ORO,
    M.ottone,
    28,
    13,
  );
  if (g.hi)
    for (let i = 0; i < 63; i++) {
      const z = -180 + g.rnd() * 186,
        theta = g.rnd() * PI,
        r = 1.14 + g.rnd() * 2.7;
      g.oliva([65.5 * cos(theta), 65.5 * sin(theta) - 48, z], [r, r, r], 0xf2da7a, M.vetro, 8);
    }
}
function compact(g) {
  g.end = -242;
  manico(g, [0, -130, 10], 126, 21, 0x532940, M.pelle);
  g.gruppo(1, () => pacco(g, [0, -28, -45], [110, 114, 121], 0));
  g.gruppo(2, () => {
    for (let i = 0; i < 6; i++) {
      g.scatola(
        [0, -38, -115 - i * 19],
        [96 - i * 7, 89 - i * 7, 18],
        i % 2 ? 0x57273b : 0x903955,
        M.carta,
        5.6,
      );
    }
    g.tubo([0, -38, -224], 23, 14, 38, ORO, M.ottone);
  });
  g.scatola([0, 34, -57], [93, 9, 96], 0x673442, M.pelle, 3);
  for (let j = 0; j < (g.hi ? 34 : g.mid ? 13 : 5); j++) {
    const r = 39 * sqrt(g.rnd()),
      t = j * 2.4;
    seme(
      g,
      [r * cos(t), 39 + 0.43 * (42 - r), -59 + r * sin(t)],
      12,
      j % 3 ? 0x522a40 : 0x8d425b,
      'uvetta',
    );
  }
  g.corda(
    [
      [36, 49, -42],
      [47, 71, -71],
      [31, 79, -90],
    ],
    2.74,
    LEGNO,
    M.legno,
  );
}
function fagiolino(g) {
  g.end = -397;
  manico(g, [0, -150, 10], 146, 19, 0x5e7935, M.smalto);
  for (let i = 0; i < (g.mid ? 9 : 5); i++) {
    const a = i * 2.399,
      rx = 43 * cos(a),
      ry = 41 * sin(a);
    g.gruppo(i === 0 ? 2 : 1, () => {
      g.arco(
        (t) => [
          rx * (0.58 + 0.71 * t) + 14 * sin(t * 6 + a),
          -61 + ry * (1 - 0.18 * t) + 24 * cos(t * 3.7 + a * 0.51),
          43 - 418 * t + i * 3,
          2 + 17 * (1 - Math.pow(2 * t - 1, 6)) * (0.962 + 0.11 * sin(t * 53)),
        ],
        15,
        i % 2 ? 0x658837 : 0x84a43c,
        M.foglia,
        40,
        13,
      );
      if (g.mid)
        g.arco(
          (t) => [
            rx * 0.58 + 14 * sin(a) - 13 * t,
            -61 + ry + 24 * cos(a * 0.51) + 14 * t,
            42 + i * 3 + 14 * t,
            3 - t,
          ],
          4,
          0x476231,
          M.foglia,
          7,
          6,
        );
    });
  }
  fascia(g, [0, -61, -92], 73, 118);
  spago(g, [0, -57, -288], 58, 2);
  if (g.hi)
    for (let i = 0; i < 9; i++) g.oliva([-51, -2, -217 - i * 14], [12, 7, 8], 0xb6bf55, M.foglia, 12);
}
function riso(g) {
  g.scatola([0, -105, -27], [83, 41, 149], 0x996532, M.legno, 11);
  g.end = -342;
  manico(g, [0, -157, 10], 129, 25, 0x964929, M.legno);
  latta(g, [0, -40, -106], 87, 164, 0xd3b176, true, true);
  for (let j = 0; j < 3; j++) {
    const x = 35 * (j - 1);
    g.tubo([x, -66, -236], 17, 12, 208 - j * 18, 0xd4ac6b, M.legno, 'z', 23);
    if (g.mid)
      for (let k = 0; k < 4; k++) g.anello([x, -66, -211 - k * 27], 17, 2.2, LEGNO, M.legno, 'z', 16, 6);
  }
  g.gruppo(1, () => {
    g.oliva([0, 29, -107], [77, 34, 77], 0xffeac4, M.mollica, 24);
    for (let i = 0; i < (g.hi ? 159 : g.mid ? 28 : 4); i++) {
      const r = 74 * sqrt(g.rnd()),
        a = i * 2.4;
      g.locale(
        [r * cos(a), 29 + 33 * sqrt(1 - (r * r) / (77 * 77)), -107 + r * sin(a)],
        [0.03, a * 0.56, 0.13],
        () => seme(g, [0, 0, 0], 4.3, i % 2 ? 0xffedca : 0xf9eccc, 'riso'),
      );
    }
  });
  g.gruppo(2, () => {
    for (const i of [1, -1])
      g.locale([36, 65, -107], [0.33, 0.04, i * 0.21], () =>
        g.cilindro([0, -9, i * 9], 4.71, 168, 0x8e351f, M.legno, 'y', 13, 2),
      );
  });
}
function popcorn(g) {
  g.scatola([0, -115, -24], [54, 36, 136], ACCIAIO, M.inox, 9);
  g.end = -306;
  manico(g, [0, -172, -1], 129, 21, 0xac2422, M.rosso);
  g.locale([0, -26, -87], [0, -0.176, 0], () => {
    g.giro(
      [0, 0, 0],
      [
        [-99, 0],
        [-99, 63],
        [86, 88],
        [91, 88],
        [91, 80],
        [26, 74],
        [26, 0],
      ],
      CREMA,
      M.carta,
      'y',
      32,
    );
    for (let j = 0; j < 12; j++)
      g.locale([0, 0, 0], [0, (TAU * j) / 12, 0], () => {
        g.locale([0, -3, 75], [0.129, 0, 0], () => g.scatola([0, 0, 0], [18, 184, 6], ROSSO, M.rosso, 1));
      });
    g.anello([0, 87, 0], 87, 4, CREMA, M.avorio, 'y', 33);
  });
  g.gruppo(1, () => {
    g.oliva([0, 52, -86], [78, 34, 79], CREMA, M.mollica, 29);
    for (let i = 0; i < (g.hi ? 35 : g.mid ? 17 : 7); i++) {
      const a = i * 2.4,
        d = 74 * sqrt(g.rnd()),
        p = [d * cos(a), 64 + (75 - d) * 0.49, -86 + d * sin(a)];
      g.oliva(p, [15, 16, 14], 0xffe197, M.mollica, 13);
      if (g.mid)
        for (let j = 0; j < 2; j++)
          g.oliva(
            [p[0] + 11 * cos(a + j), p[1] + 8, p[2] + 11 * sin(a + j)],
            [9, 9, 11],
            0xffedba,
            M.mollica,
            10,
          );
    }
  });
  g.cilindro([0, -57, -211], 46, 138, ROSSO, M.rosso);
  g.gruppo(2, () => {
    g.giro(
      [0, -57, -265],
      [
        [-44, 31],
        [-44, 57],
        [-40, 62],
        [-34, 53],
        [-3, 41],
        [12, 41],
        [12, 34],
        [-44, 31],
      ],
      ACCIAIO,
      M.inox,
    );
    g.anello([0, -57, -305], 57, 4.7, ORO, M.ottone);
  });
}
export const automatiche = { pastina, spuma, compact, fagiolino, riso, popcorn };
