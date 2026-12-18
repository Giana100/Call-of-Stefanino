import { bisCotto } from './Forneria.js';
import { nastro } from './Filiera.js';
import { focacciaLunga, denti } from './Gratin.js';
import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
import {
  fascia,
  manico,
  spago,
  bollo,
  latta,
  pacco,
  marchio,
  presa,
  sigillo,
  bottiglia,
} from './Cucina.js';
import { seme, pane, forma, salume } from './Ingredienti.js';
import { telaio } from './Primi.js';
const { PI, max, min, sin, cos, sqrt } = Math;
export function biscotto(g, p, scala = 1) {
  const t = scala;
  g.locale(p, [], () => {
    g.scatola([0, 0, 0], [91 * t, 26 * t, 47 * t], 0xb7642a, M.crosta, 10 * t);
    g.oliva([0, 8 * t, 0], [45 * t, 16 * t, 21 * t], 0xd48f39, M.crosta, 21);
    if (g.mid)
      for (let n = -1; n <= 1; n++) {
        g.locale([n * 23 * t, 9 * t, 19 * t], [0.31, n * 0.26, -0.35 * n], () =>
          g.oliva([0, 0, 0], [11 * t, 7 * t, 5.6 * t], 0xf3d596, M.mollica, 13),
        );
        g.oliva([n * 26 * t, 19 * t, -2 * t], [9 * t, 5 * t, 6 * t], 0xf4cb82, M.mollica, 12);
      }
  });
}
function cantucci(g) {
  g.end = -373;
  telaio(g, -118, 341, -123);
  g.scatola([0, -52, -165], [121, 79, 328], 0xc29b62, M.legno, 8);
  g.gruppo(1, () => {
    for (let i = 0; i < 6; i++)
      g.locale([0, -6, -303 + 54 * i], [0.183, i * 0.025 - 0.062, 0.037 * i], () =>
        biscotto(g, [0, 0, 0], 1.24),
      );
  });
  g.gruppo(2, () => {
    g.scatola([0, -86, -191], [139, 44, 130], 0x70371f, M.legno, 9);
    for (let j = 0; j < 7; j++) g.scatola([0, -94, -239 + j * 16], [143, 34, 6], 0xb47947, M.legno, 3);
    presa(g, -197, -131, 111, 17);
  });
  for (const j of [-1, 1]) {
    g.scatola([j * 63, -33, -162], [9, 74, 338], 0x9d5b2e, M.legno, 4);
    if (g.mid)
      for (let k = 0; k < 6; k++) g.cilindro([j * 69, -11, -23 - k * 54], 5, 3.25, ORO, M.ottone, 'x', 12);
  }
  g.scatola([0, -77, 8], [134, 14, 17], ROSSO, M.rosso, 5);
  g.cilindro([0, -43, -346], 44, 48, ACCIAIO, M.inox, 'z', 16, 4);
}
function paneDoppio(g) {
  g.end = -496;
  telaio(g, -179, 463, -124);
  for (const s of [-1, 1]) {
    g.gruppo(s === 1 ? 1 : 2, () =>
      g.locale([s * 45, -41, -217], [0, -s * 0.017, 0], () => {
        pane(g, [0, 0, 0], 45, 567, s === 1 ? 0xd98a3b : 0xb96728, 7);
        fascia(g, [0, 0, 117], 48, 94);
        spago(g, [0, 0, -161], 46, 2);
      }),
    );
  }
  for (const z of [-73, -361])
    g.arco((t) => [90 * sin(t * TAU), -46 + 51 * cos(t * TAU), z], 4.3, 0xa5301e, M.rosso, 51);
  presa(g, -218, -123);
}
function crostino(g) {
  g.end = -247;
  manico(g, [0, -149, 11], 141, 22);
  g.cilindro([0, -72, -92], 135, 17, LEGNO, M.legno, 'y', 43, 6);
  g.anello([0, -65, -92], 134, 5, ORO, M.ottone, 'y', 46);
  for (let i = 0; i < 6; i++)
    g.gruppo(1, () =>
      g.locale([0, -35, -92], [0, (TAU * i) / 6, 0], () => {
        g.scatola([0, 0, 77], [67, 41, 84], 0xc7772d, M.crosta, 13);
        g.oliva([0, 20, 77], [35, 9, 41], 0xeabe84, M.mollica, 17);
        g.oliva(
          [0, 28, 77],
          [33, 13, 38],
          0x864c38,
          M.carne,
          19,
          (a, d) => 1 + 0.103 * sin(a * 5 + d * 0.17),
        );
        if (g.mid)
          for (let j = 0; j < 5; j++)
            g.oliva(
              [17 * cos(j * 2.38), 39, 76 + 17 * sin(j * 2.38)],
              [5.8, 4.8, 5.5],
              j % 2 ? 0x6b6f2d : 0x4b561f,
              M.foglia,
              11,
            );
      }),
    );
  g.gruppo(2, () => {
    g.cilindro([0, -21, -92], 32, 93, ORO, M.ottone, 'y', 19, 6);
    g.oliva([0, 22, -92], [16, 18, 16], 0xaa3122, M.rosso);
  });
  g.scatola([0, -65, 27], [95, 72, 9], ROSSO, M.rosso, 6);
}
function briciole(g) {
  g.end = -391;
  telaio(g, -141, 387, -127);
  presa(g, -236, -140, 148);
  g.gruppo(1, () => salume(g, [0, -31, -87], 68, 291, 0x9d472d, false, true, true));
  fascia(g, [0, -31, -98], 73, 113);
  g.gruppo(2, () => {
    g.giro(
      [0, -34, -277],
      [
        [-111, 52],
        [-103, 82],
        [-83, 85],
        [-52, 63],
        [-24, 54],
        [71, 58],
        [78, 43],
        [78, 0],
      ],
      ACCIAIO,
      M.inox,
    );
    for (let j = 0; j < 3; j++) g.anello([0, -34, -350 - 14 * j], 74 + j * 5, 3, ORO, M.ottone);
    if (g.mid)
      for (let j = 0; j < 41; j++) {
        const r = sqrt(j / 41) * 52;
        g.oliva(
          [r * cos(j * 2.4), -34 + r * sin(j * 2.4), -383],
          [6, 6, 8],
          j % 3 ? 0x91351e : CREMA,
          M.mollica,
          9,
        );
      }
  });
}
function reggiano(g) {
  g.end = -322;
  manico(g, [0, -168, 9], 126, 22);
  g.scatola([0, -100, -119], [120, 34, 369], 0xb87c40, M.legno, 11);
  g.locale([0, -11, -142], [0, 0, 0], () => {
    g.scatola([0, -7, -1], [125, 146, 308], 0x778480, M.inox, 8);
    for (let j = 0; j < 3; j++)
      g.locale([0, -7, 0], [0, 0, -PI / 2 + (j * PI) / 2], () => {
        const h = j === 1 ? 74 : 64;
        g.scatola([0, h, 0], [j === 1 ? 118 : 142, 4, 291], ACCIAIO, M.inox, 1.7);
        denti(g, h, j === 1);
      });
  });
  g.gruppo(1, () => forma(g, [0, 89.3, -115], 48, 58, false, true));
  g.gruppo(2, () => {
    g.cilindro([0, -22, -302], 61, 35, ORO, M.ottone, 'z', 21, 4);
    g.anello([0, -22, -318], 57, 6.8, ACCIAIO, M.inox);
  });
}
function olio(g) {
  g.end = -364;
  telaio(g, -148, 354, -129);
  presa(g, -227, -145);
  g.gruppo(1, () => {
    focacciaLunga(g);
  });
  g.scatola([0, -70, -138], [165, 21, 385], LEGNO, M.legno, 9);
  g.gruppo(2, () => bottiglia(g, [115, -34, -166], 366, 32, 0x686819, false));
  g.scatola([0, -61, 47], [162, 20, 12], LEGNO, M.legno, 5);
}
export const rosate = { cantucci, sfilatini: paneDoppio, crostino, briciole, reggiano, olio };

// Fondo, ghiera e lente. Tutte le cornici lasciano un'apertura geometrica.
function occhio(g, p, r, k) {
  g.locale(p, [], () => {
    const bisc = k === 'occhio',
      wine = k === 'vinsanto' || k === 'balsamico',
      glass = k === 'vinsanto' ? 0x67791d : k === 'balsamico' ? 0x5f362c : 0x456668;
    const c = bisc ? 0xcc7a26 : wine ? glass : ORO;
    const type = bisc ? M.crosta : wine ? M.vetro : M.ottone;
    g.tubo([0, 0, -22], r, r * 0.73, 65, c, type, 'z', 51);
    g.cilindro([0, 0, 2], r * 0.758, 3, 0x274347, M.vetro, 'z', 44, 1);
    g.oliva([0, 0, 1], [r * 0.71, r * 0.71, 5], glass, M.vetro, 34);
    for (let j = 0; j < 3; j++)
      g.anello([0, 0, 8 - j * 4], r * (1 - 0.092 * j), r * 0.066, c, type, 'z', 52, 8);
    if (bisc) {
      g.anello([0, 0, 4], r * 0.848, r * 0.203, 0xca361a, M.crema, 'z', 48, 10);
      for (let i = 0; i < 18; i++) {
        const t = (TAU * i) / 18;
        g.oliva([r * cos(t), r * sin(t), 9], [8, 8, 8], 0xeab961, M.crosta, 14);
      }
      g.anello([0, 0, 12], r * 0.954, r * 0.084, CREMA, M.mollica, 'z', 46, 6);
    }
    if (g.mid)
      for (let j = 0; j < 24; j++)
        g.locale([0, 0, 0], [0, 0, (TAU * j) / 24], () => {
          g.scatola([0, r * 0.797, 10], [1.6, j % 6 ? 3 : 8, 1.75], CREMA, M.avorio, 0.4);
        });
    g.anello([0, 0, 9], r * 0.719, 0.97, ORO, M.ottone, 'z', 42, 6);
  });
}
function vinsanto(g) {
  g.end = -612;
  telaio(g, -181, 473, -135);
  presa(g, -273, -159);
  g.gruppo(1, () => bottiglia(g, [0, -39, -226], 595, 82, 0x88722e));
  g.cilindro([0, -39, -498], 29, 139, 0x813423, M.rosso, 'z', 27, 3);
  g.tubo([0, -39, -559], 28, 19, 97, ORO, M.ottone, 'z', 25);
  g.gruppo(2, () => occhio(g, [0, -39, 72], 64, 'vinsanto'));
  for (let j = 0; j < 6; j++) {
    g.anello(
      [0, -39, -464 - j * 4.1],
      29.6,
      1.68,
      j % 3 ? 0x996734 : ORO,
      j % 3 ? M.tessuto : M.ottone,
      'z',
      28,
      6,
    );
  }
  g.tubo([0, -39, -408], 38, 28, 13, 0x794529, M.pelle);
  g.anello([0, -39, -412], 38, 4.21, ORO, M.ottone);
  if (g.mid)
    for (let j = 0; j < 2; j++)
      g.locale([j * 15 - 37, -56, -417], [0, -0.61, 0.17], () => biscotto(g, [0, 0, 0], 0.62));
  g.scatola([0, -65, -381], [36, 30, 88], 0x985527, M.legno, 7);
}
function finocchiona(g) {
  g.end = -597;
  telaio(g, -189, 480, -116);
  presa(g, -218, -138);
  g.gruppo(1, () => salume(g, [0, -50, -249], 55, 680, 0xaa412c, false, true, true));
  fascia(g, [0, -50, -176], 60, 146);
  for (let j of [0, -212]) g.scatola([0, 11, j], [39, 44, 38], LEGNO, M.legno, 8);
  g.cilindro([0, 35, -99], 24, 283, 0xbfa978, M.legno, 'z', 22);
  g.gruppo(2, () => occhio(g, [0, 36, 45], 41, 'finocchiona'));
  if (g.hi)
    for (let j = 0; j < 30; j++) {
      const t = (TAU * j) / 30;
      g.oliva([46 * cos(t), -50 + 46 * sin(t), 91.3], [1.45, 3.03, 1.25], 0x484616, M.foglia, 7);
    }
}
function bue(g) {
  g.end = -497;
  telaio(g, -183, 483, -118);
  presa(g, -231, -143);
  g.cilindro([0, -45, -217], 47, 514, 0xc07628, M.crosta, 'z', 42, 6);
  g.gruppo(1, () => {
    for (let i = 0; i < 10; i++) {
      const z = -446 + i * 23;
      g.giro(
        [0, -45, z],
        [
          [-9, 45],
          [-9, 50],
          [-7.5, 53],
          [-4, 54],
          [4, 54],
          [7, 53],
          [9, 50],
          [9, 45],
          [-9, 45],
        ],
        0xd79639 + i * 0x020100,
        M.crosta,
        'z',
        41,
        (a, z) => 1 + 0.031 * cos(a * 16 + i * 0.13) + 0.014 * sin(a * 5 + i + z * 0.1),
      );
      g.anello([0, -45, z + 11], 48, 4, 0xbb2b14, M.crema);
    }
  });
  nastro(g, [0, -45, -132], 47.21, 125, { filo: 0x922017 });
  g.scatola([0, 8, -8], [24, 31, 71], ORO, M.ottone, 7);
  g.gruppo(2, () => occhio(g, [0, 42, 44], 45, 'occhio'));
  g.oliva([0, -45, 41], [31, 31, 7], 0xbf401c, M.crema);
  g.anello([0, -45, 42], 34, 9, CREMA, M.mollica);
}
function grissini(g) {
  g.end = -635;
  telaio(g, -189, 482, -107);
  presa(g, -252, -122, 144, 16);
  g.gruppo(1, () => {
    for (let j = 0; j < 5; j++) {
      const a = (TAU * j) / 5;
      g.arco(
        (t) => [
          cos(a) * 32 + 2 * cos(23 * t + a),
          -49 + sin(a) * 31 + 1.69 * sin(29 * t),
          40 - 674 * t + j * 15,
          15 * (1 + 0.09 * cos(31 * t + a)),
        ],
        15,
        j % 2 ? 0xe7ac55 : 0xcb8636,
        M.crosta,
        42,
        15,
      );
    }
  });
  // Legature e carta seguono i cinque grissini mobili in Serie.
  g.cilindro([0, 18, -36], 19, 142, 0x775027, M.legno);
  g.scatola([0, -6, -22], [28, 31, 71], ORO, M.ottone, 5);
  g.gruppo(2, () => occhio(g, [0, 18, 47], 29, 'grissini'));
}
function magnum(g) {
  g.end = -557;
  telaio(g, -179, 483, -128);
  presa(g, -258, -151);
  g.gruppo(1, () => {
    for (let i = 0; i < 7; i++)
      g.locale([0, -55, 22 - i * 83], [0, 0, i % 2 ? 0.098 : -0.045], () =>
        bisCotto(g, 22 + i, 1.595, 1.78),
      );
  });
  g.scatola([0, -21, -215], [73, 13, 512], 0x63371c, M.legno, 8);
  for (let j of [1, -1]) {
    g.scatola([j * 79, -76, -215], [10, 48, 544], ORO, M.ottone, 3);
    if (g.mid)
      for (let i = 0; i < 7; i++) g.cilindro([j * 86, -75, 22 - i * 83], 7, 4, ACCIAIO, M.inox, 'x', 11);
  }
  g.tubo([0, -49, -503], 51, 32, 102, 0x6a422b, M.legno);
  g.cilindro([0, 16, -117], 29, 231, 0x674026, M.legno);
  g.gruppo(2, () => occhio(g, [0, 22, 32], 42, 'magnum'));
  g.scatola([0, -97, 58], [148, 14, 17], LEGNO, M.legno, 4);
}
function balsamico(g) {
  g.end = -534;
  telaio(g, -122, 377, -142);
  presa(g, -232, -166);
  g.gruppo(1, () => {
    g.parts[1].fulcro = [0, -31, -117];
    const p = [0, -31, -117],
      q = [0, -31, -123];
    const sezione = (a, z) => Math.sqrt(1 - (z / 181) ** 2) / Math.hypot(cos(a) / 105, sin(a) / 99);
    g.gruppo(6, () => {
      g.parts[6].trasparente = true;
      g.parts[6].padre = 1;
      // Boccione: doppia superficie ottenuta per rivoluzione di archi ellittici.
      const n = g.n(28, 9),
        ellisse = [];
      for (const [ra, verso] of [
        [0, 1],
        [3.9, -1],
      ])
        for (let i = 0; i <= n; i++) {
          const a = ((verso > 0 ? i : n - i) * PI) / n,
            s = i && i < n ? sin(a) : 0;
          ellisse.push([-(181 - ra) * cos(a), s * (105 - ra), s * (99 - ra)]);
        }
      g.giro(p, ellisse.slice(0, n + 1), 0x955120, M.cristallo, 'z', 54);
      g.giro(p, ellisse.slice(n + 1), 0x955120, M.cristallo, 'z', 54);
    });
    const prof = [[-94.4, 0]];
    for (let j = 0; j <= 19; j++) {
      const y = -93 + j * 8.11,
        k = sqrt(1 - (y / 94.4) ** 2);
      prof.push([y, 100.4 * k, 176.35 * k]);
    }
    prof.push([60.2, 74.1, 129.5], [59, 66, 119], [59, 0]);
    g.giro(p, prof, 0x481313, M.mosto, 'y', 51);
    nastro(g, q, 102, 112, { filo: 0xca943d, raggio: (a, z) => sezione(a, z - 6) + 0.27 });
    for (const z of [-44, -207])
      g.arco(
        (t) => {
          const a = TAU * t,
            r = sezione(a, z + 117);
          return [r * cos(a), -31 + r * sin(a), z];
        },
        4.73,
        ORO,
        M.ottone,
        48,
        8,
      );
  });
  g.cilindro([0, -31, -335], 29, 372, 0x421b14, M.vetro, 'z', 27, 5);
  for (let j = 0; j < 5; j++)
    g.anello([0, -31, -490 - 7 * j], 31, 4.8, j % 2 ? ORO : 0x922322, j % 2 ? M.ottone : M.rosso);
  g.gruppo(2, () => occhio(g, [0, -28, 68], 62, 'balsamico'));
  if (g.mid) {
    g.anello([0, -31, -419], 30.2, 2.6, ORO, M.ottone);
    g.corda(
      [
        [-17, -54, -419],
        [-51, -72, -421],
        [-63, -106, -401],
        [-58, -136, -386],
      ],
      2.11,
      ORO,
      M.ottone,
    );
    g.cilindro([-58, -133, -386], 21, 7, 0x981e1c, M.pelle, 'x', 18, 3);
    g.anello([-62, -133, -386], 14, 2, ORO, M.ottone, 'x');
  }
}
function prato(g) {
  g.end = -659;
  telaio(g, -196, 515, -113);
  presa(g, -243, -132);
  g.tubo([0, -44, -310], 46, 36, 664, 0xcd9656, M.legno);
  g.gruppo(1, () => {
    for (let j = 0; j < 10; j++)
      g.locale([0, -24, -79 - j * 51], [0.12, 0, 0], () => biscotto(g, [0, 0, 0], 1.07));
  });
  g.gruppo(2, () => occhio(g, [0, 32, 51], 43, 'prato'));
  g.scatola([0, 8, -23], [34, 39, 131], LEGNO, M.legno, 6);
  for (let j = 0; j < 2; j++) g.anello([0, -44, -617 + j * 14], 46, 5.11, ACCIAIO, M.inox);
  fascia(g, [0, -44, -187], 64, 129);
  if (g.hi)
    for (let j = 0; j < 102; j++) {
      const d = g.rnd() * 46;
      g.oliva(
        [d - 23, 10 - (12 * Math.abs(d - 23)) / 23, -65 - g.rnd() * 488],
        [1.02, 1.2, 1.62],
        0xfffef3,
        M.mollica,
        6,
      );
    }
}
export const precisione = { vinsanto, finocchiona, occhio: bue, grissini, magnum, balsamico, prato };
