import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
import { fascia, spago } from './Cucina.js';
const { PI, max, min, sin, cos, sqrt, abs } = Math;

export function seme(g, p, r = 14, c = 0x9b522f, k = 'fagiolo') {
  const y = k === 'uvetta' ? 0.78 : k === 'pinolo' ? 0.58 : k === 'riso' ? 0.39 : 0.83;
  const z = k === 'uvetta' ? 1.23 : k === 'pinolo' ? 2.25 : k === 'riso' ? 2.65 : 1.43;
  const n = k === 'uvetta' ? 17 : 14;
  g.oliva(
    p,
    [r, r * y, r * z],
    c,
    k === 'uvetta' ? M.pelle : M.frutta,
    n,
    (a, d) =>
      1 +
      0.054 * sin(a * 5 + (2 * d) / r) +
      0.064 * cos(a * 3 - (2 * d) / r) +
      (k === 'uvetta' ? 0.113 * sin(a * 7 + d / r) : 0),
  );
  if (k === 'fagiolo' && g.hi)
    g.oliva(
      [p[0] - r * 0.71, p[1] + r * 0.42, p[2] + r * 0.1],
      [r * 0.29, r * 0.18, r * 0.58],
      CREMA,
      M.mollica,
      8,
    );
}
export function pane(g, p, r, l, c = 0xc07832, tagli = 5) {
  g.locale(p, [], () => {
    const d = l / 2;
    const forma = (a, z) =>
      1 + 0.027 * sin(5 * a + 0.031 * z) + 0.026 * cos(a * 3 - 0.011 * z) + 0.018 * sin(a * 7 + 0.05 * z);
    g.giro(
      [0, 0, 0],
      [
        [-d, 0],
        [-d * 0.988, r * 0.33],
        [-d * 0.964, r * 0.61],
        [-d * 0.917, r * 0.84],
        [-d * 0.815, r * 0.95],
        [-d * 0.53, r * 0.981],
        [-d * 0.27, r * 1.02],
        [0, r * 1.04],
        [d * 0.29, r],
        [d * 0.67, 0.973 * r],
        [d * 0.851, r * 0.93],
        [d * 0.925, r * 0.846],
        [d * 0.978, r * 0.522],
        [d, 0],
      ],
      c,
      M.crosta,
      'z',
      44,
      forma,
    );
    for (let j = 0; j < tagli; j++) {
      const z = ((j - (tagli - 1) * 0.5) * l * 0.775) / tagli;
      g.locale([0, r * 0.771, z], [0, -0.42, -0.16], () => {
        g.oliva(
          [0, -0.044 * r, 0],
          [r * 0.8, r * 0.317, min(0.292 * r, (0.245 * l) / tagli)],
          0xf2be70,
          M.mollica,
          22,
        );
        if (g.mid)
          g.arco(
            (t) => [(t - 0.5) * 1.44 * r, r * (0.312 - 1.08 * (t - 0.5) ** 2), r * 0.156],
            r * 0.063,
            0x97471f,
            M.crosta,
            16,
            6,
          );
      });
    }
    if (g.hi)
      for (let j = 0; j < 47; j++) {
        const z = (g.rnd() - 0.5) * l * 0.78,
          a = g.rnd() * TAU,
          s = r * forma(a, z) * (0.97 + 0.056 * cos((z / l) * 5));
        g.oliva([cos(a) * s, sin(a) * s, z], [1.5, 1.65, 3.1], j % 4 ? 0xeaa864 : CREMA, M.mollica, 7);
      }
  });
}
export function salume(g, p, r, l, c = 0xad4b39, rosa = false, cut = true, legato = true) {
  g.locale(p, [], () => {
    const d = l / 2;
    const f = (a, z) => 1 + 0.014 * sin(a * 7 + z * 0.018) + 0.014 * cos(a * 5 - z * 0.037);
    g.giro(
      [0, 0, 0],
      [
        [-d - 5, 0],
        [-d, r * 0.113],
        [-d + 6, r * 0.18],
        [-d + 11, r * 0.17],
        [-d + 13, r * 0.48],
        [-d + r * 0.47, 0.861 * r],
        [-d + r * 0.82, r * 0.957],
        [-d * 0.26, r],
        [0, r * 1.018],
        [d * 0.4, r],
        [d * 0.72, r * 0.986],
        [d * 0.86, r * 0.97],
        [d - 7, cut ? r * 0.96 : r * 0.63],
        [d, cut ? r * 0.91 : r * 0.26],
        [d, 0],
      ],
      c,
      M.salume,
      'z',
      40,
      f,
    );
    if (cut) {
      g.cilindro([0, 0, d + 0.81], r * 0.888, 3.1, rosa ? 0xf88e8f : 0xa63729, M.carne, 'z', 46, 1.2);
      if (g.mid)
        for (let j = 0; j < (g.hi ? 54 : 12); j++) {
          const a = j * 2.39,
            s = r * 0.791 * sqrt(g.rnd()),
            l = r * (rosa ? 0.079 : 0.061) * (0.51 + g.rnd());
          g.oliva(
            [s * cos(a), s * sin(a), d + 2.23],
            [l, l * 1.181, l * 0.294],
            j % 8 === 0 ? (rosa ? 0x96a748 : 0x45352a) : 0xffdfc1,
            M.crema,
            7,
          );
        }
    }
    if (g.mid) spago(g, [0, 0, -d + 6], r * 0.187, 2);
    if (legato) {
      const n = max(2, Math.round(l / (r * 1.56)));
      for (let i = 0; i < n; i++) {
        const pos = l * ((i + 0.5) / n - 0.5) * 0.843;
        g.anello(
          [0, 0, pos],
          r * (0.993 + 0.019 * cos((pos / l) * 6.28)),
          1.87,
          CREMA,
          M.tessuto,
          'z',
          27,
          6,
        );
      }
      if (g.mid)
        for (let i = 0; i < 4; i++) {
          g.arco(
            (t) => {
              const a = (i + 0.25) * PI * 0.5 + 0.062 * sin(t * 26);
              const h = t * 2 - 1,
                dist = (1 + h) * (d - 1),
                r1 =
                  r *
                  (1.015 - 0.036 * h * h - 0.73 * Math.pow(Math.abs(h), 16)) *
                  min(1, 0.3 + dist / (r * 1.33));
              return [r1 * cos(a), r1 * sin(a), h * (d - 1)];
            },
            1.53,
            CREMA,
            M.tessuto,
            33,
            5,
          );
        }
    }
  });
}
export function forma(g, p, r, h, chiara = false, stagionata = false) {
  g.locale(p, [], () => {
    const d = h / 2;
    g.giro(
      [0, 0, 0],
      [
        [-d, 0],
        [-d, r * 0.84],
        [-d + 1.6, r * 0.952],
        [-d + 5, r * 0.985],
        [-d * 0.56, r],
        [0, r * 1.02],
        [d * 0.56, r],
        [d - 5, r * 0.985],
        [d - 1.6, r * 0.952],
        [d, r * 0.84],
        [d, 0],
      ],
      chiara ? 0xefe2ae : 0xd1933b,
      M.formaggio,
      'y',
      48,
    );
    g.cilindro([0, d + 0.77, 0], r * 0.866, 2.6, chiara ? 0xffefa9 : 0xf2bd54, M.formaggio, 'y', 47);
    for (const sign of [-1, 1])
      if (g.mid) g.anello([0, sign * (d - 5), 0], r * 0.976, 2.14, 0xb47726, M.formaggio, 'y', 40, 6);
    if (g.hi)
      for (let i = 0; i < 50; i++) {
        const a = i * 2.4,
          r0 = r * 0.788 * sqrt(g.rnd());
        g.oliva(
          [r0 * cos(a), d + 2, r0 * sin(a)],
          [r * 0.022, 1.6, r * 0.027],
          i % 4 ? 0xd49b49 : CREMA,
          M.formaggio,
          7,
        );
      }
    if (stagionata && g.mid)
      for (let i = 0; i < 14; i++) {
        if (g.w.key === 'pecorino' && [4, 5, 6, 8, 9, 10].includes(i)) continue;
        g.locale([0, 0, 0], [0, (TAU * i) / 14, 0], () => {
          for (let j = -1; j <= 1; j++)
            g.scatola(
              [0, j * h * 0.137, r * (1.0186 - 0.00979 * Math.abs(j))],
              [r * (0.185 + 0.036 * j), h * 0.061, Math.max(1.89, r * 0.012)],
              0x935124,
              M.pelle,
              0.3,
            );
        });
      }
  });
}
export function tortello(g, p, r = 42, verde = false) {
  g.locale(p, [], () => {
    const c = verde ? 0xb5b54b : 0xf1bd54;
    // Sfoglia continua. Le tacche della rotella assottigliano entrambi i lembi.
    const n = 4 * g.n(21, 7);
    let prev;
    for (const [u, h, col] of [
      [0, -0.414, 0xc98924],
      [0.43, -0.37, 0xda9f33],
      [0.74, -0.177, c],
      [0.86, -0.069, c],
      [1, -0.034, 0xe4ad47],
      [1, 0.043, c],
      [0.89, 0.052, 0xf3d378],
      [0.77, 0.067, 0xeac365],
      [0.642, 0.275, c],
      [0.47, 0.403, 0xf0b851],
      [0.25, 0.486, 0xf4c866],
      [0, 0.522, c],
    ]) {
      const row = [];
      for (let j = 0; j < (u ? n : 1); j++) {
        const a = (j * TAU) / n,
          x = cos(a),
          z = sin(a);
        const b = 2.46 + 6.81 * max(0, (u - 0.55) / 0.45),
          p = (abs(x) ** b + abs(z) ** b) ** (-1 / b);
        const k =
          u *
          p *
          (1 + 0.014 * sin(3 * a) + 0.022 * cos(4 * a + 0.41) - (u > 0.8 ? 0.017 : 0) * cos(a * n * 0.5));
        const y = h + 0.021 * sin(4 * a) * u + (u > 0.81 ? 0.031 : 0.006) * cos(a * n * 0.5) * u;
        row.push(
          g.v(r * x * k, r * y, -r * z * k * 0.934, verde ? (j % 4 ? 0xb3b747 : 0xc0bf60) : col, M.pasta),
        );
      }
      if (prev) g.fasce(prev, row, n);
      prev = row;
    }
    if (g.hi)
      for (let j = 0; j < 4; j++)
        g.locale([0, 0, 0], [0, j * PI * 0.5, 0], () => {
          for (let i = -4; i <= 4; i++)
            g.oliva(
              [i * r * 0.182, 0.047 * r, r * (j % 2 ? 0.873 : 0.82)],
              [r * 0.043, r * 0.035, r * 0.072],
              verde ? 0xadb14b : 0xf9d974,
              M.farina,
              7,
            );
        });
  });
}
