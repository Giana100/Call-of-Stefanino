// Campo di distanze in mm per la taratura offline dei guanti. Tre direzioni
// di scansione a maggioranza. Esclude carta stampata e pezzi fuori scena.
import { Matrix4, Vector3 } from 'three';
const { min, max, ceil, floor, sqrt } = Math;
export function solidi(kit) {
  kit.root.updateWorldMatrix(true, true);
  const inv = new Matrix4().copy(kit.root.matrixWorld).invert(),
    v = new Vector3(),
    o = new Matrix4(),
    mesh = [];
  kit.root.traverseVisible((m) => {
    if (!m.geometry || m.isInstancedMesh || !m.geometry.attributes.ricetta) return;
    o.multiplyMatrices(inv, m.matrixWorld);
    const p = m.geometry.attributes.position,
      xyz = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++)
      v.fromBufferAttribute(p, j)
        .applyMatrix4(o)
        .toArray(xyz, j * 3);
    const col = m.geometry.attributes.ricetta.array,
      f = m.geometry.index.array;
    const I = [];
    for (let j = 0; j < f.length; j += 3) {
      const k = col[f[j] * 4 + 3];
      if (k !== 15 && k !== 31) I.push(f[j] * 3, f[j + 1] * 3, f[j + 2] * 3);
    }
    mesh.push({ xyz, I });
  });
  return mesh;
}
function sagome(mesh, n, passo, c) {
  const N = n ** 3,
    F = new Uint8Array(N),
    m = n * n;
  // Intervalli interni determinati dalla somma con segno degli attraversamenti.
  for (let axis = 0; axis < 3; axis++) {
    const x = axis,
      y = (axis + 1) % 3,
      z = (axis + 2) % 3;
    const slice = new Int16Array(N);
    for (const { xyz, I } of mesh) {
      const v = new Float32Array(xyz.length);
      for (let j = 0; j < v.length; j++) v[j] = (xyz[j] - c[j % 3]) / passo;
      for (let j = 0; j < I.length; j += 3) {
        const a = I[j],
          b = I[j + 1],
          d = I[j + 2],
          X = v[a + x],
          Y = v[a + y],
          Z = v[a + z];
        const i0 = max(0, ceil(min(X, v[b + x], v[d + x]))),
          i1 = min(n - 1, floor(max(X, v[b + x], v[d + x])));
        if (i1 < i0) continue;
        const j0 = max(0, ceil(min(Y, v[b + y], v[d + y]))),
          j1 = min(n - 1, floor(max(Y, v[b + y], v[d + y])));
        if (j1 < j0) continue;
        const ux = v[b + x] - X,
          uy = v[b + y] - Y,
          vx = v[d + x] - X,
          vy = v[d + y] - Y;
        const den = ux * vy - uy * vx;
        if (Math.abs(den) < 1e-9) continue;
        for (let t = j0; t <= j1; t++)
          for (let s = i0; s <= i1; s++) {
            const k = ((s - X) * vy - (t - Y) * vx) / den,
              l = ((t - Y) * ux - (s - X) * uy) / den;
            if (k < 0 || l < 0 || k + l > 1) continue;
            const h = max(0, ceil(Z + k * (v[b + z] - Z) + l * (v[d + z] - Z)));
            if (h < n) slice[s + n * t + m * h] += den < 0 ? 1 : -1;
          }
      }
    }
    const ax = n ** x,
      ay = n ** y,
      az = n ** z;
    for (let j = 0; j < m; j++) {
      let i = (j % n) * ax + floor(j / n) * ay,
        depth = 0;
      for (let p = j; p < N; p += m, i += az) {
        depth += slice[p];
        if (depth > 0) F[i]++;
      }
    }
  }
  return F;
}
// Distanza euclidea separabile, inviluppo inferiore di parabole lungo i tre assi.
function edt(F, n, inside) {
  const D = new Float32Array(n ** 3),
    tmp = new Float32Array(n),
    keys = new Int32Array(n),
    cut = new Float32Array(n + 1);
  for (let i = 0; i < F.length; i++) D[i] = F[i] >= 2 === inside ? 1e5 : 0;
  const pass = (id, step) => {
    let k = 0;
    keys[0] = 0;
    cut[0] = -Infinity;
    cut[1] = Infinity;
    for (let j = 0; j < n; j++) tmp[j] = D[id + j * step];
    for (let i = 1; i < n; i++) {
      let v = keys[k],
        p = (tmp[i] + i * i - (tmp[v] + v * v)) / (2 * (i - v));
      while (p <= cut[k]) {
        v = keys[--k];
        p = (tmp[i] + i * i - (tmp[v] + v * v)) / (2 * (i - v));
      }
      keys[++k] = i;
      cut[k] = p;
      cut[k + 1] = Infinity;
    }
    k = 0;
    for (let j = 0; j < n; j++) {
      while (cut[k + 1] < j) k++;
      const v = keys[k];
      D[id + j * step] = tmp[v] + (j - v) ** 2;
    }
  };
  const m = n * n;
  for (let j = 0; j < m; j++) pass(j * n, 1);
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) pass(k * m + i, n);
  for (let j = 0; j < m; j++) pass(j, m);
  return D;
}
export function campo(mesh, origine, n = 72, passo = 3.25) {
  const c = origine.map((x, i) => x - (n / 2 - 0.044 * (i + 1)) * passo);
  const F = sagome(mesh, n, passo, c),
    d = edt(F, n, true),
    e = edt(F, n, false);
  for (let i = 0; i < F.length; i++) d[i] = (F[i] >= 2 ? 0.5 - sqrt(d[i]) : sqrt(e[i]) - 0.5) * passo;
  const [a, b, h] = c,
    m = n * n,
    r = 1 / passo;
  return function misura(X, Y, Z) {
    const x = (X - a) * r,
      y = (Y - b) * r,
      z = (Z - h) * r;
    const i = floor(x),
      j = floor(y),
      k = floor(z);
    if (min(i, j, k) < 0 || max(i, j, k) >= n - 1) return 39;
    const t = i + n * j + m * k,
      u = x - i,
      v = y - j,
      w = z - k;
    return (
      (1 - w) * ((1 - v) * ((1 - u) * d[t] + u * d[t + 1]) + v * ((1 - u) * d[t + n] + u * d[t + n + 1])) +
      w *
        ((1 - v) * ((1 - u) * d[t + m] + u * d[t + m + 1]) +
          v * ((1 - u) * d[t + m + n] + u * d[t + n + m + 1]))
    );
  };
}
