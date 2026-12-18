// Passaggio indipendente dalla ricerca delle prese. La geometria del guanto
// viene skinnata con le matrici del fotogramma, poi riportata nelle coordinate
// locali dei singoli pezzi animati. Distanze indicative in mm, segno negativo
// dentro un solido. Le zone di scarto sotto il passo sono da verificare a vista.
import { correggi, traccia, rifinisci, avvicina } from './correttore.mjs';
import { Vector3, Matrix4 } from 'three';
import { campo } from './campo.mjs';
import { createViewmodel } from '../../src/viewmodel.js';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { poseDisponibili, statoGesto } from '../../src/dispensa/Provamano.js';
import { writeFileSync } from 'node:fs';
const { max, min, round } = Math;
const [out, ...numeri] = process.argv.slice(2),
  vm = createViewmodel();
const azioni = (process.env.GESTI || 'idle esamina raro ricarica uso').split(' ');
const risoluzione = Number(process.env.RES || 84);
const passo = Number(process.env.PASSO || 9),
  densita = Number(process.env.PUNTI || 8);
const rapporto = [],
  taratura = !!process.env.TARA,
  contatto = process.env.TARA === '3',
  rifinitura = contatto || process.env.TARA === '2',
  profili = {};
const arrotonda = (n) => round(n * 10) / 10;
vm.resize(16 / 9);
function sagoma(m, id) {
  if (!m.isMesh) return;
  const g = m.geometry,
    p = g.attributes.position.array,
    col = g.attributes.ricetta.array,
    ii = g.index.array;
  const I = [];
  for (let i = 0; i < ii.length; i += 3) {
    const t = col[ii[i] * 4 + 3];
    if (t !== 15 && t !== 31) I.push(ii[i] * 3, ii[i + 1] * 3, ii[i + 2] * 3);
  }
  if (!I.length) return;
  const box = g.boundingBox,
    centro = box.getCenter(new Vector3()).toArray();
  const lato = max(...box.getSize(new Vector3()).toArray());
  const n = min(risoluzione, max(36, round(lato / 1.15)));
  const t = max(0.89, (lato + 25) / (n - 3));
  return {
    misura: campo([{ I, xyz: p }], centro, n, t),
    t,
    id,
    m,
    box: box.clone().expandByScalar(10),
    mat: new Matrix4(),
  };
}
const v = new Vector3(),
  a = new Vector3(),
  inv = new Matrix4();
function tocco({ hand: h }, parti) {
  h.skeleton.update();
  let d = 39,
    id = -1,
    count = 0,
    countP = 0,
    distanza = 39,
    vertice = -1;
  let loc;
  const D = [39, 39, 39, 39, 39, 39],
    attr = h.geometry.attributes;
  const minimi = [];
  for (const o of parti) o.mat.copy(o.m.matrixWorld).invert().multiply(h.matrixWorld);
  for (let j = 0; j < attr.position.count; j += densita) {
    h.getVertexPosition(j, v);
    const b = attr.skinIndex.getX(j);
    const dito = b === 0 ? 0 : b < 3 ? 1 : 2 + Math.floor((b - 3) / 3);
    let q = 39;
    for (const o of parti) {
      a.copy(v).applyMatrix4(o.mat);
      if (!o.box.containsPoint(a)) continue;
      const z = o.misura(a.x, a.y, a.z);
      q = min(q, z);
      if (z < d) {
        d = z;
        id = o.id;
        vertice = j;
        loc = a.applyMatrix4(o.m.matrixWorld).applyMatrix4(inv).toArray().map(arrotonda);
      }
      minimi[o.id] = min(minimi[o.id] ?? 39, z);
    }
    if (q < -2) count++;
    D[dito] = min(D[dito], q);
    if (attr.superficie13.getX(j) > 0.7) {
      distanza = min(distanza, q);
      if (q < -2) countP++;
    }
  }
  return [
    arrotonda(d),
    id,
    count,
    countP,
    arrotonda(distanza),
    ...D.map(arrotonda),
    vertice,
    loc,
    minimi.map(arrotonda),
  ];
}
// Il controllo tra pezzi prende in esame la catena dei contatti. Due
// estremità possono essere distanti e collegate attraverso una terza.
function incastri(parti, mani) {
  const n = parti.length,
    M = new Matrix4(),
    p = new Vector3(),
    fasi = [];
  const ancorati = new Set([parti[0]?.id]);
  const legami = [];
  for (let i = 0; i < n; i++) {
    const a = parti[i],
      x = min(mani[0].at(-1)[a.id] ?? 99, mani[1].at(-1)[a.id] ?? 99);
    if (x < 4) ancorati.add(a.id);
    const cavo = a.m.parent?.children.find(
      (m) => m.visible && m.name === 'Cavo di canapa ' + (a.id === 2 ? 'destro' : 'sinistro'),
    );
    if (cavo && a.id > 0 && Math.abs(cavo.position.z - cavo.scale.y / 2 - a.m.position.z) < 38)
      ancorati.add(a.id);
    for (let j = 0; j < i; j++) {
      const b = parti[j];
      let d = 39;
      for (const [o, q] of [
        [a, b],
        [b, a],
      ]) {
        M.copy(q.m.matrixWorld).invert().multiply(o.m.matrixWorld);
        const g = o.m.geometry,
          attr = g.attributes.position;
        const pos = attr.array,
          e = M.elements;
        const lim = q.box;
        for (let r = 0; r < pos.length; r += 3) {
          const X = pos[r],
            Y = pos[r + 1],
            Z = pos[r + 2];
          p.set(
            e[0] * X + e[4] * Y + e[8] * Z + e[12],
            e[1] * X + e[5] * Y + e[9] * Z + e[13],
            e[2] * X + e[6] * Y + e[10] * Z + e[14],
          );
          if (!lim.containsPoint(p)) continue;
          d = min(d, q.misura(p.x, p.y, p.z));
          if (d <= 1) break;
        }
        if (d <= 1) break;
      }
      if (d < 4) legami.push([a.id, b.id]);
      else fasi.push([a.id, b.id, arrotonda(d)]);
    }
  }
  for (let pass = 0; pass < n; pass++)
    for (const [a, b] of legami) {
      if (ancorati.has(a)) ancorati.add(b);
      if (ancorati.has(b)) ancorati.add(a);
    }
  const liberi = parti.map((a) => a.id).filter((id) => !ancorati.has(id));
  return liberi.length ? [liberi, fasi] : null;
}
for (const w of FOOD.filter((w) => !numeri.length || numeri.includes(String(w.number))).sort(
  (a, b) => a.number - b.number,
)) {
  vm.update(1 / 60, { weapon: w.id, ammo: w.capacity, ads: 0, reload: -1 });
  const kit = vm.kits[w.id],
    forme = kit.pieces.map(sagoma).filter(Boolean),
    casi = {};
  const gesti = poseDisponibili(w);
  if (taratura) profili[w.key] = {};
  for (const g of gesti) {
    if (!azioni.includes(g.mode)) continue;
    const n =
        g.mode === 'idle'
          ? 1
          : taratura
            ? passo * Math.ceil(Math.max(34, g.seconds * Number(process.env.HZ || 45)))
            : Math.ceil(g.seconds * 240),
      fasi = (casi[g.mode] = []);
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      if (taratura && j % passo) continue;
      const stato = statoGesto(w, g, t);
      stato.taratura = taratura && !rifinitura;
      vm.update(taratura ? (g.seconds * passo) / n : 1 / 240, stato);
      if (j % passo !== 0 && j !== n) continue;
      vm.scene.updateMatrixWorld(true);
      inv.copy(vm.rig.matrixWorld).invert();
      const parti = kit.root.visible ? forme.filter(({ m }) => m.visible && m.parent.visible) : [];
      if (taratura) {
        fasi.push(vm.arms.map((h, i) => traccia(h, parti, vm.rig.matrixWorld, i, g.mode)));
        continue;
      }
      const mani = vm.arms.map((h) => tocco(h, parti));
      fasi.push([round(t * 10000) / 10000, ...mani, incastri(parti, mani)]);
    }
    if (taratura) {
      const a = [0, 1].map((i) =>
        (contatto ? avvicina : rifinitura ? rifinisci : correggi)(
          fasi.map((o) => o[i]),
          i,
          g.mode,
          w.key,
        ),
      );
      if (a[0] || a[1]) profili[w.key][g.mode] = a;
    }
  }
  if (taratura) {
    console.log(w.number, w.key, JSON.stringify(profili[w.key]).length);
    continue;
  }
  rapporto.push({
    numero: w.number,
    id: w.id,
    key: w.key,
    casi,
    passi: forme.map((o) => [o.id, arrotonda(o.t)]),
  });
  console.log(
    w.number,
    w.key,
    ...Object.entries(casi).map(
      ([k, v]) => k + '=' + [1, 2].map((i) => min(...v.map((f) => f[i][0]))).join('/'),
    ),
  );
}
writeFileSync(out, JSON.stringify(taratura ? profili : { densita, passo, risoluzione, rapporto }));
