import { FlowField } from '../infettiNav.js';
import { distance2 } from './Scena.js';
const { min, max, sin, cos, hypot, abs, atan2, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
export class PercorsiOrda {
  constructor(c, passaggi = null) {
    this.passaggi = passaggi;
    this.c = c;
    this.z = c.game.zombies;
    this.under = c.under;
    this.roofs = c.engine.roofs;
    const walkable = (layer, fixed) => ({
      fixed,
      blocked: (x, z) => fixed(x, z) || c.interactions.pathBlocked(x, z, layer),
      revision: () => c.interactions.navRevision,
      overlay: (mask, ox, oz, size) => c.interactions.obstacles(mask, ox, oz, size, layer),
    });
    this.street = walkable(0, passaggi?.fixed ?? ((x, z) => c.level.blocked(x, z)));
    if (passaggi) {
      this.street.blocked = (x, z) => passaggi.blocked(x, z);
      this.street.clearLine = passaggi.clear;
    }
    this.sewer = walkable(-1, (x, z) => this.under.blocked(x, z, 0.26));
    this.spare = new FlowField(this.street);
    this.facade = new FlowField(this.street);
    this.upper = new FlowField({
      blocked: (x, z) => !Number.isFinite(this.roofs.roof(x, z)),
      canStep: (x, z, u, v) => abs(this.roofs.roof(x, z) - this.roofs.roof(u, v)) < 0.72,
      clearLine: (x, z, u, v) => this.roofLine(x, z, u, v),
    });
    this.reset();
  }
  reset() {
    this.z.field.level = this.street;
    this.route = null;
    this.ceiling = null;
    this.z.field.clear();
    this.spare.clear();
    this.upper.clear();
    this.facade.clear();
    this.goal = null;
    this.escape = null;
    this.watch = 0;
  }
  // Le falde possono sovrapporsi in pianta anche con dislivelli di più metri.
  roofLine(x, z, u, v) {
    const n = Math.ceil(hypot(x - u, z - v) * 7),
      dx = (u - x) / n,
      dz = (v - z) / n;
    let h = this.roofs.roof(x, z);
    if (!Number.isFinite(h)) return false;
    for (let j = 1; j <= n; j++) {
      const a = x + dx * j,
        b = z + dz * j,
        y = this.roofs.roof(a, b);
      if (!(abs(h - y) < 0.69)) return false;
      if (dx && dz) {
        // Copri anche gli altri due angoli, per non tagliare la gronda di sbieco.
        const q = this.roofs.roof(a - dx, b),
          r = this.roofs.roof(a, b - dz);
        if ((Number.isFinite(q) && abs(q - y) > 0.7) || (Number.isFinite(r) && abs(r - y) > 0.7))
          return false;
      }
      h = y;
    }
    return true;
  }
  invalidate() {
    this.z.field.clear();
    this.spare.clear();
  }
  floor(x, z, a) {
    if (a.layer < 0) {
      const h = this.under.floor(x, z);
      return Number.isFinite(h) ? h : a.y;
    }
    if (a.layer > 0) {
      const h = this.roofs.roof(x, z);
      if (Number.isFinite(h)) return h + 0.041;
    }
    return this.c.traversal.ground(x, z);
  }
  blocked(a, x, z) {
    if (a.layer < 0) return this.under.blocked(x, z, 0.24) || this.c.interactions.blocked(x, z, -1, a.y, a);
    if (a.layer > 0) {
      const y = this.roofs.roof(x, z);
      return !Number.isFinite(y) || abs(y - a.y + (a.above || 0)) > 0.93;
    }
    if (this.passaggi) return this.passaggi.blocked(x, z, a);
    return this.c.level.blocked(x, z) || this.c.interactions.blocked(x, z, 0, a.y, a);
  }
  canRecover(a, p) {
    return !a.edge && (a.playerDistance > 48 || a.stuck > 5.5 || a.lost > 3.2 || a.layer === p.layer);
  }
  line(a, p) {
    if (a.layer !== p.layer) return false;
    if (a.layer < 0) return this.under.line(a, p) && !this.c.interactions.between(a, p);
    if (a.layer > 0) return this.upper.clearLine(a.x, a.z, p.x, p.z);
    return this.z.field.clearLine(a.x, a.z, p.x, p.z) && !this.c.interactions.between(a, p);
  }
  // Un appiglio temporaneo anche sui tetti raggiunti soltanto con un salto potenziato.
  ledge(p) {
    let best = null,
      limit = Infinity;
    for (let k = 0; k < 25; k++) {
      const n = sin(k * 2.39996),
        m = cos(k * 2.39996);
      let last = this.roofs.roof(p.x, p.z);
      for (let j = 0.5; j < min(limit, 23); j += 0.5) {
        const x = p.x + j * n,
          z = p.z + j * m,
          h = this.roofs.roof(x, z);
        if (abs(h - last) < 0.88) {
          last = h;
          continue;
        }
        for (const d of [0.65, 1.1, 1.5, 2]) {
          const u = x + d * n,
            v = z + d * m;
          if (this.street.blocked(u, v)) continue;
          const lo = { x: u, z: v, y: this.c.level.alt(u, v), layer: 0 },
            hi = { x: x - n * 0.52, z: z - m * 0.52, y: last, layer: 1 };
          if (hi.y < lo.y + 1.64 || !Number.isFinite(last) || !this.roofLine(hi.x, hi.z, p.x, p.z)) break;
          best = { x, z, n, m, lo, hi, height: last - lo.y, wild: true };
          limit = j;
          break;
        }
        break;
      }
    }
    return best;
  }
  anchor(p) {
    const ladders = this.c.ladders;
    const lower = p.layer === -1;
    const field = lower ? this.sewer : this.street;
    if (this.z.field.level !== field) {
      this.z.field.level = field;
      this.spare.level = lower ? this.street : this.sewer;
      this.invalidate();
    }
    let target = p;
    const climb = ladders.active;
    if (p.layer === 1) {
      this.upper.update(0.06, p);
      if (!this.goal || distance2(this.goal, p) > 3.6 || !this.route) {
        this.goal = { x: p.x, z: p.z };
        let near = null,
          dist = Infinity;
        for (const a of ladders.outdoor) {
          const d = distance2(p, a.hi);
          const k = this.upper.index(a.hi.x, a.hi.z);
          if (
            d >= dist ||
            d > 35 ** 2 ||
            k < 0 ||
            this.upper.cost[k] < 0 ||
            !this.roofLine(a.hi.x, a.hi.z, this.upper.x(k), this.upper.z(k))
          )
            continue;
          near = a;
          dist = d;
        }
        this.escape = this.ledge(p);
        this.route = near || this.escape;
      }
      if (this.route) target = this.route.lo;
      if (this.escape && this.escape !== this.route) this.facade.update(0.023, this.escape.lo);
    } else {
      this.goal = null;
      if (climb && !climb.portal) {
        this.route = climb;
        target = climb.lo;
      }
    }
    if (lower || this.z.actors.some((a) => !a.dead && a.layer < 0)) {
      const lid = climb?.portal ? climb : this.under.nearest(p.x, p.z).ladder;
      this.hatch = lid;
      this.spare.update(0.05, lower ? lid.hi : lid.lo);
    }
    return target;
  }
  begin(a, from, to, ladder, mode, dt = 0) {
    if (a.edge || a.stun || a.sleep) return;
    const spider = a.kind === 'ragno',
      leap = a.kind === 'salto';
    const speed = spider ? 5.8 : leap ? 4.45 : a.crawl ? 1.46 : a.boss ? 3.76 : 2.56;
    a.edge = {
      x: a.x,
      z: a.z,
      y: a.y,
      to,
      ladder,
      mode,
      t: 0,
      duration: dt || (0.48 + abs(to.y - a.y) / speed) * (0.87 + 0.23 * a.volition),
    };
    a.vx = a.vz = a.swing = a.above = a.leap = 0;
    a.climbing = mode !== 'vault';
    a.vault = mode === 'vault' ? 1 : 0;
    a.yaw = atan2(to.x - a.x, to.z - a.z);
    a.stuck = a.lost = 0;
  }
  seekGate(a, p, gate, up, field) {
    if (!gate) return false;
    const from = up ? gate.lo : gate.hi,
      to = up ? gate.hi : gate.lo;
    const d = distance2(a, from);
    if (d < 1.42 ** 2) {
      // Un intervallo minimo lascia libero l'imbocco per il compagno che precede.
      const gap = gate.wild ? 0.25 : 0.67;
      if ((gate.next ?? -1) <= this.c.run.time) {
        gate.next = this.c.run.time + gap;
        if (gate.portal && !gate.portal.open) {
          gate.portal.open = true;
          this.c.foley.play('stepiron', gate.portal, 0.46, 0.68);
        }
        this.begin(a, from, to, gate, gate.wild ? 'wall' : 'ladder');
      } else {
        a.tx = from.x;
        a.tz = from.z;
      }
      return true;
    }
    if (field.steer(a, from)) return true;
    a.tx = from.x;
    a.tz = from.z;
    return true;
  }
  steer(a, p, z) {
    if (a.edge) return true;
    const active = this.c.ladders.active;
    if (a.layer === p.layer && p.layer === 1) {
      if (a.sees || this.roofLine(a.x, a.z, p.x, p.z)) {
        a.tx = p.x;
        a.tz = p.z;
        return true;
      }
      if (this.upper.steer(a, p)) return true;
      a.tx = p.x;
      a.tz = p.z;
      return true;
    }
    if (a.layer === 1 && p.layer !== 1)
      return this.seekGate(a, p, a.access || this.route, false, this.upper);
    if (a.layer === -1 && p.layer !== -1) return this.seekGate(a, p, this.hatch, true, this.spare);
    if (a.layer === 0 && p.layer === -1) return this.seekGate(a, p, this.hatch, false, this.spare);
    if (!a.layer && (p.layer === 1 || (active && !active.portal))) {
      // Il percorso per la parete libera ha un'origine diversa dalla scala.
      if (
        p.layer === 1 &&
        (a.kind === 'ragno' || a.kind === 'salto') &&
        this.escape &&
        this.route !== this.escape
      ) {
        const k = this.facade.index(a.x, a.z);
        if (k >= 0 && this.facade.cost[k] >= 0 && this.facade.cost[k] < 96 && a.stuck < 2.4)
          return this.seekGate(a, p, this.escape, true, this.facade);
      }
      return this.seekGate(a, p, this.route, true, z.field);
    }
    if (
      !a.layer &&
      !p.layer &&
      a.stuck > 0.46 &&
      !a.sees &&
      a.volition > 0.23 &&
      !a.crawl &&
      a.playerDistance > 2 &&
      a.age > 1.1
    ) {
      const dx = (p.x - a.x) / a.playerDistance,
        dz = (p.z - a.z) / a.playerDistance;
      const hop = this.c.level.vault(a.x, a.z, dx, dz);
      if (hop && !this.c.interactions.blocked(hop.x, hop.z, 0, a.y, a)) {
        this.begin(a, a, { ...hop, y: this.c.level.alt(hop.x, hop.z), layer: 0 }, null, 'vault', 0.64);
        return true;
      }
    }
    return false;
  }
  advance(a, p, dt, z) {
    const e = a.edge;
    if (!e) return false;
    if (!a.stun) e.t += dt / e.duration;
    const u = min(e.t, 1),
      v = u * u * (3 - 2 * u),
      b = e.to,
      ladder = e.ladder;
    if (ladder) {
      const lane = ladder.portal ? 0.45 : ladder.wild ? 0.23 : 0.41;
      const midX = ladder.x + lane * ladder.n,
        midZ = ladder.z + lane * ladder.m;
      const first = min(1, u * 5),
        last = max(0, (u - 0.8) * 5);
      a.x = mix(mix(e.x, midX, first), b.x, last);
      a.z = mix(mix(e.z, midZ, first), b.z, last);
      a.y = mix(e.y, b.y, v) + sin(u * PI) * 0.22;
      a.yaw = atan2(-ladder.n, -ladder.m);
      if (p.climbing && distance2(a, p) < 1.6 && abs(p.feet - a.y) < 1.13 && !a.stun && a.cool <= 0) {
        a.cool = 1.6;
        a.swing = 0.8;
        z.emit('damage', { name: a.name, x: a.x, z: a.z, y: a.y, amount: a.boss ? 24 : 11 });
      }
    } else {
      a.x = mix(e.x, b.x, v);
      a.z = mix(e.z, b.z, v);
      a.above = sin(u * PI) * 1.09;
      a.y = mix(e.y, b.y, v) + a.above;
    }
    a.walk += dt * (a.kind === 'ragno' ? 13 : 8);
    a.aim = 1;
    if (u === 1) {
      a.edge = null;
      a.vault = 0;
      a.climbing = false;
      a.above = 0;
      a.layer = b.layer;
      a.x = b.x;
      a.z = b.z;
      a.y = b.y;
      a.access = a.layer === 1 ? ladder : null;
      a.step = a.lost = a.stuck = 0;
    }
    return true;
  }
}
