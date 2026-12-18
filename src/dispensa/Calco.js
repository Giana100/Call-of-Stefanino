// Serigrafia alimentare su una superficie già campionata, nel riferimento
// del gruppo (le posizioni nello stampo precedono la sottrazione del pivot).
// Per ogni triangolo proiettiamo solo i campioni compresi nei suoi limiti.
import { tessera } from './Filiera.js';
const { cos, sin, abs, min, max, floor, ceil, round } = Math;
export function calco(g, quale, p, a, w, h, op = {}) {
  const b = g.parts[g.part],
    sx = sin(a),
    cz = cos(a),
    m = g.n(op.n ?? 16, 4),
    n = g.n(op.m ?? 16, 4);
  const { p: v, idx } = b;
  const grid = new Float32Array((m + 1) * (n + 1)).fill(-Infinity);
  const proietta = (i) => {
    const x = v[i * 3] - p[0],
      y = v[i * 3 + 1] - p[1],
      z = v[i * 3 + 2] - p[2];
    return [(0.5 + (x * cz - z * sx) / w) * m, (0.5 + y / h) * n, x * sx + z * cz];
  };
  const fine = idx.length;
  const lim = op.max ?? Infinity;
  for (let k = op.da || 0; k < fine; k += 3) {
    const [u0, v0, t0] = proietta(idx[k]);
    const [u1, v1, t1] = proietta(idx[k + 1]);
    const [u2, v2, t2] = proietta(idx[k + 2]);
    if (max(t0, t1, t2) < 0 || min(t0, t1, t2) > lim) continue;
    const x1 = u1 - u0,
      y1 = v1 - v0,
      x2 = u2 - u0,
      y2 = v2 - v0;
    const d = x1 * y2 - x2 * y1;
    if (d < 1e-6) continue;
    const i0 = max(0, ceil(min(u0, u1, u2) - 0.00001)),
      i1 = min(m, floor(max(u0, u1, u2) + 0.00001));
    const j0 = max(0, ceil(min(v0, v1, v2) - 0.00001)),
      j1 = min(n, floor(max(v0, v1, v2) + 0.00001));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const r = ((i - u0) * y2 - (j - v0) * x2) / d,
          s = (x1 * (j - v0) - y1 * (i - u0)) / d;
        if (r < -0.00001 || s < -0.00001 || r + s > 1.00001) continue;
        const t = t0 + (t1 - t0) * r + (t2 - t0) * s,
          o = j * (m + 1) + i;
        if (t > 0 && t <= lim) grid[o] = max(grid[o], t);
      }
  }
  if (grid.some((x) => !Number.isFinite(x)))
    throw Error('Stampa fuori sagoma ' + g.w.key + ' ' + quale + ' ' + g.uso);
  // I vertici sono già nello spazio del gruppo. Non riapplicare la trasformazione locale.
  const prev = g.m;
  g.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  tessera(
    g,
    quale,
    (u, y) => {
      const i = round((u + 0.5) * m),
        j = round((y + 0.5) * n);
      const t = grid[j * (m + 1) + i] + (op.gap ?? (g.hi ? 0.51 : g.mid ? 0.72 : 1.36));
      return [p[0] + u * w * cz + t * sx, p[1] + y * h, p[2] - u * w * sx + t * cz];
    },
    m,
    n,
  );
  g.m = prev;
}
