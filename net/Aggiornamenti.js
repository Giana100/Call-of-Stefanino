import { strutture, firma, coordinateAuto, tipoAuto } from '../src/online/Oggetti.js';
const num = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
const values = (o, keys) => keys.map((k) => num(o[k]));
const { round } = Math;
export class Aggiornamenti {
  constructor(w) {
    this.w = w;
    this.blocks = strutture(w);
    this.signature = firma(w);
    this.fleet = w.traffic.driver.pool;
    this.stamp = -1;
  }
  collect() {
    const { w } = this;
    this.stamp = w.sim.n;
    const rows = (this.rows = []);
    const add = (section, idx, state) => rows.push({ section, idx, state, hash: JSON.stringify(state) });
    for (let i = 0; i < this.blocks.length; i++) {
      const { o, keys } = this.blocks[i];
      add('b', i, values(o, keys));
    }
    for (const o of w.incontri.attivi) if (o.contatore) add('e', o.idx, w.incontri.stato(o));
    for (const i of w.provviste.toccati) add('r', i, w.provviste.stato(i));
    for (const o of w.loot.all) {
      const initial = o.code < w.loot.items.length;
      if (initial && !o.open && !o.taken) continue;
      const status = [o.taken ? 2 : o.open ? 1 : 0, o.rank, o.id];
      if (!initial) status.push(num(o.x), num(o.y), num(o.z), o.layer, num(o.angle));
      add('l', o.code, status);
    }
    this.posati = w.loot.dropped.map((o) => [
      o.uid,
      o.id,
      o.rank,
      num(o.x),
      num(o.y),
      num(o.z),
      o.layer,
      num(o.yaw),
      o.charge,
      o.reserve,
      o.guard,
      o.supporto,
    ]);
    for (const [idx, a] of this.fleet.entries()) {
      if (!a.active || a.disabled) {
        add('a', idx, []);
        continue;
      }
      add('a', idx, values(a, tipoAuto));
    }
  }
  packet(p, full) {
    const { w } = this,
      sim = w.sim;
    if (this.stamp !== sim.n) this.collect();
    const out = {};
    const last = (p.state.scenery ??= new Map());
    for (const { section, idx, state, hash } of this.rows) {
      const k = section + idx;
      if (!full && last.get(k) === hash) continue;
      last.set(k, hash);
      (out[section] ??= []).push([idx, ...state]);
    }
    if (full) {
      out.sig = this.signature;
      out.count = this.blocks.length;
      if (p.repair)
        out.catalog = w.loot.items.map((o) => [
          num(o.x),
          num(o.z),
          o.layer,
          o.id,
          o.rank,
          o.layer ? num(o.y) : null,
        ]);
    }
    const s = p.actor.s;
    // Le armi posate sono immutabili. Basta confrontare gli identificativi
    // nello spazio vicino per inviare gli ingressi e le uscite dal settore.
    const d = this.posati.filter((o) => (o[3] - s.x) ** 2 + (o[5] - s.z) ** 2 < 87 ** 2);
    const ids = d.map((o) => o[0]).join('.');
    if (full || last.get('d') !== ids) {
      out.d = [[0, ...d]];
      last.set('d', ids);
    }
    for (const [idx, a] of this.fleet.entries()) {
      if (a.disabled || !a.active) continue;
      const dist = (a.x - s.x) ** 2 + (a.z - s.z) ** 2;
      if (
        full ||
        dist < 55 ** 2 ||
        sim.n % (dist > 110 ** 2 ? 30 : 6) === 0 ||
        out.a?.some((q) => q[0] === idx)
      )
        (out.cars ??= []).push([idx, ...values(a, coordinateAuto)]);
    }
    return out;
  }
}
