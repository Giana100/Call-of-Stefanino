// Matrici organiche preparate e controllate con BMesh (scripts/officina/filiera.py).
// Istanze statiche fuse nello stampo, nello stesso comando di disegno del supporto.
import semi from '../../assets/filiera.json' with { type: 'json' };
import { M, TAU, ACCIAIO, ORO, CREMA } from './Impasto.js';
const { cos, sin, PI, min, max, round, sqrt } = Math;
export function seme(g, nome, p, r, c, s, rot = [], liv = 1, mutazione = 0) {
  const grado = min(4, max(0, liv + (g.hero ? -1 : g.hi ? 0 : g.mid ? 2 : 3)));
  const [pos, idx] = semi[nome][grado];
  const parte = g.parts[g.part],
    offset = parte.p.length / 3;
  if (g.hi) g.inserzioni = (g.inserzioni || 0) + 1;
  g.locale(p, rot, () => {
    for (let j = 0; j < pos.length; j += 3) {
      let x = pos[j] / 4096,
        y = pos[j + 1] / 4096,
        z = pos[j + 2] / 4096;
      // Deformazione in coordinate di stampo, indipendente dal livello.
      if (mutazione) {
        const a = sin(mutazione + 0.8 * y + 3.1 * z),
          b = cos(mutazione * 0.54 + 2.8 * x - 1.8 * z);
        x *= 1 + 0.062 * a;
        y *= 1 + 0.09 * b;
        z *= 1 + 0.056 * (a * b);
      }
      g.v(r[0] * x, r[1] * y, r[2] * z, c, s);
    }
  });
  for (const i of idx) parte.idx.push(offset + i);
}

export function alea(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export const mescola = (a, b, t) => {
  const v = (s) => round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (v(16) << 16) | (v(8) << 8) | v(0);
};
// Campionamento parametrico con chiusura topologica opzionale e coordinate di atlante.
export const PAGINA = {
  marca: [0, 2, 2, 1020, 1020],
  ingredienti: [1, 2, 2, 1020, 1020],
  targhetta: [2, 4, 4, 1016, 532],
  qualita: [2, 4, 548, 468, 468],
  attenzione: [2, 487, 550, 531, 215],
  scala: [2, 487, 775, 531, 242],
  logo: [0, 6, 7, 1012, 195],
};
export function tessera(g, quale, punto, n = 1, m = 1, materiale = M.etichetta) {
  const [page, x, y, w, h] = PAGINA[quale] || quale;
  let last;
  for (let j = 0; j <= m; j++) {
    const row = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / m;
      const [a, b, c] = punto(u - 0.5, v - 0.5);
      row.push(
        g.v(a, b, c, CREMA, materiale, (page + (x + w * u) / 1024) / 2, 1 - (y + h * (1 - v)) / 1024),
      );
    }
    if (last) g.fasce(last, row, n, false);
    last = row;
  }
}
export function adesivo(g, quale, p, w, h, ang = [], tipo) {
  g.locale(p, ang, () => tessera(g, quale, (u, v) => [w * u, h * v, 0], 1, 1, tipo));
}
// Calandra verticale, sviluppo esatto lungo la circonferenza partendo da +Z.
export function avvolgi(g, quale, p, r, w, h, a = 0, tipo) {
  const passaggi = g.n(max(5, round((w / r) * 16)), 3);
  tessera(
    g,
    quale,
    (u, v) => {
      const y = v * h,
        R = typeof r === 'function' ? r(y) : r;
      const alfa = a + (u * w) / (typeof r === 'function' ? r(0) : r);
      return [p[0] + R * sin(alfa), p[1] + y, p[2] + R * cos(alfa)];
    },
    typeof r === 'function' ? g.n(26, 6) : passaggi,
    typeof r === 'function' ? g.n(8, 2) : 1,
    tipo,
  );
}
export function bullone(g, p, r = 3.6, ang = [], col = ACCIAIO) {
  if (!g.mid) return;
  g.locale(p, ang, () => {
    g.giro(
      [0, 0, 0],
      [
        [-0.9, 0],
        [-0.85, r * 0.96],
        [0.18, r],
        [0.39 * r, r * 0.9],
        [r * 0.49, r * 0.68],
        [r * 0.49, 0],
      ],
      col,
      M.inox,
      'z',
      12,
    );
    if (g.hi) g.cilindro([0, 0, 0.489 * r], r * 0.43, 0.165, 0x302f29, M.gomma, 'z', 6);
  });
}
export function placca(g, p, ang, w, col = 0x434a47, quale = 'targhetta', h = w * 0.54) {
  g.locale(p, ang, () => {
    const d = Math.min(1.9, 0.04 * w);
    g.scatola([0, 0, d * 0.3], [w, h, d], col, M.inox, d * 0.49);
    if (g.mid) {
      adesivo(
        g,
        quale,
        [0, 0, 0.8 * d + 0.085],
        w * 0.97,
        h * 0.962,
        [],
        quale === 'targhetta' ? M.etichettaOro : M.etichetta,
      );
      if (g.hi && w > 35)
        for (const x of [-1, 1])
          for (const y of [-1, 1]) bullone(g, [w * 0.455 * x, h * 0.422 * y, d * 0.81], w * 0.021, [], ORO);
    }
  });
}
export function sigillo(g, p, ang, r, co = 0x942831) {
  g.locale(p, ang, () => {
    g.giro(
      [0, 0, 0],
      [
        [-1.3, 0],
        [-1.1, r * 0.91],
        [0.2, r],
        [r * 0.11, r * 0.955],
        [r * 0.14, r * 0.82],
        [r * 0.14, 0],
      ],
      co,
      M.smalto,
      'z',
      57,
      (a) => 1 + sin(a * 17) * 0.039,
    );
    if (g.mid) {
      g.anello([0, 0, r * 0.134], r * 0.778, r * 0.038, ORO, M.ottone, 'z', 44, 6);
      // Timbro tondo UV, i quattro angoli dell'atlante non escono dalla ceralacca.
      const n = g.n(43, 10),
        [q, x, y, w, h] = PAGINA.qualita;
      const punto = (u, v) =>
        g.v(
          u * r * 0.734,
          v * r * 0.734,
          r * 0.14 + 0.13,
          CREMA,
          M.etichetta,
          (q + (x + (u + 1) * 0.5 * w) / 1024) / 2,
          1 - (y + (1 - v) * 0.5 * h) / 1024,
        );
      const row = Array.from({ length: n }, (_, j) => punto(cos((j * TAU) / n), sin((j * TAU) / n)));
      g.fasce(row, [punto(0, 0)], n);
    }
  });
}
export function strumento(g, p, ang, r, indice = 0.65) {
  g.locale(p, ang, () => {
    const rad = (x) => PI * (1.24 - 1.48 * x);
    g.giro(
      [0, 0, 0],
      [
        [-r * 0.73, 0],
        [-r * 0.72, r * 0.85],
        [-r * 0.57, r * 0.99],
        [0, r],
        [r * 0.15, r * 0.95],
        [r * 0.17, r * 0.87],
        [r * 0.095, r * 0.82],
        [0, r * 0.813],
        [0, 0],
      ],
      0xc9b285,
      M.ottone,
      'z',
      40,
    );
    g.cilindro([0, 0, 0.12], 0.812 * r, 0.35, 0xf2e3c4, M.ceramica, 'z', 40);
    if (g.mid) {
      for (let j = 0; j <= 20; j += g.hi ? 1 : 4) {
        const a = rad(j / 20);
        g.corda(
          [j % 4 ? 0.605 : 0.502, 0.754].map((t) => [r * t * cos(a), r * t * sin(a), 0.35]),
          r * (j % 4 ? 0.014 : 0.028),
          j > 15 ? 0x972b21 : 0x392f28,
          M.smalto,
          4,
        );
      }
      const a = rad(indice);
      g.corda(
        [
          [-0.21 * r * cos(a), -0.21 * r * sin(a), 0.49, r * 0.055],
          [0.68 * r * cos(a), 0.68 * r * sin(a), 0.75, r * 0.017],
        ],
        1,
        0xb2291d,
        M.smalto,
        6,
      );
      g.cilindro([0, 0, 0.6], 0.094 * r, 0.13 * r, 0x483d36, M.inox, 'z', 12, 0.3);
      g.anello([0, 0, 0.115 * r], 0.974 * r, 0.033 * r, ACCIAIO, M.inox, 'z', 43, 6);
    }
  });
}
// Stacco di materia fra crosta e mollica senza interpolare l'indice del materiale.
export function lastra(g, righe, stile, n, c, chiudi = true) {
  let last;
  for (const [y, scale, co = c] of righe) {
    const row = [];
    for (let i = 0; i < (scale ? n : 1); i++) {
      const a = (TAU * i) / n;
      const [x, h, z, col = co] = stile(a, y, scale, i, co);
      row.push(g.v(x, h, z, col[0], col[1]));
    }
    if (last) g.fasce(last, row, n, chiudi);
    last = row;
  }
}

// Foglio fronte e retro su superfici non cilindriche.
// Il colore della cornice distingue la fascetta alimentare dalla targa avvitata.
export function bollino(g, p, r, w, tipo = 'carta', h = w * 0.54, scambia = false) {
  const metallo = tipo === 'metallo';
  const d = min(metallo ? 2.54 : 1.16, w * 0.038);
  g.locale(p, r, () => {
    g.scatola(
      [0, 0, d * 0.23],
      [w, h, d],
      metallo ? 0xb38d52 : 0xeacb8f,
      metallo ? M.ottone : M.carta,
      d * 0.42,
    );
    for (const s of [-1, 1]) {
      const u = (scambia ? -s : s) * 0.238;
      adesivo(g, s < 0 ? 'marca' : 'ingredienti', [w * u, 0, d * 0.73 + 0.087], w * 0.46, h * 0.942);
    }
    if (metallo && g.hi)
      for (const s of [-1, 1]) bullone(g, [0, s * h * 0.288, d * 0.78], w * 0.017, [], ORO);
  });
}
export function nastro(g, p, r, l, forma = {}, s = 0) {
  // Fascia di carta con bordi ribattuti. L'asse del cilindro è diretto verso il giocatore.
  const { raggio = (a, z) => r, ang = 0, filo = 0x9e2522, stile = M.carta, base = 0xead4af } = forma;
  g.locale(p, [0, 0, ang], () => {
    const xy = (a, z, e) => {
      const R = raggio(a, z) + e;
      return [R * cos(a), R * sin(a), z];
    };
    const n = g.n(47, 8),
      m = forma.raggio ? g.n(12, 3) : 1;
    let last;
    for (let j = 0; j <= m; j++) {
      const z = l * (j / m - 0.5),
        row = [];
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n;
        row.push(g.v(...xy(a, z, 0), base, stile));
      }
      if (last) g.fasce(last, row, n);
      last = row;
    }
    const t = min(0.88, l / 24, r * 0.03);
    if (g.mid)
      for (const j of [-1, 1]) g.arco((u) => xy(u * TAU, j * l * 0.496, 0), t, filo, M.smalto, 48, 5);
    const alpha = min((l * 0.91) / r, 1.94);
    for (const j of [-1, 1]) {
      tessera(
        g,
        (s ? -j : j) < 0 ? 'marca' : 'ingredienti',
        (x, y) => xy((j < 0 ? PI : 0) + j * alpha * y, -j * l * 0.91 * x, 0.34),
        m,
        g.n(28, 6),
      );
    }
    if (g.mid)
      tessera(g, 'logo', (u, v) => xy(PI * 0.5 - 0.193 * alpha * v, l * 0.84 * u, 0.38), m, g.n(7, 2));
  });
}
export function chicchi(
  g,
  centro,
  dimensioni,
  n,
  chiave = 'briciola',
  colore = 0xd8a366,
  materiale = M.crosta,
  r = 1.9,
) {
  if (!g.mid) return;
  const f = alea(Math.round(7117 + centro[2] * 39));
  for (let i = 0; i < (g.hi ? n : Math.ceil(n * 0.29)); i++) {
    const p = centro.map((x, j) => x + dimensioni[j] * (f() - 0.5));
    seme(
      g,
      chiave,
      p,
      [r * (0.55 + f() * 0.58), r * 0.66, r * (0.76 + f() * 0.44)],
      colore,
      materiale,
      [f() * 0.55, f() * TAU, f() * 0.6],
      3,
      i,
    );
  }
}
