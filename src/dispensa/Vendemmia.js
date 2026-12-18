import { M, TAU, ORO, ACCIAIO, ROSSO } from './Impasto.js';
import { acino, pampino, occhi, petalo, miele, menta, panna, rubino, mosto } from './Fiera.js';
const { sin, cos } = Math;
const rame = 0xe6783a,
  verde = 0x63962d;
const uva = [0x8835c3, 0xcc447e, 0x702eb0, 0xbc55db, 0x603789, 0x963cbc, 0x9a318e];

function grappolo(g) {
  // L'asse della mira passa a sinistra del tralcio. I tre acini in fondo fanno da mento.
  const chicchi = [
    [56, 2, -94, 36],
    [48, -34, -85, 26],
    [37, -33, -38, 34],
    [-18, -25, -42, 41],
    [-35, -28, -1, 29],
    [10, -43, 14, 28],
    [4, -12, 12, 36],
    [61, 1, -23, 37],
    [89, -5, -60, 31],
    [27, 1, -53, 34],
    [-37, -4, -15, 33],
    [75, 42, -61, 33],
    [69, 48, -9, 32],
    [49, 10, 26, 32],
    [13, -23, 59, 33],
    [-36, -15, 42, 27],
  ];
  for (const [i, [x, y, z, r]] of chicchi.entries()) {
    if (!g.hi && (i === 1 || i === 2 || i === 9)) continue;
    acino(g, [x, y, z], r, uva[(i * 5 + 3) % uva.length], sin(i * 37) * 0.37, i < 4);
  }
  // Un acino preoccupato incastrato proprio sotto la paletta.
  g.locale([9, -23, 88], [0.08, -0.15, -0.09], () => {
    occhi(g, [0, 5, 1], 9.8, [], -1);
    if (g.mid) g.arco((t) => [14 * t - 7, -10 + 4 * sin(t * 3.142), 3.9], 1.89, 0x441740, M.gomma, 8, 5);
  });
  g.corda(
    [
      [24, -6, -70, 12],
      [65, 40, -45, 10],
      [99, 77, -46, 8],
      [115, 85, -60, 6],
      [119, 92, -80, 7],
    ],
    7,
    0x92522c,
    M.legno,
    14,
  );
  pampino(g, [100, 66, -24], 49, [-0.19, 0.28, -1.15], 0x7cc12a);
  pampino(g, [40, 47, 10], 36, [-0.33, -0.19, 2.28], 0x9cd033, true);
  pampino(g, [-48, -7, 19], 32, [0.24, -0.71, 1.97], 0x66aa22, true);
  if (g.mid) {
    g.arco(
      (t) => {
        const a = t * TAU * 1.75,
          r = 16 - 11 * t;
        return [119 + 11 * t + r * sin(a), 103 - r * cos(a), -63 + 21 * t, 3.6 - 2 * t];
      },
      3,
      verde,
      M.foglia,
      34,
      7,
    );
  }
}

function dosatore(g) {
  // Il principio della rotazione resta al centro del bicchiere nella mano sinistra.
  g.parts[3].fulcro = [0, 0, 0];
  g.giro(
    [0, 0, 0],
    [
      [-53, 0],
      [-52, 22],
      [-46, 29],
      [33, 39],
      [44, 44],
      [46, 40],
      [40, 36],
      [-37, 25],
      [-41, 0],
    ],
    rame,
    M.ottone,
    'y',
    28,
  );
  g.anello([0, 44, 0], 42, 3.3, panna, M.avorio, 'y', 30, 6);
  g.corda(
    [
      [-29, 27, 0],
      [-51, 29, 0],
      [-61, 16, 0],
      [-58, -18, 0],
      [-52, -35, 0],
      [-24, -33, 0],
    ],
    6,
    menta,
    M.smalto,
    10,
  );
  if (g.mid) {
    for (let i = 0; i < 5; i++)
      g.scatola([0, i * 13 - 28, 29 + i * 1.74], [i % 2 ? 11 : 22, 2.6, 3.5], panna, M.avorio, 1);
    for (let i = 0; i < 8; i++) {
      const r = i === 0 ? 0 : 24,
        a = (i * TAU) / 7;
      acino(g, [sin(a) * r, 34 + (i === 0 ? 8 : 0), cos(a) * r], i ? 11 : 16, uva[i % 7], 0.1 * i, true);
    }
  }
}

function frullino(g) {
  g.parts[2].fulcro = [0, -47, -405];
  // Una frusta a palloncino a listelli, con estrusore per biscotti smerlato.
  g.tubo([0, -47, -400], 21, 14, 103, mosto, M.smalto, 'z', 25);
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6;
    g.arco(
      (t) => {
        const q = a - 0.42 + t * 0.84,
          r = 24 + 27 * sin(t * 3.142);
        return [cos(q) * r, -47 + sin(q) * r, -344 - t * 103];
      },
      g.hi ? 4 : 5,
      j % 2 ? panna : miele,
      j % 2 ? M.porcellana : M.smalto,
      17,
      7,
    );
  }
  g.giro(
    [0, -47, -448],
    [
      [-15, 13],
      [-15, 31],
      [-11, 34],
      [-4, 34],
      [5, 27],
      [6, 14],
      [-15, 13],
    ],
    rubino,
    M.rosso,
    'z',
    g.hi ? 60 : 40,
    (t) => 1 + 0.12 * sin(10 * t),
  );
  if (g.mid) g.anello([0, -47, -462], 17, 3.7, ORO, M.ottone, 'z', 27, 7);
}

export function uvetta(g) {
  g.grip = -235;
  g.end = -463;
  // Due impugnature da matterello e il corpo di una centrifuga da banco.
  g.locale([0, -157, 17], [-0.12, 0, 0], () => {
    g.giro(
      [0, 0, 0],
      [
        [-68, 0],
        [-68, 21],
        [-60, 25],
        [-49, 23],
        [-17, 24],
        [22, 24],
        [57, 24],
        [79, 29],
        [84, 0],
      ],
      0xcc7939,
      M.legno,
      'y',
      23,
    );
    for (const y of [-58, 53]) g.cilindro([0, y, 0], 25, 11, menta, M.smalto, 'y', 18, 3);
  });
  g.corda(
    [
      [0, -81, -315, 12],
      [0, -144, -306, 11],
      [-12, -145, -284, 14],
      [-12, -145, -183, 14],
      [0, -144, -160, 11],
      [0, -78, -158, 13],
    ],
    12,
    rame,
    M.ottone,
    12,
  );
  g.cilindro([-12, -145, -235], 21, 127, 0xf69436, M.legno, 'z', 21, 8);
  g.giro(
    [0, -65, -166],
    [
      [-185, 0],
      [-185, 30],
      [-182, 39],
      [-176, 43],
      [-134, 46],
      [-113, 42],
      [-88, 40],
      [16, 49],
      [77, 56],
      [185, 48],
      [208, 34],
      [221, 0],
    ],
    menta,
    M.smalto,
    'z',
    31,
  );
  // Tazza in maiolica bicolore con il bordo a onde.
  g.giro(
    [0, -66, -51],
    [
      [-45, 0],
      [-43, 44, 63],
      [-31, 59, 94],
      [-11, 76, 112],
      [12, 85, 119],
      [16, 84, 119],
      [19, 79, 115],
      [11, 76, 109],
      [-21, 54, 90],
      [-24, 0],
    ],
    panna,
    M.avorio,
    'y',
    44,
  );
  g.giro(
    [0, -66, -51],
    [
      [-29, 61, 95],
      [-17, 73, 109],
      [-7, 80, 116],
      [1, 83, 117],
      [5, 82, 117],
    ],
    rubino,
    M.rosso,
    'y',
    44,
  );
  if (g.mid) {
    for (let i = 0; i < 19; i++) {
      const t = (i * TAU) / 19;
      g.oliva([75 * cos(t), -78, -51 + 110 * sin(t)], [5.7, 5.7, 5.7], panna, M.porcellana, 8);
    }
  }
  // Imbuto che riceve i chicchi piccoli dell'animazione.
  g.giro(
    [0, -13, -137],
    [
      [-41, 17],
      [-14, 22],
      [6, 43],
      [22, 49],
      [25, 45],
      [9, 38],
      [-14, 15],
      [-41, 14],
    ],
    miele,
    M.smalto,
    'y',
    30,
  );
  g.anello([0, 11, -137], 47, 5, rubino, M.rosso, 'y', 28, 6);
  g.cilindro([0, -47, -330], 46, 41, panna, M.avorio, 'z', 25, 7);
  for (const z of [-347, -313]) g.anello([0, -47, z], 44, 6, rubino, M.rosso, 'z', 26, 6);
  // Una rotella per la pasta con manovella di ciliegio.
  g.cilindro([-48, -52, -232], 12, 68, ACCIAIO, M.inox, 'x', 15);
  g.anello([-76, -52, -232], 53, 6, miele, M.smalto, 'x', 33, 7);
  g.cilindro([-75, -52, -232], 17, 18, rubino, M.rosso, 'x', 18, 2);
  for (let i = 0; i < 5; i++) {
    g.locale([-76, -52, -232], [(i * TAU) / 5 + 0.4, 0, 0], () => {
      if (g.hi) petalo(g, [0, 31, 0], [0.16, 1.31, 0.05], 24, i % 2 ? menta : rubino);
      else g.cilindro([0, 33, 0], 5, 47, menta, M.smalto, 'y', 9);
    });
  }
  g.corda(
    [
      [-81, -52, -232],
      [-91, -52, -232],
      [-92, -26, -200],
      [-119, -26, -200],
    ],
    7.5,
    ORO,
    M.ottone,
    12,
  );
  g.oliva([-123, -26, -200], [25, 16, 16], rubino, M.rosso, 17);
  g.gruppo(1, () => grappolo(g));
  g.gruppo(2, () => frullino(g));
  g.gruppo(3, () => dosatore(g));
}
