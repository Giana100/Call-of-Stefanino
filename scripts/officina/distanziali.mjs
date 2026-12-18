// Rientranze e rilievi per le coppie di facce sovrapposte e concordi.
// Il kit viene risolto per isole effettive, dopo l'appoggio, a ciascun livello.
import { Group } from 'three';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { riscontro, componenti } from '../../src/dispensa/Riscontro.js';
import { creaScultura } from '../../src/dispensa/Modello.js';
import { writeFileSync } from 'node:fs';
import archivio from '../../assets/distanziali.json' with { type: 'json' };
const [dest, ...numeri] = process.argv.slice(2);
const out = {};
for (const k of Object.keys(archivio)) delete archivio[k];
const nomi = ['fps', 'squadra', 'terra', 'studio', 'medio', 'lontano', 'icona'];
const { abs, min, max, round } = Math;
function sistema(kit, s, x) {
  const g = kit.pieces[s[0]].geometry,
    el = componenti(g).elementi[s[1]];
  const p = g.attributes.position.array,
    J = [...new Set(el.indici)].sort((a, b) => a - b);
  const l = [];
  for (const j of J) {
    if (j !== l.at(-1)) l.push(j, j + 1);
    else l[l.length - 1]++;
    for (let h = 0; h < 3; h++) p[j * 3 + h] += x[h];
  }
  el.box.translate({ x: x[0], y: x[1], z: x[2] });
  return [s[0], p.length / 3, ...x, ...l];
}
function peso(kit, t) {
  const e = componenti(kit.pieces[t[0]].geometry).elementi[t[1]];
  return e.materiale === 15 || e.materiale === 31 ? 0 : e.materiale === 8 ? 1 : e.indici.length;
}
for (const w of FOOD.filter((w) => !numeri.length || numeri.includes('' + w.number)).sort(
  (a, b) => a.number - b.number,
)) {
  for (const [n, profilo] of nomi.entries()) {
    const kit = creaScultura(new Group(), w, profilo),
      record = [];
    for (let pass = 0; pass <= 10; pass++) {
      const r = riscontro(kit).filter((p) => p.piani);
      if (!r.length) break;
      if (pass === 10) {
        console.warn('verificare', w.number, n, r.length);
        break;
      }
      const mosse = new Set();
      for (const { a, b, normale: norm, materiali, tagli } of r) {
        const t = peso(kit, a) <= peso(kit, b) ? a : b;
        if (mosse.has(t.join())) continue;
        const m = t === a ? materiali[0] : materiali[1];
        const tratto =
          (m === 8 || m === 14 ? -0.23 : m === 15 || m === 31 ? 0.096 : 0.102) * (1 + 0.13 * pass);
        // In una fila di elementi ripetuti non traslare di nuovo entrambi i
        // vicini della stessa quantità o l'interferenza si ripresenta.
        const sfalso = pass < 5 ? 1 : 0.55 + 0.074 * (t[1] % 7);
        const x = norm.map((v) => round(v * tratto * sfalso * 1e4) / 1e4);
        record.push(sistema(kit, t, x));
        mosse.add(t.join());
      }
    }
    if (record.length) out[8 * w.id + n] = record;
  }
  console.log(w.number, w.key);
}
writeFileSync(dest, JSON.stringify(out));
