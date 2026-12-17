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
import { seme, pane, forma, salume, tortello } from './Ingredienti.js';
import { telaio } from './Primi.js';
const { PI, max, min, sin, cos, sqrt } = Math;
function forno(g, l, r, mode) {
  telaio(g, -152, 432, -154);
  presa(g, -266, -168);
  g.giro(
    [0, -43, -157],
    [
      [-l * 0.5, r * 0.85],
      [-l * 0.5, r * 1.14],
      [-l * 0.5 + 14, r * 1.09],
      [-l * 0.5 + 26, r],
      [l * 0.5 - 11, r],
      [l * 0.5, r * 0.97],
      [l * 0.5, r * 0.91],
      [l * 0.5 - 12, r * 0.86],
      [-l * 0.5, r * 0.85],
    ],
    mode === 0 ? 0x8f4427 : 0x6f2426,
    M.smalto,
    'z',
    18,
  );
  for (const z of [-157 - l * 0.386, -154 + l * 0.424]) {
    g.anello([0, -43, z], r, 5.3, ACCIAIO, M.inox, 'z', 36);
    if (g.hi)
      for (let i = 0; i < 14; i++)
        g.oliva([r * cos((i * TAU) / 14), -43 + r * sin((i * TAU) / 14), z], [6, 6, 6], ORO, M.ottone, 10);
  }
  fascia(g, [0, -43, -85], r + 2, 119);
  g.gruppo(2, () => {
    g.scatola([0, -43 + r, -121], [38, 26, 124], 0x9e5d31, M.legno, 6.72);
    g.anello([0, -13 + r, -113], 25, 5.71, ORO, M.ottone);
    g.scatola([0, -15 + r, -116], [3.4, 39, 3.4], ACCIAIO, M.inox);
  });
}
function filone(g) {
  g.end = -542;
  forno(g, 369, 77, 0);
  g.gruppo(1, () => {
    pane(g, [0, -43, -234], 60, 632, 0xbf6c20, 6);
    for (const sign of [-1, 1])
      g.arco((t) => [sign * 53, 10 * t - 59, 42 + 22 * t], 4.2, 0xb08a61, M.crosta, 8);
  });
  g.gruppo(3, () => pane(g, [-146, -52, -247], 53, 484));
}
function baguette(g) {
  g.end = -836;
  forno(g, 412, 71, 1);
  g.gruppo(1, () => pane(g, [0, -41, -384], 61, 909, 0xd68932, 12));
  g.tubo([0, -41, -481], 69, 61, 158, 0x8f5c2e, M.legno, 'z', 10);
  for (const z of [-435, -529]) g.anello([0, -41, z], 68, 4.1, ORO, M.ottone);
  for (const i of [-1, 1]) {
    g.scatola([i * 71, -41, -218], [9, 41, 313], 0x91492e, M.legno, 7);
    if (i === -1) marchio(g, [-78, -41, -192], 124, [0, -PI / 2, 0]);
  }
}
function guidato(g) {
  g.end = -464;
  telaio(g, -162, 418, -136);
  presa(g, -212, -162);
  g.cilindro([0, -67, -183], 56, 435, 0xd5bc86, M.ottone, 'z', 12, 11);
  g.gruppo(1, () =>
    g.locale([0, 2, -260], [0, PI / 4, 0.026], () => {
      tortello(g, [0, 0, 0], 122);
      for (let j of [-1, 1]) {
        g.scatola([j * 113, 18, -21], [11, 69, 49], ROSSO, M.rosso, 6);
        g.anello([j * 113, 50, -26], 12, 3.6, ORO, M.ottone, 'x');
      }
    }),
  );
  g.cilindro([0, -67, -429], 37, 71, 0x6a7139, M.smalto);
  g.gruppo(2, () => {
    g.cilindro([0, 13, -21], 9, 81, ORO, M.ottone, 'y');
    g.locale([0, 54, -21], [-0.72, 0.76, 0], () => {
      g.giro(
        [0, 0, 0],
        [
          [-24, 0],
          [-16, 26],
          [0, 48],
          [5, 53],
          [6, 53],
          [-8, 30],
          [-18, 0],
        ],
        0xc88232,
        M.ottone,
      );
      g.cilindro([0, 0, 4], 3, 48, ACCIAIO, M.inox);
      g.oliva([0, 0, 31], [7, 7, 7], 0xf44413, M.luce);
    });
  });
  bollo(g, [0, -67, 36], 53);
  g.stampa([-57, -67, -66], 86, 62, [0, -PI / 2, 0], true, -58);
}
function mortadellina(g) {
  g.end = -491;
  forno(g, 409, 91, 1);
  g.gruppo(1, () => {
    salume(g, [0, -43, -196], 70, 617, 0xe09575, true, true, true);
    spago(g, [0, -43, -453], 62, 2);
  });
  g.arco((t) => [104 * cos(t * PI), -43 + 134 * sin(t * PI), -207], 6.1, ORO, M.ottone, 32, 11);
}
function raviolo(g) {
  g.end = -412;
  telaio(g, -151, 423, -139);
  presa(g, -233, -165);
  g.scatola([0, -85, -140], [184, 42, 406], 0xa76432, M.legno, 9);
  for (let i of [1, -1]) {
    g.scatola([i * 83, -32, -148], [24, 92, 425], 0xb57944, M.legno, 13);
    g.anello([i * 83, -36, -337], 51, 6, ORO, M.ottone, 'x');
  }
  g.gruppo(1, () =>
    g.locale([0, 18, -174], [0.357, 0.078, 0.082], () => tortello(g, [0, 0, 0], 121, true)),
  );
  g.gruppo(2, () => {
    g.cilindro([0, -23, -346], 17, 227, ACCIAIO, M.inox, 'x', 24);
    for (let i of [-1, 1])
      g.corda(
        [
          [i * 99, -23, -347],
          [i * 115, 29, -257],
          [i * 99, 61, -92],
          [i * 88, 15, -11],
        ],
        5.8,
        0x80401e,
        M.pelle,
      );
  });
  g.scatola([0, -53, 59], [178, 110, 21], LEGNO, M.legno, 7);
  g.stampa([0, -50, 70.36], 131, 99);
  g.stampa([-96, -32, -111], 103, 74, [0, -PI / 2, 0], true);
}
export function dolce(g, p, r) {
  g.locale(p, [], () => {
    g.cilindro([0, 0, 0], r, r * 1.29, 0x9b4e29, M.carta, 'y', 44);
    g.oliva(
      [0, r * 0.53, 0],
      [r * 0.987, r * 0.786, r * 0.987],
      0xb95d27,
      M.crosta,
      37,
      (a, d) => 1 + 0.036 * sin(5 * a + d * 0.027),
    );
    if (g.mid)
      for (let i = 0; i < 32; i++)
        g.locale([0, 0, 0], [0, (TAU * i) / 32, 0], () =>
          g.scatola([0, 0, r], [2.11, r * 1.13, 2.14], 0xb97542, M.carta, 0.6),
        );
    for (let i = 0; i < (g.hi ? 135 : g.mid ? 34 : 6); i++) {
      const theta = g.rnd() * TAU,
        d = g.rnd() * 1.43,
        f = r * 0.974 * sin(d);
      g.oliva(
        [f * cos(theta), r * (0.54 + 0.785 * cos(d)), f * sin(theta)],
        [r * 0.058, r * 0.062, r * 0.059],
        i % 4 === 0 ? 0xed9735 : i % 4 === 1 ? 0xffd679 : 0x4b2821,
        M.frutta,
        8,
      );
    }
    g.stampa([0, 0, r + 3], r * 1.464, r * 1.09, [], false, r + 3);
    g.stampa([0, 0, -r - 3], r * 1.464, r * 1.09, [0, PI, 0], true, r + 3);
  });
}
function panettone(g) {
  g.end = -383;
  telaio(g, -142, 389, -157);
  presa(g, -244, -168);
  g.cilindro([0, -92, -151], 152, 36, 0x7d2118, M.rosso, 'y', 36, 5);
  g.gruppo(1, () => dolce(g, [0, -1, -151], 132));
  for (let j = 0; j < 4; j++)
    g.gruppo(2, () =>
      g.locale([0, -99, -151], [0, (TAU * j) / 4 + 0.57, 0], () => {
        g.giro(
          [0, 0, 133],
          [
            [-57, 23],
            [-48, 21],
            [-18, 11],
            [44, 17],
            [54, 0],
          ],
          ORO,
          M.ottone,
          'y',
        );
        g.anello([0, -54, 133], 23, 4, SCURO, M.inox, 'y');
      }),
    );
  g.corda(
    [
      [0, -107, -303],
      [0, -96, -328],
      [0, -52, -352],
      [0, -15, -376],
    ],
    9.79,
    ORO,
    M.ottone,
    14,
  );
}
function polpette(g) {
  g.end = -414;
  telaio(g, -147, 427, -129);
  presa(g, -237, -151);
  g.cilindro([0, -65, -158], 50, 436, 0x813424, M.smalto, 'z', 25, 7);
  g.gruppo(1, () => {
    for (let j = 0; j < 6; j++) {
      const z = -51 * j - 29;
      g.oliva([0, 1, z], [37, 34, 34], 0x9a4423, M.carne, 22, (a, y) => 1 + 0.074 * cos(5 * a + 0.26 * y));
      if (g.hi)
        for (let h = 0; h < 9; h++)
          g.oliva([26 * sin(h * 2.4), 23, z + 26 * cos(h * 2.4)], [3, 3, 3], 0x5c6322, M.foglia, 8);
    }
  });
  for (let j of [-1, 1])
    g.corda(
      [
        [j * 43, -62, -329],
        [j * 43, 7, -331],
        [j * 43, 8, 27],
        [j * 40, -62, 31],
      ],
      5,
      ACCIAIO,
      M.inox,
    );
  g.gruppo(2, () =>
    g.arco((t) => [50 * cos(t * 44), -65 + 50 * sin(t * 44), -267 - 143 * t], 5.75, ORO, M.ottone, 160, 9),
  );
  bollo(g, [0, -63, 66], 50);
  g.stampa([-52, -64, -95], 84, 62, [0, -PI / 2, 0], true, -52);
}
export function tegame(g, c = 0x9b4328, r = 116, verde = false) {
  latta(g, [0, -42, -116], r, 141, c, false, true);
  g.cilindro([0, 15, -116], r * 0.922, 14, verde ? 0x72752d : 0xb53a11, M.liquido, 'y', 44);
  for (let j = 0; j < (g.hi ? 93 : g.mid ? 28 : 5); j++) {
    const a = j * 2.4,
      d = g.rnd() * (r - 14),
      s = 3 + g.rnd() * 8;
    g.oliva(
      [sin(a) * d, 23, cos(a) * d - 116],
      [s, s * 0.71, s * 1.7],
      verde
        ? [0xa8934b, 0x596328, CREMA, 0xb9531d][j % 4]
        : [0xe6672b, 0xf7ce84, 0x708328, 0xe5aa83][j % 4],
      j % 2 ? M.crema : M.foglia,
      10,
    );
  }
  for (let j of [-1, 1])
    g.arco(
      (t) => [(r - 1 + 54 * sin(t * PI)) * j, -41, -116 + 52 * cos(t * PI)],
      10,
      0x634124,
      M.legno,
      23,
      11,
    );
  g.stampa([0, -41, -114 + r], 151, 114, [], false, r + 2);
  if (g.mid) g.stampa([0, -41, -118 - r], 141, 101, [0, PI, 0], true, r + 2);
  manico(g, [0, -161, 4], 129, 24);
  g.scatola([0, -113, -72], [64, 18, 216], LEGNO, M.legno, 7);
}
function cacciucco(g) {
  g.end = -338;
  tegame(g);
  g.gruppo(1, () => {
    for (let j of [-1, 1])
      g.locale([j * 43, 28, -111], [j * 0.52, j * 0.36, -0.06], () => {
        g.oliva([0, 0, 0], [33, 28, 92], 0x8caaa4, M.vetro, 24);
        for (let s of [-1, 1]) g.oliva([s * 17, 15, 58], [9, 9, 9], 0x292224, M.vetro, 13);
        g.giro(
          [0, 0, -86],
          [
            [-48, 42, 14],
            [-42, 38, 14],
            [0, 9],
            [17, 0],
          ],
          0x9bab9e,
          M.foglia,
          'z',
          9,
        );
      });
  });
  g.gruppo(2, () =>
    g.corda(
      [
        [0, -61, -211],
        [0, -61, -267],
        [0, -41, -321],
      ],
      25,
      ORO,
      M.ottone,
      17,
    ),
  );
}
export const pesanti = { filone, baguette, guidato, mortadellina, raviolo, panettone, polpette, cacciucco };
