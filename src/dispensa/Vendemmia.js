import pile from '../../assets/uvetta.json' with { type: 'json' };
import { M, TAU, CREMA, ORO, ACCIAIO } from './Impasto.js';
import { manico, presa } from './Cucina.js';
import {
  alea,
  seme,
  mescola,
  adesivo,
  avvolgi,
  bullone,
  placca,
  sigillo,
  strumento,
  tessera,
} from './Filiera.js';
const { PI, cos, sin, abs, sqrt, max, min } = Math;
const antracite = 0x303439,
  grigio = 0x888e8b,
  oro = 0xc9904d,
  guarnizione = 0x302b28;
export const tramoggia = { z: -126, r: 58.6, base: -7, top: 114, perno: [64, 117, -126] };
function acini(g) {
  const rng = alea(711505);
  const limite = min(58.05, tramoggia.r * cos(PI / g.n(61, 5)) - 0.25) - 1.65;
  const parte = g.parts[1],
    dosi = (parte.dosi = [0]);
  parte.fulcro = [0, 53, tramoggia.z];
  // Sito di riposo calcolato in Blender, in centesimi di mm. Si consumano
  // prima le unità più alte e non si rimescolano gli acini rimasti.
  const valori = pile[g.lod],
    perDose = valori.length / (4 * g.w.capacity);
  for (let j = 0; j < valori.length; j += 4) {
    const x = valori[j] * 0.01,
      y = valori[j + 1] * 0.01 - 6.97,
      z = valori[j + 2] * 0.01,
      r = valori[j + 3] * 0.01;
    const c = rng() > 0.86 ? mescola(0x76451f, 0xae6733, rng()) : mescola(0x281721, 0x5e2926, rng());
    const rot = [rng() * TAU, rng() * TAU, rng() * TAU];
    const inizio = parte.p.length;
    seme(
      g,
      'uva',
      [x, y, z + tramoggia.z],
      [r * (0.946 + 0.088 * rng()), r * 0.979, r * 1.21],
      c,
      M.uva,
      rot,
      g.hi ? 2 : 4,
      7 + j,
    );
    // Sotto compressione il frutto cede contro il vetro. Limitazione dei soli
    // vertici periferici, compresi i profili meno suddivisi a distanza.
    for (let i = inizio; i < parte.p.length; i += 3) {
      const u = parte.p[i],
        v = parte.p[i + 2] - tramoggia.z,
        d = Math.hypot(u, v);
      if (d > limite) {
        const f = (limite + 1.64 * Math.tanh((d - limite) / 1.69)) / d;
        parte.p[i] = u * f;
        parte.p[i + 2] = tramoggia.z + v * f;
      }
      parte.p[i + 1] = min(112.87, max(-6.85, parte.p[i + 1]));
    }
    if ((j / 4 + 1) % perDose === 0) dosi.push(parte.idx.length);
  }
}
// Boccola radiale, due pareti distinte e guarnizioni che nascondono i tagli del vetro.
function dosatore(g) {
  const { z, top, base, r, perno } = tramoggia;
  g.gruppo(6, () => {
    g.parts[6].trasparente = true;
    g.giro(
      [0, 0, z],
      [
        [base, r],
        [base, 60.6],
        [base + 1, 61.9],
        [top - 1, 61.9],
        [top, 61],
        [top, r],
        [base, r],
      ],
      0xb6d2d1,
      M.cristallo,
      'y',
      61,
    );
  });
  g.giro(
    [0, 0, z],
    [
      [-27, 0],
      [-27, 43],
      [-21, 57],
      [-13, 65],
      [-8, 65],
      [-6.9, 61],
      [-6.9, 0],
    ],
    grigio,
    M.inox,
    'y',
    54,
  );
  g.anello([0, -6, z], 62.1, 3.7, guarnizione, M.gomma, 'y', 54, 8);
  g.tubo([0, 0, z], 63.85, 61.85, 5.2, ACCIAIO, M.inox, 'y', 52);
  g.tubo([0, 110, z], 65, 61.61, 9, grigio, M.inox, 'y', 58);
  g.anello([0, 114, z], 61.3, 3.14, guarnizione, M.gomma, 'y', 55, 6);
  for (const a of [-2.65, 0.6]) {
    const rx = sin(a) * 64,
      rz = cos(a) * 64;
    g.cilindro([rx, 54, z + rz], 3.41, 107, grigio, M.inox, 'y', 13, 1);
  }
  g.scatola([62, 107, z], [13, 18, 28], grigio, M.inox, 4);
  g.cilindro(perno, 5.2, 44, oro, M.ottone, 'z', 18, 1);
  g.gruppo(5, () => {
    g.parts[5].fulcro = perno;
    g.giro(
      [0, 117, z],
      [
        [-1, 0],
        [-1, 61],
        [0, 65],
        [4, 65],
        [8, 61],
        [10, 48],
        [10, 0],
      ],
      0x976a47,
      M.rosso,
      'y',
      52,
    );
    g.anello([0, 123, z], 62, 2.59, grigio, M.inox, 'y', 44, 7);
    g.cilindro([0, 130, z], 15, 11, grigio, M.inox, 'y', 26, 2);
    g.cilindro([0, 136, z], 18, 9, antracite, M.gomma, 'y', 29, 2.2);
    if (g.mid) {
      g.anello([0, 128, z], 39, 1.42, oro, M.ottone, 'y', 34, 5);
      adesivoTappo(g, z);
    }
  });
  g.scatola([-63, 109, z], [9, 14, 18], oro, M.ottone, 3);
  g.gruppo(1, () => acini(g));
  // Scala smaltata e cartiglio di controllo lungo la generatrice del barattolo.
  const a = -0.767;
  if (g.mid) {
    for (let i = 0; i <= 12; i++) {
      const w = i % 3 ? 7 : 13;
      g.arco(
        (u) => {
          const t = a + (u * w) / 62;
          return [sin(t) * 62.23, 8 + i * 7.47, z + cos(t) * 62.23];
        },
        i % 3 ? 0.56 : 1.06,
        0xede3b5,
        M.smalto,
        5,
        5,
      );
    }
    avvolgi(g, 'logo', [0, 28, z], 62.31, 54, 11, -1.331);
  }
}
function adesivoTappo(g, z) {
  adesivo(g, 'logo', [0, 140.6, z], 29, 6, [-PI / 2, 0, 0]);
}
function pacco(g) {
  // Il contenitore di scorta ha il fulcro in mezzeria per seguire il polso.
  g.parts[3].fulcro = [0, 0, 0];
  g.giro(
    [0, 0, 0],
    [
      [-52, 0],
      [-52, 38],
      [-49, 41.4],
      [34, 41.4],
      [43, 40],
      [43, 38],
      [38, 38],
      [32, 37],
      [32, 0],
    ],
    0xe4cca2,
    M.carta,
    'y',
    43,
  );
  for (const y of [-49, 42]) g.anello([0, y, 0], 40.5, 2.56, oro, M.ottone, 'y', 45, 6);
  g.cilindro([0, 33, 0], 37, 1.5, 0x482426, M.uva, 'y', 28);
  if (g.mid)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        r = 8.91 * sqrt(j);
      seme(
        g,
        'uva',
        [r * cos(a), 35, r * sin(a)],
        [6, 5, 6],
        j % 4 ? 0x502028 : 0x864121,
        M.uva,
        [j, 0, 0.6],
        3,
      );
    }
  avvolgi(g, 'ingredienti', [0, -4, 0], 41.85, 77, 76, 0.14);
  avvolgi(g, 'marca', [0, -4, 0], 41.87, 77, 76, PI + 0.14);
}
export function uvetta(g) {
  g.end = -463;
  g.grip = -235;
  const vino = 0x793d46;
  g.scatola([0, -57, -153], [85, 76, 313], grigio, M.inox, 12);
  g.scatola([0, -53, -141], [89, 58, 279], 0x863244, M.rosso, 9);
  g.scatola([0, -53, -142], [91, 36, 229], 0x334341, M.smalto, 6);
  for (const s of [-1, 1]) {
    const a = (s * PI) / 2;
    adesivo(g, s < 0 ? 'marca' : 'ingredienti', [s * 45.65, -53, -216], 23.8, 23.8, [0, a, 0]);
    placca(g, [s * 45.65, -53, -123], [0, a, 0], 71, antracite, 'targhetta', 36);
    for (const z of [-247, -185, -59]) bullone(g, [s * 45.6, -52, z], 4, [0, a, 0]);
    if (g.mid) {
      g.cilindro([s * 41, -77, -151], 4.65, 259, oro, M.ottone, 'z', 15, 0.6);
      g.corda(
        [
          [s * 34, -56, -278],
          [s * 48, -58, -291],
          [s * 48, -77, -273],
          [s * 39, -77, -261],
        ],
        4.6,
        oro,
        M.ottone,
        7,
      );
    }
  }
  manico(g, [0, -153, 11], 122, 21.4, antracite, M.gomma, -0.18);
  presa(g, -235, -139, 121, 18.84);
  g.scatola([0, -99, 4], [46, 35, 48], grigio, M.inox, 7);
  strumento(g, [0, -52, 17], [], 25.8, 0.768);
  g.cilindro([0, -49, 3], 33, 11, vino, M.rosso, 'z', 33, 3);
  dosatore(g);
  // Vano di travaso e volantino. L'asse della manovella è parallelo a X.
  g.cilindro([-47, -69, -185], 17, 13, grigio, M.inox, 'x', 25, 1.2);
  g.gruppo(4, () => {
    g.parts[4].fulcro = [-54, -69, -185];
    g.cilindro([-56, -69, -185], 13, 8, oro, M.ottone, 'x', 22, 1.19);
    g.corda(
      [
        [-59, -69, -185],
        [-61, -88, -163],
        [-62, -89, -156],
      ],
      5.6,
      grigio,
      M.inox,
      8,
    );
    g.cilindro([-76, -89, -156], 8, 34, 0x552817, M.legno, 'x', 16, 1.75);
  });
  // Sei canaline a ventaglio intorno al mozzo del dosatore.
  g.cilindro([0, -47, -303], 44, 38, grigio, M.inox, 'z', 38, 3.03);
  g.anello([0, -47, -319], 41.4, 3.12, antracite, M.gomma, 'z', 45, 7);
  g.gruppo(2, () => {
    g.parts[2].fulcro = [0, -47, -405];
    g.cilindro([0, -47, -391], 13.75, 140, grigio, M.inox, 'z', 24, 3);
    for (let i = 0; i < 6; i++) {
      const t = (TAU * i) / 6,
        x = cos(t) * 25.4,
        y = -47 + sin(t) * 25.4;
      g.tubo([x, y, -391.5], 10.4, 7.8, 143, ACCIAIO, M.inox, 'z', 21);
      g.cilindro([x, y, -444], 7.89, 1.18, antracite, M.gomma, 'z', 14);
    }
    for (const z of [-342, -432]) {
      g.cilindro([0, -47, z], 39.5, 14, antracite, M.smalto, 'z', 33, 2);
      g.anello([0, -47, z], 39.16, 1.78, oro, M.ottone, 'z', 47, 7);
    }
  });
  g.gruppo(3, () => pacco(g));
}

// RISERVA 2011. La spalla della bottiglia si restringe verso il collo.
// La superficie libera del vino è un piano, il menisco si chiude sulle pareti.
export const profiloRiserva = [
  [-577, 22],
  [-538, 22],
  [-476, 23],
  [-439, 25],
  [-418, 30],
  [-395, 43],
  [-381, 51],
  [-361, 55],
  [-306, 56],
  [-118, 56],
  [-63, 56],
  [-33, 55.6],
  [-25, 54.4],
  [-21, 51.5],
];
export const asseRiserva = -40;
export const profiloVino = [
  [-565, 0],
  ...profiloRiserva.slice(1, -3).map(([z, x]) => [z, x - 4.18]),
  [-34, 49],
  [-32, 46],
  [-34.3, 40],
  [-38, 0],
];
const asse = asseRiserva;
function bottiglia(g) {
  const p = [0, asse, 0],
    r = profiloRiserva;
  const vetro = 0x805422;
  g.gruppo(6, () => {
    g.parts[6].trasparente = true;
    const interno = r
      .slice(0, -1)
      .reverse()
      .map(([z, x]) => [z + 1, x - 3.2]);
    g.giro(
      p,
      [
        [-36, 0],
        [-31, 42],
        [-30, 49],
        ...interno,
        [-592, 17.83],
        [-592, 23],
        [-591, 25],
        [-579, 25],
        [-578, 23],
        ...r,
        [-20, 49],
        [-20, 41],
        [-23, 36],
        [-28, 0],
      ],
      vetro,
      M.cristallo,
      'z',
      66,
    );
  });
  const n = g.n(51, 12);
  let last;
  // La sezione chiusa comprende il segmento di corda che forma lo specchio.
  for (const [z, raggio] of profiloVino) {
    const beta = Math.asin(14 / max(16, raggio)),
      row = [];
    for (let i = 0; i < (raggio ? n : 1); i++) {
      const a = PI - beta + ((PI + beta * 2) * i) / (n - 1),
        h = raggio * sin(a);
      const cc = mescola(0x7f2607, 0xe28723, 0.5 + (0.45 * h) / 54);
      row.push(g.v(cos(a) * raggio, asse + h, z, cc, M.mosto));
    }
    if (last) g.fasce(last, row, n);
    last = row;
  }
  // Decalcomanie calandrate sul tratto cilindrico con una lieve patina di carta.
  for (const s of [-1, 1])
    tessera(
      g,
      s < 0 ? 'marca' : 'ingredienti',
      (u, v) => {
        const a = (s < 0 ? PI : 0) + s * 2.155 * v;
        return [56.34 * cos(a), asse + 56.34 * sin(a), -204 - s * 128 * u];
      },
      1,
      g.n(34, 8),
    );
  for (const z of [-274, -134]) g.anello([0, asse, z], 56, 0.94, oro, M.ottone, 'z', 67, 6);
  // Capsula bordolese, filetti dorati e impronta della cantina.
  g.tubo([0, asse, -546], 24.8, 21.7, 56, 0x752030, M.rosso, 'z', 48);
  for (const z of [-570, -565, -523]) g.anello([0, asse, z], 24.71, 1.33, oro, M.ottone, 'z', 44, 6);
  if (g.mid)
    g.locale([0, asse, -542], [0, 0, -0.64], () => sigillo(g, [-24.1, 0, 0], [0, -PI / 2, 0], 12.62));
  g.gruppo(1, () => {
    g.parts[1].fulcro = [0, asse, -591];
    g.cilindro([0, asse, -589], 18.17, 46, 0xbc824d, M.sughero, 'z', 44, 1.3);
    if (g.hi) {
      // Marchio a fuoco sulla testa del tappo.
      g.anello([0, asse, -612], 13.86, 0.45, 0x54290d, M.sughero, 'z', 40, 5);
      adesivo(g, 'logo', [0, asse, -612.08], 21, 5, [0, PI, 0], M.etichettaOro);
      const rng = alea(1287);
      for (let i = 0; i < 21; i++) {
        const t = i * 2.4,
          rr = rng() * 14;
        if (Math.abs(rr * sin(t)) > 3)
          seme(
            g,
            'briciola',
            [rr * cos(t), asse + rr * sin(t), -612],
            [1.23, 0.54, 0.19],
            0x794321,
            M.sughero,
            [0, 0, t],
            3,
          );
      }
    }
  });
}
function cannocchiale(g) {
  const y = 54,
    off = 0x2b2327,
    bronzo = 0xb4843f;
  g.giro(
    [0, y, 0],
    [
      [-425, 0],
      [-425, 23],
      [-422, 24],
      [-371, 24],
      [-361, 21],
      [-324, 13],
      [-304, 12.26],
      [-91, 12.26],
      [-69, 13],
      [-43, 21],
      [-35, 22],
      [29, 22],
      [29, 0],
    ],
    off,
    M.inox,
    'z',
    46,
  );
  for (const [z, r] of [
    [-421, 24.57],
    [-380, 24.56],
    [-367, 21.57],
    [-85, 14],
    [-45, 21.54],
    [16, 22.52],
  ]) {
    g.anello([0, y, z], r, 1.62, bronzo, M.ottone, 'z', 38, 7);
  }
  g.cilindro([0, y, -208], 19.56, 42, bronzo, M.ottone, 'z', 29, 2);
  for (const a of [0, PI / 2]) {
    g.locale([0, y, -208], [0, 0, a], () => {
      g.cilindro([0, 21, 0], 12, 20, off, M.inox, 'y', 25, 2);
      g.cilindro([0, 28, 0], 14, 7, bronzo, M.ottone, 'y', 28, 1.1);
      if (g.hi)
        for (let i = 0; i < 19; i++) {
          const t = (TAU * i) / 19;
          g.cilindro([14 * sin(t), 28, 14 * cos(t)], 0.8, 4, off, M.inox, 'y', 6);
        }
    });
  }
  g.gruppo(2, () => {
    g.parts[2].fulcro = [0, y, 35];
    g.tubo([0, y, 36], 24.5, 18.55, 22, off, M.gomma, 'z', 43);
    g.anello([0, y, 45], 22.74, 2.67, bronzo, M.ottone, 'z', 47, 8);
    g.oliva([0, y, 41], [18.91, 18.91, 3], 0x285160, M.vetro, 29);
    if (g.mid)
      for (let i = 0; i < 24; i++) {
        const a = (i * TAU) / 24;
        g.corda(
          [
            [24 * cos(a), y + 24 * sin(a), 30],
            [24 * cos(a), y + 24 * sin(a), 39],
          ],
          1.15,
          grigio,
          M.gomma,
          6,
        );
      }
  });
  g.tubo([0, y, -430], 24.5, 20.6, 11, bronzo, M.ottone, 'z', 40);
  g.oliva([0, y, -431], [21.3, 21.3, 2.6], 0x4d364c, M.vetro, 29);
}
export function vinsanto(g) {
  g.end = -612;
  g.grip = -273;
  bottiglia(g);
  const noce = 0x59351f;
  for (const z of [-335, -72]) {
    g.tubo([0, asse, z], 65, 55.92, 27, noce, M.legno, 'z', 58);
    for (const d of [-10, 10]) g.tubo([0, asse, z + d], 66, 64.85, 4.65, oro, M.ottone, 'z', 55);
    g.scatola([0, 30, z], [23, 26, 21], oro, M.ottone, 4);
    g.tubo([0, 54, z], z === -335 ? 20.5 : 17.8, z === -335 ? 13.66 : 12.68, 15, oro, M.ottone, 'z', 33);
    g.scatola([0, -103, z], [38, 25, 25], oro, M.ottone, 4);
    for (const s of [-1, 1]) {
      g.cilindro([s * 64, asse, z], 9.44, 5, oro, M.ottone, 'x', 21, 1);
      bullone(g, [s * 66.5, asse, z], 5.62, [0, (s * PI) / 2, 0]);
    }
  }
  g.scatola([0, -111, -165], [47, 29, 403], noce, M.legno, 9);
  g.scatola([0, -117, -163], [47.64, 4, 384], oro, M.ottone, 1.3);
  g.scatola([0, -106, 3], [47, 39, 81], noce, M.legno, 9);
  manico(g, [0, -174, 18], 125, 21, noce, M.legno, -0.18);
  presa(g, -273, -159, 135, 19.86);
  placca(g, [-23, -111, -174], [0, -PI * 0.5, 0], 53);
  // Puntale in bronzo e occhielli, due borchie di serraggio sul calcio.
  for (const s of [-1, 1]) {
    g.corda(
      [
        [s * 15, -114, 13],
        [s * 17, -93, 26],
        [s * 19, -91, 34],
      ],
      4.82,
      oro,
      M.ottone,
      9,
    );
    bullone(g, [s * 23, -107, 19], 6, [0, (s * PI) / 2, 0]);
  }
  cannocchiale(g);
}
