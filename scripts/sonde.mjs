// Esegue il bake in metri nello stesso riferimento delle collisioni.
// Orizzonte pesato col coseno e un rimbalzo diffuso approssimato. Trenta
// centimetri di muretto non devono oscurare un intero vicolo.
import './fisica.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { deserialize } from 'node:v8';
import geo from '../src/geo.json' with { type: 'json' };
import { suoloLuco } from '../src/sistemi/Suolo.js';
const { min, max, round, floor, ceil, sin, cos, PI, hypot } = Math;
const { terrain, alt } = suoloLuco();
const { nodes } = deserialize(readFileSync('dist/luco.coll'));
for (const node of nodes)
  if (node.soil)
    terrain({
      geometry: { attributes: { position: { array: node.xyz } }, index: { array: node.indices } },
      material: { name: node.m },
    });
const n = 2048,
  half = n >> 1,
  cells = n * n,
  ox = 1024,
  oz = 974;
const dem = new Float32Array(cells),
  roof = new Float32Array(cells),
  tone = new Uint8Array(cells);
const dye = [
  [0.34, 0.35, 0.24],
  [0.46, 0.33, 0.205],
  [0.61, 0.48, 0.355],
  [0.45, 0.385, 0.3],
  [0.38, 0.36, 0.326],
  [0.41, 0.158, 0.074],
  [0.154, 0.234, 0.068],
];
for (let v = 0, k = 0; v < n; v++)
  for (let u = 0; u < n; u++, k++) dem[k] = alt(u - ox + 0.5, v - oz + 0.5);
function stamp(x, z, h, t) {
  if (x < 0 || x >= n || z < 0 || z >= n) return;
  const i = x + z * n;
  if (h <= roof[i]) return;
  roof[i] = h;
  tone[i] = t;
}
// Rasterizza le impronte, compresi edifici con corti concave.
for (const { id, h, p } of geo.buildings) {
  if (!(h > 0)) continue;
  const zrow = p.map((a) => a[1]);
  for (let v = floor(min(...zrow)); v <= ceil(max(...zrow)); v++) {
    const z = v + 0.5,
      xs = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [x0, z0] = p[j],
        [x1, z1] = p[i];
      if (z0 <= z !== z1 <= z) xs.push(x0 + ((z - z0) * (x1 - x0)) / (z1 - z0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = ceil(xs[i] - 0.5); x + 0.5 < xs[i + 1]; x++)
        stamp(x + ox, v + oz, h, 1 + (Math.abs(parseInt(id) || 0) % 4));
  }
}
for (const { p, h } of geo.walls) {
  if (!(h > 0.32)) continue;
  for (let j = 1; j < p.length; j++) {
    const [x, z] = p[j - 1],
      dx = p[j][0] - x,
      dz = p[j][1] - z,
      r = ceil(2 * hypot(dx, dz));
    for (let t = 0; t <= r && r > 0; t++)
      stamp(floor(x + (dx * t) / r) + ox, floor(z + (dz * t) / r) + oz, h * 0.68, 4);
  }
}
// Aggiorna l'altezza dei colmi con le falde del GLB.
for (const { m, indices, xyz } of nodes) {
  if (m !== 'Cotto') continue;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const x = xyz[a] + ox - 0.5,
      z = xyz[a + 2] + oz - 0.5,
      ax = xyz[b] - xyz[a],
      az = xyz[b + 2] - xyz[a + 2],
      bx = xyz[c] - xyz[a],
      bz = xyz[c + 2] - xyz[a + 2],
      det = ax * bz - az * bx;
    if (!det) continue;
    for (let j = ceil(z + min(0, az, bz)); j <= z + max(0, az, bz); j++)
      for (let k = ceil(x + min(0, ax, bx)); k <= x + max(0, ax, bx); k++) {
        const u = ((k - x) * bz - (j - z) * bx) / det,
          v = ((j - z) * ax - (k - x) * az) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const y = xyz[a + 1] + u * (xyz[b + 1] - xyz[a + 1]) + v * (xyz[c + 1] - xyz[a + 1]);
        const q = k + j * n;
        stamp(k, j, y - dem[q], tone[q] || 5);
      }
  }
}
for (const p of geo.props) if (p.type === 'Albero DBT') stamp(floor(p.x) + ox, floor(p.z) + oz, 3.8, 6);
const rays = 24,
  steps = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 19, 24, 30, 38];
const offsets = [];
for (let i = 0; i < rays; i++) {
  const theta = ((i + 0.24) * 2 * PI) / rays;
  for (const d of steps) offsets.push(round(d * cos(theta)) + n * round(d * sin(theta)));
}
const probe = new Uint8ClampedArray(2 * cells),
  dirs = Int32Array.from(offsets);
let dark = 0;
for (let j = 0; j < half; j++)
  for (let i = 0; i < half; i++) {
    const u = i * 2,
      v = j * 2,
      k = u + n * v,
      g = k + n,
      k2 = 4 * (i + j * half),
      y = (dem[k] + dem[k + 1] + dem[g] + dem[g + 1]) * 0.25;
    let occ = 0,
      mid = 0,
      high = 0,
      r = 0,
      green = 0,
      b = 0;
    if (u >= 40 && u < n - 40 && v >= 40 && v < n - 40) {
      for (let a = 0, l = 0; a < rays; a++) {
        let lo = 0,
          me = 0,
          hi = 0;
        for (let q = 0; q < steps.length; q++, l++) {
          const cell = k + dirs[l],
            d = steps[q],
            h = dem[cell] + roof[cell] - y;
          if (h <= 1) continue;
          const rise = (h - 1) / d;
          if (rise > lo) {
            const weight =
              ((rise * rise) / (1 + rise * rise) - (lo * lo) / (1 + lo * lo)) * (1 - (0.51 * d) / 38);
            const c = dye[tone[cell]];
            r += weight * c[0];
            green += weight * c[1];
            b += weight * c[2];
            lo = rise;
          }
          me = max(me, (h - 5.5) / d);
          hi = max(hi, (h - 10) / d);
        }
        occ += (lo * lo) / (1 + lo * lo);
        mid += (me * me) / (1 + me * me);
        high += (hi * hi) / (1 + hi * hi);
      }
    }
    if (occ > rays * 0.22) dark++;
    const mul = 255 / rays;
    // Seconda metà dell'atlante, quota suolo e volume dell'ostacolo, occlusione in quota.
    probe[k2] = r * mul;
    probe[k2 + 1] = green * mul;
    probe[k2 + 2] = b * mul;
    probe[k2 + 3] = occ * mul;
    probe[k2 + cells] = (y + 55) * 1.6;
    probe[k2 + cells + 1] = max(roof[k], roof[k + 1], roof[g], roof[g + 1]) * 8;
    probe[k2 + cells + 2] = mid * mul;
    probe[k2 + cells + 3] = high * mul;
  }
if (dark < 5000 || dark > 190000) throw Error('Copertura delle sonde anomala ' + dark);
const gzip = gzipSync(probe, { level: 9 });
console.log(half * half, 'sonde ·', dark, 'riparate ·', gzip.length, 'byte');
writeFileSync('assets/sonde.bin', gzip);
