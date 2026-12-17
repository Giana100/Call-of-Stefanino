import * as T from 'three';
import { EQUIPMENT } from './Dispensa.js';
import { LOOT } from './bilanciamento.js';
const { abs, max, min, hypot, cos, sin } = Math;
const Y = new T.Vector3(0, 1, 0),
  V = (...a) => new T.Vector3(...a);
const flight = {
  // speed, gravity, bounces, lifetime
  pane: [15, 12, 2, 1.38],
  schiaccio: [33, 1, 4, 2.65],
  pizza: [23, 3.2, 0, 2],
  filone: [39, 0, 0, 2.15],
  pecorino: [17, 14, 6, 4.4],
  prosciutto: [24, 1, 0, 1.36],
  zuppa: [15, 10, 0, 1.85],
  chianti: [16, 11, 0, 1.64],
};
const colors = { fire: 0xff8c2c, soup: 0xa2812f, wine: 0x781739, cloud: 0x85ab45, holy: 0xfdc743 };
export const zoneColors = colors;
const pool = (n, make) => Array.from({ length: n }, make);
const projectile = () => ({ pos: V(), velocity: V(), skip: new Set(), live: false, dir: V() });
export class CombatSystem {
  constructor(context) {
    this.ctx = context;
    this.shots = pool(LOOT.rollingLimit, projectile);
    this.zones = pool(45, () => ({ pos: V(), live: false }));
    this.ray = new T.Ray();
    this.tmp = V();
    this.areaDir = V();
    this.reset();
  }
  reset() {
    for (const x of this.shots) {
      x.live = false;
      x.skip.clear();
    }
    for (const x of this.zones) x.live = false;
    this.catastrophe = 0;
    this.elapsed = 0;
    this.combo = 0;
    this.chain = 0;
  }
  wall(ray, maxRange) {
    const c = this.ctx;
    return c.raycast ? c.raycast(ray, maxRange) : c.level.hit(ray, maxRange);
  }
  emit(k, v) {
    this.ctx.emit?.(k, v);
  }
  signal(p, d, kind) {
    this.ctx.game.zombies.director.signal(p, d, kind);
  }
  impact(wall, tool, dir) {
    if (!wall) return;
    const c = this.ctx;
    if (wall.interaction) c.interactions?.strike(wall.interaction, dir, tool.power);
    c.contact?.(wall, tool);
    this.emit('crumbs', { pos: wall.point, key: tool.key, color: tool.color, normal: wall.normal, n: 7 });
  }
  direct(ray, reach, tool, power, options = {}, muzzle = ray.origin, passes = 1) {
    let wall = this.wall(ray, reach);
    const friend = this.ctx.friendly?.direct(ray, wall?.distance ?? reach);
    if (friend) wall = friend;
    const stop = wall?.distance ?? reach;
    const c = this.ctx,
      z = c.game.zombies;
    const used = new Set();
    let first,
      contact,
      distance = stop;
    for (let i = 0; i < passes; i++) {
      const hit =
        c.run.night &&
        z.limbs.hit(ray, stop, power, { skip: used, food: tool.food, weapon: tool.key, ...options });
      if (!hit) break;
      first ??= hit;
      contact = hit;
      used.add(hit.actor);
      if (i + 1 === passes) distance = hit.distance;
      this.emit('crumbs', {
        key: tool.key,
        color: tool.color,
        normal: hit.normal,
        pos: hit.point,
        n: hit.critical ? 14 : 6,
      });
    }
    if (wall && (!contact || used.size < passes)) {
      if (friend) c.friendly.damage(friend, power);
      else this.impact(wall, tool, ray.direction);
    }
    if (c.run.timers.pop && (first || wall))
      this.blast((first || wall).point.clone().addScaledVector(ray.direction, -0.04), 2.1, 29, tool, {
        push: 3,
      });
    const target = ray.at(min(distance, 48), V());
    if (tool.food) this.emit('trace', { start: muzzle, end: target, tool, key: tool.key });
    return first || wall;
  }
  melee(ray, tool, power, reach, spread, options = {}) {
    const z = this.ctx.game.zombies,
      c = this.ctx;
    const wall = this.wall(ray, reach);
    c.friendly?.area(ray.origin, reach, power, ray.direction, spread);
    let hits = 0;
    for (const a of z.actors) {
      if (a.dead || !c.run.night) continue;
      const v = this.tmp
          .set(a.x, a.y + (a.crawl || a.kind === 'strisciante' ? 0.41 : a.scale * 1.04), a.z)
          .sub(ray.origin),
        d = v.length();
      if (d > reach + 0.21 || d === 0) continue;
      v.normalize();
      if (v.dot(ray.direction) < spread) continue;
      this.ray.set(ray.origin, v);
      if ((this.wall(this.ray, d)?.distance ?? d) < d - 0.27) continue;
      const k =
        a.crawl || a.kind === 'strisciante'
          ? 0
          : ray.direction.y < -0.44
            ? 4 + (hits % 2)
            : ray.direction.y > 0.19
              ? 0
              : 1;
      z.limbs.apply(a, power, k, { food: tool.food, weapon: tool.key, dir: v, ...options });
      hits++;
    }
    if (wall) this.impact(wall, tool, ray.direction);
    if (tool.key === 'viola') this.emit('spray', { pos: ray.origin, dir: ray.direction, tool });
    this.emit('swing', { key: tool.key, hits, combo: this.combo });
    return hits;
  }
  blast(
    pos,
    r,
    power,
    tool,
    { push = 6, stun = 0, confuse = 0, slow = 0, skip = null, through = false } = {},
  ) {
    const c = this.ctx;
    for (const a of c.game.zombies.actors) {
      if (a.dead || a === skip || !c.run.night) continue;
      const delta = this.areaDir.set(a.x, a.y + (a.crawl ? 0.39 : 0.94), a.z).sub(pos),
        d = delta.length();
      if (d > r) continue;
      delta.normalize();
      if (!through && d > 1) {
        this.ray.set(pos, delta);
        if ((this.wall(this.ray, d - 0.5)?.distance ?? d) < d - 0.56) continue;
      }
      c.game.zombies.limbs.apply(a, power * (1 - (0.49 * d) / r), 1, {
        area: true,
        food: !!tool?.food,
        weapon: tool?.key,
        push,
        dir: delta,
        confuse,
        stun,
        slow,
      });
    }
    if (tool) c.friendly?.area(pos, r, power);
    c.interactions?.shock(pos, r, power);
    this.emit('blast', { pos, color: tool?.color ?? 0xe5ffff, key: tool?.key || 'onda', r });
  }
  zone(pos, r, life, kind, power) {
    const zone = this.zones.find((s) => !s.live) ?? this.zones.reduce((a, b) => (a.left < b.left ? a : b));
    zone.pos.copy(pos);
    zone.pos.y = this.ctx.floor?.(pos) ?? this.ctx.level.alt(pos.x, pos.z);
    Object.assign(zone, {
      r,
      life,
      kind,
      live: true,
      left: life,
      next: 0,
      power,
      revision: 1 + (zone.revision || 0),
    });
    return zone;
  }
  fire(ray, s, muzzle = ray.origin) {
    const c = this.ctx,
      w = EQUIPMENT[s.weapon],
      k = w.key;
    const n = c.run,
      power = w.power * n.damage * (w.food ? n.food * c.loadout.modifier(w.id) : 1);
    this.signal({ ...ray.origin, layer: s.layer }, w.melee ? 7 : k === 'fionda' ? 4 : 22, k || 'shot');
    if (!w.food) return this.direct(ray, 190, w, power);
    this.emit('fireFood', { tool: w, pos: muzzle });
    if (k === 'mortadella') {
      if (this.catastrophe > 0 || c.loadout.consumed) return;
      this.catastrophe = 8.4;
      c.loadout.consume(w.id);
      this.emit('siren', { pos: ray.origin });
      return;
    }
    if (w.melee || k === 'viola') {
      this.combo = k === 'salame' && this.chain > 0 ? (this.combo % 3) + 1 : 1;
      this.chain = 0.73;
      s.attackChain = this.combo;
      if (k === 'viola') return this.melee(ray, w, power, 3.9, 0.87, { ink: 6, push: 0.6 });
      if (k === 'salame')
        return this.melee(ray, w, power * (0.65 + 0.35 * this.combo), 2.6, 0.53, {
          stun: this.combo === 3 ? 1.23 : 0.15,
          push: this.combo === 3 ? 6 : 2,
        });
      if (k === 'pala') return this.melee(ray, w, power, 3, 0.13, { push: 13, stun: 0.78 });
      return this.melee(ray, w, power, 2.13, 0.35, { push: 9, stun: 1.28 });
    }
    if (k === 'lampredotto') {
      const pos = ray.origin.clone();
      pos.y -= 0.74;
      this.blast(pos, 9.2, power, w, { stun: 3.2, push: 10 });
      this.zone(pos, 5, 6, 'holy', 16 * n.food);
      n.heal(23 * n.food);
      return;
    }
    if (flight[k]) {
      const v = this.shots.find((s) => !s.live) || this.shots[0],
        [speed, gravity, bounces, life] = flight[k];
      Object.assign(v, {
        power,
        live: true,
        key: k,
        tool: w,
        life,
        gravity,
        bounces,
        age: 0,
        back: false,
        trail: 0,
        layer: s.layer,
      });
      v.pos.copy(ray.origin);
      v.velocity.copy(ray.direction).multiplyScalar(speed);
      if (k === 'pecorino') v.velocity.y = -4;
      if (k === 'pane' || k === 'zuppa' || k === 'chianti') v.velocity.y += 3.15;
      v.skip.clear();
      return v;
    }
    if (k === 'cantucci') {
      const right = V().crossVectors(ray.direction, Y).normalize(),
        up = V().crossVectors(right, ray.direction).normalize();
      for (let j = 0; j < 8; j++) {
        const angle = j * 2.3996 + s.shots,
          offset = Math.sqrt(j) * 0.041;
        const dir = ray.direction
          .clone()
          .addScaledVector(right, cos(angle) * offset)
          .addScaledVector(up, sin(angle) * offset)
          .normalize();
        this.direct(new T.Ray(ray.origin, dir), 32, w, power, { push: 1.92 }, muzzle);
      }
      return;
    }
    if (k === 'fionda')
      return this.direct(
        ray,
        148,
        w,
        power * (1 + 3.3 * s.releasedPower),
        { push: 3 + 6 * s.releasedPower, stun: 0.58 },
        muzzle,
      );
    if (k === 'grissini') return this.direct(ray, 115, w, power, { push: 4 }, muzzle, 4);
    if (k === 'caffe') return this.direct(ray, 20, w, power, { push: 1.6 }, muzzle, 3);
    return this.direct(
      ray,
      k === 'uvetta' ? 95 : 68,
      w,
      power,
      { push: k === 'uvetta' ? 1.16 : 0.61 },
      muzzle,
    );
  }
  finish(v) {
    v.live = false;
    const { pos, key: k, tool: w, power } = v;
    this.signal({ ...pos, layer: v.layer }, k === 'filone' || k === 'pane' ? 31 : 15, k);
    if (k === 'prosciutto') return;
    if (k === 'chianti') this.blast(pos, 7.3, power, w, { confuse: 6, push: 3 });
    if (k === 'pane' || k === 'filone')
      this.blast(pos, k === 'pane' ? 4.6 : 5.2, power, w, { push: 11, stun: 0.89 });
    if (k === 'pizza' || k === 'zuppa') {
      this.blast(pos, k === 'pizza' ? 2.6 : 3.5, power, w, { push: 2 });
      this.zone(
        pos,
        k === 'pizza' ? 2.39 : 3.77,
        k === 'pizza' ? 3.6 : 8,
        k === 'pizza' ? 'fire' : 'soup',
        power * 0.23,
      );
    }
    if (k === 'chianti') this.zone(pos, 4.2, 3.2, 'wine', 0);
    this.emit('crumbs', { pos, key: k, color: w.color, n: k === 'pane' ? 58 : 23, normal: Y });
  }
  fly(v, h, s) {
    const c = this.ctx,
      k = v.key;
    v.age += h;
    if (v.age >= v.life) return this.finish(v);
    if (k === 'prosciutto' && (v.back || v.age > 0.59)) {
      if (!v.back) {
        v.back = true;
        v.skip.clear();
      }
      v.velocity.set(s.x, s.feet + s.eye * 0.9, s.z).sub(v.pos);
      if (v.velocity.length() < 0.6) return this.finish(v);
      v.velocity.normalize().multiplyScalar(31);
    }
    if (k === 'filone') v.velocity.multiplyScalar(1 + 0.37 * h);
    v.velocity.y -= v.gravity * h * (this.ctx.events?.gravity ?? 1);
    const dist = v.velocity.length() * h;
    v.dir.copy(v.velocity).normalize();
    const roll = k === 'pecorino';
    if (roll && v.pos.y <= (c.floor?.(v.pos) ?? c.level.alt(v.pos.x, v.pos.z)) + 0.23) {
      v.velocity.y = 0;
      v.dir.y = 0;
      v.dir.normalize();
    }
    this.ray.set(v.pos, v.dir);
    let wall = this.wall(this.ray, dist + 0.028);
    const friend = c.friendly?.direct(this.ray, wall?.distance ?? dist);
    if (friend) wall = friend;
    const direct = ['schiaccio', 'grissini', 'prosciutto', 'pecorino'].includes(k);
    const limbs = c.game.zombies.limbs;
    const infected =
      c.run.night &&
      (direct
        ? limbs.hit(this.ray, wall?.distance ?? dist, v.power, {
            food: true,
            weapon: k,
            skip: v.skip,
            padding: roll ? 0.21 : k === 'prosciutto' ? 0.15 : 0.04,
            push: roll ? 13 : 3,
            stun: roll ? 1.4 : 0,
          })
        : limbs.cast(this.ray, wall?.distance ?? dist, v.skip, 0.07));
    if (infected) {
      v.skip.add(infected.actor);
      this.emit('crumbs', {
        pos: infected.point,
        color: v.tool.color,
        key: k,
        normal: infected.normal,
        n: 9,
      });
      if (!direct) {
        v.pos.copy(infected.point);
        return this.finish(v);
      }
    }
    if (wall) {
      v.pos.copy(wall.point).addScaledVector(wall.normal, 0.065);
      if (friend) c.friendly.damage(friend, v.power);
      else this.impact(wall, v.tool, v.dir);
      if (k === 'prosciutto' && !v.back) {
        v.back = true;
        v.skip.clear();
        return;
      }
      if (roll && wall.normal.y > 0.68) v.velocity.y = 0;
      else if (v.bounces-- > 0) {
        v.velocity.reflect(wall.normal).multiplyScalar(k === 'pane' ? 0.57 : 0.93);
        v.skip.clear();
        this.emit('bounce', { pos: v.pos, key: k });
        this.signal({ ...v.pos, layer: v.layer }, 13, 'ricochet');
      } else return this.finish(v);
    } else v.pos.addScaledVector(v.velocity, h);
    const floor = c.floor?.(v.pos) ?? c.level.alt(v.pos.x, v.pos.z);
    if (roll && v.pos.y < floor + 0.22) {
      v.pos.y = floor + 0.22;
      v.velocity.y = 0;
    }
    if (v.pos.y < floor - 0.25) return this.finish(v);
    if ((v.trail -= h) <= 0) {
      v.trail = 0.07;
      if (k === 'pizza' || k === 'filone') {
        this.emit('crumbs', { pos: v.pos, key: k, color: v.tool.color, n: 3, normal: Y });
        if (k === 'pizza' && v.pos.y < floor + 2.4) this.zone(v.pos, 0.7, 3, 'fire', v.power * 0.13);
      }
    }
  }
  tick(dt, s) {
    this.elapsed += dt;
    this.chain -= dt;
    if (this.catastrophe > 0) {
      const old = this.catastrophe;
      this.catastrophe = max(0, old - dt);
      if (old > 5.1 && this.catastrophe <= 5.1) {
        const z = this.ctx.game.zombies;
        for (const a of z.actors)
          if (!a.dead) {
            if (a.boss) {
              a.stun = 8.3;
              a.swing = 0;
              a.cool = 8;
              a.cast = 0;
              a.special = 9;
            } else
              z.limbs.apply(a, a.maxHp * 4 + 9, 1, {
                area: true,
                ultimate: true,
                weapon: 'mortadella',
                push: 13,
              });
          }
        this.emit('mortadella', { pos: { x: s.x, y: s.feet, z: s.z } });
      }
      if (!this.catastrophe) this.emit('musicBack', {});
    }
    const n = Math.ceil(dt / 0.024);
    for (const v of this.shots) if (v.live) for (let i = 0; i < n && v.live; i++) this.fly(v, dt / n, s);
    for (const z of this.zones)
      if (z.live) {
        if ((z.left -= dt) <= 0) z.live = false;
        else if ((z.next -= dt) <= 0) {
          z.next = 0.38;
          for (const a of this.ctx.game.zombies.actors) {
            if (
              a.dead ||
              !this.ctx.run.night ||
              abs(a.y - z.pos.y) > 1.6 ||
              hypot(a.x - z.pos.x, a.z - z.pos.z) > z.r
            )
              continue;
            if (z.kind === 'soup') a.snare = 0.94;
            if (z.kind === 'wine') a.confused = 2;
            if (z.power && a.extinguish <= this.elapsed) {
              a.extinguish = this.elapsed + 0.34;
              this.ctx.game.zombies.limbs.apply(a, z.power, 1, { area: true, food: true });
            }
          }
          if (z.kind === 'holy' && hypot(s.x - z.pos.x, s.z - z.pos.z) < z.r && abs(s.feet - z.pos.y) < 1.8)
            this.ctx.run.heal(3 * this.ctx.run.food);
        }
      }
  }
}
