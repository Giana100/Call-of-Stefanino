import { V, distance2 } from './Scena.js';
import { Ray } from 'three';
const { abs, sin, cos, min, max, hypot, sqrt } = Math;
export function local(o, x, z) {
  const dx = x - o.x,
    dz = z - o.z;
  return [dx * o.m - dz * o.n, dx * o.n + dz * o.m];
}
export function placeNear(o, u, v, y = 0) {
  return V(o.x + o.m * u + o.n * v, o.y + y, o.z - o.n * u + o.m * v);
}
function inside(o, x, z, pad) {
  const dx = x - o.x,
    dz = z - o.z;
  return abs(dx * o.m - dz * o.n) < o.hw + pad && abs(dx * o.n + dz * o.m) < o.hd + pad;
}
export function boxHit(o, ray, limit) {
  const [x, z] = local(o, ray.origin.x, ray.origin.z),
    y = ray.origin.y - o.y - o.h * 0.5;
  const d = ray.direction,
    u = d.x * o.m - d.z * o.n,
    v = d.x * o.n + d.z * o.m;
  const origin = [x, y, z],
    dir = [u, d.y, v],
    radii = [o.hw, o.h * 0.5, o.hd];
  let lo = -Infinity,
    hi = limit,
    axis = 0;
  for (let i = 0; i < 3; i++) {
    const a = origin[i],
      b = dir[i],
      r = radii[i];
    if (abs(b) < 1e-8) {
      if (abs(a) > r) return;
      continue;
    }
    const l = (-r - a) / b,
      h = (r - a) / b;
    if (min(l, h) > lo) {
      lo = min(l, h);
      axis = i;
    }
    hi = min(hi, max(l, h));
    if (lo > hi) return;
  }
  if (lo < 0.003 || lo >= limit) return;
  const normal = axis === 0 ? V(o.m, 0, -o.n) : axis === 1 ? V(0, 1, 0) : V(o.n, 0, o.m);
  if (dir[axis] > 0) normal.negate();
  return { point: ray.at(lo, V()), normal, material: o.material || 'Arredo', interaction: o, distance: lo };
}
// La griglia di terra rappresenta il volume che un infetto in piedi occupa.
// Travetti e architravi lasciano passare. Un'anta aperta di lato rimane
// un ostacolo nella posizione ruotata, una porta chiusa si può forzare.
export const percorribile = (o) => o.sospesoNav || o.gradinoNav || (o.force && !o.open && !o.blocco);

export class InteractionManager {
  constructor(c) {
    this.c = c;
    this.ray = new Ray();
    this.target = V();
    this.pos = V();
    this.all = [];
    this.movers = [];
    this.solids = [];
    this.actions = [];
    this.reset();
  }
  reset() {
    this.delay = 0;
    this.time = 0;
    this.near = null;
    this.prompt = '';
    this.wait = null;
    this.sites = [];
    this.local = [];
    this.navRevision = 1;
    this.pathCount = 0;
    for (const a of this.all) a.reset?.();
  }
  add(o) {
    const l = hypot(o.n || 0, o.m ?? 1) || 1;
    o.n = (o.n || 0) / l;
    o.m = (o.m ?? 1) / l;
    o.hw = (o.w ?? 0.6) / 2;
    o.hd = (o.d ?? 0.6) / 2;
    o.layer ??= 0;
    o.y ??= this.c.level.alt(o.x, o.z);
    o.radius = hypot(o.hw, o.hd);
    if (o.layer === 0 && o.solid) {
      const terra = this.c.level.alt(o.x, o.z);
      o.sospesoNav ??= o.y > terra + 1.86;
      o.gradinoNav ??= !!o.step && o.y + o.h <= terra + 0.29;
    }
    this.all.push(o);
    if (o.solid || o.hit) this.solids.push(o);
    if (o.use) this.actions.push(o);
    if (o.update) this.movers.push(o);
    return o;
  }
  ostacoli(lista) {
    const ripari = this.c.game?.piazza?.ripari;
    return ripari?.length ? lista.concat(ripari) : lista;
  }
  blocked(x, z, layer, y, actor = null) {
    for (const o of this.ostacoli(this.local)) {
      if (o.layer !== layer || !o.solid || o.disabled || o.ghost || o.y + o.h < y + 0.1 || o.y > y + 1.72)
        continue;
      if (inside(o, x, z, o.pad ?? 0.22)) {
        if (actor && o.force) o.force(actor);
        if (!o.ghost) return true;
      }
    }
    if (layer === 0)
      for (const a of this.c.under.portals) {
        if (a.open && (a.x - x) ** 2 + (a.z - z) ** 2 < 0.67 ** 2 && !actor) return true;
      }
    return false;
  }
  refreshPaths() {
    let count = 0;
    for (const o of this.ostacoli(this.local)) {
      if (!o.solid || o.disabled || o.ghost || percorribile(o)) continue;
      count++;
      if (
        !o.pathStamp ||
        abs(o.pathX - o.x) + abs(o.pathZ - o.z) > 0.12 ||
        abs(o.pathN - o.n) + abs(o.pathM - o.m) > 0.085 ||
        o.pathStamp !== count
      ) {
        o.pathX = o.x;
        o.pathZ = o.z;
        o.pathN = o.n;
        o.pathM = o.m;
        o.pathStamp = count;
        this.navRevision++;
      }
    }
    if (count !== this.pathCount) {
      this.pathCount = count;
      this.navRevision++;
    }
  }
  obstacles(mask, ox, oz, n, layer) {
    for (const o of this.ostacoli(this.local)) {
      // Gli infetti possono forzare porte e saracinesche.
      if (o.layer !== layer || !o.solid || o.disabled || o.ghost || percorribile(o)) continue;
      const pad = o.pad ?? 0.21,
        r = o.radius + pad * 1.42;
      const xa = max(0, Math.floor((o.x - r) * 2) - ox),
        xb = min(n - 1, Math.floor((o.x + r) * 2) - ox);
      const za = max(0, Math.floor((o.z - r) * 2) - oz),
        zb = min(n - 1, Math.floor((o.z + r) * 2) - oz);
      for (let j = za; j <= zb; j++)
        for (let i = xa; i <= xb; i++)
          if (inside(o, (ox + i + 0.5) * 0.5, (oz + j + 0.5) * 0.5, pad)) mask[i + j * n] = 1;
    }
  }
  pathBlocked(x, z, layer) {
    for (const o of this.ostacoli(this.local)) {
      if (
        o.layer === layer &&
        o.solid &&
        !o.disabled &&
        !o.ghost &&
        !percorribile(o) &&
        inside(o, x, z, o.pad ?? 0.21)
      )
        return true;
    }
    return false;
  }
  between(a, p) {
    const dx = p.x - a.x,
      dz = p.z - a.z,
      d = hypot(dx, dz);
    for (const o of this.ostacoli(this.local)) {
      if (
        o.layer !== a.layer ||
        !o.solid ||
        o.ghost ||
        o.disabled ||
        o.h < 0.9 ||
        o.sospesoNav ||
        distance2(o, a) > (o.radius + d + 0.01) ** 2
      )
        continue;
      // SAT segmento/rettangolo. Anche un'anta da 9 cm interrompe la vista.
      const u = (a.x + dx * 0.5 - o.x) * o.m - (a.z + dz * 0.5 - o.z) * o.n;
      const v = (a.x + dx * 0.5 - o.x) * o.n + (a.z + dz * 0.5 - o.z) * o.m;
      const x = 0.5 * (dx * o.m - dz * o.n),
        z = 0.5 * (dx * o.n + dz * o.m);
      if (
        abs(u) <= o.hw + 0.01 + abs(x) &&
        abs(v) <= o.hd + 0.01 + abs(z) &&
        abs(u * z - v * x) <= (o.hw + 0.01) * abs(z) + (o.hd + 0.01) * abs(x)
      )
        return true;
    }
    return false;
  }
  floor(x, z) {
    let y = -Infinity;
    for (const o of this.ostacoli(this.local))
      if (!o.layer && (o.climb || o.step) && !o.disabled && !o.ghost && inside(o, x, z, 0))
        y = max(y, o.y + o.h);
    return y;
  }
  vault(s, x, z) {
    for (const o of this.ostacoli(this.local)) {
      if (o.layer !== s.layer || o.disabled || (o.ghost && !o.window) || (!o.climb && !o.window)) continue;
      if (!inside(o, s.x + x * 1.04, s.z + z * 1.04, 0.54)) continue;
      if (o.window && !o.open) return false;
      const amount = o.window ? 2.33 : 1.27,
        X = s.x + x * amount,
        Z = s.z + z * amount;
      if (o.window) {
        const [u, v] = local(o, s.x, s.z),
          [du, dv] = local(o, X, Z);
        if (
          v * dv >= 0 ||
          abs(v - dv) < 1 ||
          abs(u + ((du - u) * v) / (v - dv)) > o.hw - 0.14 ||
          this.c.traversal.blocked(s, X, Z)
        )
          return false;
      }
      if (!o.window && !inside(o, X, Z, 0)) continue;
      return {
        x: X,
        z: Z,
        y: o.window ? this.c.traversal.floor(s, X, Z) : o.y + o.h,
        window: !!o.window,
        contact: o.window
          ? Math.hypot(o.x - s.x, o.z - s.z)
          : (() => {
              for (let d = 0.093; d < amount; d += 0.032)
                if (inside(o, s.x + d * x, s.z + d * z, 0)) return d;
              return amount;
            })(),
        handY: o.window ? o.y + 0.025 : o.y + o.h,
        balcony: o.kind === 'balcony',
        arc: o.window ? 1.05 : 0.88,
        duration: 0.58,
      };
    }
  }
  raycast(ray, dist) {
    let found = null;
    const r = this.pos.copy(ray.direction).multiplyScalar(dist).add(ray.origin);
    const x = ray.origin.x,
      z = ray.origin.z;
    for (const o of this.ostacoli(this.solids)) {
      if (
        o.disabled ||
        (o.ghost && !o.hit) ||
        o.x + o.radius < min(x, r.x) ||
        o.x - o.radius > max(x, r.x) ||
        o.z + o.radius < min(z, r.z) ||
        o.z - o.radius > max(z, r.z)
      )
        continue;
      const h = boxHit(o, ray, dist);
      if (h) {
        found = h;
        dist = h.distance;
      }
    }
    return found;
  }
  strike(o, dir, power) {
    o.strike?.(power, dir);
  }
  shock(p, r, power) {
    for (const a of this.solids)
      if (!a.disabled && a.strike && distance2(a, p) < r * r && abs(a.y - p.y) < r) {
        const d = V(a.x - p.x, 0.3, a.z - p.z).normalize();
        a.strike(power, d);
      }
  }
  animate(s, kind, world, fn, dt = 0.61) {
    s.action = { kind, t: 0, duration: dt, world };
    this.wait = { fn, t: dt * 0.46, s, act: s.action };
    s.reload = -1;
    s.inspect = 0;
  }
  detect(s) {
    const { under, ladders, loot } = this.c;
    this.prompt = '';
    this.near = null;
    if (s.indoor || s.action || s.rapida || s.swap > 0.001 || s.traverse || s.vault > 0.01) return;
    if (s.climbing) {
      const { binds: b, pretty: f } = this.c.gui;
      this.prompt =
        'Lascia la scala  ·  ' +
        f(b.forward) +
        ' / ' +
        f(b.back) +
        '  ·  ' +
        f(b.sprint) +
        ' discesa rapida';
      this.near = { detach: true };
      return;
    }
    const fx = sin(s.yaw),
      fz = -cos(s.yaw);
    let score = Infinity;
    const choose = (o, p, text, r, priority = 0, y = 1.16) => {
      const dx = p.x - s.x,
        dz = p.z - s.z,
        d = hypot(dx, dz);
      if (d > r) return;
      const look = (dx * fx + dz * fz) / Math.max(0.01, d);
      if (d > 0.86 && look < -0.11 && !o.ladder) return;
      const height = (p.y ?? s.feet) + y - s.feet - s.eye;
      const err = abs(Math.atan2(height, d) - s.pitch);
      const cost = d - 0.81 * look + priority + 0.41 * err + (o.open && o.kind === 'gate' ? 0.86 : 0);
      if (cost >= score) return;
      const point = this.target.set(p.x, (p.y ?? s.feet) + y, p.z);
      const origin = this.c.engine.cam.position,
        dir = this.ray.direction.subVectors(point, origin);
      this.ray.origin.copy(origin);
      const reach = dir.length() - 0.26;
      dir.normalize();
      if (reach > 0.25) {
        if (this.c.notte?.raggio ? this.c.notte.raggio(this.ray, reach) : this.c.level.hit(this.ray, reach))
          return;
        for (const a of this.local) {
          if (
            a === o ||
            o.parent === a ||
            a.ghost ||
            !a.solid ||
            a.disabled ||
            a.layer !== s.layer ||
            a.h <= 0.3
          )
            continue;
          if (boxHit(a, this.ray, reach - 0.08)) return;
        }
      }
      this.near = o;
      this.prompt = text;
      score = cost;
    };
    const a = ladders.nearest(s, 2.09);
    if (a && !a.portal) {
      const top = s.layer === 1;
      choose(
        { ladder: a },
        top ? a.hi : a.lo,
        (top ? 'Scendi · ' : 'Sali · ') + a.name,
        2.09,
        -0.26,
        top ? 0.31 : 1.18,
      );
    }
    if (s.layer <= 0) {
      const p = under.nearest(s.x, s.z);
      const top = !s.layer;
      const title = top
        ? p.open
          ? s.ads > 0.54
            ? 'Chiudi il tombino'
            : 'Scendi · Mira + ' + this.c.gui.pretty(this.c.gui.binds.interact) + ' per chiudere'
          : 'Solleva il tombino  ·  Tieni premuto per scendere'
        : 'Risali · ' + p.name;
      choose({ portal: p }, top ? { x: p.x, y: p.top, z: p.z } : p, title, 2.47, 0.06, top ? 0.17 : 1.28);
    }
    if (loot?.near)
      choose(
        { loot: loot.near },
        loot.near,
        loot.near.open
          ? 'Raccogli · ' + loot.near.name
          : loot.near.granata
            ? 'Apri i lanciabili'
            : 'Apri la confezione',
        2.27,
        -0.18,
        0.39,
      );
    this.c.incontri?.cerca(this.c, s, choose);
    this.c.tesori?.cerca(this.c, s, choose);
    this.c.bosco?.cerca(this.c, s, choose);
    const provviste = this.c.provviste;
    if (provviste)
      for (const o of provviste.vicini(s, 2.3, provviste.pool)) {
        if (o.kind !== 'scorta' || abs(o.y - s.feet) > 1.14) continue;
        const t = o.label(s);
        if (t) choose(o, o, t, o.reach, o.priority ?? 0.18, o.aim);
      }
    for (const o of this.sites) {
      const point = o.anchor || o;
      if (o.layer !== s.layer || o.disabled || !o.use || abs(point.y - s.feet) > 2.1) continue;
      const text = typeof o.label === 'function' ? o.label(s) : o.label;
      if (text) choose(o, point, text, o.reach || 2.43, o.priority || 0, o.aim ?? 1.15);
    }
  }
  activate(s) {
    if (s.action) return true;
    this.detect(s);
    const item = this.near;
    if (!item) return false;
    const { ladders, under, loot } = this.c;
    if (item.detach) ladders.detach(s, false);
    else if (item.portal) {
      const p = item.portal;
      if (!s.layer && (!p.open || s.ads > 0.54)) {
        under.open(s, p);
      } else ladders.attach(s, p.ladder);
    } else if (item.ladder) ladders.attach(s, item.ladder);
    else if (item.loot) loot.take(item.loot, s);
    else item.use(s);
    this.prompt = '';
    this.delay = 0;
    return true;
  }
  tick(dt, s) {
    this.time += dt;
    const w = this.wait;
    if (w && (w.t -= dt) <= 0) {
      this.wait = null;
      if (w.s.action === w.act) w.fn();
    }
    for (const o of this.movers) o.update(dt, s);
    if ((this.delay -= dt) <= 0 || !this.last || distance2(this.last, s) > 16) {
      this.delay = 0.093;
      this.last = { x: s.x, z: s.z };
      this.local = this.solids.filter((o) => distance2(o, s) < (o.radius + 39) ** 2);
      this.refreshPaths();
      this.sites = this.actions.filter((o) => distance2(o, s) < (o.radius + 6) ** 2);
      this.detect(s);
    }
  }
}
