import { calco } from './Calco.js';
import { seme, alea, mescola } from './Filiera.js';
import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
import { bollo, marchio, fascia, bottiglia, pacco, sigillo, spago } from './Cucina.js';
import { forma, pane } from './Ingredienti.js';
const { PI, max, min, sin, cos, sqrt, abs } = Math;
function lancio(p, fn) {
  return (g) => {
    g.end = p[2] - 77;
    g.grip = p[2];
    g.gruppo(1, () => g.locale(p, [], () => fn(g)));
  };
}
function stoppino(g, y) {
  g.cilindro([0, y, 0], 14, 22, SCURO, M.inox, 'y', 25, 2);
  for (let sign of [-1, 1]) g.anello([0, y + sign * 8, 0], 14, 2.4, ORO, M.ottone, 'y', 24, 6);
  const f = (t) => [28 * t * t, y + 9 + 26 * sin(t * 2.1), -14 * t];
  g.arco(f, 4.3, LEGNO, M.tessuto, 22, 9);
  if (g.mid)
    g.arco(
      (t) => {
        let [x, y, z] = f(t);
        return [x + 3.9 * sin(40 * t), y - 3.9 * t * sin(40 * t), z + 4 * cos(40 * t)];
      },
      1.1,
      CREMA,
      M.tessuto,
      95,
      5,
    );
  g.oliva(f(1), [4.9, 4.8, 5.5], 0xff9115, M.luce, 11);
}
function foglia(g, p, rot, c = 0x5b9037) {
  g.locale(p, rot, () => {
    g.oliva([0, 0, 0], [9, 2.2, 18], c, M.foglia, 15, (a, z) => 1 + 0.06 * cos(a * 3 + z * 0.21));
    if (g.hi)
      g.corda(
        [
          [0, 1, -17],
          [0, 2.2, 1],
          [0, 1, 20],
        ],
        0.64,
        0xb1bd61,
        M.foglia,
        5,
      );
  });
}
function fiocco(g, h, r) {
  g.locale([0, h, 0], [], () => {
    g.anello([0, 0, 0], r + 1, 3.3, 0x336e46, M.tessuto, 'y', 30, 8);
    for (let sign of [-1, 1]) {
      g.arco(
        (t) => [sign * 21 * sin(t * PI), 9 * sin(TAU * t) + t * 4.5, r + t * 6.4 + 1.61],
        2.72,
        0x357449,
        M.tessuto,
        24,
        9,
        10,
      );
      g.corda(
        [
          [0, 2, r + 4],
          [sign * 8, -9, r + 7],
          [sign * 18, -24, r + 28],
          [sign * 19, -38, r + 37],
        ],
        2.22,
        0x36764b,
        M.tessuto,
      );
    }
    g.oliva([0, 0, r + 3], [6, 5, 5], 0x34623c, M.tessuto, 11);
  });
}
export const lanciabili = {
  pane: lancio([0, -74, -53], (g) => {
    // Pagnotta toscana con tre incisioni che aprono il profilo cotto.
    const n = 4 * g.n(15, 4),
      m = 2 * g.n(16, 5);
    let last;
    function superficie(a, u) {
      const t = sin(u),
        k = cos(u),
        x = 75 * k * cos(a);
      let z = -81 * t,
        y = 75 * k * sin(a);
      const q = 1 + 0.025 * cos(a * 7 + u * 4) + 0.019 * sin(a * 3 + u * 6) + 0.018 * cos(a * 9 + u * 7);
      y *= q;
      const j = Math.round((z + x * 0.26) / 37),
        l = z + x * 0.26 - 37 * j;
      const incisione = abs(j) < 2 && y > 26 ? Math.exp((-l * l) / 71) * max(0, 1 - (abs(x) / 65) ** 4) : 0;
      return [x * q, max(-69, y) - 13.5 * incisione, z - (z / 81) * 0.5 * cos(a * 3) * k, incisione];
    }
    for (let j = 0; j <= m; j++) {
      const row = [];
      for (let i = 0; i < (!j || j === m ? 1 : n); i++) {
        const a = (TAU * i) / n,
          [x, y, z, q] = superficie(a, PI * (0.5 - j / m));
        const colore = mescola(0xa24a0b, 0xd68331, 0.52 + 0.22 * sin(a * 8) + 0.18 * cos(0.28 * z));
        row.push(g.v(x, y, z, mescola(colore, 0xffdf91, min(1, q * 1.45)), M.crosta));
      }
      if (last) g.fasce(last, row, n);
      last = row;
    }
    const f = alea(1229);
    if (g.mid)
      for (let j = 0; j < (g.hi ? 73 : 12); j++) {
        const a = 0.085 + f() * 3.03,
          u = f() * 1.64 - 0.82;
        const [x, y, z, q] = superficie(a, u);
        if (q > 0.1) continue;
        const l = 2 + f() * 3;
        seme(
          g,
          'briciola',
          [x * 0.981, y * 0.986, z * 0.987],
          [l, l * 0.6, l * 1.27],
          j % 3 ? 0xd58d44 : 0xfbe4b6,
          j % 3 ? M.crosta : M.farina,
          [0, u, a],
          3,
          j,
        );
      }
    for (const d of [-1, 1])
      calco(g, d < 0 ? 'marca' : 'ingredienti', [0, -97, -53], d < 0 ? 0.08 : PI, 60, 56);
    stoppino(g, 81);
  }),
  mozzarella: lancio([0, -71, -47], (g) => {
    g.oliva(
      [0, 0, 0],
      [61, 58, 64],
      0xfff7e1,
      M.fiordilatte,
      42,
      (a, d) => 1 + 0.039 * cos(a * 3 - 0.02 * d) + 0.016 * sin(a * 7 - 0.04 * d),
    );
    for (const d of [-1, 1]) calco(g, d < 0 ? 'marca' : 'ingredienti', [0, -76, -47], d * PI * 0.5, 39, 40);
    if (g.mid)
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4;
        g.oliva([29 * cos(a), 50, 29 * sin(a)], [2 + g.rnd() * 2, 3.95, 4.6], 0xebe4bf, M.liquido, 11);
      }
  }),
  uovo: lancio([0, -79, -32], (g) => {
    g.giro(
      [0, 0, 0],
      [
        [-65, 0],
        [-62, 17],
        [-55, 30],
        [-41, 41],
        [-28, 46],
        [-15, 47],
        [0, 45],
        [22, 41],
        [42, 33],
        [54, 25],
        [64, 14],
        [67, 0],
      ],
      0xcd925c,
      M.mollica,
      'y',
      39,
    );
    for (const d of [-1, 1]) calco(g, d < 0 ? 'marca' : 'ingredienti', [0, -96, -32], d * 2.13, 36, 34);
    // Smalto rotto, albume e alone verdastro.
    g.oliva([0, 62, 2], [21, 8, 16], 0x718425, M.liquido, 19, (a) => 1 + 0.14 * sin(4 * a));
    g.corda(
      [
        [-7, 66, 8, 10],
        [-15, 58, 12, 9],
        [-14, 43, 29, 5],
        [-16, 32, 35, 3],
        [-17, 25, 38, 2.7],
      ],
      4,
      0x9b9b33,
      M.liquido,
    );
    g.oliva([-17, 24, 38], [4, 6, 4], 0x9b9b33, M.liquido, 11);
    if (g.mid)
      for (let i = 0; i < 6; i++) {
        g.locale([0, 0, 0], [0, i * 1.05, 0], () =>
          g.corda(
            [
              [0, 67, 9],
              [5, 59, 21],
              [-3, 51, 29],
              [3, 44, 33],
              [0, 33, 37.9],
            ],
            0.87,
            SCURO,
            M.crosta,
            5,
          ),
        );
      }
  }),
  farina: lancio([0, -75, -49], (g) => {
    pacco(g, [0, 0, 0], [129, 184, 87], 1);
    calco(g, 'marca', [0, -110, -49], 0, 65, 65);
    calco(g, 'ingredienti', [0, -79, -49], PI, 91, 102);
    g.corda(
      [
        [-60, 84, 0],
        [-51, 88, -9],
        [-44, 85, -17],
        [-42, 72, -25],
      ],
      2.45,
      ROSSO,
      M.tessuto,
    );
    if (g.mid)
      for (let i = 0; i < 2; i++)
        g.corda(
          [
            [(2 * i - 1) * 58, -63, -3],
            [(2 * i - 1) * 65, -42, -4],
            [(2 * i - 1) * 68, -7, 3],
            [(2 * i - 1) * 64, 35, 3],
            [(2 * i - 1) * 58, 64, -3],
          ],
          1.84,
          0xe0ccae,
          M.carta,
        );
  }),
  burrata: lancio([0, -73, -57], (g) => {
    g.giro(
      [0, 0, 0],
      [
        [-58, 0],
        [-57, 32],
        [-49, 52],
        [-33, 66],
        [-14, 71],
        [4, 69],
        [25, 59],
        [39, 44],
        [52, 22],
        [58, 13],
        [68, 13],
        [85, 28],
        [93, 23],
        [86, 10],
        [85, 0],
      ],
      0xfff2d6,
      M.fiordilatte,
      'y',
      56,
      (a, d) => 1 + (0.013 + 0.000021 * (d + 25) ** 2) * cos(7 * a + 0.026 * d) + 0.023 * sin(a * 4),
    );
    for (const d of [-1, 1]) calco(g, d < 0 ? 'marca' : 'ingredienti', [0, -95, -57], d * 2.48, 46, 51);
    fiocco(g, 60, 13);
    sigillo(g, [-28, 38, 64], [-0.39, -0.37, 0.16], 53);
  }),
  gazzosa: lancio([0, -48, -42], (g) => {
    g.locale([0, 0, 0], [PI / 2, 0, 0], () => {
      bottiglia(g, [0, 0, 0], 236, 43, 0x79bea1, false, true, true);
      g.cilindro([0, 0, -119], 21, 10, ROSSO, M.rosso, 'z', 24, 2);
      if (g.mid)
        for (let i = 0; i < 21; i++)
          g.locale([0, 0, 0], [0, 0, (i * TAU) / 21], () =>
            g.scatola([20, 0, -116], [4, 2, 9], ROSSO, M.rosso, 1),
          );
      if (g.hi)
        for (let i = 0; i < 39; i++) {
          const a = g.rnd() * TAU;
          g.oliva(
            [cos(a) * 42.65, sin(a) * 42.65, -24 + g.rnd() * 30],
            [1.53, 1.7, 2.61],
            0x95dcbd,
            M.liquido,
            7,
          );
        }
    });
  }),
  pecorino: lancio([0, -77, -57], (g) => {
    forma(g, [0, 0, 0], 90, 92, true, true);
  }),
  prosciutto: lancio([0, -118, -94], (g) => {
    // Taglio arcuato con cotenna e strato di grasso lungo il bordo.
    const f = (t) => [0, -22 + 85 * sin(t * 3.83), 139 - 313 * t, 21 + 38 * sin(t * PI) ** 3 + 11 * t];
    g.arco(f, 34, 0xb65736, M.salume, 41, 29);
    g.arco(
      (t) => {
        const [x, y, z, r] = f(t);
        return [x - r * 0.49, y + r * 0.27, z, r * 0.693];
      },
      33,
      0xebad7a,
      M.formaggio,
      36,
      22,
    );
    g.arco(
      (t) => {
        const [x, y, z, r] = f(t);
        return [x - r * 0.67, y + r * 0.26, z, r * 0.593];
      },
      29,
      0xa83225,
      M.carne,
      34,
      22,
    );
    g.locale([-8, 65, 1], [-0.168, 0, 0], () => {
      g.cilindro([0, 0, 0], 84, 76, 0xb65736, M.salume, 'z', 32, 12);
      // Carta e spago sull'inserto di cotenna in Serie.
    });
    if (g.mid) spago(g, [0, -13, 132], 23, 2);
  }),
  anguria: lancio([0, -56, -75], (g) => {
    const p = [];
    for (let j = 0; j <= 23; j++) {
      const a = (j * PI) / 23;
      p.push([-112 * cos(a), j > 0 && j < 23 ? 102 * sin(a) : 0]);
    }
    const f = (a, d) => 1 + 0.013 * sin(10 * a + d * 0.003);
    g.giro([0, 0, 0], p, 0x427532, M.frutta, 'y', 62, f);
    const N = g.n(31, 8);
    for (let i = 0; i < 10; i++) {
      const idx0 = g.parts[g.part].p.length / 3;
      for (let k = 0; k <= N; k++) {
        const t = (PI * (k + 0.1)) / (N + 0.2),
          d = -112 * cos(t);
        for (let u = -1; u <= 1; u++) {
          const a =
            (i * TAU) / 10 +
            0.063 * sin(t * 3 + i * 2) +
            u * (0.104 + 0.044 * cos(t * 17 + i * 4) + 0.033 * cos(t * 35 - i * 9));
          const r = 102 * sin(t) * f(a, d) + 1.35;
          g.v(r * cos(a), d, -r * sin(a), u ? 0x7b962f : 0x97ac42, M.frutta);
        }
        let j = idx0 + k * 3;
        if (k) g.fasce([j - 3, j - 2, j - 1], [j, j + 1, j + 2], 2, false);
      }
    }
    for (const d of [-1, 1])
      calco(g, d < 0 ? 'marca' : 'ingredienti', [0, -79, -75], d * 2.66, 58, 65, { gap: 0.87, n: 20 });
    stoppino(g, 111);
  }),
};
