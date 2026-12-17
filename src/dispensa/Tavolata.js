import {
  M,
  CREMA,
  ACCIAIO,
  ORO,
  pezzo,
  fascia,
  presa,
  collare,
  tuboRame,
  su,
  sx,
  dx,
  ferro,
  rame,
  noce,
  osso,
  targhetta,
  leva,
  corona,
} from './Bottega.js';
const { PI, cos, sin } = Math;
import { tortello } from './Ingredienti.js';
// Secchiello da un chilo e due, spatola e distributore a tre tramogge.
// Ogni rotazione porta sotto al pescante la guarnizione effettivamente usata.
function yogurt(g) {
  g.end = -352;
  g.grip = -211;
  const blu = 0x194a86,
    latte = 0xfff5df;
  g.scatola([0, -90, -102], [73, 44, 266], blu, M.smalto, 13);
  leva(g, -167, 19, blu, M.gomma);
  g.cilindro([0, -68, -200], 25, 276, ACCIAIO, M.inox, 'z', 30, 5);
  g.tubo([0, -68, -311], 22, 15, 81, blu, M.smalto, 'z', 29);
  g.cilindro([0, -68, -348], 16, 3, latte, M.crema);
  collare(g, [0, -68, -332], 21, 13, CREMA, M.avorio);
  g.scatola([0, -125, -204], [51, 37, 103], 0x945a31, M.legno, 8);
  g.gruppo(1, () => {
    g.giro(
      [0, -9, -56],
      [
        [-62, 0],
        [-62, 58],
        [-58, 62],
        [48, 72],
        [53, 74],
        [54, 67],
        [28, 64],
        [28, 0],
      ],
      osso,
      M.avorio,
      'y',
      51,
    );
    g.cilindro([0, 25, -56], 67, 10, latte, M.crema, 'y', 42, 3);
    if (g.hi)
      for (let i = 0; i < 4; i++)
        pezzo(g, 'panna', [29 * cos(i * 1.68), 29, -56 + 29 * sin(i * 1.68)], [-1.57, 0, i * 1.28], 0.87);
    g.tubo([0, -6, -56], 72, 66, 83, blu, M.smalto, 'y', 48);
    g.stampa([0, -6, 17], 121, 81, [], false, 73);
    g.timbro([-73, -8, -56], 79, 53, sx);
    if (g.mid) g.stampa([73, -6, -56], 111, 81, dx, true, 73);
    for (let y of [45, 36, -49]) g.anello([0, y, -56], y > 0 ? 73 : 69, 3.41, blu, M.smalto, 'y', 44, 6);
    for (let x of [-74, 74]) g.cilindro([x, 32, -56], 8, 7, blu, M.smalto, 'x', 14);
    g.arco(
      (t) => [-76 * cos(t * PI), 32 - 67 * sin(t * PI), -56 + 74 * sin(t * PI)],
      2.3,
      ACCIAIO,
      M.inox,
      26,
    );
    g.scatola([0, -35, 19], [45, 7, 7], blu, M.smalto, 3);
  });
  g.gruppo(2, () => {
    g.cilindro([0, -30, -205], 35, 81, 0x344a58, M.inox, 'z', 30, 3);
    corona(g, [0, -30, -205], 3, 38, (i) => {
      g.scatola([0, 0, 0], [59, 39, 84], blu, M.smalto, 8);
      g.scatola([0, 18, 0], [47, 7, 70], [0xe3c16f, 0xb87334, 0x862a35][i], M.crema, 3);
      if (i === 0 && g.mid)
        for (let j = 0; j < 22; j++)
          g.locale([g.rnd() * 41 - 20, 23 + 3 * g.rnd(), g.rnd() * 60 - 30], [0, g.rnd() * PI, 0], () =>
            g.oliva([0, 0, 0], [3.1, 3.4, 6.1], j % 2 ? osso : 0xe9c486, M.mollica, 9),
          );
      if (i === 1) pezzo(g, 'panna', [0, 20, 0], su, 0.74, { [0xfff3dc]: 0xb87734 });
      if (i === 2) {
        pezzo(g, 'fragola', [0, 26, 10], [0.12, 0, 0.38], 1.17);
        if (g.mid)
          for (let j = 0; j < 5; j++)
            g.oliva([8 * cos(j * 2), 26 + 6 * sin(j), -13 - j], [7.8, 7, 8], 0x4d425d, M.frutta, 11);
      }
    });
  });
  tuboRame(
    g,
    [
      [-47, -56, -83],
      [-64, -92, -112],
      [-56, -114, -184],
      [-38, -100, -260],
      [0, -81, -285],
    ],
    6.2,
  );
  pezzo(g, 'quadrante', [-37, -92, -61], sx, 0.71);
  pezzo(g, 'rubinetto', [0, -69, -278], su, 0.86);
  g.gruppo(3, () => {
    g.oliva([0, 69, -57], [22, 6, 34], ACCIAIO, M.inox, 21);
    g.corda(
      [
        [0, 68, -31, 7],
        [0, 63, -2, 5],
        [0, 66, 78, 9],
      ],
      6,
      ACCIAIO,
      M.inox,
      13,
    );
    pezzo(g, 'panna', [0, 72, -55], su, 0.87);
  });
}
function quattordici(g) {
  g.end = -348;
  g.grip = -206;
  g.scatola([0, -101, -121], [77, 51, 341], noce, M.legno, 9);
  leva(g, -177, 26);
  presa(g, -206, -155, 117, 20);
  // Mortaio a campana in rame con pedale e volantino per l'elevazione.
  g.locale([0, -60, -176], [0.208, 0, 0], () => {
    g.giro(
      [0, 0, 0],
      [
        [-175, 66],
        [-172, 74],
        [-166, 74],
        [-157, 68],
        [-143, 65],
        [-128, 57],
        [-97, 53],
        [25, 46],
        [47, 51],
        [73, 62],
        [115, 64],
        [136, 57],
        [149, 38],
        [149, 0],
      ],
      rame,
      M.ottone,
      'z',
      44,
    );
    g.tubo([0, 0, -166], 68, 61, 22, 0x77341e, M.inox, 'z', 42);
    g.cilindro([0, 0, -155], 62, 4, 0x5b261b, M.smalto);
    fascia(g, [0, 0, -34], 54, 108);
    collare(g, [0, 0, -126], 57, 17, noce, M.pelle, true);
    g.gruppo(1, () => {
      g.locale([0, 0, -174], [-PI / 2, 0, 0.21], () => {
        tortello(g, [0, 0, 0], 48);
        g.oliva([0, 26, 0], [19, 5, 15], 0xa63219, M.liquido, 17);
        pezzo(g, 'basilico', [0, 28, 2], [-0.35, 0.14, 0.97], 0.86);
      });
    });
    if (g.hi)
      for (let i = 0; i < 9; i++)
        g.oliva(
          [-70 + g.rnd() * 24, -20 - i * 4, -161 + sin(i) * 5],
          [4, 6 + g.rnd() * 9, 4.3],
          0x992611,
          M.liquido,
          11,
        );
    g.gruppo(2, () => {
      g.cilindro([0, 0, 151], 48, 23, 0x8a3026, M.rosso, 'z', 34, 5);
      g.anello([0, 0, 161], 42, 3.3, ORO, M.ottone);
      targhetta(g, [0, 0, 163], [], 62, 45);
      pezzo(g, 'fiore', [0, 30, 162], [], 0.53);
    });
  });
  for (let i of [-1, 1]) {
    g.corda(
      [
        [i * 30, -112, -256],
        [i * 56, -27, -256],
        [i * 56, -28, -196],
        [i * 38, -105, -175],
      ],
      5.2,
      ferro,
      M.inox,
      10,
    );
    g.cilindro([i * 56, -59, -186], 22, 20, ORO, M.ottone, 'x', 25, 3);
  }
  pezzo(g, 'farfalla', [-67, -59, -186], sx, 1.3);
  pezzo(g, 'ingranaggio', [67, -59, -186], dx, 1.27);
  g.scatola([0, -46, 13], [66, 77, 63], 0x275039, M.vetro, 9);
  targhetta(g, [0, -40, 45], [], 59, 29, 1);
  pezzo(g, 'rubinetto', [0, -73, 46], [], 0.86);
  pezzo(g, 'nodo', [-29, -30, 33], [0, -0.67, -0.24], 0.85);
}
export const tavolata = { yogurt, quattordici };
