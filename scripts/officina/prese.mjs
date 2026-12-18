// Calibrazione fuori linea delle prese. Usa i punti skinnati dei due guanti
// reali e il campo di distanza della specifica scultura in visuale FPS.
// node scripts/officina/prese.mjs destinazione.json [numeri...]
import { campo, solidi } from './campo.mjs';
import { createViewmodel } from '../../src/viewmodel.js';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { GRIPS } from '../../src/sistemi/AnimationController.js';
import { Impasto } from '../../src/dispensa/Impasto.js';
import { prepara } from '../../src/dispensa/Stampi.js';
import { writeFileSync } from 'node:fs';
const { PI, min, max, sqrt, hypot, abs } = Math;
const [out, ...numeri] = process.argv.slice(2);
const vm = createViewmodel(),
  scelte = {};
const lista = FOOD.filter((w) => !numeri.length || numeri.map(Number).includes(w.number)).sort(
  (a, b) => a.number - b.number,
);
const verticale = (p, s, r = 21, a = -0.18) => [
  p[0] + s * (r - 13),
  p[1] - 2,
  p[2] + 5,
  a,
  0.04 * s,
  -s * 0.091,
  0.06,
  0.01,
  0.02,
  0.01,
  0.39,
  -0.38 * s,
  0.22 * s,
  -0.31 * s,
];
const maniglia = (p, s, r = 20) => [
  p[0] + s * (r - 13),
  p[1] - 7,
  p[2] + 3,
  -1.55,
  0,
  -s * 0.56,
  0.14,
  0.035,
  0.043,
  0.05,
  0.62,
  -s * 0.41,
  s * 0.21,
  -0.46 * s,
];
const sostegno = (p, s) => [
  ...p,
  -1.25,
  -s * 0.19,
  -s * 0.51,
  0.29,
  0.32,
  0.28,
  0.22,
  0.69,
  -s * 0.18,
  0.095 * s,
  -s * 0.25,
];
const piatto = (p, s) => [
  ...p,
  -1.51,
  -s * 0.09,
  -s * 0.11,
  0.19,
  0.14,
  0.11,
  0.045,
  1.17,
  -s * 0.23,
  s * 0.13,
  -s * 0.35,
];
function origine(w, i) {
  const s = i === 0 ? 1 : -1,
    k = w.key,
    g = GRIPS[k][i],
    n = w.number;
  const a = appigli(w, i, g);
  const liberi = [50, 65, 69, 81, 58];
  if (i === 1 && liberi.includes(n)) return;
  const y = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31,
    32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 48, 49, 50, 51, 52, 67, 77, 78, 80, 84,
  ];
  const z = [
    6, 7, 11, 13, 14, 16, 17, 18, 19, 20, 21, 23, 24, 25, 26, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40,
    41, 42, 43, 44, 46, 52, 77, 78, 80,
  ];
  if (!i && y.includes(n) && a) return verticale(a.p, s, a.r * 0.86, Math.asin(a.rot[2]));
  if (i && z.includes(n) && a) return maniglia(a.p, s, a.r);
  if (i && n === 5) return verticale([-129, -137, -9], s);
  if (i && n === 84) return verticale([0, -124, -190], s);
  if (n === 75) return maniglia(i ? [0, -192, -234] : [0, -186, 6], s);
  if (n === 55 || n === 56)
    return piatto([s * (n === 55 ? 103 : 100), n === 55 ? -94 : -98, i ? -65 : -28], s);
  if (n === 2 || n === 82)
    return i ? verticale([0, n === 2 ? -139 : -155, n === 2 ? 2 : -9], s) : maniglia([0, -17, 76], s);
  if (i && [3, 9, 15].includes(n)) return sostegno([-33, g[1] - 13, g[2] - 44], s);
  if (n === 74) return verticale([s * 59, -105, -3], s, 16, 0);
  if (n === 85) return maniglia([s * 146, -99, -79], s, 14);
  if (n === 53) return sostegno([s * 53, -101, i ? -176 : -49], s);
  if (n === 59) return sostegno([s * 86, -127, i ? -72 : -26], s);
  if (n === 27) return verticale([s * 100, -107, -64], s, 18, 0);
  if (n === 47) return verticale([s * 26, i ? -111 : -182, -47], s, 21, 0);
  if (n === 67 && i)
    return [-40, -160, -156, 0.02, -0.63, 1.45, 0.05, 0.06, 0.08, 0.1, 0.42, 0.32, -0.17, 0.31];
  if (!i && [65, 66, 68, 69, 70, 71, 73].includes(n)) return maniglia(a?.p || g, s);
  if (i && [66, 68, 70, 71, 73].includes(n)) return maniglia(g, s);
  if (n === 76 && !i) return verticale([0, 115, -63], s);
  if (n === 63) return i ? sostegno(g, s) : maniglia(g, s);
  if (n === 61) return verticale([s * 33, i ? -60 : -144, -53], s, 21, 0);
  if (n === 58) return verticale([36, -99, -43], s, 22, 0);
  return sostegno(g, s);
}
function appigli(w, i, g) {
  const old = Impasto.prototype.giro,
    A = [];
  Impasto.prototype.giro = function (o, P, col, m, a, n, f) {
    const s = P[0][0],
      e = P.at(-1)[0],
      l = e - s,
      r = Math.max(...P.map((p) => p[1]));
    if (a && l >= 58 && r < 39 && r >= 7 && this.part !== 3) {
      const O = o.slice(),
        b = ['x', 'y', 'z'].indexOf(a);
      O[b] += (s + e) / 2;
      const M = this.m,
        rot = [M[b], M[b + 4], M[b + 8]],
        p = [0, 4, 8].map((j) => M[j] * O[0] + M[1 + j] * O[1] + M[2 + j] * O[2] + M[3 + j]);
      const d = hypot(...p.map((v, j) => v - g[j]));
      if (d < 90) A.push({ p, rot, r, d });
    }
    return old.call(this, o, P, col, m, a, n, f);
  };
  try {
    prepara(w, 0);
  } finally {
    Impasto.prototype.giro = old;
  }
  return A.sort((a, b) => a.d - b.d)[0];
}
// Campionamento del dorso, del palmo e di ciascuna falange. Tieni separato
// il polpastrello del dito dal resto della catena articolare.
function campione(arm) {
  const { position: p, skinIndex: b, skinWeight: w, superficie13: t } = arm.hand.geometry.attributes;
  const q = [],
    usati = new Set();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const j = b.getX(i),
      k = b.getY(i);
    const zona = j === 0 ? 0 : j < 3 ? 1 : 2 + Math.floor((j - 3) / 3);
    const polpa = t.getX(i) > 0.7;
    const griglia = polpa ? 4.6 : 6.2;
    const key = [x, y, z].map((v) => Math.floor(v / griglia)).join(',') + ':' + zona;
    if (usati.has(key)) continue;
    usati.add(key);
    q.push(x, y, z, 16 * j, 16 * k, w.getX(i), zona, polpa ? 1 : 0);
  }
  return new Float64Array(q);
}
const campioni = vm.arms.map(campione);
function adatta(mesh, base, i, grande = false) {
  const arm = vm.arms[i],
    q = campioni[i],
    misura = campo(mesh, base.slice(0, 3), grande ? 93 : 72, grande ? 2.63 : 3.36);
  const lim = [39, 37, 36, 0.57, 0.51, 0.66, 0.51, 0.45, 0.45, 0.44, 0.62, 0.68, 0.49, 0.65];
  const passi = [9, 9, 9, 0.22, 0.19, 0.2, 0.18, 0.18, 0.18, 0.18, 0.25, 0.23, 0.19, 0.22];
  const minD = new Float32Array(6),
    punte = new Float32Array(6);
  function prova(P) {
    arm.pose(P[0], P[1], P[2], 0, 0, 0, 0, 0, 0, { p: P, peso: 1 });
    const a = arm.hand;
    a.updateMatrixWorld(true);
    a.skeleton.update();
    const B = a.skeleton.boneMatrices;
    minD.fill(60);
    punte.fill(60);
    let col = 0,
      total = 0,
      pos = 0;
    for (let t = 0; t < q.length; t += 8) {
      let x = q[t],
        y = q[t + 1],
        z = q[t + 2],
        u = q[t + 3],
        v = q[t + 4],
        peso = q[t + 5],
        j = q[t + 6];
      let X = B[u] * x + B[u + 4] * y + B[u + 8] * z + B[u + 12],
        Y = B[u + 1] * x + B[u + 5] * y + B[u + 9] * z + B[u + 13],
        Z = B[u + 2] * x + B[u + 6] * y + B[u + 10] * z + B[u + 14];
      if (peso < 1) {
        X = X * peso + (1 - peso) * (B[v] * x + B[v + 4] * y + B[v + 8] * z + B[v + 12]);
        Y = Y * peso + (1 - peso) * (B[v + 1] * x + B[v + 5] * y + B[v + 9] * z + B[v + 13]);
        Z = Z * peso + (1 - peso) * (B[v + 2] * x + B[v + 6] * y + B[v + 10] * z + B[v + 14]);
      }
      const d = misura(X, Y, Z);
      if (d < minD[j]) minD[j] = d;
      if (q[t + 7] && d < punte[j]) punte[j] = d;
      if (d < -0.85) {
        col += (d + 0.85) ** 2;
        total++;
      }
      if (d < 1.65) pos++;
    }
    let costo = col * 1.162;
    for (let j = 0; j < 6; j++) {
      const d = minD[j],
        contact = j ? punte[j] : d;
      costo +=
        3 * min(d + 0.15, 0) ** 2 +
        0.21 * max(d - 0.95, 0) ** 2 +
        min(95, 0.148 * max(contact - 1.66, 0) ** 2);
    }
    for (let j = 0; j < P.length; j++)
      costo += ((P[j] - base[j]) / lim[j]) ** 2 * (j < 3 ? 7 : j < 6 ? 4 : 1.8);
    for (let j = 7; j <= 9; j++) costo += (P[j] - P[j - 1]) ** 2 * 13;
    return {
      costo,
      total,
      pos,
      d: [...minD].map((d) => +d.toFixed(1)),
      t: [...punte].slice(1).map((d) => +d.toFixed(1)),
    };
  }
  let P = base.slice(),
    report = prova(P),
    initial = report;
  for (let k = 0; k < 12; k++) {
    const f = 0.769 ** (k * 0.84);
    for (let t = 0; t < P.length; t++) {
      const j = t < 6 ? (k % 2 ? 5 - t : t) : t;
      let q = P[j],
        best = q;
      for (let s of [-1, 1]) {
        P[j] = min(base[j] + lim[j], max(base[j] - lim[j], q + s * passi[j] * f));
        if (j >= 6 && j < 10) P[j] = min(0.9, max(-0.13, P[j]));
        const v = prova(P);
        if (v.costo < report.costo) {
          best = P[j];
          report = v;
        }
      }
      P[j] = best;
    }
  }
  const p = P.map((x, j) => +x.toFixed(j < 3 ? 2 : 4));
  return { p, initial, report: prova(p) };
}
for (const w of lista) {
  const mesh = solidi(
    (() => {
      vm.update(0.016, {
        weapon: w.id,
        ammo: w.capacity,
        time: 31.52,
        inspect: 0,
        speed: 0,
        reload: -1,
        ads: 0,
        motionWeapon: -1,
        motionAge: 5,
        shots: 0,
        swap: 0,
        wall: 0,
        kick: 0,
      });
      return vm.kits[w.id];
    })(),
  );
  vm.rig.position.setScalar(0);
  vm.rig.rotation.set(0, 0, 0);
  vm.rig.updateMatrixWorld(true);
  if (process.env.SECONDA) {
    const kit = vm.kits[w.id];
    const pezzo =
      w.key === 'uvetta'
        ? kit.pack
        : ['sondaggio', 'yogurt'].includes(w.key)
          ? kit.pack
          : w.key === 'foto'
            ? kit.cell
            : w.key === 'pizza'
              ? kit.details.slice
              : w.key === 'filone'
                ? kit.cell
                : kit.pieces[4];
    pezzo.visible = true;
    const p =
      {
        foto: [-56, 3, 28, -0.54, 0.08, -0.65, 0.08, 0.08, 0.04, 0.06, -0.22, 0.24, -0.16, 0.26],
        yogurt: [-22, 0, 54, -0.17, 0.04, 0.16, -0.03, 0, -0.02, -0.03, -0.17, 0.46, -0.26, 0.38],
        sondaggio: [-25, -3, 27, -0.31, 0.14, 0.08, -0.07, -0.03, -0.09, -0.06, -0.22, 0.42, -0.14, 0.31],
      }[w.key] || null;
    const partenza =
      p ||
      (w.key === 'filone'
        ? [-71, -9, 6, -1.45, -0.17, -0.5, 0.37, 0.35, 0.25, 0.28, 0.82, 0.28, -0.09, 0.11]
        : w.key === 'pizza'
          ? [
              -20.9, 27.6, 11.46, -0.448, -0.008, -1.137, -0.103, -0.119, -0.119, -0.037, -1.15, -0.59,
              -0.898, 0.279,
            ]
          : w.key === 'uvetta'
            ? [-51, 0, 23, -0.16, 0.04, -0.09, 0.32, 0.32, 0.32, 0.32, 0.39, 0.38, -0.22, 0.31]
            : [-40, 5, 22, -0.58, 0.04, -0.55, 0.18, 0.19, 0.19, 0.18, 0.1, 0.38, -0.22, 0.31]);
    const m = solidi({ root: pezzo });
    for (const dx of [0, -6, 6]) {
      const test = partenza.slice();
      test[0] += dx;
      const { p: q, report } = adatta(m, test, 1, true);
      console.log(w.key, q.join(','), report.d.join('/'), report.costo.toFixed(1));
      if (!scelte[w.key] || report.costo < scelte[w.key].costo)
        scelte[w.key] = { p: q, costo: report.costo };
    }
    continue;
  }
  const item = (scelte[w.key] = []);
  for (let i = 0; i < 2; i++) {
    const p = origine(w, i);
    if (!p) {
      item.push(null);
      continue;
    }
    let { p: q, initial, report } = adatta(mesh, p, i, true);
    if (report.costo > 13) {
      for (let j = 0; j < 3; j++) {
        const alt = p.slice();
        alt[0] += (i ? -1 : 1) * [10, -9, 21][j];
        alt[1] += [-7, 6, -15][j];
        alt[2] += [5, -11, 1][j];
        alt[3] += [0.23, -0.21, 0.085][j];
        const val = adatta(mesh, alt, i, true);
        if (val.report.costo < report.costo) {
          q = val.p;
          report = val.report;
        }
        if (report.costo < 8) break;
      }
    }
    item.push(q);
    console.log(
      w.number,
      w.key,
      i,
      report.d.join('/'),
      report.t.join('/'),
      +initial.costo.toFixed(1),
      +report.costo.toFixed(1),
      report.pos,
    );
  }
}
writeFileSync(
  out,
  '{\n' +
    Object.entries(scelte)
      .map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v))
      .join(',\n') +
    '\n}\n',
);
