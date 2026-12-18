import {
  M,
  CREMA,
  ROSSO,
  ORO,
  LEGNO,
  TAU,
  pezzo,
  flangia,
  su,
  sx,
  dx,
  fronte,
  ferro,
  nero,
  noce,
  osso,
  targhetta,
  bollino,
  leva,
} from './Bottega.js';
const { PI, cos, sin, sqrt, min, max, floor } = Math;
// Icosaedro regolare. L'ordine oppone sempre due punteggi di somma 21.
// Una faccia per triangolo, senza levigatura condivisa fra i numeri.
export function venti(g, r) {
  const punti = [
      [0, r, 0],
      [0, -r, 0],
    ],
    facce = [];
  for (let j = 0; j < 10; j++) {
    const a = (j * PI) / 5;
    punti.push([(2 * r * cos(a)) / sqrt(5), ((j % 2 ? -1 : 1) * r) / sqrt(5), (2 * r * sin(a)) / sqrt(5)]);
  }
  const P = (i) => 2 + ((i + 10) % 10);
  const valori = [20, 8, 16, 12, 4, 6, 18, 10, 2, 14];
  for (let i = 0; i < 10; i += 2) {
    facce.push([P(i + 2), P(i), 0], [P(i), P(i + 2), P(i + 1)]);
  }
  const opp = (i) => (i < 2 ? 1 - i : P(i + 3));
  for (let i = 0; i < 10; i++) {
    const [a, b, c] = facce[i];
    facce.push([opp(b), opp(a), opp(c)]);
  }
  const linee = new Set();
  for (const [i, f] of facce.entries()) {
    const v = (i < 10 ? valori[i] : 21 - valori[i - 10]) - 1;
    const idx = g.parts[g.part].idx;
    for (let j = 0; j < 3; j++) {
      const a = f[j],
        b = f[(j + 1) % 3],
        k = Math.min(a, b) * 12 + Math.max(a, b);
      idx.push(
        g.v(
          ...punti[a],
          0x761c31,
          M.etichetta,
          1 + ((v % 5) + [0.06, 0.94, 0.5][j]) * 0.1,
          1 - (floor(v / 5) + (j === 2 ? 0.03 : 0.97)) * 0.2,
        ),
      );
      if (linee.has(k) || !g.mid) continue;
      linee.add(k);
    }
  }
  // Rinforzi in ottone posati dopo la numerazione.
  for (let k of linee) {
    const a = punti[floor(k / 12)],
      b = punti[k % 12];
    const riduci = (p, q) => p.map((x, i) => x + 0.021 * (q[i] - x));
    g.corda([riduci(a, b), riduci(b, a)], r * 0.022, ORO, M.ottone, 6);
  }
}
function dado(g) {
  g.end = -261;
  g.grip = -42;
  const rosso = 0x772335;
  leva(g, -139, 13, 0x6b3321);
  g.scatola([0, -47, -11], [45, 73, 63], rosso, M.smalto, 10);
  g.scatola([0, -56, -131], [48, 75, 34], ORO, M.ottone, 8);
  for (let s of [-1, 1]) g.scatola([0, -53 + s * 49, -72], [34, 15, 162], s === 1 ? ferro : ORO, M.inox, 4);
  g.tubo([0, -44, -197], 24, 16, 127, ferro, M.inox, 'z', 28);
  g.scatola([0, -74, -191], [31, 23, 112], noce, M.legno, 5);
  for (let z of [-250, -167]) flangia(g, [0, -44, z], 24, 12);
  g.scatola([0, -15, -237], [7, 15, 16], ORO, M.ottone, 2);
  g.gruppo(1, () => g.locale([0, -54, -71], [0.22, 0.11, 0.04], () => venti(g, 48)));
  g.gruppo(2, () => {
    g.corda(
      [
        [0, -33, 9],
        [0, -16, 30],
        [0, 0, 43],
      ],
      7,
      ORO,
      M.ottone,
      14,
    );
    g.scatola([0, 1, 42], [21, 8, 23], noce, M.legno, 3);
  });
  g.gruppo(3, () => {
    g.cilindro([0, -44, -326], 4, 151, LEGNO, M.legno);
    g.scatola([0, -75, -339], [2, 62, 117], CREMA, M.tessuto, 1);
    for (let s of [-1, 1]) {
      g.timbro([s * 1.2, -75, -339], 108, 51, s < 0 ? sx : dx, [0, 820, 1024, 204]);
    }
  });
  bollino(g, [-23, -52, -9], sx, 49, 44);
  pezzo(g, 'fiore', [0, -45, 20], [], 0.98);
  pezzo(g, 'ingranaggio', [-24, -51, -131], sx, 0.83);
  pezzo(g, 'vite', [0, 4, -19], su, 0.93);
  if (g.hi) for (let i = 0; i < 6; i++) g.scatola([0, 3, -13 + i * 4], [16, 3, 1.4], ORO, M.ottone, 0.6);
}
// Una pinzatrice per inviti da matrimonio. Pila di buste, ceralacca,
// tampone e cuore in filo di ottone sul battente.
function nonci(g) {
  g.end = -215;
  g.grip = -49;
  leva(g, -136, 16, 0x8c2d25, M.pelle);
  g.scatola([0, -67, -81], [70, 29, 226], 0x7f2228, M.rosso, 9);
  g.scatola([0, -51, -81], [59, 8, 220], ORO, M.ottone, 3);
  g.cilindro([0, -33, 0], 37, 79, noce, M.legno, 'x', 28, 4);
  for (let s of [-1, 1]) g.cilindro([s * 41, -33, 0], 20, 5, ORO, M.ottone, 'x', 28, 2);
  g.gruppo(1, () => {
    for (let j = 0; j < (g.hi ? 6 : 2); j++)
      g.locale([0, g.hi ? -46 + j * 2 : -44 + j * 6, -125 + j * 0.86], [0, cos(5 * j) * 0.041, 0], () =>
        g.scatola([0, 0, 0], [105, g.hi ? 1.94 : 5.94, 149], j % 2 ? CREMA : osso, M.carta, 0.91),
      );
    if (g.mid)
      for (let j of [-1, 1])
        g.corda(
          [
            [j * 52, -34, -188],
            [j * 1.25, -34, -118],
          ],
          1.18,
          0x985b3b,
          M.carta,
        );
    // Dorso pinzato. I sei fogli devono restare solidali al gesto della mano.
    for (const s of [-1, 1])
      g.corda(
        [
          [s * 39, -44, -152],
          [s * 39, -47, -152],
          [s * 39, -47, -169],
          [s * 39, -35, -169],
          [s * 39, -35, -152],
          [s * 39, -38, -152],
        ],
        1.19,
        0x9c854c,
        M.inox,
        6,
      );
    pezzo(g, 'sigillo', [0, -33, -123], su, 0.99);
    pezzo(g, 'spiga', [-42, -34, -146], [-1.5, 0, -0.12], 1.38);
    g.timbro([0, -34.86, -77], 87, 22, su, 1);
  });
  g.gruppo(2, () => {
    g.corda(
      [
        [0, -9, 5],
        [0, 12, -32],
        [0, 14, -166],
        [0, -4, -191],
      ],
      11,
      0x8c2421,
      M.rosso,
      20,
    );
    g.cilindro([0, -9, -185], 29, 32, ORO, M.ottone, 'y', 32, 3);
    g.cilindro([0, -24, -185], 26, 6, ROSSO, M.gomma, 'y', 26, 2);
    g.arco(
      (t) => {
        const u = TAU * t;
        return [
          11 * sin(u) ** 3 + 5 * sin(u),
          25 + 13 * cos(u) - 5 * cos(2 * u) - 2 * cos(3 * u) - cos(4 * u),
          -176,
        ];
      },
      1.85,
      ORO,
      M.ottone,
      34,
      7,
    );
    targhetta(g, [0, 25, -90], su, 81, 32);
  });
  bollino(g, [-43, -33, 0], sx, 47, 43);
  pezzo(g, 'fiocco', [0, -43, 33.31], [], 1.11);
  pezzo(g, 'gancio', [-27, -66, -19], sx, 0.56);
}
function sondaggio(g) {
  g.end = -194;
  g.grip = -84;
  const verde = 0x275842;
  g.scatola([0, -121, -47], [135, 119, 124], noce, M.legno, 13);
  g.scatola([0, -124, -47], [138, 89, 126], verde, M.smalto, 8);
  for (let y of [-174, -70]) g.scatola([0, y, -47], [147, 11, 134], ORO, M.ottone, 3);
  for (let x of [-67, 67])
    for (let z of [-106, 12]) g.scatola([x, -122, z], [11, 99, 11], 0x80432a, M.legno, 3);
  for (let s of [-1, 1]) {
    g.corda(
      [
        [s * 57, -146, -109],
        [s * 53, -151, -140],
        [s * 26, -125, -182],
        [s * 17, -93, -177],
      ],
      8,
      ORO,
      M.ottone,
      14,
    );
    g.cilindro([s * 18, -97, -183], 11, 20, ferro, M.inox);
    pezzo(g, 'cerniera', [s * 47, -76, 17], [], 0.68);
  }
  g.gruppo(2, () => {
    g.scatola([0, -58, -47], [149, 17, 136], LEGNO, M.legno, 5);
    g.scatola([0, -49, -50], [112, 3, 19], nero, M.gomma, 1);
    for (let j = 0; j < 5; j++) {
      g.cilindro([j * 24 - 48, -48, -10], 10, 8, ORO, M.ottone, 'y', 18, 2);
      g.cilindro(
        [j * 24 - 48, -43, -10],
        7,
        9,
        [ROSSO, CREMA, 0x527e90, 0x56ab6c, 0xe8ac35][j],
        M.smalto,
        'y',
        15,
        2,
      );
    }
  });
  g.gruppo(1, () => {
    g.locale([0, -7, -62], [0.19, -0.13, 0.08], () => {
      g.scatola([0, 0, 0], [97, 136, 4], osso, M.carta, 1);
      g.timbro([0, -6, 2.3], 90, 82);
      g.timbro([0, 49, 2.3], 89, 23, [], 1);
      pezzo(g, 'sigillo', [0, 21, -1], fronte, 1.55);
    });
  });
  g.gruppo(3, () => {
    g.cilindro([0, 12, -22], 5, 115, 0x3c5967, M.legno, 'x', 7);
    g.cilindro([50, 12, -22], 5.4, 11, 0xedb0a4, M.gomma, 'x', 9);
  });
  bollino(g, [-70, -123, -49], sx, 85);
  targhetta(g, [0, -123, 17], [], 88, 46, 1);
  pezzo(g, 'medaglia', [69, -123, -46], dx, 1.6);
  pezzo(g, 'fibbia', [0, -159, 19], [], 0.63);
}
export const azzardo = { dado, nonci, sondaggio };
