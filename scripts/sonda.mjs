// Raycast contro i triangoli esportati nel pacchetto di simulazione.
// Verifica puntuale, utile anche dopo aver rigenerato parti della mappa.
import { spazio } from '../net/Spazio.js';
import { quota, passaggio } from '../src/fisica/Contorni.js';
import { Ray } from 'three';
import { writeFileSync } from 'node:fs';
const { engine: e } = spazio(),
  map = e.contorni,
  ray = new Ray();
const { min, max, ceil, abs } = Math;
const rows = [],
  stats = {};
const rnd = (x) => +x.toFixed(3);
for (const o of map.elenco) {
  if (!['facciata', 'muro', 'recinto', 'infisso', 'cofano', 'car'].includes(o.kind)) continue;
  const st = (stats[o.kind] ??= { shapes: 0, probes: 0, open: 0, found: 0, miss: 0, empty: 0 });
  st.shapes++;
  let n = 0,
    k = 0;
  const count = ceil(o.w / 0.56);
  for (let j = 0; j < count; j++) {
    const u = o.w * ((j + 0.5) / count - 0.5),
      x = o.x + u * o.m,
      z = o.z - u * o.n;
    if (passaggio(x, z) === false) {
      st.open++;
      continue;
    }
    st.probes++;
    n++;
    const h = quota(o, x, z) - o.h,
      depth = o.hd + 0.266;
    let yes = false;
    const correnti = o.id?.startsWith('PT-') ? [0.145, o.h - 0.067] : [];
    loop: for (const b of [
      min(0.82, o.h * 0.69),
      min(1.8, o.h * 0.82),
      min(0.235, o.h * 0.19),
      o.h * 0.92,
      ...correnti,
    ]) {
      for (const a of [1, -1]) {
        ray.origin.set(x - depth * o.n * a, h + b, z - depth * o.m * a);
        ray.direction.set(o.n * a, 0, o.m * a);
        const v = e.hit(ray, 2 * depth);
        if (v && abs(v.normal.y) < 0.98) {
          yes = true;
          break loop;
        }
      }
    }
    if (yes) st.found++;
    else {
      k++;
      st.miss++;
    }
  }
  if (k) {
    if (n === k) st.empty++;
    rows.push({
      k,
      n,
      id: o.id,
      kind: o.kind,
      m: o.material,
      x: rnd(o.x),
      y: rnd(o.y),
      z: rnd(o.z),
      w: rnd(o.w),
      h: rnd(o.h),
    });
  }
}
rows.sort((a, b) => b.k - a.k);
console.table(stats);
console.log(rows.length + ' sagome parziali o senza riscontro');
writeFileSync('dist/verifica-asse.json', JSON.stringify({ stats, rows }, null, 2));

if (rows.length) throw new Error('Senza riscontro geometrico. Consultare dist/verifica-asse.json');
