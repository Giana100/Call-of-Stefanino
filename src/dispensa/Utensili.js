import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
import { bollo, fascia, manico, marchio, spago, sigillo } from './Cucina.js';
import { forma, pane, salume } from './Ingredienti.js';
const { PI, max, min, sin, cos, sqrt } = Math;
function attrezzo(len, fn, ang = 0.285, y = -139) {
  return (g) => {
    g.end = -len;
    g.grip = -155;
    g.locale([0, y, 34], [ang, 0, 0], () => fn(g));
  };
}
function tornio(g, a, b, r = 22, c = LEGNO, s = M.legno) {
  const z = (a + b) * 0.5,
    d = (b - a) * 0.5;
  g.giro(
    [0, 0, z],
    [
      [-d, 0],
      [-d, r * 0.78],
      [-d + 2, r],
      [-d + 11, r],
      [-d + 16, r * 0.87],
      [-d + 41, r * 0.84],
      [d - 21, r * 0.95],
      [d - 16, r * 1.09],
      [d - 8, r * 1.14],
      [d - 3, r * 1.02],
      [d, r * 0.71],
      [d, 0],
    ],
    c,
    s,
    'z',
    27,
  );
  for (let j of [a + 11, b - 16]) g.anello([0, 0, j], r, 2.4, ORO, M.ottone, 'z', 22, 7);
  if (g.hi)
    for (let i = 0; i < 4; i++)
      g.anello([0, 0, b - 23 - i * 5], r * 0.94, 1.07, SCURO, M.legno, 'z', 25, 6);
}
function lungo(g, rosa) {
  const r = rosa ? 80 : 39,
    d = rosa ? 347 : 358;
  g.gruppo(1, () => salume(g, [0, 0, -216], r, d, rosa ? 0xd8966e : 0x873a29, rosa, true, true));
  if (rosa) tornio(g, -104, 92, 22, 0x89422a, M.legno);
  else {
    salume(g, [0, 0, -5], 25, 141, 0x9c422f, false, false, false);
    if (g.mid) spago(g, [0, 0, 57], 21, 2);
  }
  fascia(g, [0, 0, -208], r + 6, rosa ? 149 : 95);
  g.gruppo(2, () => {
    const z = -d * 0.5 - 212;
    g.arco(
      (t) => [31 * sin(TAU * t), 13 * sin(3.142 * t), z - 67 * sin(PI * t) ** 2],
      3.39,
      CREMA,
      M.tessuto,
      36,
      7,
    );
    if (g.hi)
      g.arco(
        (t) => [
          31 * sin(TAU * t) + 1.88 * cos(100 * t),
          13 * sin(3.142 * t) + 1.77 * sin(100 * t),
          z - 67 * sin(PI * t) ** 2,
        ],
        1.83,
        0xaf8553,
        M.tessuto,
        129,
        5,
      );
  });
}
export const utensili = {
  salame: attrezzo(393, (g) => lungo(g, false), 0.457),
  rafferma: attrezzo(
    516,
    (g) => {
      pane(g, [0, 0, -228], 38, 613, 0x97441c, 9);
      fascia(g, [0, 0, -92], 43.8, 96);
      if (g.mid) for (let i = 0; i < 3; i++) spago(g, [0, 0, -24 + i * 17], 38, 1);
    },
    0.33,
  ),
  osso: attrezzo(407, (g) => {
    g.giro(
      [0, 0, 0],
      [
        [-168, 0],
        [-165, 36],
        [-128, 39],
        [-89, 29],
        [-59, 23],
        [-25, 19],
        [24, 18],
        [47, 21],
        [60, 29],
        [76, 19],
        [81, 0],
      ],
      0xe3c18e,
      M.mollica,
      'z',
      31,
      (a, z) => 1 + 0.049 * sin(a * 3 + z * 0.076),
    );
    for (let i of [-1, 1]) g.oliva([i * 18, 5, 66], [22, 26, 23], 0xe7d2af, M.mollica, 18);
    const p = [
      [-442, 0],
      [-428, 62, 38],
      [-405, 92, 61],
      [-356, 114, 84],
      [-312, 122, 92],
      [-269, 115, 94],
      [-221, 93, 81],
      [-174, 65, 68],
      [-131, 51],
      [-93, 44],
      [-77, 31],
      [-73, 25],
      [-71, 0],
    ];
    g.giro(
      [0, 0, 0],
      p,
      0xb35a2a,
      M.salume,
      'z',
      44,
      (a, z) => 1 + 0.063 * cos(3 * a + 0.012 * z) + 0.042 * sin(5 * a - 0.004 * z),
    );
    g.oliva(
      [0, 52, -296],
      [111, 55, 126],
      0xf1c491,
      M.mollica,
      40,
      (a, z) => 1 + 0.09 * sin(a * 3 + 0.012 * z),
    );
    g.oliva(
      [0, 61, -295],
      [99, 48, 116],
      0x97301e,
      M.carne,
      41,
      (a, z) => 1 + 0.076 * sin(a * 3 + 0.012 * z),
    );
    if (g.mid) spago(g, [0, 0, -102], 46.5, 3);
    sigillo(g, [-50, 16, -74], [-0.12, -0.786, 0.18], 78);
    g.locale([0, 105, -309], [-PI / 2, 0, -0.11], () => bollo(g, [0, 0, 0], 41));
  }),
  mattarello: attrezzo(
    535,
    (g) => {
      tornio(g, -82, 75, 21);
      g.locale([0, 0, -508], [0, PI, 0], () => tornio(g, -82, 75, 21));
      g.cilindro([0, 0, -254], 12, 428, ACCIAIO, M.inox);
      g.gruppo(2, () => {
        g.cilindro([0, 0, -254], 56, 358, 0xcb8d51, M.legno, 'z', 42, 9);
        for (let z of [-420, -88]) {
          g.anello([0, 0, z], 55.7, 2, 0x6e3f25, M.legno);
          if (g.hi)
            for (let i = -1; i <= 1; i += 2) g.anello([0, 0, z + 4 * i], 56, 1.11, 0x824226, M.legno);
        }
        g.stampa([-57, 0, -232], 156, 108, [0, -PI / 2, 0], false, -57);
        g.stampa([57, 0, -232], 156, 108, [0, PI / 2, 0], true, -57);
      });
    },
    0.27,
  ),
  padella: attrezzo(
    507,
    (g) => {
      const ferro = 0x342f2e;
      g.scatola([0, 0, -109], [32, 19, 225], ferro, M.inox, 7);
      tornio(g, -108, 76, 24, 0x713821);
      g.anello([0, 0, 93], 19, 4, ORO, M.ottone, 'x', 21, 8);
      g.locale([0, 10, -338], [0, 0, 0.476], () => {
        g.giro(
          [0, 0, 0],
          [
            [-29, 0],
            [-29, 109],
            [-28, 133],
            [-24, 145],
            [-17, 149],
            [21, 159],
            [24, 159],
            [25, 151],
            [16, 149],
            [-11, 141],
            [-17, 135],
            [-18, 118],
            [-18, 0],
          ],
          ferro,
          M.inox,
          'y',
          64,
          (a, d) => 1 + (d > -0.5 ? 0.09 * max(0, cos(2 * a)) ** 62 : 0),
        );
        if (g.mid)
          for (let i = 0; i < 4; i++) g.anello([0, -29.7, 0], 69 + i * 13, 2.3, ferro, M.inox, 'y', 38, 6);
        for (let s of [-1, 1]) g.cilindro([s * 17, 3, 146], 5.52, 21, ACCIAIO, M.inox, 'z', 16, 1);
        g.corda(
          [
            [-44, 8, -144],
            [-55, 8, -166],
            [-41, 8, -185],
            [0, 8, -190],
            [41, 8, -185],
            [55, 8, -166],
            [44, 8, -144],
          ],
          8,
          ferro,
          M.inox,
        );
        g.gruppo(1, () =>
          g.locale([0, -15, 0], [-PI / 2, 0, 0.1], () => {
            g.oliva(
              [0, 0, 0],
              [108, 86, 7.9],
              0xfff4d4,
              M.crema,
              34,
              (a) => 1 + 0.124 * sin(a * 4) + 0.053 * cos(a * 7),
            );
            g.oliva([-22, 17, 5], [44, 41, 22], 0xf89c1d, M.liquido, 25);
            if (g.hi)
              for (let i = 0; i < 49; i++) {
                const a = g.rnd() * TAU,
                  r = 55 + g.rnd() * 23;
                g.oliva([cos(a) * r, sin(a) * r, 6], [1.37, 1.73, 1.5], SCURO, M.crosta, 6);
              }
          }),
        );
        g.locale([0, -33, 0], [PI / 2, 0, -0.18], () => bollo(g, [0, 0, 0], 59));
      });
      sigillo(g, [-13, 0, 105], [0.16, -0.67, 0.065], 55);
    },
    0.315,
  ),
  pala: attrezzo(
    610,
    (g) => {
      tornio(g, -358, 97, 19, 0xba7338);
      g.giro(
        [0, 0, 0],
        [
          [-759, 0],
          [-754, 49, 3],
          [-732, 95, 4],
          [-707, 127, 4],
          [-672, 141, 4],
          [-493, 141, 5.5],
          [-449, 127, 6],
          [-419, 92, 7],
          [-397, 69, 9],
          [-353, 31, 15],
          [-326, 24, 19],
          [-318, 22, 19],
          [-316, 0],
        ],
        0xc0b7a6,
        M.inox,
        'z',
        23,
      );
      g.cilindro([0, 0, -315], 23, 54, ACCIAIO, M.inox, 'z', 24, 2.4);
      if (g.mid)
        for (let i = 0; i < 3; i++)
          g.cilindro([0, 19, -298 - i * 29], 5.67, 7.3, ORO, M.ottone, 'y', 18, 1.49);
      if (g.hi)
        for (let i = 0; i < 7; i++)
          g.scatola([(i - 3) * 35, 4.4, -581], [3.25, 3, 229], 0xb0a798, M.inox, 1.19);
      fascia(g, [0, 0, -121], 20, 85);
      g.locale([0, 8, -505], [-PI / 2, 0, -0.12], () => bollo(g, [0, 0, 0], 42));
    },
    0.455,
    -154,
  ),
  cinque: attrezzo(421, (g) => lungo(g, true), 0.39),
  porro: attrezzo(
    486,
    (g) => {
      g.giro(
        [0, 0, 0],
        [
          [-286, 0],
          [-279, 41],
          [-202, 37],
          [-153, 29],
          [-143, 28, 28, 0xa6c054, M.foglia],
          [-129, 27, 27, 0xe0db89, M.foglia],
          [-98, 24, 24, 0xf1e6ba, M.foglia],
          [0, 25, 25, 0xf1e6ba, M.foglia],
          [40, 32, 32, 0xe9d49e, M.mollica],
          [57, 31, 31, CREMA, M.mollica],
          [68, 21, 21, CREMA, M.mollica],
          [69, 0, 0, CREMA, M.mollica],
        ],
        0x60944e,
        M.foglia,
        'z',
        32,
      );
      for (let i = 0; i < 9; i++) {
        const l = 184 + g.rnd() * 127;
        g.locale([0, 0, -214], [0, 0, (TAU * i) / 9], () => {
          const x = 34 + i * 1.2;
          g.giro(
            [0, 0, 0],
            [
              [-l, 0],
              [-l + 9, 13, 2],
              [-l * 0.82, 21, 3],
              [-l * 0.52, 24, 3],
              [-l * 0.21, 26, 4],
              [-8, 26, 6],
              [21, 19, 3],
              [21, 0],
            ],
            i % 2 ? 0x4a863d : 0x386834,
            M.foglia,
            'z',
            12,
            (a, z) => 1 + 0.13 * sin(a * 5 + 0.011 * z),
          );
          const arr = g.parts[g.part].p;
          const count = (g.n(12, 5) * 6 + 2) * 3;
          for (let k = arr.length - count; k < arr.length; k += 3) {
            const u = max(0, min(1, -(arr[k + 2] + 214) / l));
            const off = 33 * (1 - u) + x * u + 84 * (0.43 + 0.26 * (i % 3)) * u * u * u;
            arr[k] -= sin((TAU * i) / 9) * off;
            arr[k + 1] += cos((TAU * i) / 9) * off;
          }
        });
      }
      if (g.mid)
        for (let i = 0; i < 17; i++) {
          const p = i * 2.4;
          g.arco(
            (t) => [
              17 * sin(p) + 4 * sin(t * 4 + i),
              17 * cos(p) + 3 * sin(4 * t + p),
              67 + t * (23 + 8 * cos(i)),
              2 * (1 - 0.94 * t),
            ],
            1.4,
            CREMA,
            M.tessuto,
            14,
            5,
          );
        }
      fascia(g, [0, 0, -95], 29, 66);
      for (let j = 0; j < 3; j++) g.tubo([0, 0, -194 - j * 18], 40 + j * 2, 35, 14, ORO, M.ottone, 'z', 32);
    },
    0.33,
  ),
  cucchiaio: attrezzo(
    497,
    (g) => {
      const f = 0xad6936;
      tornio(g, -319, 91, 19, f);
      g.locale([0, 0, -402], [0, 0, 0.375], () => {
        g.giro(
          [0, 0, 0],
          [
            [-33, 0],
            [-30, 33, 49],
            [-16, 69, 105],
            [4, 84, 125],
            [17, 88, 131],
            [19, 86, 129],
            [17, 74, 117],
            [2, 66, 101],
            [-13, 41, 64],
            [-18, 19, 28],
            [-19, 0],
          ],
          f,
          M.legno,
          'y',
          44,
        );
        if (g.mid) g.stampa([0, -34, 0], 104, 73, [PI / 2, 0, 0], true);
        if (g.hi)
          for (let i = 0; i < 17; i++)
            g.oliva(
              [(g.rnd() - 0.5) * 76, -17 + g.rnd() * 8, (g.rnd() - 0.5) * 76],
              [4, 6, 5],
              i % 2 ? 0xdca258 : CREMA,
              M.mollica,
              8,
            );
      });
      fascia(g, [0, 0, -121], 20.2, 69);
    },
    0.38,
  ),
  parmigiano: (g) => {
    g.end = -257;
    g.grip = -8;
    g.locale([0, -89, -157], [PI / 2, 0, 0], () => {
      forma(g, [0, 0, 0], 184, 150, false, true);
      g.locale([0, 79, 0], [-PI / 2, 0, 0.08], () => bollo(g, [0, 0, 0], 97));
      g.stampa([0, -76, 0], 165, 123, [PI / 2, 0, 0], true);
      for (let a = 0; a < 10; a++)
        g.locale([0, 0, 0], [0, (a * TAU) / 10, 0], () => {
          g.cilindro([0, 76, 142], 8, 3, 0xb76f24, M.formaggio, 'y', 20, 1);
          if (g.hi)
            for (let i = 0; i < 4; i++)
              g.cilindro([11 * i - 17, 76, 155], 2.51, 1.6, 0xb07332, M.pelle, 'y', 12);
        });
    });
    for (let s of [-1, 1]) {
      g.corda(
        [
          [s * 67, -6, -90],
          [s * 67, -6, -24],
          [s * 60, -22, -3],
          [s * 58, -177, -3],
          [s * 65, -194, -22],
          [s * 65, -194, -90],
        ],
        14,
        0x795126,
        M.legno,
        22,
      );
      for (let p of [-6, -194]) g.cilindro([s * 65, p, -78], 25, 18, ORO, M.ottone, 'z', 21, 3);
      if (g.mid)
        for (let i = 0; i < 11; i++)
          g.anello([s * 59, -43 - i * 11, -3], 14, 2, 0x692f1b, M.pelle, 'y', 18, 5);
    }
  },
};
