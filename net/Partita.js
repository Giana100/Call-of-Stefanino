import { Incubo } from '../src/incubo.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { HZ } from '../src/online/Protocollo.js';
import { Mondo } from './Mondo.js';
import { Partecipante } from './Partecipante.js';
import { Orda, Scheletro } from './Orda.js';
import { fotografia } from './Scatti.js';
import { send } from './Stanze.js';
import { spazio } from './Spazio.js';
const { max, min, round, hypot, abs } = Math;
export class Partita {
  constructor(room) {
    this.room = room;
    this.actors = new Map();
    this.people = [];
    this.seed = room.seed;
    this.rng = stream(this.seed);
    this.elapsed = 0;
    this.n = 0;
    const engine = { rig: new Scheletro() };
    this.game = new Incubo(
      engine,
      spazio().level,
      (k, d) => this.on(k, d),
      { maxActive: 218 },
      stream(this.seed ^ 327),
    );
    this.z = this.game.zombies;
    this.orda = new Orda(this);
    this.world = new Mondo(this);
    for (const p of room.online) this.enter(p, false);
  }
  get state() {
    return this.game.state;
  }
  get count() {
    return this.z.count;
  }
  start() {
    this.game.start(1, null, this.room.players.get(this.room.leader)?.profile);
  }
  summary() {
    const s = this.state;
    return {
      wave: s.wave,
      elapsed: Math.floor(this.elapsed),
      boss: s.boss?.name || '',
      level: this.level || 1,
    };
  }
  enter(p, resume) {
    if (!resume) {
      const a = new Partecipante(this, p);
      this.actors.set(p.id, a);
      this.people.push(a);
      if (this.room.phase === 'play') a.waiting = true;
    }
    p.actor.resetInput();
    p.state = null;
  }
  loaded(p) {
    const a = p.actor;
    if (a.waiting) {
      a.waiting = false;
      a.place(
        this.people.find((v) => v !== a && v.active),
        true,
      );
    }
  }
  exit(p, temp) {
    const a = this.actors.get(p.id);
    if (!a) return;
    a.resetInput();
    if (!temp) {
      this.actors.delete(p.id);
      this.people = this.people.filter((q) => q !== a);
    }
  }
  dispose() {
    this.game.clear();
    this.actors.clear();
    this.people.length = 0;
  }
  close(p, q, radius) {
    const a = p.actor?.s,
      b = q.actor?.s;
    return a && b && a.layer === b.layer && hypot(a.x - b.x, a.feet - b.feet, a.z - b.z) < radius;
  }
  input(p, m) {
    p.actor?.input(m);
  }
  use(a) {
    this.world.use(a);
  }
  drop(a) {
    this.world.drop?.(a);
  }
  action(p, m) {
    if (m.do === 'equip' && p.actor.active && p.actor.c.loadout.items.includes(m.id)) {
      p.actor.player.equip(m.id);
      return;
    }
    return 'invalid';
  }
  mark(p, kind) {
    const a = p.actor;
    if (!a) return;
    const { x, z, feet } = a.s;
    this.room.event('mark', { kind, id: p.id, x, y: feet, z });
  }
  skipRest() {
    if (this.state.phase === 'rest') this.state.timer = 0.001;
  }
  fire(a, ray) {
    a.c.combat.fire(ray, a.s);
  }
  damage(a, amount, name) {
    if (!a?.active) return;
    const damage = a.c.run.hurt(amount, name);
    if (!damage) return;
    this.room.event('damage', { to: a.id, amount: damage, name });
    if (a.c.run.hp <= 0) {
      a.life = 'down';
      a.bleed = 30;
      a.stats.downs++;
      a.player.cancel();
      this.room.event('down', { id: a.id });
    }
  }
  effect(a, k, d) {
    if (k === 'orb') {
      for (const q of this.people) q.c.run.gain(d.xp);
      return;
    }
    if (k === 'impulse') {
      a.c.combat.blast(a.c.engine.cam.position, d.radius, d.amount, null, { push: 8, stun: 0.72 });
      return;
    }
    if (['siren', 'mortadella', 'dash', 'blast', 'bounce'].includes(k))
      this.room.event(k, {
        id: a.id,
        pos: d.pos && [d.pos.x, d.pos.y, d.pos.z],
        key: d.key,
        r: d.r,
        color: d.color,
      });
  }
  on(k, d) {
    const actor = this.source;
    if (k === 'damage') {
      this.damage(this.actors.get(d.to), d.amount * (this.orda.factor?.damage || 1), d.name);
      return;
    }
    if (k === 'kill') {
      const mob = this.z.actors.find((a) => a.serialNo === d.serial);
      const killer = actor || this.actors.get(mob?.owner);
      if (killer) {
        killer.stats.kills++;
        killer.c.run.killed(d);
        for (const [id] of mob?.attacks || []) {
          const q = this.actors.get(id);
          if (q && q !== killer) {
            q.stats.assists++;
            q.c.run.economy.earn(d.tier || 'common', 0.4);
          }
        }
      }
      if (d.boss) for (const a of this.people) a.stats.bosses++;
      this.room.event('kill', {
        id: killer?.id,
        serial: d.serial,
        name: d.name,
        boss: d.boss,
        kind: d.kind,
      });
      return;
    }
    if (k === 'impact') {
      const a = d.actor;
      if (actor) {
        a.owner = actor.id;
        a.attacks.set(actor.id, this.n);
        actor.c.run.leech(d.amount);
      }
      this.room.event(k, {
        id: actor?.id,
        serial: a.serialNo,
        amount: round(d.amount),
        part: d.part,
        dir: a.body.direction.toArray(),
        critical: d.critical,
        detached: d.detached,
        killed: d.killed,
        pos: d.point.toArray(),
      });
      return;
    }
    if (k === 'rest')
      for (const a of this.people) {
        a.c.run.heal(a.c.run.maxHp);
        d.money = a.c.run.reward('wave');
      }
    if (['rest', 'wave', 'warning', 'boss', 'ability', 'groan', 'wake', 'howl', 'cloud'].includes(k))
      this.room.event(k, d);
  }
  snapshot(p, full = false) {
    if (p.peer && p.actor) fotografia(this, p, full);
  }
  tick(dt) {
    this.elapsed += dt;
    this.n++;
    this.world.advance(dt);
    for (const a of this.people) {
      this.source = a;
      a.update(dt);
      this.source = null;
    }
    this.orda.advance(dt);
    for (const a of this.people)
      if (a.life === 'down') {
        a.bleed = max(0, a.bleed - dt);
        if (!a.bleed) a.life = 'dead';
      }
    if (!this.people.some((a) => a.life === 'up')) {
      this.room.phase = 'over';
      this.room.changed = true;
    }
    if (!(this.n % 2) || this.room.phase === 'over') {
      for (const a of this.people) if (a.p.peer) this.snapshot(a.p);
    }
  }
}
