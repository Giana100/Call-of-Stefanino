import {
  M,
  CREMA,
  ROSSO,
  ORO,
  LEGNO,
  TAU,
  pezzo,
  presa,
  flangia,
  collare,
  tuboRame,
  scalini,
  lente,
  su,
  sx,
  dx,
  fronte,
  ferro,
  nero,
  noce,
  canapa,
  targhetta,
  bollino,
  leva,
  corona,
  posteriore,
} from './Bottega.js';
const { PI, cos, sin } = Math;
// Usucapione usa un livello ottico da geometra. La Retroattiva ha
// un'ottica a diaframma con ghiera, cronometria e indici fosforescenti.
function ottica(g, y, z, tempo) {
  const c = tempo ? 0x4e3448 : 0x3d5948;
  g.locale([0, y, z], [], () => {
    for (let u of [-81, 42]) g.scatola([0, -33, u], [25, 38, 28], ferro, M.inox, 5);
    g.giro(
      [0, 0, 0],
      [
        [-153, 0],
        [-153, 39],
        [-148, 41],
        [-96, 40],
        [-63, 23],
        [46, 23],
        [52, 31],
        [88, 31],
        [92, 29],
        [92, 0],
      ],
      c,
      M.smalto,
      'z',
      38,
    );
    for (let [v, r] of [
      [-145, 41],
      [-89, 36],
      [-60, 24],
      [39, 24],
      [68, 31],
      [83, 31],
    ])
      collare(g, [0, 0, v], r, 10, v === 68 ? noce : ORO, v === 68 ? M.pelle : M.ottone);
    lente(g, [0, 0, 94], 29, tempo ? 0x624973 : 0x2d7164);
    g.locale([0, 0, -156], fronte, () => lente(g, [0, 0, 0], 39));
    g.cilindro([0, 26, -13], 16, 28, ORO, M.ottone, 'y', 20, 3);
    g.cilindro([0, 38, -13], 19, 12, ferro, M.inox, 'y', 28, 2);
    g.cilindro([-19, 0, -13], 17, 21, ferro, M.inox, 'x', 20, 2);
    if (g.hi)
      corona(g, [0, 39, -13], 21, 19, () => g.scatola([0, 0, 0], [2, 3, 9], 0x9d7956, M.ottone, 0.84), su);
    pezzo(g, tempo ? 'ingranaggio' : 'fiore', [-30, 0, -13], sx, 0.94);
    if (tempo && g.mid) {
      for (let z of [88, 98]) g.anello([0, 0, z], 32, 1.32, 0xc686cc, M.luce, 'z', 37, 6);
      scalini(g, [0, 0, 99], 30, 24, -0.2, PI + 0.2);
    }
  });
}
function usucapione(g) {
  g.end = -481;
  g.grip = -234;
  const verde = 0x274e44;
  g.scatola([0, -73, -123], [63, 64, 299], LEGNO, M.legno, 11);
  g.scatola([0, -52, -69], [77, 61, 192], verde, M.smalto, 9);
  posteriore(g, 7, -65, noce, 0.86);
  leva(g, -148, 14, 0x80502c);
  presa(g, -234, -130, 108, 22);
  g.tubo([0, -57, -358], 19, 11, 245, ORO, M.ottone, 'z', 28);
  for (let z of [-465, -429, -283]) flangia(g, [0, -57, z], 19, 14);
  if (g.mid)
    for (let i = 0; i < 20; i++) {
      g.scatola([-18, -57, -321 - i * 7], [3.3, i % 5 ? 9 : 21, 2.5], i % 5 ? nero : ROSSO, M.smalto, 0.5);
    }
  ottica(g, 16, -89, false);
  g.gruppo(1, () => {
    g.locale([0, -142, -91], [0.06, 0, 0], () => {
      g.scatola([0, 0, 0], [63, 105, 97], 0x713a26, M.pelle, 6);
      g.scatola([0, -3, 1], [51, 87, 98], CREMA, M.carta, 2);
      if (g.hi)
        for (let i = 0; i < 5; i++) g.scatola([i * 9 - 19, -4, 51], [1.5, 81, 3], canapa, M.carta, 0.72);
      bollino(g, [-32, 0, 0], sx, 86);
      pezzo(g, 'sigillo', [32, 0, 0], dx, 1.51);
    });
  });
  g.gruppo(2, () => {
    g.cilindro([-45, -42, -29], 24, 24, ORO, M.ottone, 'x', 28, 4);
    pezzo(g, 'manovella', [-59, -42, -29], [0, -1.57, 1.98], 0.78);
    g.cilindro([40, -49, -97], 34, 25, ferro, M.inox, 'x', 26, 3);
    pezzo(g, 'quadrante', [58, -49, -97], dx, 1.28);
  });
  targhetta(g, [-39, -51, -109], sx, 88, 51);
  if (g.mid) g.stampa([39, -52, -20], 62, 47, dx, true);
  for (let j = 0; j < 3; j++)
    g.cilindro([-21 + j * 21, -33, 23], 5, 12, [0x91d46b, 0xf0c739, 0xe36a40][j], M.luce, 'z', 10);
  g.cilindro([0, -34, -419], 7, 29, 0xf2c245, M.smalto, 'y', 13, 2);
  pezzo(g, 'scala', [-32, -64, -204], sx, 1.32);
  pezzo(g, 'gancio', [-26, -94, 143], sx, 0.91);
}
function retro(g) {
  g.end = -528;
  g.grip = -225;
  const mora = 0x44253a,
    rosa = 0xd887d7;
  g.giro(
    [0, -60, 0],
    [
      [-521, 21],
      [-489, 21],
      [-461, 14],
      [-203, 18],
      [-179, 31],
      [-153, 49],
      [-48, 52],
      [-34, 43],
      [2, 44],
      [29, 34],
      [52, 21],
      [52, 0],
    ],
    mora,
    M.smalto,
    'z',
    36,
    (a, z) => 1 + (z < -177 ? 0.07 : 0.024) * cos(8 * a + z * 0.019),
  );
  leva(g, -152, 17, noce, M.pelle);
  presa(g, -225, -133, 136, 23);
  g.scatola([0, -90, -205], [51, 36, 162], noce, M.legno, 5);
  for (let s of [-1, 1]) {
    g.corda(
      [
        [s * 19, -84, 0],
        [s * 28, -97, 60],
        [s * 25, -78, 135],
        [s * 24, -121, 166],
      ],
      8,
      ORO,
      M.ottone,
      14,
    );
    tuboRame(
      g,
      [
        [s * 42, -61, -65],
        [s * 57, -49, -126],
        [s * 37, -55, -231],
        [s * 31, -72, -299],
        [s * 16, -58, -353],
      ],
      4.3,
    );
  }
  g.scatola([0, -103, 163], [56, 95, 26], noce, M.legno, 12);
  pezzo(g, 'anice', [0, -97, 176], [], 1.22);
  for (let z of [-519, -476, -401, -299, -178, -45])
    flangia(g, [0, -60, z], z === -45 ? 51 : z === -178 ? 33 : 21, 12);
  if (g.mid)
    for (let j = 0; j < 3; j++)
      g.arco(
        (t) => [22 * cos(16 * t + (TAU * j) / 3), -60 + 22 * sin(16 * t + (TAU * j) / 3), -474 + 220 * t],
        j === 1 ? 3.2 : 2.7,
        j === 1 ? rosa : ORO,
        j === 1 ? M.luce : M.ottone,
        63,
        7,
      );
  g.cilindro([0, -60, -521], 15, 7, nero, M.gomma, 'z', 27);
  g.cilindro([0, -60, -525], 8, 2, rosa, M.luce);
  ottica(g, 32, -102, true);
  g.scatola([0, -2, -96], [27, 33, 130], ORO, M.ottone, 6);
  g.gruppo(1, () => {
    g.cilindro([0, -138, -110], 51, 73, mora, M.pelle, 'x', 39, 4);
    g.anello([-36, -138, -110], 46, 4, ORO, M.ottone, 'x', 34);
    g.anello([36, -138, -110], 46, 4, ORO, M.ottone, 'x', 34);
    bollino(g, [-37, -138, -110], sx, 71, 53);
    if (g.mid) g.stampa([37, -138, -110], 68, 54, dx, true);
    pezzo(g, 'medaglia', [0, -138, -60], [], 0.94);
  });
  g.gruppo(2, () => {
    g.cilindro([-50, -58, -96], 47, 22, ORO, M.ottone, 'x', 40, 4);
    g.cilindro([-61, -58, -96], 42, 5, nero, M.inox, 'x', 34);
    pezzo(g, 'quadrante', [-72, -58, -96], sx, 1.54);
    g.anello([-66, -58, -96], 41, 1.61, rosa, M.luce, 'x', 40);
    if (g.hi)
      corona(g, [-56, -58, -96], 26, 46, () => g.scatola([0, 0, 0], [6, 8, 12], ORO, M.ottone, 1.61), sx);
  });
  targhetta(g, [0, -59, 54], [], 53, 27);
  pezzo(g, 'ingranaggio', [52, -47, -117], dx, 1.39);
  pezzo(g, 'ingranaggio', [52, -59, -79], dx, 0.88);
  pezzo(g, 'mirino', [0, -39, -466], [], 1.32);
}
export const archivio = { usucapione, retro };
