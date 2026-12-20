import { RUN, expOrda } from '../src/sistemi/bilanciamento.js';
import { send } from './Stanze.js';
const { min, max, abs, round, hypot, sin, cos } = Math;
export class Esperienza {
  constructor(sim) {
    this.sim = sim;
    this.level = 1;
    this.points = 0;
    this.serial = 0;
    this.orbs = new Map();
    this.team = 0;
    this.celle = new Set();
    this.secondi = 0;
  }
  get threshold() {
    return RUN.firstThreshold + (this.level - 1) * RUN.growth;
  }
  get present() {
    return this.sim.people.filter((a) => a.p.peer);
  }
  ranks(key) {
    return this.present.reduce((n, a) => n + (a.c.run.lv[key] || 0), 0);
  }
  bind(a) {
    const r = a.c.run;
    r.powers.team();
    r.sharedGain = (value, combat) => this.earn(value, a, combat);
    r.level = this.level;
    r.xp = this.points;
    if (this.level > 1 || this.sim.state.seconds >= 30) this.prepare(a);
  }
  prepare(a) {
    const builds = [
      ['jump', 'dash', 'double', 'shock', 'might', 'speed'],
      ['medic', 'guardian', 'redCross', 'hp', 'rushAid', 'regen'],
      ['magnet', 'spirit', 'kin', 'money', 'life', 'luck'],
    ];
    const r = a.c.run,
      b = a.p.preset || 0;
    const keys = builds[b],
      n = min(65, max(this.level - 1, Math.floor(this.sim.state.danger / 3)));
    for (let i = 0; i < n; i++) {
      if (!r.upgrade(keys[i % keys.length])) r.upgrade(i % 2 ? 'vital' : 'might');
    }
    const tool = [26, 33, 23][b];
    a.c.loadout.pickup({ id: tool, rank: min(4, Math.floor(this.sim.state.danger / 4) + 1) }, a.player, r);
    if (a.c.loadout.items.includes(tool)) a.player.equip(tool, true);
    r.economy.balance = min(720, 60 * max(1, Math.floor(this.sim.state.seconds / 45)));
  }
  earn(raw, source, combat = false) {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    const { sim } = this;
    const bonus = 1 + min(0.4, 0.05 * this.ranks('spirit'));
    const base = raw * bonus * (source?.c.run.multiplier || 1);
    const value = combat
      ? expOrda(this, base, sim.elapsed, this.points, sim.orda.factor?.volume)
      : max(1, round(base));
    const before = this.level;
    this.points += value;
    while (this.points >= this.threshold) {
      this.points -= this.threshold;
      this.level++;
      for (const a of sim.people) a.c.run.pending.push({ level: this.level, special: false });
    }
    for (const a of sim.people) {
      a.c.run.xp = this.points;
      a.c.run.level = this.level;
    }
    if (before !== this.level) sim.room.event('level', { level: this.level });
    return value;
  }
  drop(a, d) {
    if (!Number.isFinite(d.x) || !Number.isFinite(d.y) || !Number.isFinite(d.z)) return;
    if (this.orbs.size >= RUN.xpLimit) this.orbs.delete(this.orbs.keys().next().value);
    this.orbs.set(++this.serial, {
      at: this.sim.elapsed,
      id: this.serial,
      x: d.x,
      y: d.y,
      z: d.z,
      layer: d.layer || 0,
      kind: d.kind,
      xp: d.xp,
    });
  }
  packet(p) {
    const seen = (p.state.orbs ??= new Set()),
      spawn = [],
      gone = [];
    for (const id of seen)
      if (!this.orbs.has(id)) {
        seen.delete(id);
        gone.push(id);
      }
    for (const [id, o] of this.orbs)
      if (!seen.has(id)) {
        seen.add(id);
        spawn.push([
          id,
          round(o.x * 100) / 100,
          round(o.y * 100) / 100,
          round(o.z * 100) / 100,
          o.layer,
          o.kind,
          round(o.at * 10) / 10,
        ]);
      }
    if (gone.length || spawn.length) return [spawn, gone];
  }
  deal(a) {
    const r = a.c.run;
    if (!r.hand && r.pending.length) {
      r.deal();
      a.offerID = (a.offerID || 0) + 1;
    }
  }
  action(a, m) {
    const r = a.c.run;
    if (!a.active || !r.hand || m.hand !== a.offerID) return 'unavailable';
    if (m.do === 'choose') {
      if (!Number.isInteger(m.index) || m.index < 0 || m.index >= 5) return 'invalid';
      const card = r.hand.cards[m.index];
      if (!r.choose(m.index)) return 'unavailable';
      this.sim.room.event('pick', { id: a.id, key: card.id, rank: r.lv[card.id] });
      this.deal(a);
    } else if (m.do === 'reroll') {
      if (!r.reroll()) return 'income';
      a.offerID++;
    } else return 'invalid';
    this.sim.snapshot(a.p);
    return null;
  }
  collective(a) {
    const n = a.c.run.lv.collective;
    if (!n) return;
    for (const q of this.sim.people) if (q.active) q.c.run.heal(n * 8);
    this.sim.room.event('groupHeal', { id: a.id, hp: n * 8 });
  }
  advance(dt) {
    const { sim } = this;
    const alive = sim.people.filter((a) => a.active);
    for (const [id, o] of this.orbs) {
      if (sim.elapsed - o.at > RUN.xpLife) {
        this.orbs.delete(id);
        continue;
      }
      if (sim.elapsed - o.at < 0.14) continue;
      for (const a of alive) {
        const s = a.s;
        if (
          s.layer !== o.layer ||
          abs(s.feet - o.y) > 2.3 ||
          (s.x - o.x) ** 2 + (s.z - o.z) ** 2 > a.c.run.magnet ** 2
        )
          continue;
        const xp = this.earn(o.xp, a, o.kind !== 'boss');
        if (a.c.run.syn.spuntino) a.c.run.heal(8);
        send(a.p.peer, 'note', { k: 'xp', d: { xp, sound: true } });
        this.orbs.delete(id);
        break;
      }
    }
    for (const a of alive) a.c.run.esplora(dt, a.s, this, dt / alive.length);
    const rally = this.ranks('rally');
    if (
      rally &&
      alive.length > 1 &&
      alive.length === this.present.length &&
      this.team <= sim.elapsed &&
      alive.every((q) => alive.every((p) => sim.close(p.p, q.p, 12)))
    ) {
      this.team = sim.elapsed + 24;
      for (const a of alive) a.c.run.timer('rally', 8);
    }
    for (const a of sim.people) {
      this.deal(a);
      const r = a.c.run,
        s = a.s;
      if (!a.active) continue;
      const others = alive.filter((q) => q !== a && sim.close(a.p, q.p, 7));
      if (others.length) r.heal(dt * min(5, r.lv.kin + others.reduce((n, q) => n + q.c.run.lv.kin, 0)));
      const last = alive.length === 1 && this.present.length > 1 ? r.lv.last : 0;
      const rush =
        r.lv.rushAid &&
        sim.people.some((q) => {
          if (q.life !== 'down' || !q.p.peer) return false;
          const x = q.s.x - s.x,
            z = q.s.z - s.z;
          return x * s.vx + z * s.vz > hypot(x, z) * max(0.3, hypot(s.vx, s.vz) * 0.68);
        });
      r.teamSpeed =
        (a.carry ? 0.64 : a.helping ? 0.48 : 1) * (1 + 0.06 * last + (rush ? 0.11 * r.lv.rushAid : 0));
      r.teamDamage = 1 + last * 0.13 + (r.timers.rally ? min(0.32, 0.06 * rally) : 0);
    }
  }
}
