import {
  M,
  CREMA,
  ACCIAIO,
  ORO,
  LEGNO,
  pezzo,
  presa,
  bottiglia,
  flangia,
  su,
  sx,
  dx,
  ferro,
  nero,
  noce,
  canapa,
  osso,
  targhetta,
  bollino,
  leva,
  bottoni,
} from './Bottega.js';
const { PI, cos, sin } = Math;
// Materasso, braccioli arrotolati e bottoni capitonné. I due longheroni
// scorrono su guide da tappezziere e non fanno parte del proiettile.
function divano(g) {
  g.end = -383;
  g.grip = -225;
  const blu = 0x1f4189,
    chiaro = 0x4063a2;
  leva(g, -166, 16);
  presa(g, -225, -148, 128, 22);
  g.scatola([0, -95, -156], [79, 27, 376], noce, M.legno, 7);
  for (let s of [-1, 1]) {
    g.scatola([s * 63, -83, -164], [22, 33, 413], LEGNO, M.legno, 6);
    g.cilindro([s * 63, -60, -168], 10, 409, ACCIAIO, M.inox, 'z', 18, 2);
    g.cilindro([s * 63, -60, -373], 15, 21, ORO, M.ottone, 'z', 18, 2);
    for (let z of [-273, -114, 8]) g.scatola([s * 39, -96, z], [68, 14, 21], ferro, M.inox, 4);
    for (let z of [-346, -311, 5]) pezzo(g, 'vite', [s * 74, -85, z], s === 1 ? dx : sx, 0.99);
  }
  g.gruppo(1, () => {
    g.scatola([0, -59, -166], [122, 47, 259], blu, M.tessuto, 14);
    for (let i of [-1, 1]) {
      const z = -166 + 64 * i;
      g.scatola([0, -22, z], [114, 41, 126], chiaro, M.tessuto, 16);
      g.cilindro([0, -16, -166 + 120 * i], 28, 122, blu, M.tessuto, 'x', 26, 10);
      if (g.mid)
        for (let s of [-1, 1]) {
          g.anello([s * 58, -16, -166 + 120 * i], 23, 2.4, 0xeecc87, M.tessuto, 'x', 23, 5);
          g.cilindro([s * 60, -16, -166 + 120 * i], 7, 6, ORO, M.ottone, 'x', 14);
        }
      g.corda(
        [
          [-56, -10, z - 38],
          [-53, -6, z - 51],
          [-43, -4, z - 58],
          [43, -4, z - 58],
          [53, -6, z - 51],
          [56, -10, z - 38],
          [56, -10, z + 39],
          [49, -6, z + 54],
          [40, -4, z + 57],
          [-47, -4, z + 57],
          [-56, -10, z + 43],
          [-56, -10, z - 38],
        ],
        1.7,
        0xd3a960,
        M.tessuto,
        7,
      );
      if (g.mid)
        for (let x of [-29, 0, 29])
          for (let j of [-1, 1]) {
            g.cilindro([x, -1, z + j * 23], 5.4, 3, blu, M.tessuto, 'y', 14);
            g.cilindro([x, 1, z + j * 23], 2.2, 2, ORO, M.ottone, 'y', 10);
          }
    }
    for (let z of [-235, -90]) {
      g.scatola([0, -19, z], [117, 57, 16], 0x734025, M.pelle, 5);
      pezzo(g, 'fibbia', [0, 9, z], [-PI / 2, 0, 1.58], 0.55);
    }
    g.cartellino([-74, -23, -152], [0, -1.57, -0.17], 86);
    g.corda(
      [
        [-74, 4, -145],
        [-84, 9, -142],
        [-50, 1, -131],
      ],
      2,
      canapa,
      M.tessuto,
    );
  });
  g.gruppo(2, () => {
    g.scatola([0, -42, 3], [135, 83, 35], LEGNO, M.legno, 11);
    targhetta(g, [0, -37, 21], [], 88, 51);
    for (let s of [-1, 1]) pezzo(g, 'molla', [s * 41, -65, -23], [], 1.3);
    pezzo(g, 'cerniera', [0, -75, 21], [], 1.05);
  });
  targhetta(g, [-74, -86, -168], sx, 126, 20, 1);
  if (g.mid) g.stampa([74.5, -85, -158], 112, 29, dx, true);
}
// Mitragliatrice a manovella da festa patronale. Un piede rimane
// volutamente sollevato finché non viene inserito lo spessore.
function proloco(g) {
  g.end = -426;
  g.grip = -185;
  const verde = 0x2f5b47;
  leva(g, -163, 15);
  g.scatola([0, -88, -118], [254, 21, 311], noce, M.legno, 6);
  g.scatola([0, -75, -118], [256, 6, 309], CREMA, M.tessuto, 3);
  for (let i = 0; i < 5; i++) g.timbro([0, -71.67, -240 + i * 61], 255, 61.5, su, 2);
  for (let x of [-1, 1]) {
    g.scatola([x * 125, -97, -118], [10, 46, 309], CREMA, M.tessuto, 4);
    g.timbro([x * 130.3, -97, -118], 302, 44, x < 0 ? sx : dx, 2);
    for (let z of [-234, -4]) {
      const l = x === -1 && z === -4;
      g.corda(
        [
          [x * 82, -88, z],
          [x * 97, -97, z],
          [x * 104, -132, z],
          [x * 114, l ? -166 : -182, z],
        ],
        7,
        verde,
        M.smalto,
        10,
      );
      g.cilindro([114 * x, l ? -168 : -184, z], 9, 11, nero, M.gomma, 'y', 12, 2);
      g.corda(
        [
          [x * 45, -95, z],
          [x * 105, -136, z],
        ],
        3.21,
        ACCIAIO,
        M.inox,
        8,
      );
      pezzo(g, 'cerniera', [x * 86, -99, z + 9], [], 0.73);
    }
  }
  presa(g, -185, -150, 116, 21);
  g.scatola([0, -116, -185], [47, 51, 126], ferro, M.inox, 6);
  g.gruppo(3, () => {
    for (let j = 0; j < 4; j++)
      g.scatola([-114, -188 + j * 4, -4], [41, 4, 56], j % 2 ? 0x203e65 : osso, M.carta, 1);
    g.timbro([-135, -182, -4], 52, 15, sx, 1);
    g.timbro([-114, -173, -2], 39, 34, su, 1);
  });
  g.scatola([0, -29, -87], [93, 86, 189], verde, M.smalto, 10);
  g.cilindro([0, -28, -279], 23, 276, ferro, M.inox, 'z', 30);
  g.tubo([0, -28, -401], 28, 18, 54, nero, M.gomma);
  for (let z of [-398, -315, -233, -196]) flangia(g, [0, -28, z], 26, 15);
  if (g.mid)
    for (let i = 0; i < 11; i++) g.tubo([0, -28, -222 - i * 12], 30, 22, 5, ferro, M.inox, 'z', 24);
  g.gruppo(1, () => {
    g.scatola([-77, -36, -153], [51, 78, 109], 0x8a4428, M.rosso, 7);
    bollino(g, [-103, -33, -152], sx, 83, 64);
    for (let j = 0; j < (g.mid ? 9 : 4); j++) {
      const a = j * 0.28,
        x = -12 - 63 * sin(a),
        y = -33 + 65 * cos(a - 0.73);
      g.cilindro([x, y, -143], 8, 52, 0xe8b83a, M.pasta, 'z', 12, 2);
      g.cilindro([x, y, -161], 8.4, 8, ferro, M.inox, 'z', 10);
    }
    g.corda(
      [
        [-77, 4, -129],
        [-70, 21, -129],
        [-42, 31, -129],
        [-11, 19, -129],
      ],
      4,
      canapa,
      M.tessuto,
    );
  });
  g.gruppo(2, () => {
    g.cilindro([0, -30, 22], 35, 35, LEGNO, M.legno, 'z', 31, 3);
    pezzo(g, 'manovella', [0, -30, 41], [], 1.32);
    pezzo(g, 'ingranaggio', [0, -30, 39], [], 1.7);
  });
  targhetta(g, [-47, -28, -44], sx, 79);
  pezzo(g, 'mirino', [0, 14, -65], [], 0.9);
  pezzo(g, 'sfiato', [46, -30, -42], dx, 1.27);
  g.locale([84, -22, -202], [PI / 2, 0, 0], () => bottiglia(g, [0, 0, 0], 108, 19, 0x345134, false));
  g.tubo([84, -58, -202], 24, 17, 29, 0x9b743f, M.legno, 'y', 18);
}
export const arredi = { divano, proloco };
