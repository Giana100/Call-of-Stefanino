import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
import { bollo, manico, marchio, fascia, pacco, sigillo, presa } from './Cucina.js';
import { forma, pane, salume } from './Ingredienti.js';
import { telaio } from './Primi.js';
const { PI, max, min, sin, cos, sqrt } = Math;
const ambra = 0xff9d22,
  giada = 0x61ffd6,
  osso = 0xfad9a2;
function rune(g, z, r, n = 19, c = ambra) {
  for (let i = 0; i < n; i++)
    g.locale([0, 0, z], [0, 0, (TAU * i) / n], () => {
      g.cilindro([0, r, 0], 4.4, 4, c, M.luce, 'z', 9, 1);
      if (g.hi) g.anello([0, r, 0], 5.1, 1, ORO, M.ottone, 'z', 13, 5);
    });
}
function mortadella(g) {
  g.end = -547;
  telaio(g, -175, 478, -155);
  presa(g, -235, -190, 163, 27);
  g.scatola([0, -117, -206], [133, 29, 404], 0x8e211c, M.rosso, 9);
  g.gruppo(1, () => {
    salume(g, [0, 0, -189], 113, 469, 0xce8d6b, true, true, true);
    fascia(g, [0, 0, -181], 119, 185);
  });
  // Lama circolare, carrello della macchina affettatrice e regolatore graduato.
  g.gruppo(2, () => {
    g.giro(
      [0, 0, -431],
      [
        [-15, 0],
        [-15, 64],
        [-11, 106],
        [-4, 152],
        [0, 159],
        [3, 152],
        [7, 114],
        [9, 93],
        [11, 43],
        [15, 0],
      ],
      ACCIAIO,
      M.inox,
      'z',
      58,
    );
    g.cilindro([0, 0, -447], 71, 23, ROSSO, M.rosso, 'z', 39, 6);
    bollo(g, [0, 0, -412], 46);
    if (g.mid)
      for (let r of [109, 118, 122, 132, 139])
        g.anello([0, 0, -426], r, 1.57, 0x706b69, M.inox, 'z', 48, 6);
  });
  g.tubo([0, 0, -478], 126, 105, 55, ROSSO, M.rosso, 'z', 52);
  for (let z of [-449, -516]) {
    g.tubo([0, 0, z], 129, 101, 16, ORO, M.ottone, 'z', 48);
  }
  salume(g, [0, 0, -489], 92, 119, 0xeb9e80, true, true, false);
  g.cilindro([0, 0, -547], 84, 4, 0xed858a, M.carne, 'z', 48, 1);
  g.cilindro([0, -139, -434], 66, 91, ROSSO, M.rosso, 'x', 28, 6);
  g.cilindro([-52, -139, -434], 46, 29, SCURO, M.gomma, 'x', 32, 4);
  g.locale([-69, -139, -434], [0, -PI / 2, 0], () => {
    rune(g, 0, 36, 12);
    g.cilindro([0, 0, 0], 20, 11, ORO, M.ottone);
  });
  for (let z of [-347, -37]) {
    g.tubo([0, 0, z], 124, 111, 24, ORO, M.ottone, 'z', 42);
    g.anello([0, 0, z], 125, 3.41, ROSSO, M.rosso, 'z', 42);
  }
  g.tubo([0, 0, 35], 123, 104, 19, 0x811d19, M.rosso, 'z', 51);
  rune(g, 45, 114, 25);
  g.arco((t) => [-107 * cos(PI * t), 88 + 72 * sin(PI * t), -215], 12, LEGNO, M.legno, 31, 11);
  for (let s of [-1, 1])
    g.corda(
      [
        [s * 107, 88, -215],
        [s * 101, 29, -215],
      ],
      8,
      ORO,
      M.ottone,
    );
}
function mucca(g) {
  g.end = -241;
  g.grip = -131;
  // Un campanaccio con cinghia in cuoio, borchie, battaglio e corna.
  g.arco((t) => [87 * cos(PI * t), 46 + 106 * sin(PI * t), -84], 16, 0x834027, M.pelle, 36, 15);
  g.arco((t) => [87 * cos(PI * t), 43 + 104 * sin(PI * t), -61], 12, 0x663422, M.pelle, 31, 14);
  for (let s of [-1, 1]) {
    g.cilindro([s * 85, 42, -74], 19, 63, ORO, M.ottone, 'z', 19, 2);
    g.arco(
      (t) => [s * (65 + 102 * sin(t * 1.63)), 33 + 92 * t ** 2, -73 - 25 * t, 25 * (1 - t ** 1.38) + 0.1],
      24,
      osso,
      M.mollica,
      27,
      18,
    );
    g.oliva([s * 91, 19, -61], [22, 26, 14], 0x512a23, M.pelle, 14);
    g.oliva([s * 97, 17, -51], [14, 16, 7], 0xb67851, M.pelle, 11);
  }
  g.giro(
    [0, -49, -71],
    [
      [-113, 108, 84],
      [-117, 113, 91],
      [-116, 125, 94],
      [-109, 128, 96],
      [-96, 116, 86],
      [-62, 97, 81],
      [17, 90, 74],
      [74, 88, 72],
      [94, 71, 62],
      [103, 52, 36],
      [104, 0],
    ],
    0xc78935,
    M.ottone,
    'y',
    38,
    (a, d) => 1 - 0.091 * cos(4 * a),
  );
  g.giro(
    [0, -49, -71],
    [
      [89, 0],
      [88, 59, 44],
      [46, 72, 61],
      [-77, 91, 78],
      [-113, 108, 84],
    ],
    0x6e401c,
    M.inox,
    'y',
    38,
    (a, d) => 1 - 0.091 * cos(4 * a),
  );
  g.locale([0, -49, -71], [], () => {
    g.giro(
      [0, 0, 0],
      [
        [-89, 113, 86],
        [-77, 109, 85],
        [-71, 106, 84],
      ],
      0x4e3024,
      M.pelle,
      'y',
      37,
      (a, d) => 1 - 0.091 * cos(4 * a),
    );
    if(g.mid)for (let i = 0; i < 16; i++)
      g.locale([0, 0, 0], [0, i * PI * 0.125, 0], () => {
        const a = i * PI * 0.125;
        g.oliva(
          [0, -81, (83 + 23 * sin(a) ** 2) * (1 - 0.085 * cos(4 * a))],
          [4.3, 4.3, 4.3],
          0xffe391,
          M.luce,
          9,
        );
      });
  });
  g.gruppo(2, () => {
    g.parts[2].fulcro = [0, 18, -71];
    g.cilindro([0, -86, -71], 10, 214, 0x49271f, M.inox, 'y');
    g.oliva([0, -187, -71], [27, 33, 27], ORO, M.ottone, 21);
    g.anello([0, -195, -71], 25, 3.82, ambra, M.luce, 'y');
  });
  g.locale([0, -48, 3], [0.05, 0, 0], () => {
    bollo(g, [0, 0, 0], 61, 0x30462e, M.smalto);
    if (g.hi) rune(g, 2, 55, 13);
  });
}
function forno(g) {
  g.end = -304;
  g.grip = -197;
  telaio(g, -105, 321, -131);
  presa(g, -219, -145);
  g.scatola([0, -91, -107], [289, 46, 311], 0x503828, M.inox, 10);
  g.giro(
    [0, -49, -112],
    [
      [-149, 0],
      [-149, 139, 59],
      [-134, 146, 106],
      [-108, 153, 131],
      [12, 162, 139],
      [124, 150, 119],
      [139, 124, 103],
      [142, 81, 72],
      [142, 0],
    ],
    0xad5934,
    M.ceramica,
    'z',
    40,
    (a, d) => (sin(a) < 0 ? min(1, 43 / (-sin(a) * 139)) : 1),
  );
  for (let j = 0; j < 10; j++)
    g.locale([0, -46, 33], [0, 0, ((j + 0.5) * PI) / 10], () => {
      g.scatola([116, 0, 0], [44, 34, 49], j % 2 ? 0xb2673b : 0x904425, M.ceramica, 4);
    });
  g.cilindro([0, -33, 29], 91, 17, 0x302122, M.gomma, 'z', 36, 5);
  g.cilindro([0, -33, 42], 79, 8, 0xba3821, M.luce, 'z', 36, 4);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 21;
    g.arco(
      (t) => [x + sin(t * 6 + i) * 7, -76 + t * (80 + 18 * cos(3 * i)), 52, 14 * (1 - t) + 0.17],
      13,
      i % 2 ? ambra : 0xffde70,
      M.luce,
      12,
      8,
    );
  }
  g.gruppo(2, () => {
    g.scatola([0, -68, 64], [206, 64, 16], 0x2e2928, M.inox, 6);
    g.corda(
      [
        [-65, -69, 62],
        [-65, -69, 88],
        [65, -69, 88],
        [65, -69, 62],
      ],
      6,
      ORO,
      M.ottone,
    );
  });
  g.gruppo(1, () => pane(g, [0, -23, 7], 41, 115));
  g.cilindro([-42, 99, -168], 32, 141, 0x753c2c, M.ceramica, 'y', 20, 4);
  for (let y of [115, 164]) g.tubo([-42, y, -168], 40, 31, 14, 0xb0633f, M.ceramica, 'y', 22);
  g.cilindro([-42, 170, -168], 30, 4, 0x382b26, M.gomma, 'y');
  g.cilindro([-42, 189, -168], 48, 10, 0xad4e29, M.ceramica, 'y', 23, 3);
  for (let i of [-1, 1]) g.cilindro([-42 + i * 26, 178, -168], 4.2, 28, SCURO, M.inox, 'y', 9);
  for (let j of [-1, 1]) {
    g.locale([j * 164, -26, -110], [0, (j * PI) / 2, 0], () => bollo(g, [0, 0, 0], 61));
    if (g.mid)
      for (let k = 0; k < 5; k++)
        g.cilindro([j * 145, -93, -235 + k * 61], 5, 9, ORO, M.ottone, 'x', 13, 1);
  }
}

function sagra(g) {
  g.end = -312;
  telaio(g, -106, 294, -123);
  presa(g, -211, -142);
  g.scatola([0, -81, -113], [237, 34, 293], 0xbe632a, M.legno, 5);
  for (let s of [-1, 1])
    for (let z of [-240, 14]) {
      g.cilindro([s * 106, 14, z], 8, 178, ORO, M.ottone, 'y', 17, 2);
    }
  g.gruppo(1, () => {
    pane(g, [43, -31, -154], 36, 199);
    salume(g, [-44, -29, -163], 33, 182, 0x9c4725, false, true, false);
    forma(g, [-3, 23, -136], 63, 56, true);
    g.cilindro([0, -54, -90], 13, 68, LEGNO, M.legno, 'y', 16);
  });
  g.gruppo(2, () => {
    for (let i = -4; i <= 4; i++) {
      const z = -116 + 37 * i,
        c = i % 2 ? ROSSO : CREMA,
        s = i % 2 ? M.rosso : M.avorio;
      for (let f of [-1, 1]) {
        g.locale([f * 64, 112, z], [0, 0, -0.34 * f], () =>
          g.scatola([0, 0, 0], [143, 9, 36.49], c, s, 2.4),
        );
        g.scatola([f * 129, 75, z], [9, 31, 36.52], c, s);
        if (i !== 4) {
          g.corda(
            [
              [g.hi?0:f*1.16, 134, z + 18.5],
              [f * 127, 89, z + 18.5],
              [f * 129, 65, z + 18.5],
            ],
            1.93,
            0xe5c098,
            M.tessuto,
            7,
          );
        }
        g.cilindro([f * 129, 61, z], 18.3, 9, c, s, 'x', 22, 1.1);
        if (g.mid) g.oliva([f * 129, 44, z], [5, 9, 5], i % 3 ? 0xffd16a : 0x93ffc1, M.luce, 9);
      }
    }
    g.cilindro([0, 140, -119], 6, 361, ORO, M.ottone);
    g.scatola([0, 88, 48], [226, 36, 14], ROSSO, M.rosso, 3);
    marchio(g, [0, 88, 56], 144);
  });
  for (let s of [-1, 1])
    g.locale([0, -50, s > 0 ? 32 : -253], [0, s === 1 ? 0 : PI, 0], () => {
      g.scatola([0, 0, 0], [235, 81, 11], 0x713829, M.legno, 5);
      for (let j of [-1, 1]) g.cilindro([j * 98, 0, 6.71], 12, 3, ORO, M.ottone);
    });
}
function lampredotto(g) {
  g.end = -182;
  g.grip = -66;
  g.gruppo(1, () =>
    g.locale([0, -80, -64], [], () => {
      g.giro(
        [0, 0, 0],
        [
          [-62, 0],
          [-61, 58],
          [-57, 77],
          [-49, 88],
          [-34, 98],
          [-14, 100],
          [-13, 0],
        ],
        0xac5c24,
        M.crosta,
        'y',
        43,
        (a) => 1 + 0.037 * sin(a * 6),
      );
      g.cilindro([0, -11, 0], 96, 8, 0xf0bb78, M.mollica, 'y', 39, 3);
      for (let k = 0; k < 3; k++)
        g.arco(
          (t) => {
            const q = TAU * t,
              r = 69 + 10.43 * cos(5 * q + k * 2);
            return [r * cos(q), k * 13 + 8 * sin(q * 4 + 2 * k), r * sin(q), 13.56 + 2.32 * cos(q * 8 + k)];
          },
          16,
          [0x733522, 0xb97643, 0x853f23][k],
          M.carne,
          59,
          13,
          19,
        );
      g.giro(
        [0, 33, 0],
        [
          [-9, 0],
          [-8, 91],
          [-2, 99],
          [2, 94],
          [5, 0],
        ],
        0x576f2e,
        M.liquido,
        'y',
        52,
        (a) => 1 + 0.091 * sin(7 * a),
      );
      if (g.mid)
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            r = 91 + 7 * sin(7 * a);
          g.oliva([cos(a) * r, 19 + 2 * sin(i), sin(a) * r], [6, 18, 7], 0x6d8629, M.liquido, 12);
        }
      g.anello([0, -35, 0], 98, 2.71, giada, M.luce, 'y', 47);
      g.locale([-37, -34, 89], [0.22, -0.39, 0.04], () => bollo(g, [0, 0, 0], 26));
    }),
  );
  g.gruppo(2, () =>
    g.locale([0, -45, -64], [], () => {
      g.giro(
        [0, 0, 0],
        [
          [0, 0],
          [0, 89],
          [3, 98],
          [13, 101],
          [32, 93],
          [46, 77],
          [56, 51],
          [61, 0],
        ],
        0xcd7a28,
        M.crosta,
        'y',
        53,
        (a) => 1 + 0.029 * sin(7 * a),
      );
      g.cilindro([0, 75, 0], 2.56, 51, LEGNO, M.legno, 'y', 10);
      g.campana([0, 97, 0], [-0.17, -0.48, 0.02], 54);
      if (g.hi)
        for (let i = 0; i < 85; i++) {
          const a = g.rnd() * TAU,
            r = g.rnd() * 76;
          g.oliva(
            [cos(a) * r, r < 51 ? 60.8 - r * 0.095 : 55.8 - 0.39 * (r - 51), sin(a) * r],
            [1.83, 1.96, 3.6],
            CREMA,
            M.mollica,
            7,
          );
        }
    }),
  );
}
function cinta(g) {
  g.end = -315;
  g.grip = -231;
  telaio(g, -125, 344, -126);
  presa(g, -216, -151);
  g.oliva([0, -17, -172], [103, 91, 155], 0x27302a, M.pelle, g.mid?36:g.uso===5?72:53);
  g.oliva([0, -14, -117], [107, 95, 49], 0xe2dcbd, M.tessuto, 32);
  g.gruppo(1, () => {
    g.oliva([0, -2, -35], [97, 86, 85], 0x3b3934, M.pelle, 37);
    g.oliva([0, -24, 28], [61, 47, 54], 0x543c35, M.pelle, 25);
    g.giro(
      [0, -20, 66],
      [
        [-12, 31, 26],
        [6, 49, 33],
        [14, 47, 30],
        [17, 41, 25],
        [17, 0],
      ],
      0xc17c68,
      M.pelle,
      'z',
      32,
    );
    for (let s of [-1, 1]) {
      g.oliva([s * 18, -21, 83], [8, 14, 3], 0x251e20, M.gomma, 12);
      g.locale([s * 45, 23, 31], [0, s * 0.41, s * 0.23], () => {
        g.oliva([0, 0, 2], [16, 12, 7], 0x191b18, M.gomma, 17);
        g.oliva([0, 0, 7], [11, 8, 6], giada, M.luce, 14);
        g.oliva([0, 15, 1], [24, 7, 8], 0x191e20, M.pelle, 16);
      });
      g.locale([s * 69, 72, -54], [-0.34, 0, -0.65 * s], () => {
        g.giro(
          [0, 0, 0],
          [
            [-31, 23, 12],
            [-13, 34, 15],
            [22, 24, 10],
            [53, 9, 4],
            [59, 0],
          ],
          0x302e28,
          M.pelle,
          'y',
          20,
        );
        g.oliva([0, 9, 9], [19, 35, 5.2], 0xb5725e, M.pelle, 17);
        g.anello([s * 26, 0, 5], 14, 3.2, ORO, M.ottone, 'z');
      });
      g.arco(
        (t) => [s * (36 + 44 * sin(t * 1.66)), -47 + 81 * t * t, 32 + 45 * t, 16 * (1 - t ** 1.65) + 0.22],
        16,
        CREMA,
        M.mollica,
        26,
        15,
      );
    }
  });
  g.gruppo(2, () =>
    g.arco(
      (t) => [16 * sin(11 * t), 43 + 21 * cos(11 * t), -290 - 69 * t, 7 - 4 * t],
      6,
      ORO,
      M.ottone,
      40,
      7,
    ),
  );
  for (const z of [-178, -68])
    g.arco(
      (t) => {
        const a = t * TAU,
          x = z === -178 ? 103 : 91.91,
          y = z === -178 ? 91 : 81.63;
        return [x * cos(a), -17 + y * sin(a), z];
      },
      3.41,
      giada,
      M.luce,
      46,
      7,
    );
  for (let s of [-1, 1]) g.locale([s * 108, -6, -121], [0, (s * PI) / 2, 0], () => bollo(g, [0, 0, 0], 48));
}
export const leggende = { mortadella, mucca, forno, sagra, lampredotto, cinta };
