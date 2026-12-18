import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
import { fascia, manico, spago, bollo, latta, marchio, presa, sigillo, bottiglia } from './Cucina.js';
import { seme as frutto, nastro, alea, mescola } from './Filiera.js';
import { uvetta } from './Vendemmia.js';
import { seme, pane, tortello, salume } from './Ingredienti.js';
const { PI, max, min, sin, cos, sqrt } = Math;
function trafila(g, p, r, l, bias = 0, c = 0xedb555) {
  const a = l * 0.5;
  const m = g.parts[g.part],
    start = m.p.length;
  const scanalature = g.hi ? 19 : g.mid ? 11 : 0;
  g.giro(
    p,
    [
      [-a, r * 0.685],
      [-a, r * 0.934],
      [-a + 2, r],
      [-a * 0.96, r],
      [0, r * 0.994],
      [a * 0.96, r],
      [a - 2, r],
      [a, r * 0.936],
      [a, r * 0.665],
      [a - 2, r * 0.626],
      [-a + 2, r * 0.626],
      [-a, r * 0.685],
    ],
    c,
    M.pasta,
    'z',
    g.hi ? 76 : 34,
    (t, z, j) => (j > 0 && j < 8 ? 1 + 0.066 * sin(t * scanalature) : 1),
  );
  if (bias) for (let i = start; i < m.p.length; i += 3) m.p[i + 2] += bias * (m.p[i + 1] - p[1]);
}
export function telaio(g, z, d, y = -116) {
  manico(g, [0, y - 40, 22], 136, 23);
  g.scatola([0, y + 18, z], [66, 33, d], 0x6a3823, M.legno, 8.1);
  if (g.mid)
    for (const sign of [-1, 1]) {
      g.scatola([33 * sign, y + 19, z], [4, 11, d * 0.936], ORO, M.ottone, 1);
      for (let j = 0; j < 7; j++)
        g.cilindro([36 * sign, y + 19, z + d * 0.146 * (j - 3)], 3.35, 3, ACCIAIO, M.inox, 'x', 10);
    }
}
function rigatoni(g) {
  g.end = -452;
  telaio(g, -137, 393);
  presa(g, -229, -126, 156);
  g.gruppo(1, () => {
    for (const i of [-1, 1])
      for (const j of [0, 1]) {
        const x = 32 * i,
          y = -61 + 62 * j;
        trafila(g, [x, y, -212], 31.7, 456, 0, i < 0 ? 0xeab558 : 0xf7c566);
      }
  });
  g.gruppo(2, () => trafila(g, [0, -33, -243], 14, 424, 0, 0x9b4c1c));
  g.tubo([0, -31, 11], 69, 61, 11, ORO, M.ottone);
  if (g.hi)
    for (let i = 0; i < 4; i++) {
      g.corda(
        [
          [i * 18 - 23 - (i === 1 ? 1.73 : 0), 19, -18],
          [i * 18 - 21, 28, 24],
          [i * 15 - 21, 27 - i * 4, 31],
        ],
        1.5,
        CREMA,
        M.pasta,
      );
    }
}
function fusillo(g) {
  g.end = -471;
  telaio(g, -135, 382, -107);
  presa(g, -241);
  g.cilindro([0, -45, -200], 22, 510, 0xd88735, M.pasta);
  g.gruppo(2, () => {
    for (let j = 0; j < 3; j++) {
      const c = [0xeab957, 0xb35b36, 0x6f9640][j];
      for (let i = 0; i < (g.hi ? 4 : 2); i++) {
        const r = g.hi ? 19 + 10 * i : 21 + 22 * i;
        g.arco(
          (t) => {
            const a = (j * TAU) / 3 + TAU * 3.14 * t;
            return [r * cos(a), -45 + r * sin(a), 24 - 493 * t];
          },
          g.hi ? 9 : 14,
          c,
          M.pasta,
          119,
          8,
        );
      }
    }
  });
  g.gruppo(1, () => {
    g.cilindro([0, -46, -45], 67, 151, 0x335633, M.vetro, 'z', 29, 9);
    fascia(g, [0, -46, -49], 68, 109);
    bollo(g, [0, -46, 34], 57, 0x9c3028);
  });
  for (const z of [-396, -413]) g.anello([0, -45, z], 61, 5.3, ORO, M.ottone);
}
function penne(g) {
  g.end = -475;
  telaio(g, -157, 418);
  presa(g, -224, -129);
  g.gruppo(1, () => {
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6;
      trafila(g, [42 * cos(a), -32 + 42 * sin(a), -186 - (j % 3) * 35], 21.3, 397, 1.28, 0xe1ab57);
    }
  });
  g.gruppo(2, () => trafila(g, [0, -32, -212], 21.6, 489, 1.2, 0x84a441));
  fascia(g, [0, -32, -87], 67, 96);
  for (const z of [-203, -329]) {
    g.anello([0, -32, z], 63, 4.1, 0x86291b, M.rosso);
    g.anello([0, -32, z + 8], 64, 2.2, ORO, M.ottone);
  }
  g.scatola([0, 32, -136], [24, 11, 177], 0xb1804c, M.legno, 3);
}
function tortelli(g) {
  g.end = -405;
  telaio(g, -156, 415, -115);
  presa(g, -235, -144);
  g.locale([0, -65, -170], [], () => {
    g.scatola([0, -15, 0], [145, 22, 445], 0xae723b, M.legno, 11);
    g.gruppo(1, () => {
      for (let i = -1; i <= 1; i++)
        g.locale([0, 23, i * 129], [0.03, i * 0.037, i * 0.09], () => tortello(g, [0, 0, 0], 61));
    });
    for (let j of [-1, 1]) {
      g.scatola([j * 67, 6, 0], [16, 36, 435], 0xc88946, M.legno, 4);
      if (g.mid)
        for (let i = -2; i <= 2; i++) g.cilindro([j * 76, 12, i * 95], 5, 3, ORO, M.ottone, 'x', 11);
    }
    g.gruppo(2, () => {
      g.cilindro([0, 14, -210], 14, 142, LEGNO, M.legno, 'x', 21, 2);
      for (const j of [-1, 1]) g.cilindro([j * 81, 14, -210], 9, 20, ORO, M.ottone, 'x', 15, 2);
    });
    g.scatola([0, -3, 204], [146, 23, 14], LEGNO, M.legno, 5);
  });
}
function salsiccia(g) {
  g.end = -466;
  telaio(g, -157, 427, -119);
  presa(g, -226, -144);
  g.gruppo(1, () => {
    for (let j = 0; j < 4; j++)
      salume(g, [0, -40, -13 - 127 * j], 52, 128, 0xb34729, false, j === 0, false);
  });
  for (const i of [-1, 1])
    g.corda(
      [
        [i * 47, -40, 38],
        [i * 52, -70, -128],
        [i * 51, -62, -295],
        [i * 41, -42, -436],
      ],
      3.93,
      ORO,
      M.ottone,
    );
  g.gruppo(2, () => {
    g.arco((t) => [62 * cos(10.4 * t), -34 + 51 * sin(10.4 * t), 12 - 447 * t], 2.5, CREMA, M.tessuto, 93);
  });
  fascia(g, [0, -41, -150], 57, 83);
  for (let j = 0; j < 2; j++) g.cilindro([0, -44, -315 + j * 103], 17, 29, 0xa46d3b, M.pelle, 'z', 11, 3);
  if (g.mid) sigillo(g, [-47, -25, -278], [0.21, -1.27, 0.21], 48);
}
function cavatappi(g) {
  g.end = -466;
  manico(g, [0, -139, 4], 153, 20);
  presa(g, -179, -124, 139, 17);
  g.cilindro([0, -50, -113], 45, 262, 0xae7445, M.sughero, 'z', 35, 8);
  g.cilindro([0, -50, -192], 49, 137, ACCIAIO, M.inox, 'z', 42, 6);
  g.gruppo(2, () => {
    g.arco(
      (t) => [32 * cos(31 * t), -50 + 32 * sin(31 * t), -210 - 256 * t, 9 - 7 * t ** 10],
      9,
      0xbcc3c3,
      M.inox,
      180,
      15,
    );
    g.cilindro([0, -50, 40], 13, 59, ACCIAIO, M.inox);
    g.cilindro([0, -50, 69], 21, 221, 0x964727, M.legno, 'x', 30, 9);
    for (const j of [-1, 1]) g.anello([j * 83, -50, 69], 21, 3.4, ORO, M.ottone, 'x');
  });
  g.gruppo(1, () => {
    for (let i of [-1, 1]) {
      g.corda(
        [
          [i * 37, -52, -149],
          [i * 74, -30, -142],
          [i * 91, 28, -61],
          [i * 101, 60, 0],
        ],
        10,
        ACCIAIO,
        M.inox,
        18,
      );
      g.cilindro([i * 61, -42, -134], 18, 26, ORO, M.ottone, 'x', 24, 3);
    }
  });
  for (const z of [-94, 2]) g.anello([0, -50, z], 45, 3.1, CREMA, M.tessuto, 'z', 43, 7);
}
function integrale(g) {
  g.end = -472;
  telaio(g, -137, 408, -122);
  presa(g, -230, -153);
  g.gruppo(1, () => {
    trafila(g, [0, -36, -126], 66, 378, 0.04, 0xc28647);
    g.arco((t) => [0, -36 - 31 * (1 - cos(t * PI)), -286 - 156 * t], 63, 0xb6763d, M.pasta, 41, 51);
    g.tubo([0, -98, -439], 64, 46, 59, 0xb97d45, M.pasta);
  });
  g.gruppo(2, () => {
    for (const x of [-1, 1]) g.cilindro([x * 61, -44, -234], 23, 23, 0x705235, M.legno, 'x', 25, 6);
  });
  fascia(g, [0, -36, -81], 71, 137);
  g.anello([0, -98, -437], 66, 4.8, ORO, M.ottone, 'z', 41);
  if (g.hi)
    for (let j = 0; j < 21; j++)
      g.anello([0, -36, -173 - 5.6 * j], 66, 2.13, 0xd19c54, M.pasta, 'z', 41, 5);
}
export const assalto = { rigatoni, fusillo, penne, tortello: tortelli, salsiccia, cavatappi, integrale };

function mulino(g) {
  g.end = -474;
  telaio(g, -154, 435, -138);
  presa(g, -218, -152, 174);
  g.cilindro([0, -48, -243], 68, 401, 0x995931, M.legno, 'z', 48, 8);
  for (const z of [-178, -422]) g.anello([0, -48, z], 68, 4.75, SCURO, M.inox, 'z', 28);
  g.gruppo(1, () => {
    g.giro(
      [0, 19, -301],
      [
        [-50, 0],
        [-50, 33],
        [0, 37],
        [61, 77],
        [66, 79],
        [72, 79],
        [72, 73],
        [57, 68],
        [57, 0],
      ],
      0xb47536,
      M.legno,
      'y',
      12,
    );
    g.oliva([0, 76, -301], [69, 28, 69], 0xd9a04d, M.mollica, 27);
    g.anello([0, 86, -301], 78, 4, ORO, M.ottone, 'y', 29);
  });
  g.gruppo(2, () => {
    g.cilindro([0, -42, 2], 22, 112, ORO, M.ottone, 'z', 26, 6);
    for (let i = 0; i < 4; i++)
      g.locale([0, -42, 34], [0, 0, PI * 0.25 + i * PI * 0.5], () => {
        g.scatola([0, 83, 0], [12, 188, 14], 0xa7592a, M.legno, 2);
        g.scatola([-26, 115, 0], [49, 118, 6], CREMA, M.tessuto, 2);
        if (g.mid)
          for (let j = 0; j < 6; j++) g.scatola([-26, 59 + 23 * j, 5], [54, 4, 5], 0xb07d47, M.legno, 1);
      });
    bollo(g, [0, -42, 59], 31);
  });
  nastro(g, [0, -48, -116], 68.3, 100, { filo: 0x8b3021 });
}
function pepe(g) {
  g.end = -479;
  manico(g, [0, -156, 0], 144, 23);
  g.giro(
    [0, -48, -199],
    [
      [-277, 0],
      [-277, 65],
      [-268, 71],
      [-254, 71],
      [-237, 57],
      [-218, 48],
      [-153, 36],
      [-99, 31],
      [-40, 33],
      [-30, 55],
      [41, 61],
      [142, 64],
      [164, 67],
      [169, 60],
      [174, 0],
    ],
    0x734124,
    M.legno,
    'z',
    56,
  );
  g.gruppo(2, () => {
    g.oliva([0, -48, 17], [78, 78, 62], 0x60351a, M.legno, 37);
    g.cilindro([0, -48, 85], 15, 28, ORO, M.ottone, 'z', 20, 4);
    g.anello([0, -48, -29], 65, 6, ACCIAIO, M.inox);
  });
  g.gruppo(1, () => {
    g.cilindro([0, -48, -294], 43.6, 117, 0x281913, M.gomma);
    for (let j = 0; j < (g.mid ? 6 : 3); j++) {
      const n = g.hi ? 16 : g.mid ? 10 : 8;
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.473 * (j % 2)) * TAU) / n;
        const k = g.rnd();
        frutto(
          g,
          'uva',
          [43.4 * cos(a), -48 + 43.4 * sin(a), -337 + 17 * j + (g.rnd() - 0.5) * 2],
          [7.9, 7.86, 7 + k],
          k < 0.139 ? 0xaf3b24 : k > 0.888 ? 0xe7c69c : mescola(0x21160f, 0x553c30, k),
          M.spezia,
          [i, 0.44, a],
          g.hero ? 3 : g.hi ? 3 : 4,
          1 + j * i,
        );
      }
    }
  });
  for (const z of [-350, -235]) g.anello([0, -48, z], 43, 5.7, ORO, M.ottone, 'z', 38, 8);
  nastro(g, [0, -48, -139], 62, 106, {
    filo: 0xc99b58,
    raggio: (a, z) => 61.29 + (Math.min(0, z + 19) * 5) / 71 + (Math.max(0, z + 19) * 3) / 101,
  });
}
function fagioli(g) {
  g.end = -433;
  telaio(g, -138, 396, -129);
  presa(g, -222, -157, 125);
  g.gruppo(1, () =>
    g.locale([0, -21, -66], [0, -0.416, 0.023], () => latta(g, [0, 0, 0], 89, 216, ACCIAIO, true, true)),
  );
  g.cilindro([0, -71, -262], 54, 312, 0x9c3023, M.smalto, 'z', 28, 8);
  g.gruppo(2, () => {
    for (let j = 0; j < 6; j++)
      g.tubo(
        [31 * cos((j * TAU) / 6), -71 + 31 * sin((j * TAU) / 6), -372],
        16,
        11,
        121,
        ACCIAIO,
        M.inox,
        'z',
        14,
      );
    for (let j = 0; j < 2; j++) g.anello([0, -71, -351 - j * 61], 55, 5.15, ORO, M.ottone, 'z', 28, 7);
  });
  // Il contenuto è solidale al barattolo, incluso durante l'assaggio.
  g.gruppo(1, () => {
    g.parts[1].fulcro = [0, -21, -66];
    g.oliva([0, 78, -66], [85, 26, 85], 0xae3919, M.pomodoro, 35);
    const rand = alea(1202);
    const n = g.hi ? 48 : g.mid ? 28 : 11;
    for (let i = 0; i < n; i++) {
      const a = 2.399963 * i,
        r = 74 * sqrt((i + 0.7) / n),
        t = rand(),
        d = rand();
      const p = [r * sin(a), 78 + 25.15 * sqrt(1 - (r / 85) ** 2), -66 + r * cos(a)];
      const c = i % 4 ? mescola(0x82301a, 0xd46229, t) : mescola(0xd1965f, 0xf6dec1, t);
      g.locale(p, [r * cos(a) * 0.006, a + 0.54 * d, -r * sin(a) * 0.008], () => {
        frutto(
          g,
          'fagiolo',
          [0, 0, 0],
          [8 + d, 7 + t, 11.3 + d],
          c,
          M.frutta,
          [0, 0, 0.21 * sin(i)],
          2,
          i + 1,
        );
        if (g.hi)
          g.corda(
            [
              [-2.4, 5.94, -3.4],
              [-3.1, 6.3, 0],
              [-2.5, 5.96, 3.55],
            ],
            0.99,
            0xf6d2a0,
            M.mollica,
            5,
          );
      });
    }
  });
  g.gruppo(3, () => latta(g, [-133, -85, -99], 46, 112, ORO, true, true));
}
function lasagna(g) {
  g.end = -413;
  telaio(g, -164, 448, -148);
  presa(g, -231, -171);
  g.scatola([0, -94, -178], [178, 38, 469], ACCIAIO, M.inox, 14);
  for (const i of [-1, 1]) {
    g.scatola([i * 87, -71, -178], [8, 46, 458], ACCIAIO, M.inox, 3);
    g.scatola([i * 88, -48, -178], [12, 6, 463], 0x7d8985, M.inox, 2.9);
  }
  for (let i = 0; i < 6; i++)
    g.gruppo(i === 5 ? 2 : i === 4 ? 1 : 0, () => {
      const y = -69 + 19 * i;
      g.scatola(
        [0, y, -175],
        [154, g.hi ? 12 : 15.92, 428],
        i % 2 ? 0xc44a23 : 0xf1cf94,
        i % 2 ? M.carne : M.crema,
        4,
      );
      g.scatola([0, y + 8, -175], [159, 7.45, 436], 0xf7b65b, M.pasta, 4);
      if (g.mid)
        for (const j of [-1, 1])
          g.arco(
            (t) => [j * 78, y + 8 + 2.7 * sin(t * 77 + i), 42 - 435 * t],
            4.12,
            0xffcf7e,
            M.pasta,
            61,
            5,
          );
    });
  g.gruppo(2, () => {
    g.parts[2].fulcro = [0, 26, -175];
    const r = alea(854);
    for (let i = 0; i < (g.hero ? 97 : g.hi ? 72 : g.mid ? 31 : 10); i++) {
      const x = (r() - 0.5) * 128,
        z = -175 + (r() - 0.5) * 395,
        olio = r();
      frutto(
        g,
        i % 5 ? 'fiordilatte' : 'pomodoro',
        [x, 37, z],
        [6 + 9 * olio, 1.8 + 4 * r(), 10 + 10 * r()],
        i % 5 ? mescola(0xf7e7af, 0xdb7c29, olio) : 0xa92d0d,
        i % 5 ? M.fiordilatte : M.pomodoro,
        [0, r() * 3, 0],
        2,
        i,
      );
      if (g.hi && i % 4 === 1)
        frutto(
          g,
          'briciola',
          [x, 39.5, z],
          [4 + r() * 5, 1.43, 2 + r() * 3],
          mescola(0x793108, 0xc65c17, r()),
          M.crosta,
          [0, r() * 3, 0],
          3,
          i,
        );
    }
  });
  g.scatola([0, -72, 50], [172, 17, 14], ROSSO, M.rosso, 4);
}
export const dispensaGrande = { uvetta, mulino, pepe, fagioli, lasagna };
