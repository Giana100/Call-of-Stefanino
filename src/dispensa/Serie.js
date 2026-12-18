// Finiture di prodotto, nel riferimento del gruppo mobile corrispondente.
// Nessun elemento decorativo richiede un draw separato.
import {tentacolo} from "./Fiera.js";
import { calco } from './Calco.js';
import { daBanco } from './Forneria.js';
import { M, TAU, CREMA, ACCIAIO, ROSSO, ORO, LEGNO } from './Impasto.js';
import {
  seme,
  alea,
  mescola,
  bollino,
  bullone,
  nastro,
  adesivo,
  avvolgi,
  tessera,
  sigillo,
  strumento,
  chicchi,
} from './Filiera.js';
const { cos, sin, PI, sqrt, abs, hypot, min, max } = Math;
const sx = [0, -PI / 2, 0],
  dx = [0, PI / 2, 0],
  su = [-PI / 2, 0, 0],
  giu = [PI / 2, 0, 0],
  avanti = [0, PI, 0];
const bronzo = 0xad7c42,
  grafite = 0x343637,
  noce = 0x6b3b21;
function vite(g, x, y, z, r = 3) {
  bullone(g, [x, y, z], r, x < 0 ? sx : dx);
}
function morsetto(g, p, w, larg, asse = 'z') {
  g.cilindro(p, w, larg, grafite, M.inox, asse, 22, 1.4);
  if (g.mid)
    for (const d of [-1, 1]) {
      const q = [...p];
      q['xyz'.indexOf(asse)] += d * (larg * 0.5 - 1.5);
      g.anello(q, w, 0.97, ORO, M.ottone, asse, 23, 5);
    }
}
function manici(g, r) {
  const x = sqrt(r * r - 52 ** 2);
  for (const d of [-1, 1]) {
    for (const v of [-1, 1]) {
      const z = -116 + 52 * v;
      g.cilindro([d * x, -41, z], 15, 29, bronzo, M.ottone, 'x', 19, 3);
      g.anello([d * (x + 12), -41, z], 13.54, 2.93, ACCIAIO, M.inox, 'x', 21, 6);
      bullone(g, [d * (x + 1), -41, z + 15 * v], 4, v < 0 ? avanti : []);
    }
    avvolgi(g, d < 0 ? 'marca' : 'ingredienti', [0, -42, -116], r + 0.46, 82, 79, d * 0.586);
  }
  g.anello([0, 22, -116], r * 0.91, 2.95, r === 116 ? 0xdb471c : 0xafa05a, M.olio, 'y', 42, 6);
  if (g.mid)
    for (let j = 0; j < 22; j++) {
      const a = j * 2.4,
        l = r * (0.78 + 0.11 * cos(j)),
        q = 1.45 + 2.62 * abs(sin(7 * j));
      g.oliva([l * cos(a), 22, -116 + l * sin(a)], [q, q * 0.57, q], 0xffe49e, M.olio, 8);
    }
}
function cantina(g, y, z, l, r, c) {
  g.gruppo(1, () => {
    const p = [0, y, z];
    const a = l * 0.5;
    g.parts[1].fulcro = p;
    g.giro(
      p,
      [
        [-0.264 * l, 0],
        [-0.267 * l, 0.28 * r],
        [-0.264 * l, 0.326 * r],
        [-0.245 * l, 0.349 * r],
        [-0.19 * l, 0.42 * r],
        [-0.145 * l, 0.794 * r],
        [-0.1 * l, 0.91 * r],
        [0, 0.916 * r],
        [a - 22, 0.924 * r],
        [a - 18, 0.82 * r],
        [a - 20, 0],
      ],
      c,
      M.mosto,
      'z',
      45,
    );
    const zero = 0.128 * l;
    nastro(g, [0, y, z + zero], r, 2.13 * r, {
      filo: ORO,
      raggio: (ang, d) => r * (0.98 + (0.02 * (d + zero + 0.1 * l)) / (0.6 * l - 16)) + 0.37,
    });
    for (const d of [-1, 1])
      g.anello([0, y, z + zero + d * 1.13 * r], r - 0.2, 1.67, ORO, M.ottone, 'z', 47, 6);
    if (g.mid)
      for (let i = 0; i < (g.hi ? 39 : 9); i++) {
        const t = i * 2.39,
          k = ((i * 47) % 101) / 101,
          h = -0.109 * l + 0.128 * l * k;
        const radius = r * (0.91 + (min(0, h / l + 0.1) * 0.116) / 0.045 + max(0, h / l + 0.1) * 0.06);
        const q = 0.8 + 1.02 * abs(sin(i * 21));
        g.oliva(
          [(radius - 0.7) * cos(t), y + (radius - 0.7) * sin(t), z + h],
          [q, q, q],
          0xeac993,
          M.vetro,
          7,
        );
      }
  });
}
export const serie = {
  fionda(g) {
    g.corda(
      [
        [15, -94, -18],
        [43, -77, -12],
        [52, -80, -12],
        [53, -87, -12],
      ],
      2.45,
      0xf3c786,
      M.tessuto,
      7,
    );
    g.locale([51, -110, -13], [0.123, -0.3, 0.17], () => {
      g.scatola([0, 0, 0], [44, 54, 2.9], 0xc9ad79, M.carta, 1.31);
      for (const d of [-1, 1])
        adesivo(g, d < 0 ? 'ingredienti' : 'marca', [0, -3, 1.59 * d], 40, 41, d < 0 ? avanti : []);
      g.tubo([0, 22, 0], 4.2, 1.78, 4.52, bronzo, M.ottone, 'z', 15);
    });
    for (const s of [-1, 1]) {
      g.cilindro([s * 77, 39, -78], 9.3, 4.21, 0xd3934a, M.legno, 'y', 21, 1);
      for (const y of [6, 10, 14, 18, 22])
        g.anello([s * 78, y, -76], 15.12, 1.72, 0xb27649, M.tessuto, 'y', 19, 5);
      g.gruppo(1, () => g.cilindro([s * 21, -10, 77], 6.81, 14, 0xbc8541, M.ottone, 'y', 17, 2));
    }
  },
  chianti(g) {
    g.locale([0, -99, -84], [-0.38, 0, 0], () => {
      // Fascetta sopra l'intreccio, il raggio tiene conto delle coste maggiori.
      const prof = [
        [-68, 84],
        [-37, 95.3],
        [-15, 96.1],
        [13, 95.3],
        [29, 89.31],
      ];
      const r = (y) => {
        let k = 1;
        while (k < prof.length - 1 && prof[k][0] < y) k++;
        const [u, a] = prof[k - 1],
          [v, b] = prof[k];
        return a + ((b - a) * (y - u)) / (v - u);
      };
      g.giro(
        [0, 0, 0],
        [
          [-54, 86],
          [-54, 90.67],
          [-37, 95.3],
          [-15, 96.1],
          [13, 95.3],
          [18, 93.46],
          [18, 90],
        ],
        0xf5e6be,
        M.carta,
        'y',
        49,
      );
      for (const d of [-1, 1])
        avvolgi(
          g,
          d < 0 ? 'marca' : 'ingredienti',
          [0, -18, 0],
          (y) => r(y - 18) + 0.51,
          79,
          61,
          d < 0 ? -0.99 : 2.2,
        );
      for (const y of [-51, 16]) g.anello([0, y, 0], r(y), 2.19, 0x792d27, M.rosso, 'y', 48, 6);
      g.anello([0, 190, 0], 20.23, 2.52, bronzo, M.ottone, 'y', 26, 6);
    });
  },
  balestra(g) {
    g.cilindro([-33.9, -54, -101], 10, 12, bronzo, M.ottone, 'x', 17, 2);
    bollino(g, [33, -58, -160], dx, 96, 'metallo', 32);
    for (const d of [-1, 1]) {
      g.corda(
        [
          [d * 269, -39, -214],
          [d * 277, -37, -211],
          [d * 269, -31, -207],
        ],
        3.36,
        bronzo,
        M.ottone,
        8,
      );
      for (const z of [-299, -240, -64]) vite(g, d * 32.8, -58, z, 4.55);
      for (let j = 0; j < 7; j++)
        g.corda(
          [
            [d * (155 + j * 5), -39, -360 + j * 3],
            [d * (152 + j * 5), -33, -377 + j * 3],
          ],
          2.35,
          0xf4c894,
          M.tessuto,
          7,
        );
    }
    g.gruppo(1, () => {
      g.tubo([0, -12, -78], 13.1, 10.48, 21, 0xbb6737, M.crosta, 'z', 31);
      if (g.mid)
        for (let i = 0; i < 23; i++)
          seme(
            g,
            'briciola',
            [11.58 * sin(i), -12 + 11.58 * cos(i), -394 + i * 11.37],
            [2.3, 1.87, 3.46],
            0xffde9d,
            M.farina,
            [i, 0.4, i],
            3,
            i,
          );
    });
  },
  brodo(g) {
    g.locale([0, -75, -79], [], () => {
      const r = (y) => (y < -32 ? 102.54 + ((y + 32) * 17) / 19 : 102.54 + (y + 32) / 3);
      for (const d of [-1, 1])
        avvolgi(
          g,
          d < 0 ? 'marca' : 'ingredienti',
          [0, -29, 0],
          (y) => r(y - 29),
          62,
          40,
          d < 0 ? -0.1 : PI,
        );
      g.anello([0, -57, 0], 75.55, 2.41, bronzo, M.ottone, 'y', 49, 6);
      g.gruppo(1, () => {
        const f = alea(85);
        for (let i = 0; i < (g.hi ? 63 : g.mid ? 21 : 6); i++) {
          const a = i * 2.4,
            r = 23 * sqrt(f()),
            y = 79 + 27.51 * sqrt(1 - (r / 35) ** 2);
          seme(
            g,
            'briciola',
            [r * cos(a), y, r * sin(a)],
            [2, 1.98, 2.94],
            i % 3 ? 0xf8da9a : 0xb36224,
            M.farina,
            [0, a, 0.11],
            3,
            i,
          );
        }
      });
      g.gruppo(2, () => {
        // Il coperchio cerimoniale si alza dall'appoggio sulla rosetta.
        g.cilindro([0, 108, 0], 21, 8.33, bronzo, M.ottone, 'y', 29, 3);
        g.cilindro([0, 130, 0], 7.41, 41, 0xbc6b24, M.ottone, 'y', 19, 2);
        for (let i = 0; i < 3; i++)
          g.locale([0, 0, 0], [0, (TAU * i) / 3, 0], () => {
            g.corda(
              [
                [0, 116, 0],
                [23, 130, 0],
                [52, 135, 0],
                [78, 132, 0],
              ],
              3.41,
              ORO,
              M.ottone,
              8,
            );
          });
        g.anello([0, 156, 0], 15, 3.79, bronzo, M.ottone, 'z', 28, 7);
      });
    });
  },

  forno(g) {
    for (const d of [-1, 1]) {
      const rot = d < 0 ? sx : dx;
      g.giro(
        [d * 156, -26, -110],
        d < 0
          ? [
              [-9, 0],
              [-8, 59],
              [-5, 62],
              [18, 41],
              [24, 0],
            ]
          : [
              [-24, 0],
              [-18, 41],
              [5, 62],
              [8, 59],
              [9, 0],
            ],
        0x723729,
        M.ceramica,
        'x',
        39,
      );
      g.anello([d * 164, -26, -110], 60.7, 3.21, 0x351e12, M.inox, 'x', 38, 6);
      adesivo(g, d < 0 ? 'marca' : 'ingredienti', [d * 165.91, -26, -110], 79, 79, rot);
      for (const y of [-73, 21]) vite(g, d * 165.64, y, -110, 4.44);
    }
    g.gruppo(2, () => {
      for (const d of [-1, 1]) {
        g.cilindro([d * 97, -69, 62], 9.62, 46, bronzo, M.ottone, 'y', 12, 3);
        g.cilindro([d * 65, -69, 72], 10, 7, ACCIAIO, M.inox, 'z', 18, 2);
      }
      g.cilindro([0, -69, 88], 9.43, 89, noce, M.legno, 'x', 21, 4);
    });
    g.anello([-42, 134, -168], 31.91, 1.93, grafite, M.inox, 'y', 25);
    g.anello([-42, 190, -168], 47.31, 2.27, 0x823723, M.ceramica, 'y', 25);
  },
  sagra(g) {
    bollino(g, [0, -50, -258.58], avanti, 131, 'metallo', 60);
    g.gruppo(2, () => {
      g.scatola([-134, 47, -237], [10, 19, 23], ROSSO, M.tessuto, 3);
      adesivo(g, 'logo', [0, 88, 55.13], 152, 29);
      for (const d of [-1, 1]) {
        g.corda(
          [
            [d * 106, 107, -265],
            [d * 106, 105, 35],
          ],
          5.16,
          bronzo,
          M.ottone,
          9,
        );
        for (const z of [-240, 14]) g.tubo([d * 106, 99, z], 12, 7.36, 17, noce, M.legno, 'y', 15);
      }
    });
    for (const d of [-1, 1])
      for (const z of [-240, 14]) {
        g.tubo([d * 106, -56, z], 12.5, 7.7, 23, 0x704523, M.ottone, 'y', 14);
        g.anello([d * 106, -51, z], 11.81, 2.16, ORO, M.ottone, 'y', 21, 6);
      }
  },
  lampredotto(g) {
    g.gruppo(1, () => {
      avvolgi(g, 'marca', [0, -113, -64], (y) => 102.54 + y * (y > 0 ? 0.133 : 0.57), 57, 27, -2.57);
      avvolgi(g, 'ingredienti', [0, -113, -64], (y) => 102.54 + y * (y > 0 ? 0.133 : 0.57), 57, 27, 2.58);
      g.giro(
        [0, -113, -64],
        [
          [-17, 85],
          [-14, 94],
          [0, 102],
          [15, 104],
          [17, 96],
        ],
        0xe7cda2,
        M.carta,
        'y',
        54,
      );
      if (g.mid)
        for (let i = 0; i < 17; i++) {
          const a = i * 2.4,
            r = 84 - 7 * sin(a * 7);
          seme(
            g,
            'basilico',
            [r * cos(a), -50.38, -64 + r * sin(a)],
            [6, 4.52, 9],
            0x78822a,
            M.foglia,
            [0.22, -a, i],
            2,
            i,
          );
          seme(
            g,
            'briciola',
            [90 * cos(a), -69, -64 + 90 * sin(a)],
            [7.42, 9.43, 9.73],
            i % 3 ? 0x7f3925 : 0xd77944,
            M.carne,
            [a, 0, i],
            2,
            i,
          );
        }
    });
    g.gruppo(2, () => {
      g.cilindro([0, 39, -64], 5, 16, ORO, M.ottone, 'y', 14, 2);
      g.anello([0, 48, -64], 6.35, 1.76, noce, M.legno, 'y', 16, 6);
    });
  },
  cinta(g) {
    for (const d of [-1, 1]) {
      const p = [d * 110, -6, -121];
      g.cilindro([d * 101, -6, -121], 45, 15, 0x863322, M.pelle, 'x', 27, 3);
      g.anello(p, 45.6, 2.71, bronzo, M.ottone, 'x', 31, 7);
      adesivo(g, d < 0 ? 'marca' : 'ingredienti', p, 59, 59, d < 0 ? sx : dx);
      for (let i = 0; i < 8; i++)
        vite(g, d * 110.17, -6 + 37.68 * cos((i * PI) / 4), -121 + 37.68 * sin((i * PI) / 4), 3.13);
    }
    g.gruppo(1, () => {
      for (const y of [77, 94, 98, 101])
        g.anello([0, y, -13], 45.36, 1.38, 0xb67b2f, M.tessuto, 'y', 32, 6);
      for (let j = 0; j < 10; j++)
        for (const d of [-1, 1])
          g.corda(
            [
              [d * 32, -33 + j * 3, 80],
              [d * 39, -32 + j * 3, 87],
              [d * 47, -28 + j * 3, 90, 0.31],
            ],
            1.15,
            0x684530,
            M.pelle,
            5,
          );
    });
  },
  viola(g) {
    g.gruppo(1, () => {
      for (const d of [-1, 1])
        avvolgi(g, d < 0 ? 'marca' : 'ingredienti', [0, -113, -18], 44.27, 63, 66, d * 1.97);
      g.tubo([0, -204, -18], 44.82, 41.21, 6, 0xc4b082, M.alluminio, 'y', 36);
    });
    g.gruppo(2, () => {
      g.tubo([0, -4, -108], 7.2, 3.56, 7, 0xd4b278, M.ottone, 'z', 19);
      g.cilindro([0, -4, -109.63], 3.4, 3.28, 0x2d1428, M.gomma, 'z', 13);
      g.cilindro([0, -14, -20], 14.52, 8.86, 0x3a2835, M.gomma, 'y', 23, 2.31);
    });
  },

  cinque(g) {
    g.gruppo(1, () =>
      g.locale([0, -139, 34], [0.39, 0, 0], () => {
        const r = (a, z) => {
          const d = z + 216,
            k =
              d < -45.11
                ? 1 + (0.043 * (d + 45.11)) / 62.79
                : d < 0
                  ? 1.018 + (0.018 * d) / 45.11
                  : d < 69.4
                    ? 1.018 - (0.018 * d) / 69.4
                    : 1 - (0.014 * (d - 69.4)) / 55.52;
          return 80 * k * (1 + 0.014 * sin(a * 7 + 0.018 * d) + 0.014 * cos(a * 5 - 0.037 * d));
        };
        nastro(g, [0, 0, -217], 81, 92, { filo: 0x6b2634, raggio: (a, z) => r(a, z - 217) + 0.49 });
        for (const z of [-316, -272, -162, -98])
          g.arco(
            (t) => [r(TAU * t, z) * cos(TAU * t), r(TAU * t, z) * sin(TAU * t), z],
            2.73,
            0xe7cda0,
            M.tessuto,
            40,
            7,
          );
        for (let i = 0; i < (g.hi ? 12 : 6); i++)
          g.arco(
            (t) => {
              const z = -316 + t * 218,
                a = (i * TAU) / (g.hi ? 12 : 6) + 0.29 * cos(t * 4 * PI),
                q = r(a, z) + 1.66;
              return [q * cos(a), q * sin(a), z];
            },
            1.86,
            0xeacda3,
            M.tessuto,
            47,
            5,
          );
      }),
    );
  },
  sondaggio(g) {
    bollino(g, [-69.09, -123, -47], sx, 95, 'metallo');
    g.gruppo(2, () => {
      for (const d of [-1, 1]) {
        g.cilindro([0, -46, -50 + d * 9], 3.41, 105, ACCIAIO, M.inox, 'x', 14, 1.02);
        for (const x of [-59, 59]) bullone(g, [x, -49, -50 + 9 * d], 4.11, su);
      }
      for (let i = 0; i < 5; i++)
        g.anello([24 * i - 48, -45, -10], 8.4, 1.18, 0x963819, M.pelle, 'y', 22, 6);
      for (let i = -9; i <= 9; i++)
        g.corda(
          [
            [i * 5, -45, -38],
            [i * 5 + 2.5, -43, -36],
            [i * 5 + 5, -45, -38],
          ],
          1.41,
          ACCIAIO,
          M.inox,
          5,
        );
    });
    g.gruppo(1, () =>
      g.locale([0, -7, -62], [0.19, -0.13, 0.08], () => {
        adesivo(g, 'logo', [0, 60, 2.14], 68, 11);
        for (const d of [-1, 1])
          for (let j = -7; j <= 8; j++)
            g.cilindro([46 * d, j * 7, 2.18], 1.45, 0.54, 0x594221, M.carta, 'z', 7);
      }),
    );
  },
  cucchiaio(g) {
    g.locale([0, -139, 34], [0.38, 0, 0], () => {
      nastro(g, [0, 0, -121], 17.48, 58, {
        filo: 0x703816,
        raggio: (a, z) => 19 * (0.84 + (0.11 * (157 + z)) / 348) + 0.32,
      });
      g.locale([0, 0, -402], [0, 0, 0.375], () => {
        for (let j = 0; j < 3; j++) {
          const x = 36 * cos(j * 2.1),
            z = 43 * sin(j * 2.1);
          if (g.mid)
            for (let i = 0; i < 14; i++) {
              const a = i * 2.4,
                h = 19 * sqrt(i / 14);
              seme(
                g,
                'briciola',
                [x + h * cos(a), (g.uso === 1 ? -0.85 : 1) + 22 * sqrt(1 - (h / 25) ** 2), z + h * sin(a)],
                [3.71, 2.2, 2.98],
                i % 3 ? 0xab461e : 0x6b2014,
                M.carne,
                [a, j, 0],
                3,
                i,
              );
            }
        }
        g.corda(
          [
            [-44, 1, 16],
            [-74, 17, 15],
            [-86, 12, 16],
            [-72, -15, 13],
            [-76, -38, 14],
          ],
          5.12,
          0xb12e13,
          M.pomodoro,
          9,
        );
      });
    });
  },
  parmigiano(g) {
    g.cilindro([0, -89, -232], 119, 4.75, 0xb97529, M.formaggio, 'z', 49, 2);
    bollino(g, [0, -89, -234.4], avanti, 181, 'carta', 92);
    for (const d of [-1, 1]) {
      for (const y of [-6, -194]) {
        for (const t of [-1, 1]) bullone(g, [65 * d + 18 * t, y, -69], 4);
        g.cilindro([65 * d, y, -69], 17, 9, 0x905324, M.pelle, 'z', 21, 3.32);
      }
    }
    if (g.mid)
      for (let i = 0; i < 43; i++) {
        const a = i * 2.4,
          r = 129 + 18 * sin(31 * i);
        seme(
          g,
          'briciola',
          [r * cos(a), -89 + r * sin(a), -80.88],
          [4.31, 4.22, 1.51],
          i % 2 ? 0xf1c369 : 0xb26c1c,
          M.formaggio,
          [0, 0, i],
          3,
          i,
        );
      }
  },
  mucca(g) {
    // Riproduzione dell'incisione sulle due facce arrotondate della campana.
    for (const d of [-1, 1])
      calco(g, d < 0 ? 'marca' : 'ingredienti', [0, -59, -71], d * 2.52, 59, 66, { n: 23 });
    g.cilindro([0, 31, -71], 19, 37, 0x392b27, M.inox, 'y', 25, 6);
    g.cilindro([0, 18, -71], 11, 41, bronzo, M.ottone, 'x', 19, 4);
    for (const d of [-1, 1]) bullone(g, [85 * d, 42, -42.47], 10, [], ORO);
    g.arco((t) => [87 * cos(t * PI), 47 + 106 * sin(t * PI), -68], 1.82, 0xf5d584, M.tessuto, 35, 6);
    g.gruppo(2, () => g.anello([0, -165, -71], 17, 4.41, 0x754326, M.ottone, 'y', 25, 6));
  },

  undici(g) {
    g.locale([0, -127, -220], [0, 0, 0.01], () => {
      for (const d of [-1, 1]) {
        adesivo(g, d < 0 ? 'marca' : 'ingredienti', [26.95 * d, 0, 0], 72, 96, d < 0 ? sx : dx);
        for (const y of [-53, 53])
          g.corda(
            [
              [26.35 * d, y, -35],
              [26.6 * d, y, 35],
            ],
            1.29,
            0xb84420,
            M.rosso,
            7,
          );
      }
    });
    g.gruppo(1, () => {
      for (const d of [-1, 1]) {
        g.arco(
          (t) => [d * 20.5, -124 + 4.29 * sin(t * 14.2), -373 - 142 * t, 3.45 + cos(12 * t)],
          3.11,
          0xe8b67e,
          M.salume,
          24,
          6,
        );
        g.arco(
          (t) => [d * 20.6, -129 + 4.29 * sin(t * 14.2), -373 - 142 * t, 2.28 + 0.43 * sin(t * 12)],
          1.24,
          0xab3614,
          M.pomodoro,
          24,
          6,
        );
      }
    });
    for (let j = 0; j < 6; j++)
      seme(
        g,
        'briciola',
        [-17, -168 + j * 16, -343],
        [2.19, 3.17, 3.56],
        0xf6d581,
        M.mollica,
        [j, 0.9, 0.21],
        2,
        j,
      );
  },
  tornio(g) {
    bollino(g, [67.15, -39, -78], dx, 118, 'metallo');
    g.gruppo(2, () => {
      g.parts[2].fulcro = [0, -40, -276];
      for (let i = 0; i < 3; i++)
        g.locale([0, -40, -323], [0, 0, ((i + 0.5) * TAU) / 3], () => {
          bullone(g, [0, 48, -0.91], 8.41, avanti);
          g.cilindro([0, 68, 8], 11, 9, 0x302e2a, M.inox, 'y', 13, 1.32);
          g.cilindro([0, 72, 8], 6.2, 6, bronzo, M.ottone, 'y', 6, 1.05);
        });
      g.tubo([0, -40, -285], 19.24, 13, 21, grafite, M.inox, 'z', 27);
    });
    g.cilindro([0, -40, -201], 43.7, 9, 0xdcb45c, M.ottone, 'z', 32, 2.64);
    if (g.mid)
      for (let i = 0; i < 7; i++) g.scatola([66, -72, -118 + i * 14], [5, 24, 5], grafite, M.gomma, 1.83);
  },
  mattarello(g) {
    g.gruppo(2, () =>
      g.locale([0, -139, 34], [0.27, 0, 0], () => {
        nastro(g, [0, 0, -115], 56.34, 39, { filo: 0x6c331f });
        for (const z of [-432, -76]) {
          g.cilindro([0, 0, z], 27, 8, bronzo, M.ottone, 'z', 22, 2.33);
          for (const d of [-1, 1])
            bullone(g, [d * 18, 0, z + (z < -250 ? -4 : 4)], 3.6, z < -250 ? avanti : []);
        }
        if (g.mid)
          for (let i = 0; i < 29; i++) {
            const a = i * 2.4;
            seme(
              g,
              'briciola',
              [55.9 * cos(a), 55.9 * sin(a), -405 + i * 8.95],
              [1.98, 2.9, 4.6],
              0xf6e3ba,
              M.farina,
              [a, -a, a],
              3,
              i,
            );
          }
      }),
    );
  },
  padella(g) {
    g.locale([0, -139, 34], [0.315, 0, 0], () => {
      g.corda(
        [
          [0, -11, 93],
          [0, -16, 103],
          [0, -23, 104],
          [0, -25, 97],
        ],
        2.7,
        ORO,
        M.ottone,
        7,
      );
      g.locale([0, 10, -338], [0, 0, 0.476], () => {
        bollino(g, [0, -35.07, 0], giu, 99, 'metallo', 51);
        for (const d of [-1, 1]) {
          bullone(g, [d * 17, 3, 136], 7.5, avanti);
          g.corda(
            [
              [d * 16, 1, 152],
              [d * 14, -4, 183],
              [d * 9, -8, 205],
            ],
            6.12,
            0x3b3434,
            M.inox,
            8,
          );
        }
        g.gruppo(1, () =>
          g.locale([0, -15, 0], [-PI / 2, 0, 0.1], () => {
            for (let i = 0; i < (g.hi ? 49 : 14); i++) {
              const a = i * 2.4,
                r = 0.973 * (1 + 0.124 * sin(4 * a) + 0.053 * cos(7 * a));
              seme(
                g,
                'fiordilatte',
                [108 * r * cos(a), 86 * r * sin(a), 0.7],
                [5, 3 + 1.34 * sin(i), 3.5],
                i % 2 ? 0xb65a1b : 0xe8a952,
                M.crosta,
                [0, 0, a],
                3,
                i,
              );
            }
          }),
        );
      });
    });
  },
  pala(g) {
    g.locale([0, -154, 34], [0.455, 0, 0], () => {
      nastro(g, [0, 0, -116], 17.54, 65, {
        filo: 0x834f24,
        raggio: (a, z) => 19 * (0.84 + (0.11 * (201 + z)) / 393) + 0.26,
      });
      g.locale([-14, 16.19, -541], [0, 0.19, 0], () => daBanco(g));
      for (const z of [-301, -333]) g.anello([0, 0, z], 23.27, 1.8, bronzo, M.ottone, 'z', 25, 6);
      if (g.mid) chicchi(g, [0, 4.71, -670], [149, 0, 39], 17, 'briciola', 0xf2c778, M.farina, 2.71);
    });
  },

  gazzosa(g) {
    g.gruppo(1, () => {
      g.giro(
        [0, -48, -42],
        [
          [-102, 0],
          [-100, 34],
          [-96, 39],
          [22, 38],
          [32, 33],
          [43, 17],
          [62, 14.18],
          [61, 0],
        ],
        0x86aa68,
        M.mosto,
        'y',
        42,
      );
      for (const d of [-1, 1])
        avvolgi(
          g,
          d < 0 ? 'marca' : 'ingredienti',
          [0, -93, -42],
          (y) => 42.81 - 0.0063 * y,
          49,
          49,
          d > 0 ? 0.98 : -2.57,
        );
      if (g.mid)
        for (let i = 0; i < 32; i++) {
          const a = i * 2.4;
          g.oliva(
            [37.76 * cos(a), -135 + 108 * abs(cos(1.4 * i)), -42 + 37.76 * sin(a)],
            [1.6, 1.7, 1.65],
            0xe6fa89,
            M.cristallo,
            7,
          );
        }
      adesivo(g, 'logo', [0, 76.17, -42], 29, 6.41, su);
      g.anello([0, 46, -42], 18.2, 2, 0xefcb67, M.ottone, 'y', 28, 6);
    });
  },
  pecorino(g) {
    g.gruppo(1, () => {
      for (const d of [-1, 1])
        avvolgi(
          g,
          d < 0 ? 'marca' : 'ingredienti',
          [0, -77, -57],
          (y) => 92.19 - 0.066 * abs(y),
          75,
          63,
          (d * TAU * 5) / 14,
        );
      const f = alea(62);
      if (g.mid)
        for (let j = 0; j < 37; j++) {
          const a = (j * TAU) / 37,
            r = 63 + 12 * f();
          seme(
            g,
            'briciola',
            [r * cos(a), -29.66, -57 + r * sin(a)],
            [1.82 + f() * 3, 1.18 + f() * 1.57, 1.87 + f() * 3],
            mescola(0xecac48, 0xffdfa1, f()),
            M.formaggio,
            [0.25, a, 0.35],
            3,
            j + 1,
          );
        }
      g.anello([0, -39, -57], 89.19, 2.29, 0xb47736, M.formaggio, 'y', 43, 6);
      if (g.mid)
        for (let j = 0; j < 30; j++)
          g.locale([0, -77, -57], [0, (TAU * j) / 30, 0], () => {
            g.corda(
              [
                [0, -34, 89],
                [2, -38, 88.6],
              ],
              1.27,
              0xc28348,
              M.formaggio,
              5,
            );
          });
    });
  },
  prosciutto(g) {
    g.gruppo(1, () => {
      g.locale([-8, -53, -93], [-0.168, 0, 0], () => {
        nastro(g, [0, 0, 0], 84.43, 52, { filo: 0x874029 });
        for (const d of [-1, 1])
          g.arco(
            (t) => {
              const a = TAU * t,
                z = 29.21 * d + 1.88 * sin(a * 2);
              return [83.71 * cos(a), 83.71 * sin(a), z];
            },
            2.08,
            0xd7b389,
            M.tessuto,
            43,
            6,
          );
      });
      for (const t of [0.127, 0.823, 0.874]) {
        const a = -Math.atan((85 * 3.83 * cos(t * 3.83)) / -313);
        const r = 21 + 38 * sin(t * PI) ** 3 + 11 * t;
        g.locale([0, -140 + 85 * sin(t * 3.83), 45 - 313 * t], [a, 0, 0], () => {
          g.anello([-r * 0.12, 0, 0], r * 1.114, 2.66, 0xecc287, M.tessuto, 'z', 33, 6);
        });
      }
    });
  },
  anguria(g) {
    g.gruppo(1, () =>
      g.locale([-24, -42, 20], [0.02, -0.256, -0.18], () => {
        g.anello([0, 0, -5], 57, 4.14, 0x437132, M.foglia, 'z', 44, 7);
        g.anello([0, 0, 3.3], 51.1, 1.81, 0xe7b88b, M.mollica, 'z', 48, 6);
        if (g.mid)
          for (let j = 0; j < 19; j++) {
            const a = j * 2.4,
              r = 19 + 13 * abs(cos(j * 2.13));
            seme(
              g,
              'briciola',
              [r * cos(a), r * sin(a), 5.94],
              [3.15, 8, 0.63],
              j % 2 ? 0xe64e38 : 0xdf2b20,
              M.pomodoro,
              [0, 0, a - PI / 2],
              3,
              j + 1,
            );
          }
        bullone(g, [0, 0, 10.63], 5.21, [], ORO);
        g.cilindro([0, 0, 7], 3.12, 7, bronzo, M.ottone, 'z', 13);
      }),
    );
  },
  salame(g) {
    g.gruppo(1, () =>
      g.locale([0, -139, 34], [0.457, 0, 0], () => {
        const r = (a, z) => {
          const k = max(0.968, 1.018 - (0.018 * abs(z)) / (z > 0 ? 71.6 : 46.54));
          return 39 * k * (1 + 0.014 * sin(7 * a + 0.018 * z) + 0.014 * cos(5 * a - 0.037 * z));
        };
        nastro(g, [0, 0, -198], 39.6, 78, { filo: 0xb02816, raggio: (a, z) => r(a, z + 18) + 0.5 });
        for (const z of [-339, -301, -251, -144, -102, -69])
          g.arco(
            (t) => [r(TAU * t, z + 216) * cos(TAU * t), r(TAU * t, z + 216) * sin(TAU * t), z],
            1.95,
            0xefdca6,
            M.tessuto,
            33,
            5,
          );
        for (const s of [-1, 1])
          for (const d of [-1, 1])
            g.arco(
              (t) => {
                const a = (d * PI) / 4 + s * PI * 0.5 + 0.2 * sin(t * TAU * 2),
                  z = -339 + 270 * t,
                  R = r(a, z + 216) + 1.35;
                return [R * cos(a), R * sin(a), z];
              },
              1.61,
              0xe7c58e,
              M.tessuto,
              43,
              5,
            );
        g.cilindro([0, 0, -382], 24, 8.15, 0xab774c, M.tessuto, 'z', 28, 3.11);
      }),
    );
  },

  pane(g) {
    g.gruppo(1, () => {
      g.giro(
        [0, -6, -53],
        [
          [-7, 0],
          [-6, 23],
          [3, 21],
          [8, 16],
          [8, 0],
        ],
        0x854523,
        M.ottone,
        'y',
        21,
      );
      g.anello([0, 0, -53], 20, 1.9, ORO, M.ottone, 'y', 23, 6);
    });
  },
  mozzarella(g) {
    g.gruppo(1, () => {
      for (let i = 0; i < 6; i++)
        g.locale([0, -71, -47], [(i * PI) / 3, 0, 0], () => {
          if (g.mid)
            for (const d of [-1, 1])
              seme(
                g,
                'basilico',
                [d * 5.8, 70, 18],
                [5.2, 1.21, 8.63],
                0x697822,
                M.foglia,
                [0.2, 0.65 * d, 0.13 * d],
                2,
                i + 1,
              );
          g.corda(
            [
              [0, 68, 18],
              [1, 74, 17],
              [3, 76, 18],
            ],
            1.18,
            0x4d762f,
            M.foglia,
            5,
          );
        });
      for (const d of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const a = d * (0.61 + i * 0.135);
          g.arco(
            (t) => {
              const u = (t - 0.5) * 1.83,
                r = cos(u),
                z = 64 * sin(u);
              const b = 1 + 0.039 * cos(a * 3 - 0.02 * z) + 0.016 * sin(a * 7 - 0.04 * z);
              return [60 * r * cos(a) * b, -71 + 57 * r * sin(a) * b, -47 + z, 1.64 + 1.45 * sin(t * PI)];
            },
            2.16,
            0xfff8e0,
            M.fiordilatte,
            23,
            6,
          );
        }
    });
  },
  uovo(g) {
    g.gruppo(1, () => {
      const f = alea(103);
      if (g.mid)
        for (let i = 0; i < (g.hi ? 53 : 17); i++) {
          const a = i * 2.4,
            y = 44 * f(),
            r = y <= 22 ? 45 - (y * 4) / 22 : 41 - (y - 22) * 0.4;
          const q = 0.66 + f() * 0.91;
          seme(
            g,
            'briciola',
            [(r - 0.13) * cos(a), -79 + y, -32 + (r - 0.13) * sin(a)],
            [0.64 * q, 1.15 * q, 0.69 * q],
            mescola(0x763d18, 0xbe7b3c, f()),
            M.sughero,
            [0.2, -a, 0],
            4,
            i,
          );
        }
      for (let j = 0; j < 6; j++)
        g.locale([0, -79, -32], [0, j * 1.05, 0], () => {
          g.corda(
            [
              [3, 44, 33],
              [-5, 37, 35],
              [-6, 29, 38.6],
            ],
            0.718,
            0x52361c,
            M.crosta,
            5,
          );
          g.corda(
            [
              [5, 59, 21],
              [11, 59, 15],
              [14, 56, 18],
            ],
            1.22,
            0xffdeb5,
            M.ceramica,
            6,
          );
        });
    });
  },
  farina(g) {
    g.gruppo(1, () => {
      for (const d of [-1, 1]) {
        g.corda(
          [
            [d * 53, -148, -49],
            [d * 65, -92, -49],
            [d * 60, -29, -58],
            [d * 62, -12, -49],
            [d * 60, 11, -49],
          ],
          2.12,
          0xae844f,
          M.carta,
          6,
        );
        if (g.mid)
          g.corda(
            [
              [d * 60, 10, -44],
              [d * 67, 18, -45],
              [d * 60, 20, -46],
              [d * 53, 16, -47],
            ],
            1.42,
            0xe1bb72,
            M.tessuto,
            6,
          );
      }
      if (g.hi)
        for (let j = -9; j <= 9; j++)
          g.corda(
            [
              [j * 6, 12, -44.28],
              [j * 6 + 4, 14, -44.28],
            ],
            0.68,
            CREMA,
            M.tessuto,
            4,
          );
      chicchi(g, [0, 20.1, -49], [59, 0, 5.77], 13, 'briciola', 0xffedd1, M.farina, 1.42);
    });
  },
  burrata(g) {
    g.gruppo(1, () => {
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6;
        g.corda(
          [
            [13, 59],
            [20, 52],
            [41, 39],
            [54, 29],
            [60, 22],
          ].map(([r, y], k) => {
            const b = a + 0.29 * sin(y * 0.09),
              q =
                r * (1 + (0.013 + 0.000021 * (y + 25) ** 2) * cos(7 * b + 0.026 * y) + 0.023 * sin(4 * b));
            return [q * cos(b), -73 + y, -57 - q * sin(b), k === 4 ? 1.11 : 3.53];
          }),
          2.1,
          0xfff8dc,
          M.fiordilatte,
          7,
        );
      }
      g.anello([0, -10, -57], 14, 2.35, 0x436636, M.foglia, 'y', 29, 7);
      for (let j = 0; j < 3; j++)
        seme(
          g,
          'fiordilatte',
          [(j - 1) * 22, -100 - 8 * j, 10 - 4 * (j - 1) ** 2],
          [4.2, 7, 3.8],
          0xfff8e2,
          M.fiordilatte,
          [],
          2,
          j,
        );
    });
  },

  caffe(g) {
    bollino(g, [-74.67, -36, -143], sx, 100, 'metallo');
    g.gruppo(6, () => {
      g.parts[6].padre = 1;
      g.parts[6].trasparente = true;
      g.giro(
        [0, 0, -91],
        [
          [62, 42],
          [62, 49],
          [110, 59],
          [110, 55],
          [62, 42],
        ],
        0xbab6a1,
        M.cristallo,
        'y',
        51,
      );
    });
    g.gruppo(1, () => {
      g.giro(
        [0, 0, -91],
        [
          [66, 0],
          [66, 28],
          [98, 36],
          [101, 33],
          [102, 0],
        ],
        0x2a1711,
        M.gomma,
        'y',
        26,
      );
      const f = alea(49);
      for (let j = 0; j < (g.mid ? 3 : 2); j++) {
        const n = (g.hi ? 15 : g.mid ? 11 : 7) + j * 2;
        for (let i = 0; i < n; i++) {
          const a = (TAU * (i + j * 0.53)) / n,
            r = 34 + j * 2.29 - ((g.uso === 2 || g.uso === 5) && j === 1 && i === 2 ? 4.23 : 0),
            y = 72 + j * 12 + f() * 1.6;
          seme(
            g,
            'caffe',
            [r * cos(a), y, -91 + r * sin(a)],
            [5.94, 5.21, 6.68],
            mescola(0x32160e, 0x783d20, f()),
            M.spezia,
            [0.12, -a, 0.22 * f()],
            2,
            j + i,
          );
        }
      }
      for (let i = 0; i < (g.hi ? 13 : 6); i++) {
        const a = i * 2.4,
          r = 33 * sqrt(i / 13);
        seme(
          g,
          'caffe',
          [r * cos(a), 102, -91 + r * sin(a)],
          [6.2, 4.56, 8.31],
          0x51220e,
          M.spezia,
          [i * 0.21, 0, a],
          2,
          i,
        );
      }
    });
    g.gruppo(2, () => {
      g.anello([0, -39, -275], 37, 3.25, 0x212529, M.gomma, 'z', 32, 7);
      g.corda(
        [
          [-98, -63, -211],
          [-139, -62, -156],
        ],
        14.38,
        0x212122,
        M.gomma,
        15,
      );
    });
    for (const d of [-1, 1]) for (const y of [29, -91]) bullone(g, [d * 49, y, 41], 3.21);
  },
  gorgonzola(g) {
    for (const d of [-1, 1])
      avvolgi(
        g,
        d < 0 ? 'marca' : 'ingredienti',
        [0, -39, -94],
        (y) => 103.49 - 0.065 * abs(y),
        86,
        72,
        2.63 * d,
      );
    g.gruppo(1, () => {
      g.cilindro([0, 23.34, -94], 95, 6.74, 0xf6e3b1, M.formaggio, 'y', 49, 3);
      const f = alea(50);
      if (g.mid)
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4,
            r = f() * 43 + 19;
          const ramo = (t, d) => [
            (r + t * 24) * cos(a + d * 0.125 * t) + 1.41 * sin(i + t * 9),
            26 - 0.5 * t,
            -94 + (r + t * 24) * sin(a + d * 0.125 * t) + 1.31 * cos(t * 9),
            1.83 - t * 1.19,
          ];
          for (const d of [1, -1])
            g.arco((t) => ramo(t, d), 1.89, i % 3 ? 0x235749 : 0x759272, M.formaggio, 10, 6);
          const p = ramo(0.55, 1);
          seme(g, 'briciola', p, [6.65, 2.11, 4.13], 0xc6ce91, M.formaggio, [0.21, a, 0.1], 3, i);
        }
    });
    g.gruppo(2, () => {
      g.tubo([0, 16, -277], 27.8, 20, 13, 0x3a543c, M.smalto, 'z', 23);
      g.anello([0, 16, -283], 25.5, 1.86, ORO, M.ottone, 'z', 23, 6);
    });
  },
  prosecco(g) {
    cantina(g, -46, -195, 495, 63, 0x89802d);
    g.gruppo(1, () => {
      // Irroratore ad anello e coppetta d'appoggio della collana di bolle.
      g.corda(
        [
          [-16, -46, 48],
          [-36, -48, 42],
          [-42, -41, 26],
          [-60, -32, 18],
          [-62, 2, 12],
          [-56, 21, 7],
        ],
        3.65,
        bronzo,
        M.ottone,
        8,
      );
      g.anello([-53, -37, 19], 12.6, 2.52, 0xdeb868, M.ottone, 'y', 21, 6);
    });
    g.gruppo(2, () => {
      g.anello([0, -46, -385], 31.8, 1.7, ORO, M.ottone, 'z', 30, 6);
      g.cilindro([0, -46, -479], 25, 3.64, 0xad7b47, M.sughero, 'z', 28, 1);
      sigillo(g, [0, -46, -480.7], avanti, 15);
    });
  },
  miele(g) {
    nastro(g, [0, -25, -82], 81.42, 115, { filo: 0x583011 });
    for (const z of [-159, -4]) {
      g.anello([0, -25, z], 81.33, 3.85, 0x935c1f, M.ottone, 'z', 43, 8);
      if (g.mid)
        for (let i = 0; i < 15; i++)
          g.locale([0, -25, z], [0, 0, ((i + 0.4) * TAU) / 15], () => {
            g.tubo([0, 81.24, 0], 11.4, 9.5, 3.9, 0xf4b238, M.ottone, 'y', 6);
          });
    }
    g.gruppo(2, () => {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.33;
        seme(
          g,
          'fiordilatte',
          [53 * cos(a), -25 + 53 * sin(a), -262 - (112 * (a + i * TAU)) / 31],
          [5.87, 5.2, 6.1],
          0xfdb535,
          M.olio,
          [1, i, 0],
          2,
          i,
        );
      }
    });
  },
  lambrusco(g) {
    cantina(g, -42, -173, 452, 69, 0x491323);
    g.gruppo(2, () => {
      for (const d of [-1, 1]) {
        g.corda(
          [
            [d * 54, -4, -22],
            [d * 64, -4, -13],
            [d * 76, 18, -12],
            [d * 80, 43, -59],
          ],
          4.6,
          0xa85527,
          M.ottone,
          9,
        );
        g.cilindro([d * 68, 1, -15], 12.1, 18, 0x53402a, M.ceramica, 'y', 16, 3);
        g.anello([d * 68, 0, -15], 12.8, 2.6, ORO, M.ottone, 'y', 22, 6);
      }
    });
  },

  cinghiale(g) {
    bollino(g, [59.6, -65, -35], dx, 73, 'metallo');
    for (const d of [-1, 1]) {
      for (const z of [-347, -335, -323, -311])
        g.anello([52 * d, -75, z], 24.51, 3.22, 0x615752, M.inox, 'z', 24, 6);
      g.cilindro([d * 61, -72, -134], 17, 25, bronzo, M.ottone, 'y', 20, 3);
      g.tubo([d * 61, 43, -134], 14, 9, 10, 0x414444, M.inox, 'y', 23);
    }
    g.cilindro([0, 5, -112], 26, 12, bronzo, M.ottone, 'y', 23, 2);
    if (g.mid)
      g.gruppo(1, () => {
        for (let j = 0; j < 13; j++) {
          const z = -246 + j * 4;
          const y = 17 + 34 * sqrt(max(0.08, 1 - ((z + 237) / 65) ** 2));
          g.corda(
            [
              [0, y - 14, z, 4],
              [-1, y + 5, z + 5, 2.86],
              [0, y + 11 - 3 * cos(j), z + 9, 0.43],
            ],
            3,
            0x3d241a,
            M.pelle,
            5,
          );
        }
      });
  },
  cacciucco(g) {
    manici(g, 116);
    for (const d of [-1, 1]) {
      if (g.mid)
        for (let i = 0; i < 10; i++) {
          const t = 0.126 + 0.087 * i;
          const [x,y,z,spessore]=tentacolo(d,t);
          const r = 4.2 - 1.56 * t;
          g.tubo([x, y, z + spessore * (g.hi?.91:.79)], r, r * 0.46, 3.8, 0xf3aa8c, M.salume, 'z', 11);
        }
      g.gruppo(1, () =>
        g.locale([d * 43, 28, -111], [d * 0.52, d * 0.36, -0.06], () => {
          for (let j = 0; j < 3; j++) {
            const z = 19 + j * 7;
            g.arco(
              (t) => [29.9 * cos(t * PI), 25.5 * sin(t * PI), z + 3 * cos(t * PI)],
              1.79,
              0x426661,
              M.frutta,
              14,
              5,
            );
          }
          g.corda(
            [
              [-19, -4, 72],
              [-16, -9, 79],
              [0, -12, 85],
              [16, -9, 79],
              [19, -4, 72],
            ],
            2.34,
            0x4a2020,
            M.salume,
            6,
          );
        }),
      );
    }
  },
  nduja(g) {
    g.gruppo(1, () => {
      nastro(g, [0, -51, -86], 67, 92, {
        filo: 0xc23210,
        raggio: (a, z) => {
          const t = z + 6;
          return (
            66 *
              (1.018 - (0.018 * abs(t)) / (t < 0 ? 34.6 : 53.2)) *
              (1 + 0.014 * sin(7 * a + 0.018 * t) + 0.014 * cos(a * 5 - 0.037 * t)) +
            0.45
          );
        },
      });
      g.arco(
        (t) => [64.9 * cos(12.566 * t), -51 + 64.9 * sin(12.566 * t), 1 + 11 * t],
        2.76,
        0xede0ae,
        M.tessuto,
        72,
        6,
      );
      g.corda(
        [
          [-60, -24, 11],
          [-72, -15, 12],
          [-79, -20, 23],
          [-77, -31, 17],
          [-67, -31, 7],
          [-71, -44, 5],
        ],
        3.6,
        0xe5c38c,
        M.tessuto,
        6,
      );
    });
    g.gruppo(2, () => {
      for (let i = 0; i < 4; i++)
        g.arco(
          (t) => {
            const u = 0.313 + 0.561 * t,
              a = i * PI * 0.5 - 0.69 + 0.27 * sin(t * PI),
              r = 44.52 - 34 * u * u;
            return [r * cos(a), -57 + 47 * sin(u * PI * 0.7) + r * sin(a), -215 - u * 263];
          },
          2.27,
          0xd13d13,
          M.olio,
          20,
          6,
        );
    });
  },
  gelato(g) {
    const involucro = g.parts[0].idx.length;
    g.giro(
      [0, -77, -47],
      [
        [-26, 34.6],
        [-26, 38.5],
        [26, 54.4],
        [26, 51.2],
        [-26, 34.6],
      ],
      0xe5c884,
      M.carta,
      'y',
      42,
    );
    for (const d of [-1, 1])
      calco(g, d < 0 ? 'marca' : 'ingredienti', [0, -77, -47], d * 1.47, 46, 47, {
        da: involucro,
        n: 19,
        m: 5,
        gap: 0.291,
      });
    g.gruppo(1, () => {
      const f = alea(539);
      for (let j = 0; j < (g.hi ? 72 : g.mid ? 18 : 0); j++) {
        const a = f() * TAU,
          z = (f() - 0.5) * 96;
        const k =
          sqrt(1 - (z / 53) ** 2) * (1 + 0.069 * sin(4 * a + 0.1 * z) + 0.031 * cos(7 * a - 0.14 * z));
        if (sin(a) < -0.36) continue;
        seme(
          g,
          'mandorla',
          [50.1 * k * cos(a), 83 + 46.2 * k * sin(a), -51 + z],
          [1.66, 1.86, 4.33],
          [CREMA, 0x9abc56, 0xff587c, 0xffae31][j % 4],
          M.pasta,
          [f() * 3, a, j],
          3,
          j,
        );
      }
      for (const d of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const a = j * 0.68 - 0.32,
            r = g.mid ? 52.52 : 42.02;
          seme(
            g,
            'fiordilatte',
            [d * (34 + r * cos(a)), 34 + 6 * sin(a), -49 + 48 * sin(a)],
            [7, 9, 8],
            d < 0 ? 0xffb999 : 0xa3dfac,
            M.crema,
            [a, j, 1.71],
            2,
            j + 1,
          );
        }
    });
  },
  zuppa(g) {
    manici(g, 121);
    g.gruppo(1, () => {
      for (const d of [-1, 1])
        g.locale([d * 76, 56, -147], [0.061, 0, -d * 0.48], () => {
          for (const y of [-7, 4, 10])
            g.anello([0, y, 0], 15.47, 1.72, y === 4 ? 0xe5792e : 0xc34e10, M.frutta, 'y', 21, 6);
        });
    });
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4,
        r = 61 + 29 * abs(cos(j));
      seme(
        g,
        j % 2 ? 'cece' : 'fagiolo',
        [r * cos(a), 23, -116 + r * sin(a)],
        [8.2, 6.4, 10.1],
        j % 2 ? 0xeec781 : 0x8e4427,
        M.frutta,
        [0.45, a, 0],
        2,
        j + 1,
      );
    }
    g.gruppo(2, () => {
      for (let j = 0; j < 7; j++)
        seme(
          g,
          'cece',
          [27 + 22 * cos(j * 2.4), 130 - 2.23 * abs(sin(j)), -309 + 28 * sin(j * 2.4)],
          [6, 4.3, 6.5],
          j % 2 ? 0xf9dca7 : 0xca6b21,
          M.frutta,
          [0.13, j, 0.149],
          3,
          j + 1,
        );
    });
  },

  divano(g) {
    g.gruppo(1, () => {
      bollino(g, [61.16, -59, -182], dx, 55, 'carta', 26);
      const filo = 0xd5b171;
      for (const d of [-1, 1]) {
        g.corda(
          [
            [d * 58, -66, -46],
            [d * 61, -65, -154],
            [d * 58, -66, -282],
          ],
          1.92,
          filo,
          M.tessuto,
          7,
        );
        if (g.hi)
          for (let j = 0; j < 19; j++) {
            const z = -270 + j * 11.29;
            g.corda(
              [
                [d * 61.05, -56, z],
                [d * 61.05, -57, z + 6.78],
              ],
              0.67,
              filo,
              M.tessuto,
              4,
            );
          }
        for (const z of [-235, -90]) {
          g.corda(
            [
              [d * 2, 10, z],
              [d * 53, 10, z],
              [d * 59, 5, z],
              [d * 60, -44, z],
              [d * 61, -72, z],
            ],
            3.23,
            0x724022,
            M.pelle,
            8,
          );
          vite(g, 61 * d, -68, z, 4.36);
        }
      }
    });
    for (const d of [-1, 1]) g.tubo([63 * d, -60, -372], 15.69, 13, 6, 0x79502a, M.ottone, 'z', 23);
  },
  guidato(g) {
    const b = g.parts[1];
    for (let i = 1; i < b.p.length; i += 3) b.p[i] += 34;
    b.fulcro = [0, 36, -260];
    nastro(g, [0, -67, -79], 56.38, 100, { filo: 0x61442a });
    g.cilindro([0, -18, -260], 59, 15, 0x8b4722, M.pelle, 'y', 34, 4);
    g.anello([0, -17, -260], 57.5, 4.22, ORO, M.ottone, 'y', 32, 7);
    g.gruppo(1, () => {
      g.locale([0, 36, -260], [0, PI / 4, 0.026], () => {
        for (const d of [-1, 1]) {
          g.corda(
            [
              [d * 113, 45, -44],
              [d * 113, 51, -36],
              [d * 113, 51, -9],
              [d * 113, 46, 1],
            ],
            3.13,
            0xe1ac46,
            M.smalto,
            8,
          );
          bullone(g, [d * 118.6, 25, -20], 4.34, d < 0 ? sx : dx);
          if (g.mid)
            for (let i = 0; i < 9; i++)
              seme(
                g,
                'briciola',
                [d * 103, 6, -82 + 21 * i],
                [2.73, 3.12, 4.73],
                0xfbe0a1,
                M.farina,
                [0, 0.192 * i, 0],
                3,
                i + 1,
              );
        }
      });
    });
    g.gruppo(2, () => morsetto(g, [0, 17, -21], 12, 15, 'y'));
  },
  nofly(g) {
    nastro(g, [0, -66, -90], 62.6, 93, { filo: 0xe9ad33, raggio: (a, z) => 62.33 - (z * 2) / 139 });
    g.cilindro([0, -66, -455], 35.8, 19, 0x242723, M.gomma, 'z', 24, 5);
    g.anello([0, -66, -463], 36.6, 4.9, bronzo, M.ottone, 'z', 31, 7);
    for (const d of [-1, 1]) {
      g.locale([d * 49.5, -66, -230], [0, d * PI * 0.5, 0], () => {
        g.cilindro([0, 0, 0], 28, 11, 0x2f3c34, M.gomma, 'z', 27, 4);
        g.cilindro([0, 0, 7], 23, 8, 0xac7227, M.ottone, 'z', 26, 3);
        g.anello([0, 0, 11], 16.8, 2.21, 0x584538, M.inox, 'z', 24, 5);
        for (let j = 0; j < 6; j++) bullone(g, [19 * cos((j * PI) / 3), 19 * sin((j * PI) / 3), 11], 3);
      });
    }
  },
  quattordici(g) {
    g.locale([0, -60, -176], [0.208, 0, 0], () => {
      nastro(g, [0, 0, -34], 49.76, 106, { filo: 0xe3a74d, raggio: (a, z) => 49.77 - (7 * z) / 122 });
      g.anello([0, 0, -173], 71.4, 3.15, ORO, M.ottone, 'z', 42, 7);
      for (const d of [-1, 1])
        g.arco(
          (t) => [d * (62 + 18 * sin(t * PI)), 8 * sin(t * PI), 75 + 43 * t],
          4.97,
          0x703722,
          M.pelle,
          15,
          8,
        );
      if (g.mid)
        for (let i = 0; i < 13; i++)
          g.corda(
            [
              [-62, -i + 6, 97 + i],
              [-63, 4 - i, 97 + i],
            ],
            1.24,
            0xd69944,
            M.ottone,
            5,
          );
    });
    g.gruppo(2, () => {
      g.locale([0, -60, -176], [0.208, 0, 0], () => {
        for (const d of [-1, 1]) bullone(g, [d * 31, -14, 162.63], 5.11, [], ORO);
      });
    });
  },
  panettone(g) {
    g.gruppo(1, () => {
      for (const d of [-1, 1])
        avvolgi(g, d < 0 ? 'marca' : 'ingredienti', [0, -30, -151], 133.74, 93, 75, d * 1.23);
      if (g.mid)
        for (let i = 0; i < 12; i++) {
          const a = (i * TAU) / 12;
          g.corda(
            [
              [132 * cos(a), 65, -151 + 132 * sin(a)],
              [132.81 * cos(a), 44, -151 + 132.81 * sin(a)],
            ],
            1.5,
            0xdb9c49,
            M.carta,
            5,
          );
        }
    });
    g.tubo([0, -92, -151], 153, 149, 16, bronzo, M.ottone, 'y', 44);
    g.cilindro([0, -17, -376], 13, 12, ROSSO, M.gomma, 'y', 17, 5.65);
    g.cilindro([0, -10, -376], 8.1, 7, 0xff9413, M.luce, 'y', 24, 3);
  },

  occhio(g) {
    g.giro(
      [0, -45, 37],
      [
        [0, 27],
        [0, 43],
        [3, 46],
        [10, 45],
        [13, 41],
        [14, 33],
        [13, 29],
        [8, 27],
        [0, 27],
      ],
      0xd28e34,
      M.crosta,
      'z',
      65,
      (a) => 1 + 0.045 * cos(a * 21),
    );
    g.oliva([0, -45, 45], [28, 28, 6.85], 0xa7190c, M.pomodoro, 37);
    if (g.mid)
      for (let i = 0; i < 35; i++) {
        const a = i * 2.4,
          t = 36 + 3 * sin(i);
        seme(
          g,
          'briciola',
          [cos(a) * t, -45 + t * sin(a), 50.64],
          [1.91, 2.16, 1.05],
          0xfce5b1,
          M.farina,
          [0, 0, a],
          3,
          i,
        );
      }
    g.gruppo(2, () => {
      if (g.mid)
        for (let i = 0; i < 16; i++) {
          const a = (i * PI) / 8;
          seme(
            g,
            'mandorla',
            [40 * sin(a), 42 + 40 * cos(a), 46.89],
            [3.01, 6.81, 4],
            0xe5b95f,
            M.mollica,
            [0, 0, -a],
            3,
            i,
          );
        }
    });
  },
  grissini(g) {
    g.gruppo(1, () => {
      const centro = (i, z) => {
        const a = (i * TAU) / 5,
          t = (40 + i * 15 - z) / 674;
        return [
          cos(a) * 32 + 2 * cos(23 * t + a),
          sin(a) * 31 + 1.69 * sin(29 * t),
          15 * (1 + 0.09 * cos(31 * t + a)),
        ];
      };
      // Inviluppo della carta intorno ai cinque dischi della sezione.
      function raggio(a, z) {
        let r = 1e5;
        for (let j = -10; j <= 10; j++) {
          const u = a + j * 0.077;
          let d = 0;
          for (let k = 0; k < 5; k++) {
            const [x, y, t] = centro(k, z);
            d = max(d, x * cos(u) + y * sin(u) + t);
          }
          r = min(r, d / cos(u - a));
        }
        return r + 0.56;
      }
      nastro(g, [0, -49, -176], 46, 121, { filo: 0x574631, raggio: (a, z) => raggio(a, z - 176) });
      for (const z of [-84, -339, -495])
        g.arco(
          (t) => {
            const a = TAU * 2 * t,
              d = z + 12.7 * t,
              r = raggio(a, d);
            return [r * cos(a), -49 + r * sin(a), d];
          },
          2.61,
          0xba894d,
          M.tessuto,
          59,
          6,
          22,
        );
      if (g.mid)
        for (let i = 0; i < 5; i++)
          for (let k = 0; k < (g.hi ? 16 : 5); k++) {
            const z = k < 8 ? -555 + 35 * k + 6 * cos(i + k) : -94 + 16 * (k - 8) + 3 * cos(k);
            const [x, y, r] = centro(i, z),
              a = (i * TAU) / 5 + sin(i * 6 + k) * 1.28;
            seme(
              g,
              'mandorla',
              [x + (r - 0.77) * cos(a), -49 + y + (r - 0.77) * sin(a), z],
              [2.06, 2.1, 4.98],
              0xf2ce8a,
              M.mollica,
              [0.41, 0.2, a],
              3,
              k,
            );
          }
    });
  },
  magnum(g) {
    nastro(g, [0, 16, -122], 29.32, 90, { filo: 0x895129 });
    g.gruppo(2, () => {
      g.tubo([0, 22, 31], 40.1, 29, 10, 0x213633, M.gomma, 'z', 43);
      g.anello([0, 22, 41], 33, 2.72, 0x984a24, M.pelle, 'z', 36, 7);
    });
    for (const z of [-225, -185, -58, -27]) {
      g.anello([0, 16, z], 29.2, 2.21, ORO, M.ottone, 'z', 30, 6);
      if (g.mid) g.anello([0, 16, z + 4], 29.4, 1.51, grafite, M.gomma, 'z', 30, 5);
    }
    g.cilindro([0, 16, -232], 25, 6, 0x42676b, M.vetro, 'z', 31, 2);
    g.scatola([0, -93.2, -216], [155, 13, 523], 0x927759, M.ottone, 5.2);
    for (const d of [-1, 1]) g.cilindro([55 * d, -81.1, -215], 9.6, 517, 0x5d3220, M.legno, 'z', 17, 3);
    for (const z of [-345, -233, -59]) chicchi(g, [0, -14.6, z], [56, 0, 49], 9);
  },
  balsamico(g) {
    if (g.mid) sigillo(g, [-64, -133, -386], sx, 16);
    g.tubo([0, -31, -462], 32, 28.5, 43, 0x4a2922, M.pelle, 'z', 28);
    for (const z of [-480, -444]) g.anello([0, -31, z], 32.1, 2.31, ORO, M.ottone, 'z', 32, 6);
    for (const d of [-1, 1]) {
      g.corda(
        [
          [24 * d, -114, -58],
          [63 * d, -112, -63],
          [86 * d, -75, -48],
        ],
        6.5,
        bronzo,
        M.ottone,
        10,
      );
      g.corda(
        [
          [24 * d, -112, -193],
          [63 * d, -104, -198],
          [86 * d, -58, -206],
        ],
        6.5,
        bronzo,
        M.ottone,
        10,
      );
    }
  },
  retro(g) {
    g.gruppo(1, () => bollino(g, [36.63, -138, -110], dx, 65, 'metallo', 33));
    g.gruppo(2, () => {
      g.tubo([-64, -58, -96], 42.5, 37, 4.46, 0x704434, M.ottone, 'x', 41);
      if (g.mid)
        for (let i = 0; i < 12; i++) {
          const a = (TAU * i) / 12;
          bullone(g, [-65, -58 + 40 * cos(a), -96 + 40 * sin(a)], 2.25, sx, i % 3 ? ORO : 0xd93815);
        }
    });
    g.locale([-52, -31, 7], [0, -0.38, -0.23], () => {
      g.cilindro([0, 0, 0], 4.8, 9, bronzo, M.ottone, 'y', 13, 2);
      for (let d of [-1, 1]) g.anello([0, d * 41.21, 0], 21.67, 2, bronzo, M.ottone, 'y', 24, 6);
    });
    g.tubo([0, -60, -516], 21.69, 14.24, 8, 0x492d25, M.inox, 'z', 32);
  },

  foto(g) {
    bollino(g, [90.1, -45, -14], dx, 71, 'metallo');
    adesivo(g, 'logo', [-43, -68, 31.61], 45, 9);
    // Guarnizione e godronatura in corrispondenza della ghiera esterna.
    g.anello([0, -44, -134], 36, 1.86, 0xdaae66, M.ottone, 'z', 37, 7);
    if (g.mid)
      for (let i = 0; i < 34; i++)
        g.locale([0, -44, -127], [0, 0, (i * TAU) / 34], () => {
          g.scatola([0, 36.14, 0], [2.79, 2.54, 8.4], i === 22 ? ROSSO : grafite, M.gomma, 0.61);
        });
    g.gruppo(2, () => {
      const co = 0xccdfd3;
      if (g.mid)
        for (let i = -4; i <= 4; i++)
          g.corda(
            [
              [-46, 10 + 2.08 * i, 7],
              [62, 10 + 2.08 * i, 7],
            ],
            0.83,
            co,
            M.vetro,
            4,
          );
      for (let j of [-1, 1]) bullone(g, [j * 69, 10, 3], 3.51);
    });
    g.cilindro([-58, -12, 4], 13, 15, 0x222527, M.gomma, 'y', 27, 2);
    g.cilindro([-58, -4, 4], 9, 6.77, 0xca2f1a, M.rosso, 'y', 24, 2.11);
  },
  yogurt(g) {
    for (const d of [-1, 1]) adesivo(g, 'targhetta', [d * 36.67, -90, -63], 33, 16, [0, (d * PI) / 2, 0]);
    g.gruppo(1, () => {
      for (const d of [-1, 1])
        avvolgi(g, d < 0 ? 'marca' : 'ingredienti', [0, -4, -56], 72.37, 70, 65, d * 1.91);
      g.anello([0, 44, -56], 70.4, 2.67, ACCIAIO, M.alluminio, 'y', 44, 7);
      g.corda(
        [
          [51, 32, -59],
          [68, 46, -62],
          [81, 47, -67],
          [91, 36, -70],
          [93, 22, -69],
        ],
        5.3,
        ACCIAIO,
        M.alluminio,
        7,
      );
      if (g.mid) {
        for (let i = 0; i < 19; i++) {
          const a = i * 0.91,
            r = 23 + 34 * abs(sin(i * 3));
          seme(
            g,
            'fiordilatte',
            [r * cos(a), 29, -56 + r * sin(a)],
            [11, 6.11, 13],
            0xfff5dc,
            M.fiordilatte,
            [0, a, 0],
            2,
            1 + i,
          );
        }
        for (let i = 0; i < 4; i++)
          seme(
            g,
            'uva',
            [39 * cos(i + 3), 32, -56 + 40 * sin(i + 3)],
            [10, 9, 10],
            0x3c2946,
            M.pruina,
            [i, 1, 0],
            2,
            i,
          );
      }
    });
  },
  reggiano(g) {
    bollino(g, [0, -62, 11.16], [], 71, 'metallo', 29);
    for (const d of [-1, 1]) for (const z of [-264, -24]) for (const y of [-78, 41]) vite(g, 66 * d, y, z);
    g.cilindro([0, 58.28, -115], 49.8, 4.68, 0x6d7067, M.inox, 'y', 35, 1.1);
    g.anello([0, 58.3, -115], 49.8, 2.84, 0x46403b, M.inox, 'y', 47, 7);
    g.gruppo(1, () => {
      if (g.mid) avvolgi(g, 'logo', [0, 89.3, -115], (y) => 49.38 - abs(y) * 0.066, 73, 15, -1.14);
    });
    if (g.mid) {
      for (const d of [-1, 1])
        for (const z of [-81, -24, -198])
          seme(g, 'briciola', [52 * d, 58.7, z], [7, 3, 8], 0xffe2a7, M.formaggio, [z, 0.4, d * 0.4], 2, z);
      chicchi(g, [0, 58.41, -44], [81, 0, 53], 18, 'briciola', 0xf7ce74, M.formaggio, 2.53);
    }
  },
  olio(g) {
    g.gruppo(2, () =>
      nastro(g, [115, -34, -99], 31.99, 83, { filo: 0x9a8c42, raggio: (a, z) => 31.99 + 0.0027 * z }),
    );
    // Le staffe a U si inclinano insieme all'oliera.
    for (const z of [-173, -27]) {
      g.scatola([95, -71, z], [77, 12, 17], 0x88572c, M.legno, 6);
      bullone(g, [95, -71, z + 8.62], 3);
      g.gruppo(2, () => {
        g.tubo([115, -34, z], 36.65, 31.22, 10, bronzo, M.ottone, 'z', 26);
        g.corda(
          [
            [87, -58, z],
            [95, -71, z],
            [124, -70, z],
          ],
          5.4,
          0x934725,
          M.pelle,
          7,
        );
      });
    }
    g.corda(
      [
        [-68, -78, -252],
        [-88, -64, -264],
        [-91, -65, -294],
        [-66, -74, -306],
      ],
      4.91,
      bronzo,
      M.ottone,
      8,
    );
  },
  usucapione(g) {
    g.gruppo(1, () =>
      g.locale([0, -142, -91], [0.06, 0, 0], () => {
        bollino(g, [-31.62, 2, -4], sx, 81, 'metallo', 45);
        for (const y of [-36, 37]) {
          g.corda(
            [
              [-32, y, -42],
              [-32, y, 42],
              [-29, y, 48],
              [-23, y, 48],
            ],
            1.21,
            0xebb85b,
            M.tessuto,
            5,
          );
          if (g.hi)
            for (let j = -3; j <= 3; j++)
              g.corda(
                [
                  [-33, y - 1.34, 9 * j],
                  [-33, y + 1.34, 9 * j],
                ],
                0.67,
                0x7d391b,
                M.pelle,
                4,
              );
        }
      }),
    );
    g.tubo([0, -57, -303], 22.81, 18.61, 11, 0x213d38, M.smalto, 'z', 32);
    g.cilindro([0, -24, -419], 9.21, 7.63, bronzo, M.ottone, 'y', 19, 2.55);
    g.cilindro([0, -17, -419], 4.91, 9.8, 0xb3271c, M.rosso, 'y', 20, 2.91);
    for (const z of [-390, -360, -331]) g.anello([0, -57, z], 19.06, 1.5, 0x8e5521, M.ottone, 'z', 25, 6);
  },

  mulino(g) {
    g.gruppo(2, () => {
      g.parts[2].fulcro = [0, -42, 34];
      g.giro(
        [0, -42, 0],
        [
          [-52, 0],
          [-51, 39],
          [-43, 38],
          [-34, 32],
          [-28, 30],
          [16, 27],
          [22, 38],
          [25, 38],
          [26, 0],
        ],
        bronzo,
        M.ottone,
        'z',
        32,
      );
      for (let i = 0; i < 4; i++)
        g.locale([0, -42, 34], [0, 0, PI * 0.25 + i * PI * 0.5], () => {
          g.corda(
            [
              [-4, 56, -2],
              [-46, 56, 0],
              [-49, 108, 0],
              [-50, 173, 0],
              [-4, 173, -1],
            ],
            2.53,
            0x743924,
            M.pelle,
            6,
          );
          g.corda(
            [
              [-3, 23, -4],
              [-42, 56, -2],
              [-46, 58, -2],
            ],
            1.87,
            0xe4c57f,
            M.tessuto,
            6,
          );
          if (g.mid) for (const y of [61, 108, 174]) bullone(g, [0, y, 7], 3.3, [], bronzo);
        });
    });
    for (const z of [-193, -409]) g.anello([0, -48, z], 68.25, 1.52, bronzo, M.ottone, 'z', 42, 6);
    g.gruppo(1, () => {
      const f = alea(21);
      for (let i = 0; i < (g.hi ? 52 : g.mid ? 15 : 0); i++) {
        const r = 56 * sqrt(f()),
          a = i * 2.4;
        seme(
          g,
          'mandorla',
          [r * cos(a), 75.8 + 28 * sqrt(1 - (r / 69) ** 2), -301 + r * sin(a)],
          [3.8, 2.36, 7.86],
          mescola(0xc77b23, 0xffdb7e, f()),
          M.mollica,
          [0.27, i, 0.16],
          3,
          i,
        );
      }
      g.anello([0, 25, -301], 41, 4.3, 0x49352a, M.inox, 'y', 24, 6);
    });
  },
  pepe(g) {
    g.gruppo(2, () => {
      g.parts[2].fulcro = [0, -48, 17];
      g.giro(
        [0, -48, 0],
        [
          [67, 0],
          [70, 35],
          [77, 34],
          [81, 18],
          [96, 18],
          [99, 21],
          [108, 19],
          [109, 0],
        ],
        bronzo,
        M.ottone,
        'z',
        30,
      );
      if (g.mid)
        for (let j = 0; j < 16; j++) {
          const a = (j * PI) / 8;
          g.cilindro([19.8 * cos(a), -48 + 19.8 * sin(a), 102], 1.29, 8.4, ORO, M.ottone, 'z', 6);
        }
      bullone(g, [0, -48, 109], 9);
    });
    for (const z of [-454, -468]) g.anello([0, -48, z], 70.7, 1.65, bronzo, M.ottone, 'z', 47, 6);
    g.cilindro([0, -48, -476.25], 44, 3.8, 0x363433, M.inox, 'z', 32, 1.8);
    if (g.mid)
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12;
        bullone(g, [31 * cos(a), -48 + 31 * sin(a), -478.23], 4.31, avanti);
      }
  },
  fagioli(g) {
    g.gruppo(1, () =>
      g.locale([0, -21, -66], [0, -0.416, 0.023], () => {
        for (let d of [-1, 1]) {
          avvolgi(
            g,
            d < 0 ? 'marca' : 'ingredienti',
            [0, 20, 0],
            (y) => 92.15 - 0.0091 * abs(y + 20),
            77,
            81,
            d * 2.21 + 0.416,
          );
        }
      }),
    );
    g.gruppo(2, () => {
      // Serraggio delle sei bocche, nessun cerchio sospeso fra i tubi.
      for (let z of [-351, -412]) g.tubo([0, -71, z], 52.2, 46, 13, 0xa5492c, M.smalto, 'z', 30);
    });
    g.corda(
      [
        [-45, -50, -285],
        [-64, -47, -273],
        [-68, -67, -225],
        [-44, -77, -209],
      ],
      5.24,
      bronzo,
      M.ottone,
      10,
    );
  },
  lasagna(g) {
    bollino(g, [-91.24, -70, -162], sx, 65, 'metallo', 32);
    for (const d of [-1, 1]) {
      for (const z of [-358, -292, -62, 13]) vite(g, d * 90.9, -73, z, 4.4);
      g.corda(
        [
          [d * 69, -78, -307],
          [d * 107, -77, -298],
          [d * 116, -77, -271],
          [d * 116, -77, -209],
          [d * 107, -77, -194],
          [d * 68, -78, -186],
        ],
        6.1,
        0x969697,
        M.inox,
        10,
      );
      g.cilindro([d * 116, -77, -241], 10, 69, ROSSO, M.gomma, 'z', 14, 4);
      if (g.mid)
        for (let i = 0; i < 10; i++) {
          const k = i % 3;
          g.gruppo(k === 2 ? 2 : k === 1 ? 1 : 0, () =>
            seme(
              g,
              'fiordilatte',
              [d * 77, (k === 0 ? -12 : k === 1 ? 7 : 26) + 1, -363 + i * 39 + sin(i) * 13],
              [4.2, 6.8, 8.8],
              i % 3 === 0 ? 0xc24418 : 0xf5dc93,
              k === 0 ? M.pomodoro : M.fiordilatte,
              [i, 0, 0],
              3,
              i,
            ),
          );
        }
    }
  },
  pinguino(g) {
    nastro(g, [0, -32, 3], 39.29, 50, { filo: 0x168091 });
    for (const d of [-1, 1]) {
      g.corda(
        [
          [d * 47, -93, -305],
          [d * 47, -75, -324],
          [d * 39, -59, -308],
          [d * 38, -60, -274],
        ],
        3.11,
        0x254565,
        M.smalto,
        8,
      );
      g.scatola([d * 52, -116, -150], [4, 17, 231], 0x97a6b4, M.inox, 1.88);
      for (const z of [-258, -236, -130, -42]) vite(g, d * 54, -112, z);
      for (let j = 0; j < 6; j++) {
        const z = -267 + j * 8;
        g.corda(
          [
            [d * 52, -120, z],
            [d * 52, -127, z - 4],
          ],
          2.95,
          ACCIAIO,
          M.inox,
          5,
        );
      }
      g.gruppo(1, () => {
        if (d < 0 && g.mid)
          for (let j = 0; j < 5; j++)
            g.corda(
              [
                [-83, 10, -73 - j],
                [-86 + 4 * j, 6, -53 + cos(j) * 4],
              ],
              1.7,
              0xe3bf80,
              M.tessuto,
              5,
            );
      });
    }
  },

  meganavi(g) {
    bollino(g, [58, -61, -77], dx, 87, 'metallo');
    // Passacavo della campana e ferri navali sulle due testate del rotore.
    g.corda(
      [
        [-43, -27, -133],
        [-60, -4, -141],
        [-39, 7, -161],
        [-21, -15, -149],
      ],
      4.1,
      bronzo,
      M.ottone,
      8,
    );
    for (const s of [-1, 1])
      for (const z of [-147, -22]) {
        g.scatola([s * 47, -13, z], [19, 16, 21], grafite, M.inox, 4);
        bullone(g, [s * 47, -4.93, z], 4.75, su, ORO);
      }
    g.gruppo(2, () => {
      for (const z of [-451, -276]) {
        g.anello([0, -60, z], 60.7, 2.64, bronzo, M.ottone, 'z', 42, 7);
        if (g.mid)
          for (let i = 0; i < 6; i++) {
            const a = (TAU * (i + 0.5)) / 6;
            bullone(g, [cos(a) * 43.5, -60 + sin(a) * 43.5, z], 4, z === -451 ? [] : avanti);
          }
      }
    });
  },
  popcorn(g) {
    g.anello([0, 63, -87], 87.22, 3.03, 0xca9c69, M.carta, 'y', 45, 7);
    // I due cartigli seguono la conicità del bicchiere.
    for (const s of [-1, 1])
      avvolgi(
        g,
        s < 0 ? 'marca' : 'ingredienti',
        [0, -28, -87],
        (y) => 78.71 + y * 0.1318,
        81,
        83,
        (s * PI) / 2,
      );
    g.scatola([0, -55, -176], [47, 35, 41], bronzo, M.ottone, 6);
    g.gruppo(1, () => {
      const rd = alea(13719);
      for (let i = 0; i < (g.hi ? 47 : g.mid ? 21 : 6); i++) {
        const a = i * 2.4,
          r = sqrt(rd()) * 66,
          x = r * cos(a),
          z = -86 + r * sin(a),
          y = 69 + (75 - r) * 0.45;
        g.locale([x, y, z], [0.35, a, 0.12], () => {
          seme(g, 'cece', [0, 0, 0], [11, 11.35, 9.9], 0xffe6b1, M.mollica, [], 2, i);
          if (g.mid) {
            seme(
              g,
              'briciola',
              [0, 8, -2],
              [4.1, 3.32, 4.5],
              i % 3 ? 0xb35b16 : 0x87451a,
              M.crosta,
              [0, a, 0.24],
              3,
            );
            for (const s of [-1, 1])
              seme(g, 'cece', [s * 6, 6, 2], [4.91, 5.96, 7.26], 0xffedc9, M.mollica, [s, 0.32, a], 3, i);
          }
        });
      }
    });
  },
  rigatoni(g) {
    // Profilo a quattro lobi che abbraccia il mazzo di rigatoni.
    const profil = (a) => 30.5 * (abs(cos(a)) + abs(sin(a))) + 35.9;
    nastro(g, [0, -31, -96], 77, 116, { raggio: profil, filo: 0x7a4622 });
    g.gruppo(1, () => {
      for (const s of [-1, 1])
        for (const y of [-61, 1]) {
          g.tubo([32 * s, y, 11.9], 29.91, 20.1, 4.8, 0xd28b3b, M.pasta, 'z', 32);
          if (g.mid) g.tubo([32 * s, y, -433], 25.71, 19.68, 11, 0xc17d34, M.pasta, 'z', 34);
        }
    });
    for (const z of [-374, -349])
      g.arco(
        (t) => {
          const a = t * TAU,
            r = profil(a);
          return [cos(a) * r, sin(a) * r - 31, z];
        },
        2.43,
        CREMA,
        M.tessuto,
        60,
        7,
      );
    g.scatola([0, -88, -160], [67, 15, 22], bronzo, M.ottone, 3);
  },
  proloco(g) {
    // Cartellino del catering cucito sul lembo ricadente.
    bollino(g, [0, -88, 37.5], [], 57, 'carta', 17);
    for (const s of [-1, 1]) {
      g.corda(
        [
          [s * 125, -75, -265],
          [s * 128, -75, -120],
          [s * 124, -75, 27],
        ],
        2.1,
        0xdeae76,
        M.tessuto,
        8,
      );
      for (const z of [-230, -32]) {
        g.scatola([s * 85, -100, z], [23, 15, 22], grafite, M.inox, 4);
        bullone(g, [s * 85, -108, z], 5.1, giu);
      }
    }
    if (g.mid)
      for (let j = -6; j <= 6; j++) g.cilindro([j * 18, -75, 36.5], 0.97, 7, 0xede1ad, M.tessuto, 'x', 6);
  },
  nonci(g) {
    // Cerniera con ghiera satinata, vela dei due cardini e riscontro in feltro.
    bollino(g, [-35, -67, -100], sx, 52, 'metallo', 25);
    for (const s of [-1, 1]) {
      g.tubo([s * 44, -33, 0], 16, 8, 4, bronzo, M.ottone, 'x', 25);
      g.cilindro([s * 44, -33, 0], 7.96, 6, grafite, M.inox, 'x', 20, 1.1);
      vite(g, s * 47, -33, 0, 4.76);
      if (g.mid)
        for (let j = 0; j < 13; j++) {
          const a = (j * TAU) / 13;
          g.cilindro([s * 45.14, -33 + 15.9 * cos(a), 15.9 * sin(a)], 1.42, 2, 0x694423, M.inox, 'x', 6);
        }
    }
    g.scatola([0, -79, -178], [53, 12, 41], grafite, M.gomma, 5);
    g.gruppo(1, () => adesivo(g, 'logo', [31, -34.93, -83], 32, 6.41, [-PI / 2, 0, 0.052]));
  },
  tortello(g) {
    bollino(g, [-75, -60, -123], sx, 68, 'carta', 32);
    for (const s of [-1, 1]) {
      g.scatola([s * 56, -54, -166], [7, 32, 375], 0xd99952, M.carta, 3.31);
      for (const z of [-307, -184, -51])
        g.arco(
          (t) => [s * (54 + 3 * t), -43 + 2.51 * cos(PI * t), z + 49 * t],
          1.44,
          CREMA,
          M.carta,
          13,
          5,
        );
      g.scatola([s * 42, -66, -167], [34, 5, 391], 0xe2bb89, M.carta, 1.71);
    }
    if (g.hi) chicchi(g, [0, -68.25, -106], [70, 0, 6], 16, 'briciola', 0xf3d598, M.farina, 1.67);
  },
  fune(g) {
    // Un fermo per cavo. I tre traversi centrali sono condivisi dalle due fiancate.
    bollino(g, [74, -57, -8], dx, 66, 'metallo', 38);
    for (const s of [-1, 1]) {
      morsetto(g, [33 * s, -56, -348], 18.73, 17);
      g.cilindro([s * 36, -34, -297], 8, 16, bronzo, M.ottone, 'x', 21, 2);
      g.tubo([33 * s, -56, -100], 19.1, 16, 9, 0x5a3e29, M.pelle, 'z', 26);
      if (g.mid)
        g.arco(
          (t) => {
            const a = TAU * 6 * t;
            return [s * (29 + 36 * t), -57 + 48.14 * cos(a), -8 + 48.14 * sin(a)];
          },
          1.85,
          0xedc994,
          M.tessuto,
          125,
          5,
        );
    }
  },
  cavatappi(g) {
    nastro(g, [0, -50, -51], 45.55, 62, { filo: 0x613527, ang: -0.246 });
    morsetto(g, [0, -50, -254], 48.8, 15.41);
    for (const s of [-1, 1]) {
      g.gruppo(1, () => {
        g.cilindro([s * 76, -42, -134], 10.1, 4, 0x62544a, M.inox, 'x', 28, 1.12);
        vite(g, 78 * s, -42, -134, 6);
      });
    }
    if (g.mid)
      g.gruppo(2, () => chicchi(g, [0, -6, -412], [20, 0, 52], 15, 'briciola', 0xb97838, M.sughero, 2.56));
  },
  teseo(g) {
    bollino(g, [29.34, -56, -73], dx, 85, 'metallo');
    for (const s of [-1, 1]) {
      g.corda(
        [
          [s * 24, -35, -152],
          [s * 40, -39, -154],
          [s * 40, -68, -154],
          [s * 29, -76, -150],
        ],
        4.23,
        0xb4844f,
        M.tessuto,
        8,
      );
      g.cilindro([s * 39, -57, -153], 7.9, 33, 0xe4ddc7, M.gomma, 'y', 17, 3.23);
      for (let j = 0; j < 3; j++) {
        g.scatola(
          [s * 31.5, -36.5 - 14 * j, -222],
          [2.8, 12.63, 98],
          j === 1 ? 0xab693b : noce,
          M.legno,
          1.23,
        );
      }
      for (const z of [-263, -181]) vite(g, s * 33, -51, z, 3.27);
    }
  },

  comune(g) {
    bollino(g, [51, -79, -33], dx, 74, 'metallo');
    // Leva di timbratura con fulcro, riscontro e coda dentellata.
    g.scatola([0, 3, -27], [51, 10, 42], grafite, M.inox, 3);
    g.cilindro([0, 11, -33], 9, 59, bronzo, M.ottone, 'x', 20, 1);
    for (const s of [-1, 1]) vite(g, s * 29.5, 11, -33, 5);
    g.corda(
      [
        [0, 11, -33],
        [0, 32, -8],
        [0, 33, 9],
      ],
      6,
      ACCIAIO,
      M.inox,
      9,
    );
    g.cilindro([0, 33, 12], 8.4, 54, noce, M.legno, 'x', 19, 2);
    g.scatola([34, 2, -44], [7, 9, 61], grafite, M.gomma, 2);
    g.scatola([34, 15, -44], [1.15, 24, 49], CREMA, M.carta, 0.51);
    adesivo(g, 'logo', [33.29, 18, -44], 45, 11, sx);
    if (g.hi)
      for (let j = 0; j < 8; j++) g.cilindro([34, 26, -66 + 6 * j], 0.89, 1.52, 0x805b38, M.carta, 'x', 6);
  },
  pastina(g) {
    nastro(g, [0, -71, -213], 50.39, 68, { ang: 0.17 });
    // Guide del dosatore e scala del brodo. I fermi rossi chiudono la forcella.
    g.locale([0, -30, -83], [0, -0.41, -0.03], () => {
      for (const s of [-1, 1]) {
        g.corda(
          [
            [s * 59, -104, -31],
            [s * 57, -78, -39],
            [s * 35, -57, -44],
            [s * 13, -52, -55],
          ],
          7.61,
          ACCIAIO,
          M.inox,
          10,
        );
        for (const z of [-29, 29]) vite(g, 66 * s, -129, z, 4);
        if (g.mid)
          for (let i = 0; i < 8; i++)
            g.scatola([s * 66, -119 + i * 5.2, 9], [1.47, 1.22, i % 3 ? 10 : 18], CREMA, M.ceramica, 0.25);
      }
    });
    g.scatola([0, -24, -240], [47, 8, 189], bronzo, M.ottone, 3.32);
    g.gruppo(1, () => {
      g.locale([0, -30, -83], [0, -0.41, -0.03], () =>
        g.locale([0, 0, 0], [0, 0.41, 0.03], () => {
          if (g.mid)
            for (let s = 0; s < 5; s++) {
              const a = PI / 10 + (TAU * s) / 5;
              g.arco(
                (t) => [(74 + 2.4 * sin(PI * t)) * cos(a), (74 + 2.4 * sin(PI * t)) * sin(a), -44 + 88 * t],
                1.61,
                0xd77e15,
                M.pasta,
                9,
                6,
              );
            }
          if (g.mid)
            for (const j of [-1, 1])
              g.arco(
                (t) => {
                  const a = TAU * t,
                    r = 75 * (0.81 + 0.21 * sin(5 * a));
                  return [r * cos(a), r * sin(a), j * 39];
                },
                1.84,
                0xe5991b,
                M.pasta,
                62,
                6,
              );
        }),
      );
    });
  },
  spuma(g) {
    g.gruppo(1, () => {
      nastro(g, [0, -48, -77], 66.58, 86, { ang: -0.1, filo: 0xae672d, base: 0xd7ba78 });
      g.tubo([0, -48, 43.7], 68, 62, 10, 0xa37032, M.ottone, 'z', 48);
      if (g.mid) {
        // Doppia parete trasparente sul mantello della spuma e bolla di vetro.
        g.gruppo(6, () => {
          g.parts[6].trasparente = true;
          g.parts[6].padre = 1;
          g.tubo([0, -48, -54], 68.73, 67.4, 198, 0xe8bc74, M.cristallo, 'z', 58);
        });
      }
    });
    for (const z of [-220, -75]) {
      g.cilindro([-54, -52, z], 13, z === -220 ? 57 : 22, bronzo, M.ottone, 'x', 21, 2);
      vite(g, z === -220 ? -82.5 : -65, -52, z, 6.18);
    }
    g.gruppo(2, () => {
      g.tubo([0, -48, -320], 23, 18.3, 13, 0x9c2621, M.rosso, 'z', 20);
      g.tubo([0, -31, -382], 16.4, 11.3, 11, 0xc2bca3, M.inox, 'z', 23);
    });
  },
  dado(g) {
    nastro(g, [0, -44, -207], 24.7, 47, { ang: 0.28, base: 0x916646, filo: 0xd3a04b });
    // Ghiera dentata e microsfere di pirite, senza toccare le 20 facce numerate.
    g.tubo([0, -44, -178], 28.36, 23.62, 9.76, bronzo, M.ottone, 'z', 36);
    if (g.mid)
      for (let i = 0; i < 24; i++) {
        const a = (TAU * i) / 24;
        g.cilindro([cos(a) * 28.5, -44 + sin(a) * 28.5, -178], 1.27, 8, 0x684524, M.inox, 'z', 6);
      }
    g.scatola([0, -57, -127], [55, 13, 21], bronzo, M.ottone, 4);
    for (const s of [-1, 1]) vite(g, s * 27.52, -57, -127, 4.24);
  },
  mimetico(g) {
    nastro(g, [0, -67, -193], 32.6, 62, {
      raggio: (a, z) => (31.69 + 0.0239 * z) * (1 + 0.023 * sin(8 * a + (z - 193) * 0.018)) + 0.39,
      filo: 0x445525,
    });
    // Nodi del bambù, ritegno della lingua e squame minute sulla schiena.
    g.tubo([0, -67, -354], 27, 13, 8.36, 0x715924, M.ottone, 'z', 27);
    g.gruppo(1, () => {
      if (!g.mid) return;
      g.locale([0, -29, -66], [0.02, -2.3, 0], () => {
        for (let j = 0; j < 5; j++) {
          const z = -46 + j * 10.55,
            h = 41.38 - 0.0122 * (z + 24) ** 2;
          seme(
            g,
            'briciola',
            [0, h, z],
            [3.25, 4.91, 4.3],
            j % 2 ? 0x94ac32 : 0x689733,
            M.foglia,
            [0.33, 0.07, 0.05],
            2,
          );
        }
      });
    });
  },
};
