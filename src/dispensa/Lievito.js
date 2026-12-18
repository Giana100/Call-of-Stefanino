import { M, TAU } from './Impasto.js';
import { seme, alea, mescola } from './Filiera.js';
const { sin, cos, sqrt, max, min, abs, exp, PI } = Math;
export function dolce(g, p, r) {
  g.locale(p, [], () => {
    const c = 0xae5e2b;
    g.giro(
      [0, 0, 0],
      [
        [-0.57 * r, 0],
        [-0.57 * r, 0.94 * r],
        [-0.54 * r, r],
        [0.557 * r, r],
        [0.62 * r, r * 1.005],
        [0.625 * r, 0.988 * r],
        [0.45 * r, 0.964 * r],
        [0.45 * r, 0],
      ],
      0x8f4426,
      M.carta,
      'y',
      g.hi ? 136 : 42,
      (a, d) => 1 + (g.hi ? 0.009 : 0.0035) * cos((g.hi ? 51 : 12) * a),
    );
    // Una sola crosta, solco a croce con mollica chiara e spalle più abbrustolite.
    const ri = (a, u) => r * u * (0.988 + 0.012 * sin(5 * a) + 0.013 * cos(7 * a + 1.2) * u);
    function volta(x, z, u) {
      const taglio = max(0, 1 - u ** 4 * 2.53) * max(0, 1 - min(abs(x), abs(z)) / 9.6);
      const y =
        r * (0.535 + 0.789 * sqrt(max(0, 1 - u * u))) -
        9.35 * taglio +
        sin(x * 0.139) * 1.18 +
        sin(z * 0.17) * 1.24 +
        cos(z * 0.32 + x * 0.41) * 0.72;
      const cotto = mescola(
        0x873913,
        0xcd7330,
        0.46 +
          0.16 * sin(0.19 * z + x * 0.08) +
          0.21 * sin(x * 0.19 - z * 0.11) +
          0.17 * sin(x * 0.23 + z * 0.31),
      );
      return [y, mescola(cotto, 0xffdb71, min(1, taglio * 1.84))];
    }
    const n = g.n(18, 4),
      m = 4 * g.n(18, 4);
    let last = [g.v(0, 0.37 * r, 0, c, M.crosta)];
    for (let k = 0; k <= n; k++) {
      const u = cos((PI * 0.5 * k) / n),
        row = [];
      for (let i = 0; i < (k < n ? m : 1); i++) {
        const a = (TAU * i) / m,
          h = ri(a, u),
          x = h * cos(a),
          z = -h * sin(a),
          [y, co] = volta(x, z, u);
        row.push(g.v(x, y, z, co, M.crosta));
      }
      g.fasce(last, row, m);
      last = row;
    }
    const punti = [],
      f = alea(1973);
    for (let i = 0; i < 320 && punti.length < (g.hero ? 102 : g.hi ? 72 : g.mid ? 35 : 13); i++) {
      const a = i * 2.39996,
        u = 0.936 * sqrt(f()),
        h = ri(a, u),
        x = h * cos(a),
        z = h * sin(a),
        q = 4.3 + f() * 4;
      if (min(abs(x), abs(z)) < 8 && u < 0.6) continue;
      if (punti.some(([a, b, k]) => (x - a) ** 2 + (z - b) ** 2 < (q + k + 1) ** 2)) continue;
      punti.push([x, z, q]);
      const y = volta(x, z, u)[0];
      const agrume = i % 3 === 0;
      seme(
        g,
        agrume ? 'lardo' : 'uva',
        [x, y - 0.86, z],
        [q, q * 0.9, q * 1.19],
        agrume ? (i % 2 ? 0xf5ae21 : 0xe77c18) : i % 2 ? 0x3b1912 : 0x502317,
        agrume ? M.frutta : M.uva,
        [a, f() * 2, 0.4 * i],
        g.hero ? 2 : 3,
        i + 1,
      );
    }
    if (g.mid)
      for (const i of [-1, 1]) g.anello([0, i < 0 ? -66 : 80, 0], 132, 2.15, 0xdf9c4d, M.carta, 'y', 63, 6);
  });
}
