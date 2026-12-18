// Misura nella stessa unità usata dagli offset. La proiezione orizzontale
// resta in semialtezze per poter verificare ogni formato dalla stessa posa.
import { writeFileSync } from 'node:fs';
import { Matrix4 } from 'three';
import { createViewmodel } from '../../src/viewmodel.js';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { poseDisponibili, statoGesto } from '../../src/dispensa/Provamano.js';
const { min, max, tan, abs, PI, ceil } = Math;
const [out, ...numeri] = process.argv.slice(2);
const movimenti = process.env.GESTI?.split(' ');
const rate = Number(process.env.RATE || 0.25);
const step = Number(process.env.PASSO || 6);
const formati = [
  [960, 540],
  [1920, 1080],
  [1440, 900],
  [2520, 1080],
  [3840, 1080],
];
const mat = new Matrix4();
let sd = new Float32Array(0),
  sx = new Float32Array(0),
  sy = new Float32Array(0);
const indice = new WeakMap(),
  formatta = (n) => (Number.isFinite(n) ? Math.round(n * 1000) / 1000 : null);
// Massimo Y degli spigoli che tagliano la fascia del reticolo.
function quota(a, b, k) {
  const x = (sx[a] - k) * sd[a],
    y = (sx[b] - k) * sd[b];
  k = 0;
  if (x === y || (x > k && y > k) || (x < k && y < k)) return -1e3;
  return sy[a] + ((sy[b] - sy[a]) * (k - x)) / (y - x);
}
function misura(vm, w, s) {
  const cam = vm.camera,
    kit = vm.kits[w.id];
  vm.scene.updateMatrixWorld(true);
  cam.updateMatrixWorld(true);
  const t = tan((cam.fov * PI) / 360),
    r = 0.064;
  if (!vm.rig.visible || !kit.root.visible) return null;
  let solleva = -1e3,
    fianco = -1e3,
    destra = -1e3,
    lato = -1e3,
    dx = -1e3,
    sn = 1e3,
    y = -1e3,
    gy = 1e3,
    minD = 1e4,
    minF = 1e4,
    cons = -1e3,
    abb = -1e3,
    arretra = -1e3,
    incide = 0,
    copre = 0,
    N = 0;
  for (const m of kit.pieces) {
    if (!m.isMesh || !m.visible || !m.parent.visible) continue;
    const e = mat.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld).elements;
    const a = m.geometry.attributes.position.array,
      n = a.length / 3;
    const ids = m.geometry.index?.array;
    if (!n || !ids) continue;
    if (n > sx.length) {
      sd = new Float32Array(n * 2);
      sx = new Float32Array(n * 2);
      sy = new Float32Array(n * 2);
    }
    const stop = min(m.geometry.drawRange.count + m.geometry.drawRange.start, ids.length);
    let active = n;
    if (stop < ids.length) {
      active = 0;
      for (let i = 0; i < stop; i++) active = max(active, ids[i] + 1);
    }
    let low = 1e3,
      high = -1e3;
    for (let i = 0, j = 0; i < active; i++, j += 3) {
      const X = a[j],
        Y = a[j + 1],
        Z = a[j + 2];
      const u = e[0] * X + e[4] * Y + e[8] * Z + e[12],
        v = e[1] * X + e[5] * Y + e[9] * Z + e[13],
        d = -e[2] * X - e[6] * Y - e[10] * Z - e[14];
      minD = min(minD, d);
      const h = max(d, cam.near) * t,
        x0 = u / h,
        y0 = v / h;
      if (abs(x0) < 3.56 && abs(y0) < 1) minF = min(minF, d);
      sn = min(sn, x0);
      dx = max(dx, x0);
      gy = min(gy, y0);
      y = max(y, y0);
      low = min(low, x0);
      high = max(high, x0);
      // Spazio sufficiente per la parte alta e per il bordo laterale alto.
      abb = max(abb, v - 0.94 * d * t);
      solleva = max(solleva, -v - 0.924 * d * t);
      fianco = max(fianco, abs(u) / (1.6 * 0.971 * t) - d);
      arretra = max(arretra, v / (0.94 * t) - d, abs(u) / (0.95 * 1.6 * t) - d);
      sd[i] = d;
      sx[i] = x0;
      sy[i] = v + t * d * r;
      if (sy[i] >= -3) destra = max(destra, t * d * r - u);
      if (y0 > -0.84) lato = max(lato, abs(u) / (1.6 * t * 0.978) - d);
      if (abs(x0) <= r) cons = max(cons, sy[i]);
    }
    N += active;
    if (low > r || high < -r) continue;
    for (let i = m.geometry.drawRange.start; i < stop; i += 3) {
      const a = ids[i],
        b = ids[i + 1],
        c = ids[i + 2];
      const l = min(sx[a], sx[b], sx[c]),
        h = max(sx[a], sx[b], sx[c]);
      if (l > r || h < -r) continue;
      if (l < -r) cons = max(cons, quota(a, b, -r), quota(b, c, -r), quota(c, a, -r));
      if (h > r) cons = max(cons, quota(a, b, r), quota(b, c, r), quota(c, a, r));
      if (l <= 0 && h >= 0) {
        for (const [i, j] of [
          [a, b],
          [b, c],
          [c, a],
        ]) {
          const q = quota(i, j, 0);
          if (q > 0) copre++;
        }
      }
    }
  }
  return N
    ? [minD, minF, cons, sn, dx, gy, y, abb, arretra, copre, destra, lato, solleva, fianco].map(formatta)
    : null;
}
const vm = createViewmodel(),
  audit = [];
vm.resize(16 / 9);
for (const w of FOOD.filter((w) => !numeri.length || numeri.includes('' + w.number)).sort(
  (a, b) => a.number - b.number,
)) {
  const casi = [];
  for (const g of poseDisponibili(w)) {
    if (movimenti && !movimenti.includes(g.mode)) continue;
    const ingresso = statoGesto(w, { mode: 'idle', item: w.id, seconds: 1 }, 0);
    for (let i = 0; i < 26; i++) vm.update(1 / 60, ingresso);
    const n = ceil((g.seconds * 60) / rate),
      dt = g.seconds / n,
      f = [];
    for (let i = 0; i <= n; i++) {
      const s = statoGesto(w, g, i / n);
      vm.update(dt, s);
      if (i % step === 0 || i === n) f.push([i, formatta(i / n), ...(misura(vm, w, s) ?? [])]);
    }
    casi.push({ movimento: g.mode, durata: g.seconds, n, dt, f });
  }
  audit.push({ numero: w.number, id: w.id, key: w.key, casi });
  console.log(
    w.number,
    w.key,
    casi.reduce((n, c) => n + c.n + 1, 0),
  );
}
writeFileSync(
  out,
  JSON.stringify({
    rate,
    step,
    formati,
    FOV: vm.camera.fov,
    near: vm.camera.near,
    campi:
      'fotogramma fase profondità profonditàVisibile abbassaPerCentro sinistra destra basso alto eccedenzaSuperiore arretra attraversamenti destra lato solleva fianco',
    audit,
  }),
);
