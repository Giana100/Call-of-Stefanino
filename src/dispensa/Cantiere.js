import {
  M,
  CREMA,
  ORO,
  SCURO,
  LEGNO,
  manico,
  pezzo,
  presa,
  flangia,
  collare,
  lente,
  sx,
  dx,
  fronte,
  ferro,
  rame,
  noce,
  targhetta,
  bollino,
  leva,
  corona,
  posteriore,
} from './Bottega.js';
// Linee d'acqua con prua a punta e specchio di poppa. L'orlo e
// le fasce di rame seguono esattamente le stesse ordinate del fasciame.
function scafo(g) {
  const ord = [
    [-426, 2, 5],
    [-393, 42, -21],
    [-317, 74, -36],
    [-175, 93, -41],
    [-38, 79, -34],
    [32, 60, -18],
    [51, 52, -15],
  ];
  let last;
  for (let j = 0; j < ord.length; j++) {
    const [z, r, y] = ord[j],
      a = [];
    for (let [s, h] of [
      [-1, 0],
      [-0.94, 0.4],
      [-0.76, 0.74],
      [-0.53, 0.93],
      [0, 1],
      [0.53, 0.93],
      [0.76, 0.74],
      [0.94, 0.4],
      [1, 0],
    ])
      a.push(g.v(s * r, y - h * (119 + y), z, h > 0.5 ? 0x762b24 : 0x1d4653, h > 0.5 ? M.rosso : M.smalto));
    if (j === 0 || j === ord.length - 1) {
      const idx = g.parts[g.part].idx;
      for (let k = 1; k < a.length - 1; k++)
        idx.push(...(j ? [a[0], a[k], a[k + 1]] : [a[0], a[k + 1], a[k]]));
    }
    if (last) g.fasce(last, a, 9);
    last = a;
  }
  for (let s of [-1, 1]) {
    for (let [w, d, c, r] of [
      [1, 0, LEGNO, 6],
      [0.94, 0.4, ORO, 3],
      [0.76, 0.74, CREMA, 3.2],
    ]) {
      g.corda(
        ord.map(([z, b, y]) => [s * b * w, y - d * (119 + y), z]),
        r,
        c,
        c === ORO ? M.ottone : M.legno,
        11,
      );
    }
    if (g.mid)
      for (let i = 0; i < 5; i++) {
        const z = -280 + i * 46,
          x = (i < 3 ? 81 + 6 * i : 87 - (i - 3) * 3) * s;
        g.cilindro([x, -51, z], 8, 10, ORO, M.ottone, 'x', 16);
        g.cilindro([x + s * 5, -51, z], 6, 2, 0x132531, M.vetro, 'x', 16);
      }
    g.scatola([s * 42, -12, -224], [14, 39, 84], LEGNO, M.legno, 4);
    g.cilindro([s * 51, -9, -224], 17, 14, ferro, M.inox, 'x', 22, 2);
  }
  g.tubo([0, 0, -323], 31, 22, 216, ferro, M.inox, 'z', 36);
  g.oliva([0, 0, -213], [32, 32, 57], ferro, M.inox, 25);
  for (let z of [-425, -407, -314, -247, -221]) g.anello([0, 0, z], 31, 4, ORO, M.ottone, 'z', 33, 6);
  g.cilindro([-22, 21, -71], 5, 119, noce, M.legno, 'y');
  g.scatola([-22, 53, -30], [3, 44, 83], CREMA, M.tessuto, 1);
  for (let s of [-1, 1]) g.timbro([-22 + s * 1.8, 53, -30], 78, 41, s < 0 ? sx : dx);
  g.anello([0, 2, -20], 49, 5, LEGNO, M.legno);
  corona(g, [0, 2, -20], 8, 31, () => g.cilindro([0, 0, 0], 3.8, 56, ORO, M.ottone, 'y', 11));
  g.cilindro([0, 2, -20], 10, 17, ORO, M.ottone);
  g.scatola([0, -30, -19], [13, 56, 12], noce, M.legno);
  pezzo(g, 'sigillo', [0, 2, -12], [], 0.57);
  pezzo(g, 'campanello', [0, 4, 0], [], 0.55);
  bollino(g, [0, -48, 52], [], 68, 44);
  for (let s of [-1, 1]) manico(g, [0, -148, s === -1 ? -212 : 16], 114, 20, LEGNO, M.legno, -0.19);
}
function teseo(g) {
  g.end = -422;
  g.grip = -212;
  g.scatola([0, -58, -73], [59, 76, 207], 0x24515c, M.smalto, 13);
  g.scatola([0, -53, -222], [63, 55, 119], 0x80472a, M.legno, 12);
  leva(g, -151, 16);
  presa(g, -212, -129, 104, 21);
  g.scatola([0, -90, -219], [36, 29, 109], ferro, M.inox, 4);
  if (g.mid)
    for (let j = 0; j < 6; j++) {
      g.tubo([0, -60, -259 + j * 15], 36, 31, 5, ORO, M.ottone, 'z', 19);
    }
  bollino(g, [-30, -57, -62], sx, 84, 63);
  if (g.mid) g.stampa([30, -57, -62], 86, 63, dx, true);
  pezzo(g, 'gancio', [-31, -57, -142], sx, 1.06);
  g.gruppo(1, () => {
    g.locale([0, -146, -103], [0.26, 0, 0], () => {
      g.scatola([0, 0, 0], [53, 113, 77], noce, M.legno, 8);
      for (let y of [-44, 40]) g.scatola([0, y, 0], [55, 9, 78], ORO, M.ottone, 1.8);
      targhetta(g, [-27, 0, 0], sx, 64);
      pezzo(g, 'medaglia', [27, 0, 0], dx, 0.82);
    });
  });
  g.gruppo(2, () => {
    g.tubo([0, -53, -341], 22, 15, 162, ferro, M.inox, 'z', 29);
    for (let z of [-411, -384, -278]) flangia(g, [0, -53, z], 22, 12);
    g.corda(
      [
        [0, -41, -366],
        [0, -21, -378],
        [0, -16, -391],
      ],
      5,
      ORO,
      M.ottone,
      9,
    );
    pezzo(g, 'mirino', [0, -24, -393], [], 0.73);
  });
  g.gruppo(3, () => scafo(g));
  g.gruppo(4, () => {
    posteriore(g, 9, -55, LEGNO, 0.75);
    g.corda(
      [
        [0, -31, 8],
        [0, -16, 45],
        [0, -42, 133],
        [0, -72, 140],
      ],
      14,
      noce,
      M.legno,
      16,
    );
    pezzo(g, 'fiore', [-24, -89, 128], sx, 1.11);
    pezzo(g, 'fibbia', [-16, -28, 89], sx, 0.89);
  });
  g.gruppo(5, () => {
    for (let z of [-111, -28]) g.scatola([0, -17, z], [22, 33, 18], ferro, M.inox, 4);
    g.cilindro([0, 8, -73], 19, 137, ORO, M.ottone, 'z', 25, 2);
    g.cilindro([0, 8, -143], 24, 73, LEGNO, M.legno, 'z', 27, 3);
    lente(g, [0, 8, -2], 18);
    g.locale([0, 8, -180], fronte, () => lente(g, [0, 0, 0], 22));
    collare(g, [0, 8, -102], 21, 17, SCURO, M.pelle, true);
  });
}
export const cantiere = { teseo };
