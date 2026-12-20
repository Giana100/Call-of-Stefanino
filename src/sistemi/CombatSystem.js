import { Prodigi } from '../alba/Prodigi.js';
import { rinvia } from '../brigata/Parata.js';
import { Compagnia } from '../brigata/Compagnia.js';
import * as T from 'three';
import { EQUIPMENT } from './Dispensa.js';
import { LOOT } from './bilanciamento.js';
const { abs, max, min, hypot, cos, sin } = Math;
const Y = new T.Vector3(0, 1, 0),
  V = (...a) => new T.Vector3(...a);
import { traiettorie, lancia, correggi, aggancia, termina } from '../dispensa/Lanci.js';
import { invoca, aggiornaSagre } from '../dispensa/Sagre.js';
import { azioneCorpo, rosata, porzione } from '../dispensa/Portate.js';
const colors = {
  fire: 0xff8c2c,
  soup: 0xa2812f,
  wine: 0x781739,
  cloud: 0x85ab45,
  holy: 0xfdc743,
  smoke: 0xedebd9,
  cheese: 0x7fcb76,
  pepper: 0x96815b,
  honey: 0xf4a80a,
  jam: 0xffdc9c,
  oil: 0xb3a52b,
  sugo: 0xd34017,
  vinegar: 0x6c2642,
  egg: 0xbbc151,
  broth: 0xc86131,
};
export const zoneColors = colors;
const pool = (n, make) => Array.from({ length: n }, make);
const projectile = () => ({ pos: V(), velocity: V(), skip: new Set(), live: false, dir: V() });
export class CombatSystem {
  constructor(context) {
    this.ctx = context;
    this.prodigi = new Prodigi(this);
    this.banda = new Compagnia(this);
    this.shots = pool(LOOT.rollingLimit, projectile);
    this.zones = pool(45, () => ({ pos: V(), live: false }));
    this.feste = [];
    this.attese = pool(64, () => ({ pos: V(), live: false }));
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
    for (const a of this.attese) a.live = false;
    this.feste.length = 0;
    this.banda.reset();
    this.prodigi.reset();
    this.catastrophe = 0;
    this.elapsed = 0;
    this.grappolo = null;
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
    const target = ray.at(min(distance, tool.zoom ? 228 : 72), V());
    this.emit('trace', { start: muzzle, end: target, tool, key: tool.key });
    if (first && tool.food && c.run.lv.rimpallo) this.prodigi.rimbalza(first, tool, power, used);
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
  ritarda(delay, pos, r, power, w) {
    const q = this.attese.find((v) => !v.live) ?? this.attese.reduce((x, y) => (x.left < y.left ? x : y));
    q.pos.copy(pos);
    Object.assign(q, { live: true, left: delay, life: delay, w, r, power, netId: 0 });
  }
  zone(pos, r, life, kind, power, tool = null, actor = null) {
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
      tool,
      actor,
      serial: actor?.serialNo,
    });
    return zone;
  }
  fire(ray, s, muzzle = ray.origin) {
    this.ctx.game?.regia?.contatto();
    const c = this.ctx,
      azione = ray.rapida,
      w = EQUIPMENT[azione?.id ?? s.weapon],
      k = w.key;
    const n = c.run,
      power =
        w.power *
        n.damage *
        n.food *
        (azione?.rank != null ? 1 + 0.12 * azione.rank : c.loadout.modifier(w.id));
    if (azione?.kind === 'melee') {
      this.signal({ ...ray.origin, layer: s.layer }, 7, 'spinta');
      if (w.melee && !w.gruppo) return azioneCorpo(this, ray, w, power, s);
      const spalla = s.momentum > 0.55 || s.slide > 0.3;
      const contatti = this.melee(ray, w, (spalla ? 68 : 44) * n.damage, spalla ? 2.14 : 1.88, 0.704, {
        stun: 0.39,
        push: spalla ? 6 : 3.8,
      });
      if (!contatti) c.foley?.play?.('tap', null, 0.14, 0.82);
      return contatti;
    }
    if (w.oneUse && !c.loadout.items.includes(w.id)) return;
    if (k !== 'uvetta') this.grappolo = null;
    if (k !== 'cinghiale')
      this.signal({ ...ray.origin, layer: s.layer }, w.melee ? 7 : w.carica ? 4 : 22, k);
    this.emit('fireFood', { tool: w, pos: muzzle });
    if (w.gruppo) return this.banda.piatto(ray, s, w, power, muzzle);
    if (k === 'tortello') {
      const h = this.wall(ray, w.range);
      const a = this.ctx.run.night && this.ctx.game.zombies.limbs.cast(ray, h?.distance ?? w.range);
      const p = a?.point || h?.point || ray.at(13, V());
      const loc = p.clone();
      loc.y = this.ctx.floor?.(p) ?? this.ctx.level.alt(p.x, p.z);
      this.banda.m.limita('pasta', 9, this.banda);
      this.banda.crea('pasta', loc, 4);
    }
    if (w.oneUse) return invoca(this, w, s, ray, power);
    if (k === 'brodo') {
      const pos = ray.origin.clone();
      pos.y -= 0.74;
      this.blast(pos, 9.2, power, w, { stun: 3.2, push: 10 });
      this.zone(pos, 5, 6, 'holy', 16 * n.food, w);
      n.heal(23 * n.food);
      return;
    }
    if (w.melee) return azioneCorpo(this, ray, w, power, s);
    if (traiettorie[k]) return lancia(this, ray, w, power, s);
    if (w.category === 4) return rosata(this, ray, w, power, s, muzzle);
    return porzione(this, ray, w, power, s, muzzle);
  }
  finish(v) {
    return termina(this, v);
  }
  fly(v, h, s) {
    const c = this.ctx,
      k = v.key;
    v.age += h;
    if (v.stuck) {
      if (v.target && !v.target.dead && v.target.serialNo === v.serial)
        v.pos.set(v.target.x, v.target.y + 0.96, v.target.z);
      if (v.age >= v.life) this.finish(v);
      return;
    }
    if (v.age >= v.life) return this.finish(v);
    rinvia(this.banda.m, v);
    if (k === 'prosciutto' && !v.parata && (v.back || v.age > 0.59)) {
      if (!v.back) {
        v.back = true;
        v.skip.clear();
      }
      v.velocity.set(s.x, s.feet + s.eye * 0.9, s.z).sub(v.pos);
      if (v.velocity.length() < 0.6) return this.finish(v);
      v.velocity.normalize().multiplyScalar(31);
    }
    if (!v.parata) correggi(this, v, h);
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
    const elastic = k === 'mozzarella';
    const direct = elastic || k === 'schiaccio' || k === 'cavatappi' || k === 'prosciutto' || roll;
    const limbs = c.game.zombies.limbs;
    const infected =
      c.run.night &&
      (direct
        ? limbs.hit(this.ray, wall?.distance ?? dist, v.power, {
            food: true,
            weapon: k,
            skip: v.skip,
            padding: roll
              ? 0.21
              : k === 'prosciutto'
                ? 0.15
                : elastic
                  ? 0.13
                  : k === 'cavatappi'
                    ? 0.09
                    : 0.04,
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
      if (k === 'burrata') return aggancia(v, infected.actor);
      if (elastic && v.bounces > 0) {
        v.pos.copy(infected.point).addScaledVector(infected.normal, 0.131);
        v.velocity.reflect(infected.normal).multiplyScalar(0.87);
        v.velocity.y = max(2.3, v.velocity.y);
        v.bounces--;
        this.emit('bounce', { pos: v.pos, key: k });
        return;
      }
      if (!direct || elastic || k === 'cavatappi') {
        v.pos.copy(infected.point);
        return this.finish(v);
      }
    }
    if (wall) {
      v.pos.copy(wall.point).addScaledVector(wall.normal, 0.065);
      if (friend) c.friendly.damage(friend, v.power);
      else this.impact(wall, v.tool, v.dir);
      if (k === 'burrata') return aggancia(v, null);
      if (k === 'prosciutto' && !v.back && !v.parata) {
        v.back = true;
        v.skip.clear();
        return;
      }
      if (roll && wall.normal.y > 0.68) v.velocity.y = 0;
      else if (v.bounces-- > 0) {
        v.velocity.reflect(wall.normal).multiplyScalar(k === 'pane' ? 0.57 : elastic ? 0.86 : 0.93);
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
      if (k === 'pizza' || k === 'filone' || k === 'panettone' || k === 'guidato') {
        this.emit('crumbs', { pos: v.pos, key: k, color: v.tool.color, n: 3, normal: Y });
        if (k === 'pizza' && v.pos.y < floor + 2.4)
          this.zone(v.pos, 0.7, 3, 'fire', v.power * 0.13, v.tool);
      }
    }
  }
  tick(dt, s) {
    this.elapsed += dt;
    this.banda.tick(dt, s);
    aggiornaSagre(this, dt);
    for (const q of this.attese)
      if (q.live && (q.left -= dt) <= 0) {
        q.live = false;
        this.blast(q.pos, q.r, q.power, q.w, { push: 3.2, stun: 0.23 });
      }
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
        if (z.actor && !z.actor.dead && z.actor.serialNo === z.serial) {
          z.pos.set(z.actor.x, z.actor.y, z.actor.z);
          z.revision++;
        }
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
            if (z.kind !== 'holy') {
              this.tmp.set(a.x - z.pos.x, a.y + 0.73 - z.pos.y, a.z - z.pos.z);
              const dist = this.tmp.length();
              if (dist > 0.9) {
                this.ray.origin.copy(z.pos);
                this.ray.origin.y += 0.26;
                this.tmp.y -= 0.26;
                this.ray.direction.copy(this.tmp).normalize();
                if ((this.wall(this.ray, dist)?.distance ?? dist) < dist - 0.43) continue;
              }
            }
            switch (z.kind) {
              case 'soup':
              case 'broth':
                a.snare = 0.94;
                break;
              case 'wine':
                a.confused = max(2, a.confused || 0);
                break;
              case 'smoke':
                a.confused = 1.92;
                a.sees = false;
                a.memory = 0;
                break;
              case 'cheese':
                a.ink = max(a.ink, 1.64);
                a.confused = max(0.47, a.confused || 0);
                break;
              case 'pepper':
                a.snare = 0.88;
                a.confused = 0.56;
                break;
              case 'egg':
                a.confused = 2.62;
                a.snare = 1;
                break;
              case 'honey':
              case 'jam':
                a.honey = max(a.honey || 0, 0.72);
                a.rush = a.leap = 0;
                break;
              case 'sugo':
              case 'oil': {
                const dx = a.vx || sin(a.yaw),
                  dz = a.vz || cos(a.yaw);
                const drift = 5 / max(0.5, hypot(dx, dz));
                a.impulseX += dx * drift;
                a.impulseZ += dz * drift;
                a.stun = max(a.stun, 0.36);
                a.tripped = 0.58;
                break;
              }
            }
            if (z.power && (a.extinguish || 0) <= this.elapsed) {
              a.extinguish = this.elapsed + 0.34;
              this.ctx.game.zombies.limbs.apply(a, z.power, 1, {
                area: true,
                food: true,
                weapon: z.tool?.key,
              });
            }
          }
          if (z.kind === 'holy' && hypot(s.x - z.pos.x, s.z - z.pos.z) < z.r && abs(s.feet - z.pos.y) < 1.8)
            this.ctx.run.heal(3 * this.ctx.run.food);
        }
      }
  }
}
