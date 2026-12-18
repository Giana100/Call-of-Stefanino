import { M, TAU } from './Impasto.js';
import { seme, alea, mescola } from './Filiera.js';
const { PI, cos, sin, pow, min, max, abs, sqrt, exp } = Math;

// Il dente è un labbro imbutito con bocca scura e spessore rastremato.
export function denti(g, h, sopra) {
  if (!g.mid) return;
  const righe = g.hi ? 12 : 6,
    file = g.hi ? 5 : 3;
  for (let j = 0; j < righe; j++)
    for (let i = 0; i < file; i++) {
      const x = (i - (file - 1) / 2) * 22,
        z = 122 - ((j + 0.5) * 244) / righe;
      // La forma scorre sul piatto centrale, privo di ferri sporgenti.
      if (sopra && Math.hypot(x, z - 27) < 54) continue;
      if (!sopra && Math.hypot(x - 10, z + 34) < 21) continue;
      const y = h + 2.08;
      g.cilindro([x, y, z], 6.6, 0.43, 0x262d2e, M.gomma, 'y', 10);
      if (!g.hi) continue;
      const n = g.hero ? 9 : 6;
      // Il bordo del dente si raccorda al piano della lamiera.
      let last = [g.v(x - 7.11, y - 0.14, z + 1.41, 0xcbd0cc, M.inox)];
      for (let k = 1; k < n; k++) {
        const phi = (k * PI) / n,
          a = -cos(phi) * 7,
          b = sin(phi);
        const row = [
          [0.02, -1.37],
          [0.01, 4.65],
          [1.35, 4],
          [4.17, -0.86],
          [3.38, -1.92],
          [1.54, -1.81],
        ].map(([dy, dz]) => g.v(x + a, y - 0.37 + b * dy, z + dz * b + 1.45 * (1 - b), 0xd6ded8, M.inox));
        g.fasce(row, last, 6);
        last = row;
      }
      g.fasce([g.v(x + 7.11, y - 0.14, z + 1.41, 0xcbd0cc, M.inox)], last, 6);
    }
}

export function focacciaLunga(g) {
  // Il rettangolo smussato è cotto sul piano a quota -59.5.
  const f = alea(308),
    n = g.n(24, 6),
    m = g.n(54, 12);
  const bolle = [];
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 4; i++)
      bolle.push([-47 + i * 31 + 12 * (f() - 0.5), -293 + j * 33.4 + 13 * (f() - 0.5), f()]);
  const crosta = (x, z) => {
    let latte = 0;
    for (const [u, v, h] of bolle) {
      const d = ((x - u) ** 2 + (z - v) ** 2) * 0.007;
      if (d < 8) latte += exp(-d) * (6 + 4 * h);
    }
    return (
      10 + 1.22 * sin(0.1 * x + 0.088 * z) + 1.9 * cos(0.076 * z) + 0.71 * sin(z * 0.32 + x * 0.39) - latte
    );
  };
  let last;
  // Percorso perimetrale tangente agli spigoli e raccordo stondato con il fondo.
  const perimetro = [];
  for (let j = 0; j <= m; j++) {
    const row = [];
    for (let i = 0; i <= n; i++) {
      const u = (2 * i) / n - 1,
        v = 1 - (2 * j) / m;
      const x = u * (64 - 5 * v ** 10),
        z = -139 + v * (163 - 6 * u ** 10);
      const y = crosta(x, z);
      const r = g.v(
        x,
        y,
        z,
        mescola(
          0xf2b858,
          0x9c3e0f,
          min(0.92, 0.1 + 0.6 * (u ** 8 + v ** 10) + 0.17 * sin(z * 0.23 + x * 0.06)),
        ),
        M.crosta,
      );
      row.push(r);
      if (!j || !i || i === n || j === m) perimetro.push([r, x, y, z, Math.atan2(-v, u)]);
    }
    if (last) g.fasce(last, row, n, false);
    last = row;
  }
  perimetro.sort((a, b) => a[4] - b[4]);
  last = perimetro.map((p) => p[0]);
  for (const [y, h, k] of [
    [-5, 1.108, 0.61],
    [-19, 1.182, 0.07],
    [-37, 1.19, 0],
    [-51, 1.153, 0],
    [-59.75, 1, 0],
  ]) {
    const row = perimetro.map(([id, x, H, z, a]) => {
      const ro = 1 + 0.015 * sin(a * 27) + 0.012 * cos(a * 15);
      return g.v(
        x * h * ro,
        y + k * H,
        -139 + (z + 139) * (1 + (h - 1) * 0.48) * ro,
        mescola(0xad5114, 0xefaa46, 0.44 + 0.192 * sin(a * 13) + 0.16 * cos(a * 27 + y * 0.3)),
        M.crosta,
      );
    });
    g.fasce(row, last, row.length);
    last = row;
  }
  g.fasce([g.v(0, -59.71, -139, 0xb36129, M.crosta)], last, last.length);
  if (!g.mid) return;
  const sale = alea(18);
  for (const [x, z, t] of bolle) {
    const y = crosta(x, z);
    seme(
      g,
      'fiordilatte',
      [x, y + 1.4, z],
      [6 + t * 4, 2.21, 6 + t * 4],
      t < 0.88 ? 0xd09a24 : 0x8f4713,
      t < 0.88 ? M.olio : M.crosta,
      [0, t * 4, 0],
      3,
      1 + t,
    );
    g.locale([x, y + 3.56, z], [0, t * 8, 0], () => {
      g.corda(
        [
          [-4.3, 0, -4],
          [0.56, 0.87, 0.42],
          [3.8, 1.39, 4.6, 0.51],
        ],
        1,
        0x4d5722,
        M.foglia,
        5,
      );
      if (g.hi)
        seme(g, 'briciola', [3, 0.11, 1], [0.98, 1.34, 1.73], 0xffe6b3, M.farina, [0, sale(), 0.42], 3, t);
    });
  }
}
