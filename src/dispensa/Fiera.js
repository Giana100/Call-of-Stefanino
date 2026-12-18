import sagome from '../../assets/sagra.json' with { type: 'json' };
import { M, ORO, TAU, CREMA, ROSSO } from './Impasto.js';
const { sin, cos, min, max, round } = Math;
export const miele = 0xffbd32,
  menta = 0x32c6aa,
  rubino = 0xe94732,
  panna = 0xffefbf,
  mosto = 0x6c268c;
// Stesso asse per il braccio e le ventose. Stringiamo solo nelle due
// curve in cui le sezioni interne si accartoccerebbero.
export function tentacolo(d,t){
  return [d*(41+67*t),10+41*sin(t*5.6),-25+28*t,
    (12-7*t)*(1-.62*Math.exp(-91*(t-.28)**2)-.42*Math.exp(-117*(t-.842)**2))];
}
function luce(c, f) {
  const v = (x) => min(255, max(0, round(x * f)));
  return (v(c >> 16) << 16) | (v((c >> 8) & 255) << 8) | v(c & 255);
}
// I colori sui vertici seguono la forma anche nel bottino senza texture dedicate.
// Le parti minute scendono di un livello senza perdere il profilo della matrice.
export function forma(g, nome, p, scala, c, materiale, rot = [], piccola = false) {
  const [v, f] = sagome[nome][min(2, g.lod + Number(piccola))];
  const b = g.parts[g.part],
    start = b.p.length / 3;
  g.locale(p, rot, () => {
    for (let i = 0; i < v.length; i += 3) {
      const x = v[i] / 1024,
        y = v[i + 1] / 1024,
        z = v[i + 2] / 1024;
      const lume = 0.89 + 0.19 * y - 0.08 * x + 0.06 * z;
      g.v(x * scala[0], y * scala[1], z * scala[2], luce(c, lume), materiale);
    }
  });
  for (let i = 0; i < f.length; i++) b.idx.push(start + f[i]);
}
export function acino(g, p, r, c, rot = 0, mini = false) {
  g.locale(p, [0.03, rot * 0.18, rot], () => {
    forma(g, 'acino', [0, 0, 0], [r, r * 1.095, r * 0.962], c, M.pruina, [], mini);
    if (g.hi && !mini) {
      // Piccoli colpi di luce sulla buccia, tangenti alla superficie.
      g.locale([-0.441 * r, 0.654 * r, 0.616 * r], [-0.6, -0.496, 0], () => {
        g.oliva([0, 0, 0], [0.083 * r, 0.146 * r, 0.043 * r], 0xfff9fb, M.luce, 9);
        g.oliva([0.172 * r, 0.107 * r, -0.008 * r], [0.041 * r, 0.047 * r, 0.038 * r], 0xfffbec, M.luce, 7);
      });
    }
  });
}
export function pampino(g, p, r, rot, c = 0x82ba31, mini = false) {
  g.locale(p, rot, () => {
    forma(g, 'pampino', [0, 0, 0], [r, r * 1.03, r * 0.78], c, M.foglia, [], mini);
    if (!g.mid || (mini && !g.hi)) return;
    for (const a of g.hi ? [-2.51, -1.257, 0, 1.257, 2.51] : [0]) {
      g.arco(
        (t) => {
          const x = sin(a) * t * 0.91,
            y = cos(a) * t * 0.91;
          return [
            x * r,
            y * r * 1.03,
            (0.47 * y * y - 0.21 * Math.abs(x) + 0.15 * x * x + 0.064 - 0.025 * t) * 0.78 * r,
            (0.037 - t * 0.029) * r,
          ];
        },
        1,
        0xd0dc52,
        M.foglia,
        6,
        5,
      );
    }
  });
}
export function occhi(g, p, r, rot = [], direzione = 0) {
  g.locale(p, rot, () => {
    for (const d of [-1, 1]) {
      const x = d * 0.94 * r,
        y = d * 0.137 * r,
        q = d === 1 ? 1 : 0.83;
      g.oliva([x, y, 0], [q * r, q * r * 1.18, q * r * 0.82], 0xfff8e5, M.porcellana, g.hi ? 15 : 10);
      g.oliva(
        [x + r * (0.32 * direzione - d * 0.12), y + 0.11 * r, 0.672 * q * r],
        [0.49 * q * r, 0.607 * q * r, 0.33 * q * r],
        0x201525,
        M.vetro,
        12,
      );
      if (g.hi)
        g.oliva(
          [x + r * (0.32 * direzione - d * 0.12 - 0.186), y + 0.33 * r, 0.986 * q * r],
          [0.13 * r, 0.17 * r, 0.09 * r],
          0xffffff,
          M.luce,
          7,
        );
    }
  });
}
export function fiocco(g, p, rot, l, c = ROSSO) {
  g.locale(p, rot, () => {
    forma(g, 'fiocco', [0, 0, 0], [l, l * 0.89, l * 0.85], c, M.tessuto, [], l < 35);
    g.oliva([0, 0, 0], [l * 0.23, l * 0.29, l * 0.219], miele, M.smalto, 12);
  });
}
export function petalo(g, p, rot, r, c = CREMA, m = M.smalto, mini = true) {
  forma(g, 'pala', p, [r * 0.52, r, r * 0.56], c, m, rot, mini);
}
export function girandola(g, p, n, r, c1, c2, rot = [], m = M.smalto) {
  g.locale(p, rot, () => {
    for (let i = 0; i < n; i++) {
      g.locale([0, 0, 0], [0, 0, (i * TAU) / n], () =>
        petalo(g, [0, r * 0.525, 0], [0, 0.52, 0.19], r * 0.56, i % 2 ? c1 : c2, m),
      );
    }
    g.cilindro([0, 0, 0], r * 0.21, r * 0.27, ORO, M.ottone, 'z', 16, 2);
    if (g.mid) g.oliva([0, 0, r * 0.126], [r * 0.151, r * 0.151, r * 0.103], rubino, M.smalto, 11);
  });
}

// I dettagli che seguono un elemento animato ereditano il perno della scultura,
// anche se sporgono molto dal suo ingombro (per esempio un orecchio o una pinna).
export function innesta(g, gruppo, fn) {
  g.gruppo(gruppo, () => {
    const parte = g.parts[gruppo];
    if (!parte.fulcro && parte.p.length) {
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < parte.p.length; i++) {
        const a = i % 3,
          v = parte.p[i];
        lo[a] = min(v, lo[a]);
        hi[a] = max(v, hi[a]);
      }
      parte.fulcro = lo.map((v, i) => (v + hi[i]) * 0.5);
    }
    fn();
  });
}
export function ciliegia(g, p, r, c = 0xdf261c) {
  g.oliva(p, [r, r * 0.97, r], c, M.pruina, 15);
  const [x, y, z] = p;
  g.corda(
    [
      [x, y + r * 0.77, z, r*.093],
      [x - 4, y + 1.74 * r, z - 3],
      [x + r * 0.45, y + 2.34 * r, z],
    ],
    r * 0.093,
    0x557320,
    M.foglia,
    6,
  );
  petalo(g, [x + r * 0.55, y + 1.74 * r, z], [-0.33, 0.06, -1.97], r * 0.81, 0x90bc29, M.foglia);
}
export function goccia(g, p, r, l, c, m = M.crema, rot = []) {
  forma(g, 'goccia', p, [r, l, r], c, m, rot, true);
}
export function cornetto(g, p, rot, r, c = rubino) {
  g.locale(p, rot, () => {
    g.corda(
      [
        [0, 0, 0, r * 0.37],
        [2, r * 0.16, 0, r * 0.79],
        [3, r * 0.91, 1, r * 0.84],
        [r * 0.48, r * 1.86, 3, r * 0.53],
        [r * 1.27, r * 2.51, 4, r * 0.21],
        [r * 1.43, r * 3, 3, r * 0.036],
      ],
      r,
      c,
      M.frutta,
      11,
    );
    g.corda(
      [
        [0, 1, 0, r * 0.54],
        [0, -r * 0.33, 0, r * 0.24],
        [r * 0.56, -r * 0.97, 0, r * 0.13],
      ],
      3,
      0x609b24,
      M.foglia,
      7,
    );
  });
}
export function cavatappo(g, p, rot, r, n, l, c = ORO, m = M.ottone) {
  g.locale(p, rot, () => {
    g.arco(
      (t) => [r * cos(t * n * TAU), l * t, r * sin(t * n * TAU)],
      r * 0.255,
      c,
      m,
      g.hi ? Math.round(n * 17) : Math.round(n * 24),
      6,
    );
  });
}
export function fetta(g, p, rot, r, c, rind) {
  g.locale(p, rot, () => {
    g.cilindro([0, 0, 0], r, r * 0.286, rind, M.frutta, 'z', 18);
    g.cilindro([0, 0, r * 0.1], r * 0.87, r * 0.13, c, M.frutta, 'z', 18);
    if (g.mid) {
      for (let i = 0; i < 4; i++)
        g.locale([0, 0, 0], [0, 0, (i * TAU) / 8], () =>
          g.corda(
            [
              [0, -r * 0.88, r * 0.16],
              [0, r * 0.88, r * 0.16],
            ],
            r * 0.052,
            panna,
            M.mollica,
            5,
          ),
        );
    }
  });
}
export function tasto(g, p, rot, r, c = menta) {
  g.locale(p, rot, () => {
    g.cilindro([0, 0, 0], r, 6, ORO, M.ottone, 'z', 14);
    g.oliva([0, 0, 3], [r * 0.83, r * 0.83, r * 0.47], c, M.smalto, 11);
  });
}
