import {
  M,
  CREMA,
  ACCIAIO,
  ORO,
  LEGNO,
  TAU,
  pezzo,
  fascia,
  presa,
  collare,
  tuboRame,
  scalini,
  su,
  sx,
  dx,
  ferro,
  nero,
  rame,
  osso,
  targhetta,
  bollino,
  leva,
} from './Bottega.js';
const { PI } = Math;
// Lampione a lanterna smontato dal muro, con coprifilo in porcellana,
// contatore a disco, puntale e modulo di segnalazione in carta carbone.
function comune(g) {
  g.end = -405;
  g.grip = -218;
  const ghisa = 0x314642,
    ambra = 0xffbb55;
  g.cilindro([0, -65, -129], 31, 302, ghisa, M.inox, 'z', 30, 5);
  g.scatola([0, -59, -35], [102, 113, 136], 0xd9ccac, M.avorio, 11);
  leva(g, -165, 22, ghisa, M.smalto);
  presa(g, -218, -148, 113, 21);
  for (let z of [-164, -265]) g.cilindro([0, -92, z], 18, 65, ghisa, M.inox, 'y', 17);
  g.gruppo(1, () => {
    g.cilindro([0, -59, 38], 44, 16, ghisa, M.inox, 'z', 33, 5);
    g.cilindro([0, -59, 48], 35, 8, CREMA, M.smalto, 'z', 29, 3);
    pezzo(g, 'quadrante', [0, -59, 58], [], 1.34);
    if (!g.hi) g.oliva([0, -59, 56], [21, 20, 5], ambra, M.luce, 16);
    g.cilindro([0, -43, -110], 28, 21, rame, M.ottone);
  });
  g.gruppo(2, () => {
    // Lanterna esagonale con vetri gialli piombati.
    g.giro(
      [0, -65, 0],
      [
        [-405, 17],
        [-398, 29],
        [-390, 33],
        [-387, 42],
        [-384, 63],
        [-374, 66],
        [-368, 62],
        [-299, 46],
        [-290, 49],
        [-282, 43],
        [-268, 33],
        [-252, 27],
      ],
      ghisa,
      M.smalto,
      'z',
      6,
    );
    g.cilindro([0, -65, -403], 16, 8, ambra, M.luce);
    for (let j = 0; j < 6; j++)
      g.locale([0, -65, -332], [0, 0, (TAU * (j + 0.5)) / 6], () => {
        g.corda(
          [
            [54, -30, -39],
            [41, -23, 37],
          ],
          4,
          ORO,
          M.ottone,
          9,
        );
        const a = [];
        for (let z of [-36, 33])
          for (let s of [-1, 1])
            a.push(g.v(z < 0 ? 55 : 42, s * (z < 0 ? 27 : 20), z, s < 0 ? 0xe99130 : 0xffe398, M.luce));
        g.fasce([a[0], a[1]], [a[2], a[3]], 1, false);
      });
    if (g.mid)
      for (let z of [-385, -295, -270])
        g.anello([0, -65, z], z === -385 ? 60 : z === -295 ? 49 : 34, 3.4, ORO, M.ottone, 'z', 12, 6);
  });
  for (let x of [-1, 1]) {
    tuboRame(
      g,
      [
        [x * 45, -49, -33],
        [x * 66, -50, -94],
        [x * 42, -33, -164],
        [x * 39, -27, -244],
        [x * 31, -51, -291],
      ],
      4,
      rame,
    );
    g.corda(
      [
        [x * 39, -41, -50],
        [x * 49, -33, -98],
        [x * 26, -83, -198],
        [x * 24, -62, -264],
      ],
      6,
      nero,
      M.gomma,
      14,
    );
  }
  if (g.mid)
    for (let i = 0; i < 7; i++)
      g.cilindro([0, -65, -130 - i * 16], 41 - i * 0.6, 10, osso, M.porcellana, 'z', 29, 4);
  bollino(g, [-52, -58, -36], sx, 94, 79);
  if (g.mid) g.stampa([52, -58, -36], 97, 81, dx, true);
  targhetta(g, [0, -2, -36], su, 86);
  pezzo(g, 'mirino', [0, -17, -298], [], 0.84);
  pezzo(g, 'sigillo', [-33, -97, 34], [], 0.79);
  g.gruppo(3, () => {
    g.scatola([0, 51, 5], [113, 137, 6], osso, M.carta, 2);
    g.timbro([0, 95, 8.4], 102, 36);
    if (g.mid) g.stampa([0, 26, 8.4], 98, 92, [], true);
    pezzo(g, 'sigillo', [29, -1, 9], [], 1.2);
  });
}
// Il reticolo meccanico è un mirino ad alzo da fiera, con banderuola
// e girandola. Sotto al tubo un vero trampolino molleggiato.
function nofly(g) {
  g.end = -464;
  g.grip = -251;
  const oliva = 0x565c42,
    ocra = 0xf1ad3a;
  g.giro(
    [0, -66, 0],
    [
      [-451, 40],
      [-444, 45],
      [-415, 37],
      [-387, 31],
      [-264, 34],
      [-246, 50],
      [-220, 50],
      [-157, 63],
      [-18, 61],
      [7, 54],
      [37, 45],
      [37, 0],
    ],
    oliva,
    M.smalto,
    'z',
    36,
  );
  leva(g, -183, 14, 0x683e2b);
  g.scatola([0, -121, -47], [68, 32, 157], ferro, M.inox, 5);
  presa(g, -251, -148, 137, 21);
  g.scatola([0, -104, -247], [45, 43, 137], LEGNO, M.legno, 8);
  g.tubo([0, -66, -439], 47, 36, 51, ferro, M.inox, 'z', 32);
  g.cilindro([0, -66, -444], 36, 3, nero, M.gomma);
  for (let z of [-455, -427, -248, -208, -147, -33]) {
    const r = z === -147 || z === -33 ? 63 : z <= -427 ? 47 : 53;
    g.tubo([0, -66, z], r + 1, r - 4, 10, z <= -427 || z === -208 ? ocra : ferro, M.smalto, 'z', 36);
  }
  fascia(g, [0, -66, -90], 64, 97);
  if (g.mid)
    for (let i = 0; i < 4; i++) collare(g, [0, -66, -293 - i * 27], 34, 12, ferro, M.inox, i === 0);
  g.gruppo(1, () => {
    g.cilindro([0, -126, -356], 53, 12, oliva, M.smalto, 'y', 26, 3);
    g.anello([0, -120, -356], 51, 8, ocra, M.smalto, 'y', 31);
    if (g.hi)
      for (let s of [-1, 1])
        for (let j of [-1, 1]) pezzo(g, 'molla', [s * 29, -106, -356 + j * 21], su, 0.67);
    g.cilindro([0, -141, -356], 46, 5, nero, M.gomma, 'y', 26);
  });
  g.gruppo(2, () => {
    g.scatola([0, -7, -132], [21, 31, 23], LEGNO, M.legno, 4);
    for (let r of [18, 40]) g.anello([0, 37, -132], r, r === 18 ? 1.25 : 3.1, ferro, M.inox);
    for (let a of [0, PI * 0.5])
      g.locale([0, 37, -132], [0, 0, a], () => g.cilindro([0, 0, 0], 0.91, 79, ocra, M.ottone, 'x', 8));
    g.oliva([0, 37, -132], [3, 3, 3], 0xe2502d, M.luce, 10);
    scalini(g, [0, 37, -131], 36, 15);
    pezzo(g, 'farfalla', [-14, -8, -132], sx, 0.7);
  });
  g.cilindro([0, -66, 31], 44, 19, LEGNO, M.legno, 'z', 32, 4);
  targhetta(g, [0, -66, 41], [], 66, 36);
  g.cilindro([39, -8, -194], 3, 108, ACCIAIO, M.inox, 'y', 11);
  g.scatola([39, 22, -154], [3, 27, 83], ocra, M.tessuto, 1);
  g.timbro([37, 22, -154], 78, 21, sx, 1);
  pezzo(g, 'mirino', [0, -29, -421], [], 1.14);
  pezzo(g, 'sfiato', [-52, -67, -205], sx, 1.45);
}
export const servizi = { comune, nofly };
