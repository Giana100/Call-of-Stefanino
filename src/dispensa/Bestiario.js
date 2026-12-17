import {
  M,
  CREMA,
  ACCIAIO,
  SCURO,
  pezzo,
  fascia,
  presa,
  tuboRame,
  su,
  sx,
  dx,
  ferro,
  nero,
  rame,
  canapa,
  osso,
  targhetta,
  bollino,
  leva,
  pinguinotto,
} from './Bottega.js';
const { PI, cos, sin } = Math;
// Il camaleonte è appollaiato su una pertica di castagno con tre
// innesti di bambù. La lingua si srotola in un gruppo separato.
function mimetico(g) {
  g.end = -362;
  g.grip = -205;
  const verde = 0x537f3f;
  g.giro(
    [0, -67, 0],
    [
      [-356, 23],
      [-350, 31],
      [-312, 30],
      [-284, 26],
      [-265, 30],
      [-141, 33],
      [-127, 36],
      [-120, 38],
      [-22, 43],
      [17, 40],
      [36, 34],
      [41, 28],
      [41, 0],
    ],
    0x9a9448,
    M.legno,
    'z',
    36,
    (a, d) => 1 + 0.023 * sin(a * 8 + d * 0.018),
  );
  g.cilindro([0, -67, -354], 24, 2, 0x2d3a17, M.legno);
  for (let [z, r] of [
    [-343, 32],
    [-265, 31],
    [-129, 37],
    [-22, 44],
    [20, 41],
  ]) {
    g.anello([0, -67, z], r, 4, verde, M.foglia, 'z', 32, 7);
    if (g.mid) g.anello([0, -67, z - 4], r - 1, 2.1, canapa, M.tessuto, 'z', 24, 5);
  }
  leva(g, -148, 13, 0x8f5a2f);
  g.corda(
    [
      [0, -69, -176, 21],
      [0, -122, -198, 22],
      [0, -157, -247, 16],
      [0, -163, -270, 8],
    ],
    16,
    0x744127,
    M.legno,
    22,
  );
  fascia(g, [0, -67, -200], 35, 102);
  g.gruppo(1, () => {
    g.locale([0, -29, -66], [0.02, -2.3, 0], () => {
      pezzo(g, 'camaleonte', [0, 0, 0], [], 1.36);
      if (!g.hi) {
        g.oliva([0, 25, -24], [24, 21, 39], 0x6aa52e, M.foglia, 18);
        g.oliva([0, 29, 25], [26, 23, 28], verde, M.foglia, 17);
        g.anello([0, 29, -77], 22, 7, 0xa6cd39, M.foglia, 'x', 24, 6);
        for (const j of [-1, 1]) g.oliva([j * 21, 37, 38], [10, 11, 9], 0xe1ae37, M.frutta, 11);
      }
    });
  });
  g.gruppo(2, () => {
    g.arco((t) => [0, -67 + 3 * sin(17 * t), -352 - 12 * t], 4, 0xc55568, M.liquido, 7);
    g.oliva([0, -67, -365], [9, 7, 5], 0xeb7491, M.liquido, 17);
  });
  if (g.mid)
    for (let i = 0; i < 9; i++) {
      const a = i * 0.66;
      g.oliva(
        [33 * cos(a), -67 + 33 * sin(a), -299 + sin(a) * 5],
        [3.4, 4.2, 8],
        i % 2 ? 0xb0bc52 : 0x42633e,
        M.foglia,
        10,
      );
    }
  pezzo(g, 'basilico', [-25, -48, -268], [0.6, -1.1, 0.27], 1.24);
  pezzo(g, 'ulivo', [-33, -64, -125], [0.9, -1.48, -1.1], 1.1);
  pezzo(g, 'nodo', [-33, -69, -125], sx, 0.83);
  pezzo(g, 'sigillo', [0, -67, 41], [], 1.1);
  targhetta(g, [-41, -64, -74], sx, 78, 18, 1);
}
// Convertitore catalitico, cruscotto da motocoltivatore e culla in ferro.
// La placchetta verde è il bollino della revisione.
function cinghiale(g) {
  g.end = -427;
  g.grip = -234;
  const petrolio = 0x25645a;
  g.scatola([0, -69, -79], [119, 103, 208], petrolio, M.smalto, 20);
  leva(g, -169, 18, ferro, M.gomma);
  presa(g, -249, -144, 137, 22);
  g.scatola([0, -94, -224], [99, 31, 188], ferro, M.inox, 8);
  g.cilindro([0, -53, -105], 63, 54, ferro, M.gomma, 'z', 42, 6);
  g.gruppo(2, () => {
    g.locale([0, -65, 34], [-0.24, 0, 0], () => {
      g.cilindro([0, 0, 0], 52, 25, nero, M.gomma, 'z', 42, 5);
      pezzo(g, 'quadrante', [0, 3, 21], [], 1.64);
      if (!g.hi) g.cilindro([0, 2, 14], 41, 6, CREMA, M.smalto);
      g.timbro([0, -36, 16], 46, 10, [], 1);
    });
  });
  for (let s of [-1, 1]) {
    g.corda(
      [
        [s * 43, -63, -130],
        [s * 51, -77, -205],
        [s * 51, -79, -386],
        [s * 40, -68, -411],
      ],
      8,
      ACCIAIO,
      M.inox,
      14,
    );
    g.giro(
      [s * 52, -75, -333],
      [
        [-95, 12],
        [-92, 17],
        [-81, 17],
        [-71, 15],
        [-51, 15],
        [-34, 24],
        [34, 24],
        [47, 15],
        [57, 14],
        [66, 8],
      ],
      ACCIAIO,
      M.inox,
      'z',
      24,
    );
    if (g.mid) {
      for (let j of [-1, 1]) g.anello([s * 52, -75, -333 + j * 32], 24, 2.2, rame, M.ottone);
      g.cilindro([s * 52, -75, -427], 11.9, 1, nero, M.gomma);
      for (let j = 0; j < 5; j++) g.scatola([s * 61, -63, -125 + 10 * j], [9, 66, 4], nero, M.inox, 1);
    }
    tuboRame(
      g,
      [
        [s * 52, -74, -278],
        [s * 64, -66, -209],
        [s * 68, -78, -157],
        [s * 57, -84, -135],
      ],
      5.3,
    );
  }
  bollino(g, [-61, -69, -31], sx, 76);
  if (g.mid) g.stampa([60, -69, -30], 73, 61, dx, true);
  targhetta(g, [0, -17, -36], su, 76, 40);
  g.scatola([0, -64, -237], [74, 35, 126], petrolio, M.smalto, 6);
  if (g.mid)
    for (let i = 0; i < 8; i++) g.scatola([-37, -65, -192 - i * 13], [4, 18, 7], nero, M.inox, 1.4);
  g.gruppo(1, () => {
    g.locale([0, -46, -237], [0, PI, 0], () => {
      pezzo(g, 'cinghiale', [0, 0, 0]);
      if (!g.hi) {
        g.oliva([0, 66, 0], [38, 40, 72], 0x59382a, M.foglia, 17);
        g.oliva([0, 64, 63], [31, 34, 39], SCURO, M.pelle, 13);
      }
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          pezzo(g, 'zoccolo', [i * 22, 48, j * 35]);
          if (!g.hi) g.cilindro([i * 23, 26, j * 34], 9, 52, SCURO, M.pelle, 'y', 10);
        }
      g.tubo([0, 73, 40], 38, 31, 19, petrolio, M.smalto, 'z', 28);
      pezzo(g, 'medaglia', [37, 68, 42], dx, 0.53);
    });
  });
  pezzo(g, 'sfiato', [0, -1, -112], su, 0.98);
  pezzo(g, 'rubinetto', [-61, -45, -155], sx, 0.88);
}
// Una piccola slitta con bicchiere termico e scarponi di gomma.
function pinguino(g) {
  g.end = -332;
  g.grip = -207;
  const blu = 0x2a4f70;
  g.scatola([0, -84, -133], [109, 45, 355], blu, M.smalto, 15);
  g.scatola([0, -60, -155], [102, 11, 319], 0xa5cfd8, M.vetro, 4);
  for (let s of [-1, 1]) {
    g.corda(
      [
        [s * 48, -91, 46],
        [s * 52, -112, 20],
        [s * 52, -112, -276],
        [s * 52, -103, -310],
        [s * 51, -82, -331],
        [s * 48, -64, -325],
      ],
      6,
      ACCIAIO,
      M.inox,
      13,
    );
    if (g.mid)
      for (let j = 0; j < 8; j++) g.scatola([s * 54, -83, -86 - j * 18], [4, 7, 12], osso, M.smalto, 2);
  }
  leva(g, -155, 16, 0x63301a);
  presa(g, -207, -146, 118, 20);
  g.gruppo(1, () => {
    g.cilindro([0, -48, -153], 48, 14, 0x993628, M.rosso, 'y', 38, 4);
    pinguinotto(g, [0, -42, -153], [0.15, -1.91, 0], 1.05);
  });
  g.gruppo(2, () => {
    g.cilindro([0, -33, -55], 30, 46, ACCIAIO, M.inox, 'z', 34, 3);
    g.cilindro([0, -33, -88], 21, 43, ferro, M.inox);
    pezzo(g, 'molla', [0, -33, -89], [], 1.29);
  });
  g.cilindro([0, -32, 2], 39, 77, 0xd8dabc, M.avorio, 'z', 38, 5);
  g.tubo([0, -32, 37], 38, 27, 17, blu, M.smalto);
  g.timbro([0, -32, 46.2], 51, 28);
  g.cilindro([0, -32, 42], 32, 8, blu, M.smalto);
  bollino(g, [-40, -30, 1], sx, 63, 47);
  if (g.mid) g.stampa([40, -30, 1], 63, 45, dx, true);
  targhetta(g, [-54, -85, -25], sx, 108, 21, 1);
  pezzo(g, 'mirino', [0, -54, -287], [], 0.92);
  pezzo(g, 'gancio', [-54, -86, -275], sx, 0.82);
  pezzo(g, 'campanello', [0, 9, 1], su, 0.73);
  if (g.mid)
    for (let i = 0; i < 9; i++) {
      const z = -267 + g.rnd() * 200;
      g.oliva([-43, -57, z], [8, g.rnd() * 5 + 4, g.rnd() * 11 + 8], 0xc2e3e7, M.crema, 10);
    }
}
export const bestiario = { mimetico, cinghiale, pinguino };
