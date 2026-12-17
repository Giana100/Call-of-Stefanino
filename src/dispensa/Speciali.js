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
import { seme, forma, salume } from './Ingredienti.js';
import { telaio } from './Primi.js';
import { tegame } from './Pentole.js';
const { PI, max, min, sin, cos, sqrt } = Math;
function nduja(g) {
  g.end = -483;
  telaio(g, -156, 413, -131);
  presa(g, -214, -149);
  g.gruppo(1, () => {
    salume(g, [0, -51, -92], 66, 266, 0xb32817, false, false, false);
    fascia(g, [0, -51, -63], 70, 104);
  });
  g.cilindro([0, -55, -199], 58, 38, 0xb14e27, M.ottone, 'z', 22, 4);
  g.gruppo(2, () =>
    g.arco(
      (t) => [0, -57 + 47 * sin(t * PI * 0.7), -215 - t * 263, 45 - 34 * t ** 2],
      34,
      0xc2210b,
      M.frutta,
      42,
      21,
    ),
  );
  g.anello([0, -11, -454], 24, 5, ORO, M.ottone);
  for (let j = 0; j < 3; j++) g.cilindro([0, -48 + j * 6, -231 - j * 21], 50 - j, 7, ACCIAIO, M.inox);
  for (let j = 0; j < 4; j++)
    g.arco(
      (t) => [(j - 1.5) * 15, -1 + 33 * sin(t * 2.9), -137 - 87 * t, 4 + 10 * sin(PI * t)],
      9,
      j === 0 ? 0x467123 : 0xe33c16,
      M.frutta,
      15,
      10,
    );
}
function gelato(g) {
  g.end = -271;
  g.giro(
    [0, -99, -47],
    [
      [-124, 0],
      [-120, 12],
      [-5, 35],
      [78, 60],
      [121, 72],
      [121, 0],
    ],
    0xcd8734,
    M.crosta,
    'y',
    37,
  );
  if (g.mid)
    for (let i = 0; i < 9; i++)
      for (const sign of [-1, 1])
        g.arco(
          (t) => {
            const a = (TAU * i) / 9 + sign * t * 2.72,
              r = 16 + 54 * t;
            return [r * cos(a), -206 + t * 222, r * sin(a) - 47];
          },
          1.71,
          0xf4bc70,
          M.pasta,
          20,
          6,
        );
  g.gruppo(1, () => {
    for (const [i, a] of [
      [0, 0xffc5b6],
      [1, 0xb2e3bb],
      [2, 0x763c24],
    ]) {
      const p = i === 2 ? [0, 83, -51] : [i === 0 ? -34 : 34, 34, -49];
      g.oliva(
        p,
        [51, 47, 53],
        a,
        M.crema,
        28,
        (q, d) => 1 + 0.069 * sin(4 * q + 0.1 * d) + 0.031 * cos(7 * q - 0.14 * d),
      );
    }
  });
  g.gruppo(2, () => {
    g.locale([0, 62, -166], [0.25, 0.13, 0], () => {
      g.tubo([0, 0, 0], 16, 8, 219, 0xd69543, M.crosta, 'z', 23);
      g.arco(
        (t) => [16 * cos(t * TAU * 6), 16 * sin(t * TAU * 6), -103 + 206 * t],
        4.4,
        0x663320,
        M.pelle,
        96,
        7,
      );
    });
  });
  g.anello([0, -37, -47], 57, 3.4, ROSSO, M.rosso, 'y');
  g.stampa([0, -44, 8], 94, 69, [0.32, 0, 0], false, 57);
  g.stampa([0, -44, -102], 89, 58, [-0.32, PI, 0], true, 57);
  if (g.hi)
    for (let j = 0; j < 83; j++) {
      const a = g.rnd() * TAU,
        t = g.rnd() * 1.66;
      g.locale([47 * cos(a) * sin(t), 85 + 46 * cos(t), -51 + 48 * sin(a) * sin(t)], [j, a, -a], () =>
        g.cilindro([0, 0, 0], 1.7, 7.36, [CREMA, 0x9abc56, 0xff587c, 0xffae31][j % 4], M.pasta, 'y', 6),
      );
    }
}
function zuppa(g) {
  g.end = -353;
  tegame(g, 0x48663c, 121, true);
  g.gruppo(1, () => {
    for (let j = 0; j < 5; j++) {
      const a = j * 2.233;
      g.locale([42 * cos(a), 33, -116 + 59 * sin(a)], [0.13, a, 0.27], () =>
        g.scatola([0, 0, 0], [37, 28, 23], j % 2 ? 0xb6692f : 0x497538, j % 2 ? M.crosta : M.foglia, 8),
      );
    }
  });
  g.gruppo(2, () => {
    g.corda(
      [
        [44, 23, -82],
        [35, 77, -212],
        [27, 98, -293],
      ],
      11,
      LEGNO,
      M.legno,
      16,
    );
    g.oliva([27, 105, -309], [49, 23, 64], LEGNO, M.legno, 23);
    g.oliva([27, 114, -309], [44, 18, 56], 0x7e9d48, M.liquido, 23);
  });
}
function caffe(g) {
  g.end = -304;
  g.scatola([0, -36, -91], [139, 194, 264], 0x92251e, M.rosso, 19);
  for (let x of [-1, 1]) {
    g.scatola([x * 64, -27, -101], [17, 171, 236], ACCIAIO, M.inox, 8);
    g.scatola([x * 73, -36, -129], [3, 108, 148], ROSSO, M.rosso);
    g.stampa([x * 75, -36, -129], 137, 96, [0, (x * PI) / 2, 0], x > 0);
  }
  manico(g, [0, -150, 27], 114, 21, 0x332720, M.gomma);
  g.gruppo(1, () => {
    g.giro(
      [0, 65, -91],
      [
        [-15, 0],
        [-15, 41],
        [25, 54],
        [45, 58],
        [47, 58],
        [47, 0],
      ],
      0x43281d,
      M.vetro,
      'y',
      32,
    );
    g.cilindro([0, 114, -91], 63, 12, 0x29211e, M.gomma, 'y', 36, 3);
    for (let j = 0; j < (g.hi ? 67 : g.mid ? 17 : 6); j++) {
      const a = j * 2.4;
      seme(g, [47 * cos(a), 80 + 15 * sin(a * 7), -91 + 47 * sin(a)], 7, 0x502818, 'uvetta');
    }
  });
  g.cilindro([0, -16, 45], 47, 14, ORO, M.ottone, 'z', 36, 3);
  g.cilindro([0, -16, 54], 39, 5, CREMA, M.porcellana, 'z', 34, 1);
  if (g.mid)
    for (let j = 0; j < 17; j++)
      g.locale([0, -16, 58], [0, 0, (j - 8) * 0.267], () =>
        g.scatola([0, 31, 0], [2, 6, 1], j < 4 ? ROSSO : SCURO, M.pelle, 0.38),
      );
  g.gruppo(2, () => {
    g.corda(
      [
        [-9, -24, 59],
        [21, -4, 59],
      ],
      2.65,
      ROSSO,
      M.rosso,
      10,
    );
    g.cilindro([0, -18, 59], 7, 5, ORO, M.ottone, 'z', 14);
    g.giro(
      [0, -39, -238],
      [
        [-69, 0],
        [-67, 14],
        [-51, 18],
        [-44, 37],
        [-26, 43],
        [0, 42],
        [0, 0],
      ],
      ACCIAIO,
      M.inox,
      'z',
      28,
    );
    g.corda(
      [
        [-31, -46, -251],
        [-101, -63, -208],
        [-139, -62, -156],
      ],
      11,
      0x27201c,
      M.gomma,
      15,
    );
  });
  marchio(g, [0, -94, 42], 101);
}
function gorgonzola(g) {
  g.end = -276;
  manico(g, [0, -146, -13], 113, 21, 0x315d4b, M.smalto);
  forma(g, [0, -39, -94], 101, 122, true, false);
  g.gruppo(1, () => {
    for (let i = 0; i < (g.hi ? 143 : g.mid ? 28 : 8); i++) {
      const a = i * 2.4,
        d = 94 * sqrt(g.rnd()),
        q = g.rnd();
      g.oliva(
        [cos(a) * d, 21 + q, sin(a) * d - 94],
        [3 + 3 * q, 4.74, 8.6],
        i % 3 ? 0x356556 : 0x99b775,
        M.foglia,
        9,
      );
    }
  });
  g.gruppo(2, () => {
    g.arco((t) => [0, 10 + 44 * sin(t * PI), -117 - t * 155], 16, 0x6a9272, M.vetro, 30, 15);
    g.cilindro([0, 16, -263], 27, 34, 0x7e9a67, M.smalto, 'z', 22);
  });
  g.stampa([0, -35, 11], 136, 89, [], false, 104);
  g.stampa([0, -35, -199], 121, 79, [0, PI, 0], true, 104);
  for (let j = 0; j < 2; j++)
    g.anello([0, -39 + (j ? 1 : -1) * 48, -94], 103, 3, 0x255849, M.rosso, 'y', 44, 6);
}
function prosecco(g) {
  g.end = -466;
  g.gruppo(1, () => bottiglia(g, [0, -46, -195], 495, 63, 0x425d25, true, true));
  manico(g, [0, -145, -13], 134, 23, 0x56683a, M.smalto);
  g.gruppo(2, () => {
    g.giro(
      [0, -46, -451],
      [
        [-28, 0],
        [-28, 27],
        [-23, 31],
        [-6, 30],
        [0, 16],
        [29, 16],
        [29, 0],
      ],
      0xba823e,
      M.crosta,
    );
    for (let j = 0; j < 5; j++)
      g.arco(
        (t) => [32 * cos((TAU * j) / 5), -46 + 32 * sin((TAU * j) / 5), -482 + t * 100],
        1.11,
        ORO,
        M.ottone,
        6,
        6,
      );
    g.anello([0, -46, -476], 33, 2.1, ORO, M.ottone);
  });
  g.corda(
    [
      [-44, -80, -169],
      [-58, -45, -264],
      [-43, 9, -317],
      [0, 0, -362],
      [0, -34, -397],
    ],
    8,
    ORO,
    M.ottone,
    14,
  );
  marchio(g, [0, -46, 56], 80);
}
function miele(g) {
  g.end = -383;
  manico(g, [0, -146, 0], 136, 23);
  presa(g, -202, -133, 129, 22);
  g.giro(
    [0, -25, -83],
    [
      [-117, 0],
      [-116, 59],
      [-110, 78],
      [-99, 81],
      [103, 81],
      [115, 72],
      [115, 0],
    ],
    0xa7610c,
    M.vetro,
    'z',
    8,
  );
  fascia(g, [0, -25, -73], 82, 114);
  g.cilindro([0, -25, 36], 81, 21, 0xe2a348, M.ottone, 'z', 38, 5);
  bollo(g, [0, -25, 47], 61);
  g.gruppo(1, () => {
    g.cilindro([0, -25, -224], 19, 210, LEGNO, M.legno);
    for (let j = 0; j < 6; j++)
      g.cilindro([0, -25, -273 - j * 19], 45 + 7 * sin(j * 0.66), 14, 0xe2a14c, M.legno, 'z', 26, 4);
  });
  g.gruppo(2, () => {
    g.arco(
      (t) => [46 * cos(31 * t), -25 + 46 * sin(31 * t), -262 - t * 112],
      12,
      0xec910a,
      M.liquido,
      73,
      11,
    );
    g.oliva([0, -89, -333], [11, 34, 10], 0xf4a524, M.liquido);
  });
}
function lambrusco(g) {
  g.end = -405;
  g.gruppo(1, () => bottiglia(g, [0, -42, -173], 452, 69, 0x472042));
  manico(g, [0, -152, 15], 132, 23, 0x562841, M.pelle);
  g.gruppo(2, () => {
    for (const side of [-1, 1]) {
      g.corda(
        [
          [side * 27, -37, -339],
          [side * 51, -3, -282],
          [side * 65, 26, -132],
          [side * 65, -4, -13],
        ],
        7.2,
        0xc17748,
        M.ottone,
        14,
      );
      for (let j = 0; j < 6; j++)
        g.anello(
          [side * (65 - j * 0.722), 21 - j * 1.6, -138 - j * 13],
          13,
          4.3,
          j % 3 ? ORO : 0xeb76c7,
          j % 3 ? M.ottone : M.luce,
          'z',
          19,
          7,
        );
      g.oliva([side * 47, 11, -265], [13, 16, 19], 0xe674ad, M.luce, 14);
    }
  });
  for (let j = 0; j < (g.hi ? 18 : 6); j++) {
    const t = 2.4 * j;
    g.oliva(
      [31 * cos(t), -28 + g.rnd() * 24, -332 + 25 * sin(t)],
      [16, 15, 16],
      j % 2 ? 0x773557 : 0x4b2947,
      M.frutta,
      14,
    );
  }
}
export const speciali = { nduja, gelato, zuppa, caffe, gorgonzola, prosecco, miele, lambrusco };
