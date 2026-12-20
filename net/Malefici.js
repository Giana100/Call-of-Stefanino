import { stream } from '../src/sistemi/bilanciamento.js';
import { BOSSES } from '../src/incubo.js';
const { min, max, round, floor } = Math;
export const sortilegi = ['mirage', 'flip', 'loaf', 'shuffle', 'copies', 'dusk'];
const durata = { mirage: 9, flip: 0.73, loaf: 7, shuffle: 0, copies: 16, dusk: 12, reprise: 0 };
export class Malefici {
  constructor(sim) {
    this.sim = sim;
    this.rng = stream(sim.seed ^ 74079);
    this.reset();
  }
  reset() {
    this.cast = this.active = null;
    this.beat = 0;
    this.begin = this.sim.elapsed;
    this.reprise = false;
    this.index = floor(this.rng() * sortilegi.length);
  }
  get living() {
    return this.sim.people.filter(
      (a) => a.active && !a.s.climbing && !a.s.traverse && !a.carriedBy && !a.carry,
    );
  }
  warn(kind, boss = this.sim.state.boss) {
    if (!boss) return;
    const all = this.living;
    const i = floor(this.rng() * all.length);
    if (kind === 'shuffle' && all.length < 2) kind = 'dusk';
    const ids = kind === 'loaf' ? [all[i]?.id] : all.map((a) => a.id);
    const t = kind === 'reprise' ? 2.1 : 1.66;
    const d = (this.cast = { kind, ids, serial: boss.serialNo, at: this.sim.elapsed + t });
    this.sim.room.event('portent', { ...d, name: boss.name, in: t });
  }
  comeback(a) {
    if (a !== this.sim.state.boss || this.reprise || !['finale', 'apocalisse'].includes(a.ruolo))
      return false;
    this.reprise = true;
    a.downUntil = this.sim.elapsed + 2.1;
    a.stun = 2.1;
    a.downed = 1;
    a.hp = 0;
    a.swing = 0;
    a.armor = 1;
    this.warn('reprise', a);
    return true;
  }
  apply({ kind, ids, serial }) {
    const { sim } = this;
    const b = sim.state.boss;
    if (!b || b.serialNo !== serial || b.dead) return;
    const active = this.living.filter((a) => ids.includes(a.id));
    if (kind === 'reprise') {
      b.downUntil = 0;
      b.downed = 0;
      b.stun = 0;
      b.armor = 0.08;
      b.pulse = 1;
      b.hp = round(b.maxHp * 0.38);
      b.berserk = 89;
      b.pace *= 1.23;
      b.scale *= 1.13;
      b.grow = 0.23;
      b.special = 2.8;
      this.begin = sim.elapsed;
    } else if (kind === 'copies') {
      const z = sim.z;
      for (let i = 0; i < min(3, 1 + floor(active.length / 3)); i++) {
        const p = active[i % active.length]?.s;
        if (!p) break;
        sim.orda.activate(p);
        const clone = z.add(
          p,
          b.danger,
          BOSSES.find((x) => x.id === b.id),
        );
        if (!clone) continue;
        clone.echo = true;
        clone.name = 'Ombra di ' + b.name;
        clone.hp = clone.maxHp = max(36, round(0.072 * b.maxHp));
        clone.scale *= 0.88;
        clone.special = 100;
        clone.fadeAt = sim.elapsed + durata.copies;
        clone.translucent = true;
      }
    } else if (kind === 'shuffle' && active.length >= 2) {
      const spots = active.map((a) => ({ x: a.s.x, z: a.s.z, layer: a.s.layer, feet: a.s.feet }));
      for (let i = 0; i < active.length; i++) {
        const a = active[i],
          p = spots[(i + 1) % active.length],
          s = a.s;
        a.player.moveTo(p.x, p.z, s.yaw, s.pitch);
        s.layer = p.layer;
        s.feet = s.groundY = p.feet;
        a.c.run.timer('grace', 0.85);
        a.moveID++;
      }
    }
    const until = sim.elapsed + durata[kind];
    if (kind === 'loaf') for (const a of active) a.c.run.timer('bread', durata.loaf);
    this.active = durata[kind] ? { kind, ids, until, serial } : null;
    sim.room.event('spell', { kind, ids, serial, until });
  }
  tick() {
    const { sim } = this;
    const boss = sim.state.boss;
    for (const q of sim.z.actors)
      if (q.echo && !q.dead && (q.fadeAt <= sim.elapsed || !boss)) {
        q.dead = true;
        q.death = 0;
        q.hp = 0;
      }
    if (!boss || !boss.serialNo || boss.dead) {
      this.active = this.cast = null;
      return;
    }
    if (this.active && sim.elapsed >= this.active.until) this.active = null;
    if (this.cast) {
      if (this.cast.at <= sim.elapsed) {
        this.apply(this.cast);
        this.cast = null;
      }
      return;
    }

    const t = sim.elapsed - this.begin;
    if (t > 2.6 + this.beat * (12.8 - 0.35 * sim.orda.factor.n) && !this.active) {
      this.warn(sortilegi[(this.index + this.beat++) % sortilegi.length]);
    }
  }
}
