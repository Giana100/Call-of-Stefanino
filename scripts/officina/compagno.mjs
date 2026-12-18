// Posa dei polsi del rig a figura intera nel riferimento della scultura (mm).
// node scripts/officina/compagno.mjs assets/guantiSquadra.json [numeri]
import * as T from 'three';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { creaScultura } from '../../src/dispensa/Modello.js';
import { Corpo, fletti } from '../../src/moto/Corpo.js';
import { riposo } from '../../src/moto/Costume.js';
import profili from '../../assets/prese.json' with { type: 'json' };
import { campo, solidi } from './campo.mjs';
import { writeFileSync } from 'node:fs';
const { PI, sin, cos, min, max, abs, hypot } = Math;
const [out, ...ns] = process.argv.slice(2);
const corpo = new Corpo();
const { position: pos, skinIndex: idx, skinWeight: pesi } = corpo.mesh.geometry.attributes;
const eul = new T.Euler(),
  q = new T.Quaternion(),
  r = new T.Quaternion(),
  v = new T.Vector3();
const x = new T.Vector3(1, 0, 0),
  y = new T.Vector3(0, 1, 0),
  z = new T.Vector3(0, 0, 1);
const Q = (a, t) => new T.Quaternion().setFromAxisAngle(a, t);
const neutra = Q(y, PI).multiply(Q(x, -PI / 2));

function misura(k) {
  const b = corpo.bones[8 + k],
    D = 30 + k * 10;
  b.removeFromParent();
  const dati = [8 + k, ...Array.from({ length: 10 }, (_, j) => D + j)].map((osso, j) => {
    const pts = [];
    for (let i = 0; i < pos.count; i++)
      if (idx.getX(i) === osso) {
        if (pesi.getX(i) < 0.999) throw Error('Controllare i pesi');
        pts.push(...v.fromBufferAttribute(pos, i).sub(riposo[osso]).toArray());
      }
    return {
      gruppo: Math.ceil(j / 2),
      mat: corpo.bones[osso].matrixWorld.elements,
      pts: new Float64Array(pts),
      punta: j > 0 && !(j % 2),
    };
  });
  const distanze = new Float64Array(6),
    fine = new Float64Array(6);
  return (V, rot, F) => {
    b.position.fromArray(V).multiplyScalar(0.001);
    b.quaternion.copy(rot);
    for (let j = 0; j < 5; j++)
      fletti(corpo.bones[D + 2 * j], corpo.bones[D + 2 * j + 1], j, k ? 1 : -1, V[j + 6]);
    b.updateMatrixWorld(true);
    let costo = 0;
    distanze.fill(49);
    fine.fill(49);
    for (const { gruppo: j, mat: m, pts: a, punta } of dati) {
      for (let n = 0; n < a.length; n += 3) {
        const X = a[n],
          Y = a[n + 1],
          Z = a[n + 2];
        const d = F(
          1000 * (X * m[0] + Y * m[4] + Z * m[8] + m[12]),
          1000 * (X * m[1] + Y * m[5] + Z * m[9] + m[13]),
          1000 * (X * m[2] + Y * m[6] + Z * m[10] + m[14]),
        );
        if (d < distanze[j]) distanze[j] = d;
        if (punta && d < fine[j]) fine[j] = d;
        if (d < -0.7) costo += 0.78 * (d + 0.7) ** 2;
      }
    }
    for (let j = 0; j < 6; j++) {
      const d = distanze[j];
      costo += 5 * min(d + 0.23, 0) ** 2;
      const vuoto = max(0, d - 0.85);
      costo += (j === 5 || !j ? 0.45 : 0.19) * min(vuoto ** 2, 4 * vuoto);
      if (j) costo += 0.08 * max(0, fine[j] - 2.15);
    }
    costo += 2.4 * max(0, min(...distanze) - 0.2) ** 2;
    return { costo, distanze };
  };
}
import direzioni from './direzioni.json' with { type: 'json' };
const avanti = new T.Vector3();
const valuta = [misura(0), misura(1)];
function cerca(mis, k, p, mano, fuori, assi) {
  const s = k ? -1 : 1;
  const inizio = (mano ? Q(y, s * fuori).multiply(Q(z, -s * 1.44)) : Q(y, s * fuori)).multiply(neutra);
  if (!mano) inizio.premultiply(Q(x, Math.min(0.46, Math.max(-0.54, p[3]))));
  const a = v.set(s * 39, -67, 0).applyQuaternion(inizio);
  const base = [
    p[0] - a.x,
    p[1] - a.y,
    p[2] - a.z,
    0,
    0,
    0,
    ...p.slice(6, 10).map((f) => Math.max(0.2, Math.min(0.98, 0.91 - f))),
    0.53,
  ];
  const t = base.slice();
  const corso = [46, 44, 47, 0.64, 0.57, 0.68, 0.68, 0.65, 0.65, 0.65, 0.57];
  const spinta = [11, 12, 12, 0.19, 0.2, 0.19, 0.2, 0.2, 0.2, 0.2, 0.2];
  function prova() {
    r.setFromEuler(eul.set(t[3], t[4], t[5], 'YZX')).multiply(inizio);
    const info = valuta[k](t, r, mis);
    let costo = info.costo;
    // Direzioni del braccio in attesa, mira, corsa, ricarica,
    // sguardo alto e basso e cambio (test con lo scheletro di rete).
    avanti.set(0, -1, 0).applyQuaternion(r);
    for (let a = 0; a < assi.length; a++) {
      const D = assi[a];
      const dot = avanti.x * D[0] + avanti.y * D[1] + avanti.z * D[2];
      costo +=
        max(0, (a === 0 ? 0.72 : a === 5 ? 0.53 : 0.45) - dot) ** 2 * (a === 0 ? 164 : a === 5 ? 170 : 68) +
        1.44 * (1 - dot);
    }
    for (let j = 0; j < t.length; j++)
      costo += (j < 3 ? 2.5 : j < 6 ? 1.1 : 0.69) * ((t[j] - base[j]) / corso[j]) ** 2;
    return costo;
  }
  let costo = prova();
  for (const m of [1, 0.61, 0.36, 0.2, 0.11, 0.06, 0.033, 0.018]) {
    for (let iter = 0; iter < 5; iter++) {
      let cerca = false;
      for (let j = 0; j < t.length; j++) {
        const origin = t[j];
        let miglior = origin;
        for (const d of [-1, 1]) {
          t[j] = origin + d * m * spinta[j];
          if (abs(t[j] - base[j]) > corso[j] || (j >= 6 && (t[j] < 0.04 || t[j] > 1.085))) continue;
          const c = prova();
          if (c < costo) {
            costo = c;
            miglior = t[j];
            cerca = true;
          }
        }
        t[j] = miglior;
      }
      if (!cerca) break;
    }
  }
  const score = prova();
  const a0 = [...t.slice(0, 3), ...r.toArray(), ...t.slice(6)].map((x, j) => +x.toFixed(j < 3 ? 2 : 5));
  return { p: a0, costo: score, d: [...valuta[k](t, r, mis).distanze].map((x) => +x.toFixed(1)) };
}
const rig = new T.Group(),
  res = {};
for (const w of FOOD.slice().sort((a, b) => a.number - b.number)) {
  if (ns.length && !ns.includes('' + w.number)) continue;
  const kit = creaScultura(rig, w, 'squadra');
  const mesh = solidi(kit);
  res[w.key] = profili[w.key].map((p, i) => {
    if (!p) return null;
    const f = campo(mesh, p.slice(0, 3), 100, 2.65);
    const h = p[3] < -0.84;
    const scelte = h ? [0.83, 0.43, 0.08, 1.18, -0.34, 1.45] : [0.18, 0.65, -0.24, 1.12];
    const assi = direzioni[w.key][i];
    if ((w.number === 5 && i) || (w.number === 72 && !i)) assi.push(assi[5], assi[5], assi[5]);
    let scelta;
    if (assi.length > 7) scelte.push(0.43, -0.09, -0.64, 0.72, 0.31);
    for (const valore of scelte) {
      const a = cerca(f, i, p, h, valore, assi);
      if (!scelta || a.costo < scelta.costo) scelta = a;
      if (scelta.costo < 4) break;
    }
    if (scelta.costo > 12)
      for (const v of [0.53, 1.07, -0.11]) {
        const altra = cerca(f, i, p, !h, v, assi);
        if (altra.costo < scelta.costo * 0.95) scelta = altra;
      }
    console.log(w.number, i, scelta.costo.toFixed(2), ...scelta.d);
    return scelta.p;
  });
  kit.root.removeFromParent();
}
writeFileSync(
  out,
  '{\n' +
    Object.entries(res)
      .map(([k, p]) => '  "' + k + '": ' + JSON.stringify(p))
      .join(',\n') +
    '\n}\n',
);
