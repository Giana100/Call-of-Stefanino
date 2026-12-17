import {
  M,
  ROSSO,
  ACCIAIO,
  ORO,
  TAU,
  pezzo,
  presa,
  flangia,
  tuboRame,
  lente,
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
  corona,
  bottoni,
} from './Bottega.js';
const { PI, sin } = Math;
// Il tamburo è un fascio di sei sirene da porto. Sotto al terminale
// una leva telegrafica e un piccolo carico container sfilabile.
function meganavi(g) {
  g.end = -521;
  const verde = 0x145949,
    menta = 0x4fdb80;
  g.scatola([0, -62, -78], [116, 114, 188], verde, M.smalto, 14);
  leva(g, -173, 10, noce);
  presa(g, -193, -146, 130, 21);
  g.scatola([0, -107, -245], [55, 38, 43], ferro, M.inox, 7);
  g.cilindro([0, -60, -163], 69, 43, ferro, M.inox, 'z', 44, 5);
  flangia(g, [0, -60, -172], 67, 11, 10);
  g.gruppo(2, () => {
    g.cilindro([0, -60, -344], 16, 321, ACCIAIO, M.inox);
    corona(g, [0, -60, -345], 6, 41, (i) => {
      const c = i % 2 ? 0xa77a42 : 0x887763;
      g.tubo([0, 0, 0], 16, 11, 320, c, M.inox, 'z', 22);
      g.tubo([0, 0, -147], 18, 11.5, 33, ferro, M.inox, 'z', 20);
      if (g.mid)
        for (const z of [-164, -133, 99, 123]) g.tubo([0, 0, z], 18.6, 14.3, 5, ORO, M.ottone, 'z', 21);
      if (g.hi) g.scatola([0, 16.5, -18], [8, 2.3, 136], i % 2 ? osso : menta, M.luce, 1);
    });
    for (const z of [-461, -267]) {
      g.cilindro([0, -60, z], 61, 18, verde, M.smalto, 'z', 38, 3);
      flangia(g, [0, -60, z + 4], 59, 22);
      if (g.hi)
        corona(g, [0, -60, z], 12, 62, () => g.scatola([0, 0, 0], [8, 5, 13], 0x91733e, M.ottone, 1));
    }
  });
  g.gruppo(1, () => {
    g.scatola([0, -165, -94], [108, 99, 111], 0xa54024, M.rosso, 3);
    for (const i of [-1, 1]) {
      if (g.mid)
        for (let j = -4; j <= 4; j++)
          g.scatola([54 * i, -165, -94 + j * 11], [4, 83, 7], 0xb2412b, M.smalto, 1.3);
      for (let k of [-1, 1]) g.scatola([i * 53, -165, -94 + k * 55], [9, 102, 8], 0x672d20, M.inox, 1);
    }
    bollino(g, [-57, -165, -94], sx, 85);
    if (g.mid) g.stampa([57, -165, -94], 83, 72, dx, true);
  });
  // Terminale rivestito di gomma, lente del ricevitore e tasti singoli.
  g.locale([0, -40, 28], [-0.25, 0, 0], () => {
    g.scatola([0, 0, 0], [112, 96, 41], nero, M.gomma, 10);
    g.scatola([0, 7, 20], [99, 64, 4], ACCIAIO, M.inox, 2);
    g.timbro([0, 7, 22.3], 94, 55);
    bottoni(g, [-7, -34, 21], [], 8, 9);
    g.cilindro([42, -34, 22], 6, 6, menta, M.luce);
  });
  pezzo(g, 'sfiato', [-58, -81, -34], sx, 1.21);
  pezzo(g, 'manovella', [-58, -46, -127], [0, -PI / 2, 0.99], 1.05);
  targhetta(g, [-58, -20, -64], sx, 94, 20, 1);
  if (g.mid)
    for (let i = 0; i < 3; i++) g.cilindro([-58, -102, -75 - i * 19], 4.72, 4, menta, M.luce, 'x', 12);
  tuboRame(
    g,
    [
      [45, 0, -50],
      [56, 19, -61],
      [52, 17, -156],
      [25, -9, -191],
    ],
    4.6,
  );
  g.cilindro([33, 0, -127], 17, 11, ORO, M.ottone, 'y');
  g.oliva([33, 9, -127], [13, 14, 13], 0xed542c, M.luce);
  g.gruppo(3, () => {
    g.scatola([0, -114, 74], [102, 11, 54], ferro, M.inox, 4);
    for (let j = 0; j < 4; j++) bottoni(g, [0, -108, 56 + j * 11], su, 10, 8, 9);
  });
}
// Polaroid da banco. Soffietto, arcobaleno in smalto, rullo di espulsione e tracolla da gita.
function foto(g) {
  g.end = -160;
  g.grip = -91;
  const grafite = 0x363638;
  g.scatola([0, -112, -33], [192, 52, 139], grafite, M.gomma, 10);
  g.scatola([0, -53, -15], [180, 93, 93], 0xeedbb4, M.avorio, 12);
  g.scatola([0, -44, -72], [171, 95, 35], nero, M.smalto, 8);
  for (const i of [-1, 1]) {
    g.scatola([i * 85, -113, -42], [27, 59, 111], 0x463b33, M.pelle, 10);
    g.anello([i * 99, -102, -11], 9, 2, ACCIAIO, M.inox, 'x', 18, 6);
    if (g.hi)
      for (let j = -3; j <= 3; j++) g.scatola([i * 98, -112, -51 + j * 9], [3, 39, 3], nero, M.pelle, 1);
  }
  for (let i = 0; i < 5; i++) {
    const c = [0xba3229, 0xe27b22, 0xf1c745, 0x36915c, 0x3868af][i];
    g.scatola([i * 7 - 14, -55, 31.7], [7, 78, 1.8], c, M.smalto, 0.5);
    g.scatola([i * 7 - 14, -6, -12], [7, 2, 78], c, M.smalto, 0.5);
  }
  g.locale([0, -44, -87], fronte, () => {
    g.cilindro([0, 0, 27], 36, 54, grafite, M.gomma, 'z', 36, 4);
    if (g.mid)
      for (let i = 0; i < 7; i++)
        g.cilindro([0, 0, 6 + 6 * i], 38 - i * 0.75, 5, nero, M.gomma, 'z', 30, 2);
    lente(g, [0, 0, 57], 28, 0x314955);
    pezzo(g, 'scala', [0, 37, 11], su, 0.77);
  });
  g.gruppo(2, () => {
    g.scatola([0, 11, -25], [152, 35, 57], grafite, M.smalto, 8);
    g.scatola([8, 10, -54], [113, 23, 5], osso, M.luce, 2);
    g.scatola([8, 10, 4], [113, 22, 6], 0xbcc1ac, M.inox, 2);
    if (g.mid)
      for (let i = 0; i < 21; i++) g.scatola([i * 5 - 42, 10, -56], [2, 21, 2], 0xe9c785, M.vetro, 0.6);
  });
  lente(g, [-57, -38, 35], 16, 0x345651);
  g.cilindro([57, -37, 33], 13, 11, ROSSO, M.rosso, 'z', 28, 3);
  g.scatola([0, -110, 39], [142, 13, 5], nero, M.gomma, 2);
  g.gruppo(1, () => {
    g.locale([0, -129, 77], [0.43, 0, 0], () => {
      g.scatola([0, 0, 0], [126, 2, 104], 0xfff3e3, M.carta, 0.79);
      g.timbro([0, 1.2, -3], 113, 73, su);
      g.timbro([0, 1.2, 41], 84, 12, su, 1);
    });
  });
  bollino(g, [-91, -46, -13], sx, 71);
  if (g.mid) g.stampa([91, -46, -13], 70, 68, dx, true);
  pezzo(g, 'vite', [74, -74, 32]);
  pezzo(g, 'moschettone', [-99, -115, -8], sx, 0.75);
  g.arco(
    (t) => [-99 + 198 * t, -114 - 104 * sin(PI * t), -8 + 35 * sin(TAU * t)],
    5.6,
    0x824329,
    M.pelle,
    24,
  );
}
export const messaggi = { meganavi, foto };
