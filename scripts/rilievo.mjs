// Estrazione offline delle misure dal GLB usato dal gioco. I corpi delle auto
// sono già un'unica mesh. Si separano per prossimità e si orienta ogni sagoma
// lungo il rettangolo minimo dell'inviluppo della vernice.
import { readFileSync, writeFileSync } from 'node:fs';
import geo from '../src/geo.json' with { type: 'json' };
const { round, floor, abs, hypot, min, max } = Math;
const mm = (n) => round(n * 1000) * 0.001;
const f = (x, z) => floor(x * 5) * 16384 + floor(z * 5);
const cross = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
function support(points) {
  const half = (list) => {
    const a = [];
    for (const p of list) {
      while (a.length > 1 && cross(a[a.length - 2], a[a.length - 1], p) <= 0) a.pop();
      a.push(p);
    }
    a.pop();
    return a;
  };
  const list = points.sort((a, b) => a.x - b.x || a.z - b.z);
  const hull = half(list).concat(half(list.reverse()));
  let best = Infinity,
    c;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i],
      b = hull[(i + 1) % hull.length],
      len = hypot(b.x - a.x, b.z - a.z);
    if (len < 0.01) continue;
    let n = (b.x - a.x) / len,
      m = (b.z - a.z) / len;
    let u = Infinity,
      v = Infinity,
      U = -Infinity,
      V = -Infinity;
    for (const { x, z } of hull) {
      const s = x * m - z * n,
        t = x * n + z * m;
      u = min(u, s);
      U = max(U, s);
      v = min(v, t);
      V = max(V, t);
    }
    const w = U - u,
      d = V - v;
    if (w * d >= best) continue;
    const x = ((U + u) * m + (V + v) * n) / 2,
      z = ((V + v) * m - (U + u) * n) / 2;
    if (w > d) [n, m] = [m, -n];
    best = w * d;
    c = { x, z, n, m, w: min(w, d), d: max(w, d) };
  }
  return c;
}
function macchine(pos, ids, alt) {
  const parents = new Int32Array(pos.length / 3);
  const root = (i) => {
    let n = i;
    while (parents[n] !== n) n = parents[n];
    while (i !== n) {
      const q = parents[i];
      parents[i] = n;
      i = q;
    }
    return n;
  };
  const union = (i, j) => {
    parents[root(i)] = root(j);
  };
  const buckets = new Map();
  for (let i = 0; i < parents.length; i++) {
    parents[i] = i;
    const x = pos[3 * i],
      z = pos[3 * i + 2],
      k = f(x, z);
    const q = buckets.get(k);
    if (q != null) union(i, q);
    else buckets.set(k, i);
  }
  for (const [k, j] of buckets)
    for (const n of [1, 16384, 16385, 16383]) {
      const v = buckets.get(k + n);
      if (v != null) union(j, v);
    }
  for (let i = 0; i < ids.length; i += 3) {
    union(ids[i], ids[i + 1]);
    union(ids[i + 1], ids[i + 2]);
  }
  const groups = new Map();
  for (let i = 0; i < parents.length; i++) {
    const k = root(i);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push({ x: pos[3 * i], z: pos[3 * i + 2], y: pos[3 * i + 1] });
  }
  const cars = [];
  for (const group of groups.values()) {
    if (group.length < 100) continue;
    const c = support(group);
    if (!c || c.d < 1 || c.w < 0.63) continue;
    const { x, z, n, m, w, d } = c;
    const level = alt(x, z);
    let h = 0;
    for (const p of group) h = max(h, p.y - level);
    if (d > 6.7 || w > 2.64 || h > 3 || h < 0.72) {
      console.warn('Verificare gruppo vernice', JSON.stringify(c), h, group.length);
      continue;
    }
    const top = group.filter((p) => p.y > level + h * 0.78).map((p) => (p.x - x) * n + (p.z - z) * m);
    const u = min(...top),
      v = max(...top);
    cars.push([x, z, n, m, w, d, h, (u + v) * 0.5, v - u].map((a) => round(a * 10000) / 10000));
  }
  return cars;
}
export function rilievo(scene, alt) {
  const auto = [],
    vetrine = [],
    tratti = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.index) return;
    const nome = o.material.name,
      xyz = o.geometry.attributes.position.array,
      ids = o.geometry.index.array;
    if (nome === 'Vernice auto') {
      auto.push(...macchine(xyz, ids, alt));
      return;
    }
    if (
      ![
        'Vetro botteghe',
        'Serramenti',
        'Dettagli',
        'Cotto',
        'Monumenti',
        'Pietre',
        'Portoni',
        'Intonaco',
        'Annessi',
        'Siepe',
        'Arredo',
        'Muratura',
        'Sasso',
        'Ferro',
        'Calce',
        'Pietra a vista',
        'Rete',
        'Villa',
        'Laterizio',
        'Loggiato',
      ].includes(nome)
    )
      return;
    for (let i = 0; i < ids.length; i += 3) {
      const v = [ids[i] * 3, ids[i + 1] * 3, ids[i + 2] * 3];
      const y = min(...v.map((i) => xyz[i + 1])),
        top = max(...v.map((i) => xyz[i + 1]));
      if (top - y < (nome === 'Arredo' ? 0.012 : 0.042)) continue;
      const len = (a, b) => hypot(xyz[a] - xyz[b], xyz[a + 2] - xyz[b + 2]);
      let [a, b, c] = v;
      if (len(a, b) < len(b, c)) [a, b, c] = [b, c, a];
      if (len(a, b) < len(a, c)) [a, b, c] = [a, c, b];
      if (xyz[a] > xyz[b] || (xyz[a] === xyz[b] && xyz[a + 2] > xyz[b + 2])) [a, b] = [b, a];
      const d = len(a, b);
      if (
        d < (nome === 'Arredo' ? 0.041 : 0.09) ||
        abs((xyz[c] - xyz[a]) * (xyz[b + 2] - xyz[a + 2]) - (xyz[c + 2] - xyz[a + 2]) * (xyz[b] - xyz[a])) >
          (nome === 'Arredo' ? 0.12 : 0.017) * d
      )
        continue;
      const x = xyz[a],
        z = xyz[a + 2],
        X = xyz[b],
        Z = xyz[b + 2],
        k = [x, z, X, Z].map((r) => round(100 * r)).join(',');
      const ground = alt((x + X) / 2, (z + Z) / 2);
      if (y > ground + 2.9 || top < ground + 0.067) continue;
      let old = tratti.get(k);
      if (!old) tratti.set(k, (old = { x, z, X, Z, y, top, nome, d }));
      else {
        old.y = min(old.y, y);
        old.top = max(old.top, top);
      }
    }
  });
  const facce = [...tratti.values()];
  for (const r of facce) {
    if (
      (r.nome === 'Vetro botteghe' || r.nome === 'Portoni' || r.nome === 'Serramenti') &&
      r.top - r.y >= 1.56 &&
      r.d > 0.37
    ) {
      const h = alt((r.x + r.X) / 2, (r.z + r.Z) / 2);
      if (r.y > h + 0.53) continue;
      vetrine.push(
        [r.x, r.z, r.X, r.Z, r.y, r.top]
          .map(mm)
          .map((v) => +v.toFixed(3))
          .concat(r.nome === 'Vetro botteghe' ? 1 : 0),
      );
    }
  }
  // Controllo del sostegno visivo dei tratti. Accetta più segmenti collineari,
  // inclusi gli zoccoli e le reti fissate ai montanti.
  const seg = new Map(),
    key = (x, z) => floor(x / 6) * 2048 + floor(z / 6);
  for (const r of facce) {
    const k = 1 + r.d / 4;
    for (let i = 0; i <= Math.ceil(k); i++) {
      const t = min(1, i / k),
        id = key(r.x + (r.X - r.x) * t, r.z + (r.Z - r.z) * t);
      if (!seg.has(id)) seg.set(id, new Set());
      seg.get(id).add(r);
    }
  }
  function verifica(p, q) {
    const dx = q[0] - p[0],
      dz = q[1] - p[1],
      l = hypot(dx, dz);
    if (l < 0.01) return [0, 0];
    let ok = 0,
      count = 0;
    for (let i = 0; i < l; i += 0.87) {
      const t = min(0.995, (i + min(0.435, l * 0.5)) / l),
        x = p[0] + dx * t,
        z = p[1] + dz * t;
      const k = key(x, z);
      count++;
      let found = false;
      scan: for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const row = seg.get(k + a * 2048 + b);
          if (!row) continue;
          for (const r of row) {
            const u = (r.X - r.x) / r.d,
              v = (r.Z - r.z) / r.d;
            if (abs(v * dx - u * dz) > 0.38 * l) continue;
            const s = (x - r.x) * u + (z - r.z) * v;
            if (s < -0.29 || s > r.d + 0.29 || abs((x - r.x) * v - (z - r.z) * u) > 0.49) continue;
            found = true;
            break scan;
          }
        }
      if (found) ok++;
    }
    return [ok, count];
  }
  const problemi = [];
  for (const gruppo of [geo.buildings, geo.walls]) {
    let ok = 0,
      count = 0;
    for (const o of gruppo) {
      let yes = 0,
        total = 0;
      for (let k = 1; k < o.p.length; k++) {
        const [y, t] = verifica(o.p[k - 1], o.p[k]);
        yes += y;
        total += t;
      }
      if (yes / total < 0.35) problemi.push({ id: o.id, yes, total });
      ok += yes;
      count += total;
    }
    console.log('Copertura assi', gruppo.length, ok, count);
  }
  const confini = JSON.parse(readFileSync('assets/Confini.geojson')).features;
  const tipi = Object.fromEntries(confini.map((f) => [f.id, f.properties.categoria]));
  console.log(
    'auto',
    auto.length,
    'vetri',
    vetrine.length,
    'tratti',
    facce.length,
    'da vedere',
    problemi.length,
  );
  writeFileSync('dist/verifica-contorni.json', JSON.stringify(problemi));
  writeFileSync('src/fisica/rilievo.json', JSON.stringify({ auto, vetrine, tipi }) + '\n');
}
