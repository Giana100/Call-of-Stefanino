import { squadra } from './supporto12.js';
import { placeNear } from '../src/sistemi/InteractionManager.js';
import { FlowField } from '../src/infettiNav.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import assert from 'node:assert/strict';

// Verifica offline sul reticolo dell'orda. Un componente connesso principale
// misura l'arrivo ai servizi da Valeri. Controlli separati per le gallerie
// e le uscite verticali. Porte e infissi forzabili sono archi del grafo.
const { g, step } = squadra(2, 725, { frequency: 0 });
step(3);
const w = g.world,
  n = w.notte,
  pass = w.passaggi,
  c = g.people[0].c;
const left = -658,
  top = -395,
  larg = 2048,
  alt = 2100,
  tot = larg * alt;
const index = (x, z) => Math.floor(2 * (x - left)) + Math.floor(2 * (z - top)) * larg;
const queue = new Int32Array(tot),
  seen = new Uint8Array(tot);
function flood() {
  let k = 1;
  seen.fill(0);
  queue[0] = index(68.35, -137.95);
  seen[queue[0]] = 1;
  const sposta = [-1, 1, -larg, larg];
  for (let i = 0; i < k; i++) {
    const a = queue[i],
      X = a % larg,
      Z = Math.floor(a / larg);
    if (X === 0 || Z === 0 || X === larg - 1 || Z === alt - 1) continue;
    for (const diff of sposta) {
      const j = a + diff;
      if (seen[j]) continue;
      const x = left + (j % larg) * 0.5 + 0.25,
        z = top + Math.floor(j / larg) * 0.5 + 0.25;
      if (pass.blocked(x, z)) {
        seen[j] = 2;
        continue;
      }
      seen[j] = 1;
      queue[k++] = j;
    }
  }
  return k;
}
const rng = stream(947);
const luoghi = [
  ...w.stores.stores.map((v) => [v.id, placeNear(v, 0, 1.81)]),
  ...w.under.portals.map((v) => ['pozzo ' + v.id, v.ladder.hi]),
  ...w.props.sheds.map((v) => [v.name, placeNear(v, 0, 0)]),
  ...n.locali.filter((v) => v.cassa).map((v) => ['interno ' + v.name, placeNear(v, v.mid, -1.47)]),
];
function raggiunto(o, r = 0.78) {
  for (let x = -r; x <= r; x += 0.25)
    for (let z = -r; z <= r; z += 0.25) if (seen[index(o.x + x, o.z + z)] === 1) return true;
  return false;
}
const piani = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 21];
const difetti = new Set(),
  segnala = (s) => difetti.add(s);
const campo = new FlowField(c.paths.street);
const salti = [];
let spawns = 0,
  open = 0;
for (const t of piani) {
  const secondi = (t - 1) * 36;
  n.avanza(secondi);
  pass.refresh();
  if ([1, 10, 21].includes(t)) {
    const k = flood();
    console.log('Secondi', secondi, '· celle raggiungibili', k);
    if (k < open) segnala('isole ' + secondi);
    open = k;
    for (const [id, o] of luoghi) if (!raggiunto(o)) segnala('isolato ' + id);
    for (const b of n.locali)
      if (b.apreA <= secondi && !raggiunto(placeNear(b, b.mid, -1.15))) segnala('senza accesso ' + b.id);
  }
  for (const v of n.crolli.punti) {
    const { x, z } = v.v;
    if (pass.blocked(x, z) !== v.apreA > secondi) segnala('breccia ' + v.id);
  }
  for (const b of n.locali)
    for (const o of b.porte) {
      if (o.kind === 'window') continue;
      if (pass.blocked(o.x, o.z) !== secondi < b.apreA) segnala('varco ' + b.id);
    }
  // Ogni sorteggio deve avere una catena di celle fino al bersaglio.
  for (const [id, player] of luoghi) {
    if (!player || !Number.isFinite(player.x + player.z)) throw Error('punto ' + id);
    c.interactions.local = w.interactions.solids;
    campo.clear();
    campo.update(1, player);
    const o = campo.pick(player, [], 8, 21, rng);
    if (!o || pass.blocked(o.x, o.z)) {
      segnala('generazione ' + id);
      continue;
    }
    let cell = Math.floor(o.x * 2) - campo.ox + (Math.floor(o.z * 2) - campo.oz) * 141;
    if (campo.cost[cell] < 0) {
      segnala('nessun percorso ' + id);
      continue;
    }
    while (campo.cost[cell] > 0) {
      const j = campo.route[cell];
      assert.equal(campo.cost[j] + 1, campo.cost[cell]);
      if (pass.blocked(campo.x(j), campo.z(j))) segnala('ostacolo ' + id);
      cell = j;
    }
    spawns++;
  }
}
for (const d of n.tetti.ponti) {
  let prev;
  for (let t = -d.hl - 0.36; t < d.hl + 0.36; t += 0.042) {
    const x = d.x + d.n * t,
      z = d.z + d.m * t,
      y = w.engine.roofs.roof(x, z);
    if (!Number.isFinite(y) || (prev !== undefined && Math.abs(y - prev) > 0.3)) {
      salti.push([d.x, d.z, t, y, prev]);
      break;
    }
    prev = y;
  }
}
console.log(
  JSON.stringify({
    problemi: [...difetti],
    luoghi: luoghi.length,
    spawns,
    salti,
    passerelle: n.tetti.ponti.length,
    recinti: w.game.piazza.sfondati.size,
    buio: w.game.piazza.buio.size,
    paratie: w.pumps.seals.filter((o) => o.open).length,
  }),
);
assert.equal(difetti.size + salti.length, 0);
