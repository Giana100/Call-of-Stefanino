// Si conserva una sola correzione nel riferimento del rig. Il guanto e il
// polso restano articolati. Le traiettorie si calcolano fuori dal gioco.
import { Vector3, Matrix4 } from 'three';
import percorsi from '../../assets/percorsi.json' with { type: 'json' };
const { min, max, sqrt, abs, round, hypot } = Math;
const mat = new Matrix4(),
  v = new Vector3(),
  test = new Vector3(),
  z = new Vector3(),
  reg = new WeakMap();
// Campionamento stratificato. Include il palmo, le dita e il lato dei polpastrelli.
function punti(h) {
  if (reg.has(h)) return reg.get(h);
  const a = [],
    usati = new Set();
  const { position, superficie13 } = h.geometry.attributes;
  for (let j = 0; j < position.count; j++) {
    const d = process.env.TARA === '2' ? 2.28 : superficie13.getX(j) > 0.69 ? 4.1 : 6.7;
    const k =
      (Math.floor(position.getX(j) / d) + 40) * 16384 +
      (Math.floor(position.getY(j) / d) + 40) * 128 +
      Math.floor(position.getZ(j) / d);
    if (usati.has(k)) continue;
    usati.add(k);
    a.push(j);
  }
  reg.set(h, a);
  return a;
}
export function traccia({ hand: h }, parti, rig, i, mode) {
  h.skeleton.update();
  const campioni = punti(h);
  const P = new Float32Array(campioni.length * 3);
  mat.copy(rig).invert().multiply(h.matrixWorld);
  v.set(0, 0, 0).applyMatrix4(mat);
  const pivot = v.clone();
  for (let k = 0; k < campioni.length; k++)
    h.getVertexPosition(campioni[k], v)
      .applyMatrix4(mat)
      .toArray(P, k * 3);
  const data = [];
  for (const o of parti) {
    const a = mat.copy(o.m.matrixWorld).invert().multiply(rig);
    if (o.box.distanceToPoint(test.copy(pivot).applyMatrix4(a)) > 245) continue;
    const e = a.elements;
    const C = new Float32Array(P.length);
    for (let k = 0; k < P.length; k += 3) {
      const x = P[k],
        y = P[k + 1],
        z = P[k + 2];
      C[k] = e[0] * x + e[4] * y + e[8] * z + e[12];
      C[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      C[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    data.push({ C, e: e.slice(), o });
  }
  const prova = (dx, dy, dz) => {
    let d = 39;
    for (const { C, e, o } of data) {
      const X = e[0] * dx + e[4] * dy + e[8] * dz,
        Y = e[1] * dx + e[5] * dy + e[9] * dz,
        Z = e[2] * dx + e[6] * dy + e[10] * dz;
      const A = o.box.min,
        B = o.box.max;
      let q = 39;
      for (let j = 0; j < C.length; j += 3) {
        const x = C[j] + X;
        if (x < A.x || x > B.x) continue;
        const y = C[j + 1] + Y;
        if (y < A.y || y > B.y) continue;
        const z = C[j + 2] + Z;
        if (z < A.z || z > B.z) continue;
        q = min(q, o.misura(x, y, z));
      }
      d = min(d, q / sqrt(e[0] ** 2 + e[1] ** 2 + e[2] ** 2));
    }
    return d;
  };
  prova.centro = pivot;
  return prova;
}
const zero = () => [0, 0, 0];
const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const unit = (a) => a.map((x) => x / (hypot(...a) || 1));
const mix = (a, b, u) => a.map((x, j) => x + (b[j] - x) * u);
function cerca(misura, x0, s, mode, prev, k) {
  const q = misura(...x0);
  if (q >= -1.6) return x0;
  const lato = s ? -1 : 1;
  let dBest = 1e5,
    target;
  const dirs = [
    [lato, 0, 0],
    [lato, -0.47, 0],
    [0.35 * lato, -1, 0],
    [0, -1, 0],
    [lato, 0.46, 0],
    [lato, 0, 0.57],
    [lato, 0, -0.65],
    [0, 1, 0],
    [0, 0, -1],
    [0, 0, 1],
  ];
  if (abs(q) < 9) dirs.push([-lato, 0, 0]);
  for (const [j, d] of dirs.entries()) {
    const [x, y, z] = unit(d);
    let h = 0,
      t = q;
    for (let step = 0; step < 28 && h <= 202 && h < dBest * 1.42; step++) {
      h += max(1.22, -t * 1.05);
      const p = [x0[0] + x * h, x0[1] + y * h, x0[2] + z * h];
      t = misura(...p);
      if (t < 0.17) continue;
      const score =
        h * (1 + (j > 7 ? 0.64 : j > 3 ? 0.22 : j * 0.035)) +
        (prev ? 0.73 * dist(prev, p) : 0) +
        0.12 * hypot(...p);
      if (score < dBest) {
        dBest = score;
        target = p;
      }
      break;
    }
  }
  return target || x0;
}
function distilla(a) {
  // Interpolazione lineare con errore massimo inferiore a mezzo millimetro.
  const n = a.length - 1,
    keys = new Set([0, n]);
  function split(l, r) {
    let err = 0.48,
      best = -1;
    for (let j = l + 1; j < r; j++) {
      const d = dist(a[j], mix(a[l], a[r], (j - l) / (r - l)));
      if (d > err) {
        best = j;
        err = d;
      }
    }
    if (best > 0) {
      keys.add(best);
      split(l, best);
      split(best, r);
    }
  }
  split(0, n);
  return [...keys]
    .sort((a, b) => a - b)
    .flatMap((j) => [round((10000 * j) / n), ...a[j].map((d) => round(d * 4))]);
}
export function correggi(fasi, i, mode, key) {
  let p = fasi.map(zero);
  const d = fasi.map((f) => f(0, 0, 0));
  if (min(...d) > -3.08) return null;
  const ultimo = fasi.at(-1).centro;
  // Il polso già vincolato al suo manico non va trascinato con un
  // polpastrello appena compresso. Evita che la correzione si propaghi
  // da una posa libera fino a quella di riposo.
  const fermo = fasi.map((f, j) => f.centro.distanceTo(ultimo) < 3.3 && d[j] > -4.21);
  for (let k = 0; k < fasi.length; k++) {
    if (!fermo[k] && d[k] < -2.04) p[k] = cerca(fasi[k], p[k], i, mode, p[k - 1], key);
  }
  const last = p.length - 1;
  const smooth = () => p.map((x, j) => mix(x, mix(p[max(j - 1, 0)], p[min(last, j + 1)], 0.5), 0.65));
  for (let round = 0; round < 3; round++) {
    for (let k = 0; k < [9, 4, 2][round]; k++) p = smooth();
    for (let j = 0; j < p.length; j++) {
      if (fermo[j]) {
        p[j] = zero();
        continue;
      }
      const m = fasi[j](...p[j]);
      if (m >= -1.52) continue;
      if (d[j] > -2.85 && hypot(...p[j]) < 6) {
        p[j] = zero();
        continue;
      }
      const y = cerca(fasi[j], p[j], i, mode, p[j - 1], key);
      for (let k = -2; k <= 2; k++)
        if (k !== 0 && p[j + k] && !fermo[j + k]) {
          const w = abs(k) === 1 ? 0.58 : 0.27;
          p[j + k] = p[j + k].map((v, h) => v + w * (y[h] - p[j][h]));
        }
      p[j] = y;
    }
  }
  p = smooth();
  for (let j = 0; j < p.length; j++) if (fermo[j]) p[j] = zero();
  if (p.every((v) => hypot(...v) < 0.44)) return null;
  if (mode !== 'lascia' && mode !== 'vesti') {
    if (fasi[last](0, 0, 0) > -3) p[last] = zero();
    if (mode !== 'uso' && mode !== 'estrae') p[0] = zero();
  }
  return distilla(p);
}

// Seconda passata dopo che i vincoli sono stati applicati al guanto.
// Il ristretto intorno di ricerca evita di portare una falange sul lato
// opposto della guardia o di allontanare le mani durante la presa salda.
const direzioni = [];
for (let x = -1; x <= 1; x++)
  for (let y = -1; y <= 1; y++)
    for (let z = -1; z <= 1; z++) {
      if (x || y || z) direzioni.push(unit([x, y, z]));
    }
function leggi(c, u) {
  if (!c) return zero();
  let i = 0;
  while (i + 8 < c.length && c[i + 4] < u) i += 4;
  const t = max(0, min(1, (u - c[i]) / (c[i + 4] - c[i])));
  return [1, 2, 3].map((k) => 0.25 * (c[i + k] + t * (c[i + k + 4] - c[i + k])));
}
export function rifinisci(fasi, i, mode, key) {
  const src = percorsi[key]?.[mode]?.[i] ?? null,
    n = fasi.length - 1;
  const base = fasi.map((_, j) => leggi(src, (j * 10000) / n));
  const valori = fasi.map((m) => m(0, 0, 0));
  if (min(...valori) > -4.35) return src;
  let p = fasi.map(zero);
  const fermi = (j) =>
    (j === n && mode !== 'lascia') || (j === 0 && !['uso', 'estrae', 'vesti'].includes(mode));
  for (let t = 0; t < 2; t++) {
    for (let j = 0; j <= n; j++) {
      if (fermi(j)) continue;
      const v = p[j],
        m = fasi[j],
        d = m(...v);
      if (d > -3.18) continue;
      let sol = v,
        score = d;
      for (const r of [2.41, 4.2, 6.6, 9.4])
        for (const a of direzioni) {
          const q = v.map((x, k) => x + r * a[k]);
          if (hypot(...q) > 10.4) continue;
          const cal = min(-0.95, m(...q)) - 0.164 * r - 0.064 * dist(q, p[j - 1] || v);
          if (cal > score) {
            sol = q;
            score = cal;
          }
        }
      if (sol === v) continue;
      for (let k = max(0, j - 5); k <= min(n, j + 5); k++) {
        if (fermi(k)) continue;
        const coeff = Math.exp(-0.148 * (k - j) ** 2);
        const q = p[k].map((a, h) => a + coeff * (sol[h] - v[h]));
        if (k === j || fasi[k](...q) >= min(valori[k], -2.48) - 0.6) p[k] = q;
      }
    }
    p = p.map((v, j) => (fermi(j) ? v : mix(v, mix(p[max(0, j - 1)], p[min(j + 1, n)], 0.5), 0.52)));
  }
  if (!p.some((q) => hypot(...q) > 0.78)) return src;
  return distilla(base.map((a, j) => a.map((u, k) => u + p[j][k])));
}

// Punti di appoggio della sinistra durante la fase centrale dei gesti.
// Ogni vettore indica una direzione di avvicinamento nello spazio del rig.
// La distanza è limitata dalla prima superficie toccata dalla mano.
const carica = {
  teseo: [76, 73, -22],
  lasagna: [10, -100, 0],
  pinguino: [81, -109, -24],
  viola: [11, 98, 102],
  divano: [139, -36, 0],
  nofly: [50, 116, 0],
  lambrusco: [125, 102, -21],
  mucca: [91, 60, 0],
  forno: [38, 73, 0],
  sagra: [48, 78, 0],
  cinta: [57, 79, 0],
  balestra: [23, -138, 106],
};
const esame = {
  pastina: [44, -27, 0],
  lasagna: [10, -76, 0],
  grissini: [185, 8, 0],
  pane: [32, 0, 0],
  pala: [19, 137, 0],
  pinguino: [22, -36, 0],
  viola: [31, -8, 32],
  brodo: [25, -68, 0],
  uvetta: [21, 0, 0],
};
function arco(u) {
  const v = max(0, min(1, u));
  return v * v * (3 - 2 * v);
}
export function avvicina(fasi, i, mode, key) {
  const src = percorsi[key]?.[mode]?.[i] ?? null;
  const v = mode === 'ricarica' ? carica[key] : esame[key];
  if (i !== 1 || !v) return src;
  const n = fasi.length - 1,
    base = fasi.map((_, j) => leggi(src, (j * 10000) / n));
  const asse = unit(v),
    lunghezza = hypot(...v);
  const sposta = (x) => asse.map((z) => x * z);
  // Campi a distanza firmata, quindi il passo può essere lungo solo
  // quanto la distanza misurata. Il bordo dei voxel si raffina in mm.
  const corretta = fasi.map((misura, j) => {
    const t = j / n;
    const peso = arco((t - 0.14) / 0.19) * arco((0.851 - t) / 0.17);
    let x = 0;
    if (!peso) return 0;
    for (let k = 0; k < 80; k++) {
      const d = misura(...sposta(x));
      if (d < 0.26) return peso * x;
      x += min(7, max(0.35, d * 0.83));
      if (x >= lunghezza) return peso * lunghezza;
    }
    return peso * x;
  });
  // Limite di velocità sia nell'entrata che nel ritorno. Un contatto che
  // cambia direzione non può mai spostare il polso in un solo fotogramma.
  const passo = 1950 / Number(process.env.HZ || 90),
    p = corretta.slice();
  for (let j = 1; j <= n; j++) p[j] = min(p[j], p[j - 1] + passo);
  for (let j = n - 1; j >= 0; j--) p[j] = min(p[j], p[j + 1] + passo);
  for (let k = 0; k < 8; k++) {
    const q = p.slice();
    for (let j = 1; j < n; j++) p[j] = min(corretta[j] + 0.36, (q[j - 1] + 2 * q[j] + q[j + 1]) * 0.25);
  }
  if (max(...p) < 0.75) return src;
  return distilla(base.map((a, j) => a.map((z, k) => z + p[j] * asse[k])));
}
