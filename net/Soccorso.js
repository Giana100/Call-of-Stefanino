import { Ray, Vector3 } from 'three';
const { max, min, floor, hypot } = Math;

// Ogni soccorso ha un solo titolare. La distanza si misura tra i piedi
// e si esclude chi è dietro una porta o su un piano diverso.
export class Soccorso {
  constructor(sim) {
    this.sim = sim;
    this.ray = new Ray();
  }
  near(a, b) {
    if (
      !a.active ||
      !b?.p.peer ||
      !b.p.loaded ||
      b.life !== 'down' ||
      b.carriedBy ||
      a.s.climbing ||
      a.s.layer !== b.s.layer ||
      b.s.climbing
    )
      return Infinity;
    const o = this.ray.origin.set(a.s.x, a.s.feet + 0.88, a.s.z);
    const dir = this.ray.direction.set(b.s.x, b.s.feet + 0.42, b.s.z).sub(o);
    const distance = dir.length();
    if (distance > 2.35) return Infinity;
    dir.normalize();
    if (distance > 0.29 && this.sim.world.hit(a.c, this.ray, distance - 0.12)) return Infinity;
    return distance;
  }
  candidate(a) {
    let best = Infinity,
      id = 0;
    if (!a.active || a.carry || a.s.climbing || !a.s.onGround) return 0;
    for (const q of this.sim.people) {
      if (q.helper && q.helper !== a.id) continue;
      const d = this.near(a, q);
      if (d < best) {
        best = d;
        id = q.id;
      }
    }
    return id;
  }
  stop(a) {
    if (!a) return;
    const b = this.sim.actors.get(a.helping);
    if (b?.helper === a.id) b.helper = 0;
    a.helping = a.aidTime = a.duration = 0;
    if (a.s.action?.aid) {
      a.s.action = null;
      a.s.posture = a.beforeAid || 0;
    }
  }
  release(a) {
    if (!a?.carry) return;
    const b = this.sim.actors.get(a.carry);
    a.carry = 0;
    if (!b) return;
    b.carriedBy = 0;
    b.place(a, false);
    b.s.posture = 2;
    b.player.cancel();
    this.sim.room.event('release', { id: a.id, to: b.id });
  }
  reset(a) {
    this.stop(a);
    this.stop(this.sim.actors.get(a.helper));
    this.release(a);
    this.release(this.sim.actors.get(a.carriedBy));
    a.hint = 0;
  }
  down(a) {
    if (a.life !== 'up') return;
    this.reset(a);
    const { s, c, p } = a;
    a.life = 'down';
    a.limit = a.bleed = 30 + min(18, this.sim.experience.ranks('redCross') * 3);
    a.stats.downs++;
    a.shop = null;
    a.offered = null;
    a.guarded = false;
    a.loud = 0;
    a.resetInput(true);
    c.interactions.wait = null;
    if (s.climbing) c.traversal.detach(s, false);
    s.slideTime = s.slide = s.dashTime = s.inspect = s.ads = 0;
    s.reload = -1;
    s.action = null;
    s.rapida = null;
    s.torcia = false;
    s.posture = 2;
    p.emote = null;
    this.sim.room.changed = true;
    this.sim.room.event('down', { id: a.id, x: s.x, y: s.feet, z: s.z, duration: a.bleed });
  }
  signal(a) {
    if (a.life !== 'down' || a.callAt > this.sim.elapsed) return;
    a.callAt = this.sim.elapsed + 2.5;
    this.sim.mark(a.p, 7);
  }
  use(a) {
    if (a.carry) {
      this.release(a);
      return true;
    }
    if (a.helping) return true;
    const b = this.sim.actors.get(this.candidate(a));
    if (!b) return false;
    if (a.s.action || a.s.slideTime > 0) return true;
    b.helper = a.id;
    a.helping = b.id;
    a.aidTime = 0;
    a.duration = 3 - 0.34 * a.c.run.lv.medic;
    const s = a.s;
    a.beforeAid = s.posture;
    s.posture = 1;
    s.inspect = 0;
    s.reload = -1;
    a.player.cancel();
    s.action = {
      aid: true,
      kind: 'pickup',
      t: 0,
      duration: a.duration + 0.05,
      world: new Vector3(b.s.x, b.s.feet + 0.39, b.s.z),
    };
    this.sim.room.event('help', { id: a.id, to: b.id, duration: a.duration });
    return true;
  }
  carry(a) {
    if (a.carry) {
      this.release(a);
      return true;
    }
    if (a.helping) return true;
    const b = this.sim.actors.get(this.candidate(a));
    if (!b) return false;
    if (a.s.action || a.s.slideTime > 0 || a.s.dashTime > 0) return true;
    a.carry = b.id;
    b.carriedBy = a.id;
    a.s.posture = 0;
    a.s.reload = -1;
    a.s.inspect = 0;
    a.player.cancel();
    b.player.cancel();
    this.sim.room.event('carry', { id: a.id, to: b.id });
    return true;
  }
  revive(b, a) {
    if (!a.active || !b || b.life !== 'down') return false;
    this.reset(b);
    b.life = 'up';
    b.bleed = 0;
    b.s.posture = 1;
    const r = b.c.run;
    r.hp = Math.ceil(r.maxHp * 0.42);
    r.timer('grace', 2 + a.c.run.lv.guardian);
    b.moveID++;
    b.resetInput(true);
    a.stats.revives++;
    const money = a.c.run.reward('aid');
    this.sim.room.event('revived', { id: a.id, to: b.id, money });
    return true;
  }
  rientri() {
    const mate = this.sim.people.find((q) => q.active);
    if (!mate) return;
    for (const a of this.sim.people) {
      if (a.life !== 'dead' || !a.p.loaded || !a.p.peer || this.sim.elapsed + 1e-6 < a.ritorno) continue;
      a.ritorno = 0;
      const r = a.c.run;
      const free = this.sim.rng() < 0.2 * r.lv.insurance;
      const lost = free ? 0 : floor((r.economy.balance * this.sim.room.settings.penalty) / 100);
      r.economy.balance -= lost;
      a.life = 'up';
      r.hp = r.maxHp;
      a.s.posture = 0;
      a.place(mate, true);
      a.resetInput(true);
      this.sim.room.event('respawn', { id: a.id, lost, free });
    }
  }
  tick(dt) {
    const { sim } = this;
    this.rientri();
    for (const a of sim.people) {
      if (a.active && a.c.run.hp <= 0) this.down(a);
      if (a.carry) {
        const b = sim.actors.get(a.carry);
        if (!a.active || !b?.p.peer || b.life !== 'down' || a.s.climbing) this.release(a);
        else {
          for (const k of ['x', 'z', 'feet', 'groundY', 'layer', 'onGround', 'vx', 'vz']) b.s[k] = a.s[k];
          b.s.posture = 2;
          b.s.eye = 0.43;
          b.s.prone = 1;
        }
      }
      if (a.helping) {
        const b = sim.actors.get(a.helping);
        if (!a.keys.interact || !a.s.action?.aid || !a.s.onGround || !Number.isFinite(this.near(a, b)))
          this.stop(a);
        else {
          a.s.action.world.set(b.s.x, b.s.feet + 0.39, b.s.z);
          a.aidTime += dt;
          if (a.aidTime >= a.duration - 1e-6) this.revive(b, a);
        }
      }
    }
    for (const a of sim.people) {
      if (a.life === 'down') {
        a.bleed = max(0, a.bleed - dt);
        if (a.bleed < 1e-6) {
          this.reset(a);
          a.life = 'dead';
          a.ritorno = sim.elapsed + (sim.room.settings.respawn ?? 45);
          a.bleed = 0;
          a.resetInput(true);
          sim.room.event('died', { id: a.id });
        }
      }
      a.hint = a.helping || this.candidate(a);
    }
  }
}
