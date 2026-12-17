import network from './corsie.json' with { type: 'json' };
import { TRAFFIC, VEHICLES, stream } from './bilanciamento.js';
const { cos, sin, hypot, min, max, abs, sqrt, PI, atan2 } = Math;
const sat = (x) => max(0, min(1, x));
const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
export const dist2 = (p, q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2;
export class Lane {
  constructor(t) {
    this.loop = t.loop;
    this.limits = t.limits || [];
    this.road = t.road;
    this.stops = t.stops;
    this.joins = t.joins;
    this.x0 = {};
    this.x1 = {};
    this.length = 0;
    this.steps = [];
    for (let i = 1; i < t.points.length; i++) {
      const [x, z] = t.points[i - 1],
        [u, v] = t.points[i];
      const d = hypot(u - x, v - z);
      if (d <= 0.001) continue;
      this.steps.push({ x, z, n: (u - x) / d, m: (v - z) / d, start: this.length, d });
      this.length += d;
    }
  }
  fix(t) {
    return this.loop ? ((t % this.length) + this.length) % this.length : max(0, min(this.length, t));
  }
  raw(progress, out) {
    const t = this.fix(progress);
    let i = 0,
      j = this.steps.length;
    while (i + 1 < j) {
      const k = (i + j) >> 1;
      if (this.steps[k].start > t) j = k;
      else i = k;
    }
    const v = this.steps[i],
      d = t - v.start;
    out.x = v.x + d * v.n;
    out.z = v.z + d * v.m;
    return out;
  }
  at(t, out, lateral = 0, bank = 0, span = 1.18) {
    const a = this.raw(t - span, this.x0),
      b = this.raw(t + span, this.x1);
    this.raw(t, out);
    const dx = b.x - a.x,
      dz = b.z - a.z,
      len = hypot(dx, dz) || 1;
    const n = dx / len,
      m = dz / len;
    out.x -= m * lateral;
    out.z += n * lateral;
    out.n = n * cos(bank) - m * sin(bank);
    out.m = m * cos(bank) + n * sin(bank);
    return out;
  }
  project(p) {
    let best = Infinity,
      t = 0;
    for (const v of this.steps) {
      const u = p.x - v.x,
        w = p.z - v.z;
      const d = max(0, min(v.d, u * v.n + w * v.m));
      const q = (u - d * v.n) ** 2 + (w - d * v.m) ** 2;
      if (q < best) {
        best = q;
        t = v.start + d;
      }
    }
    return t;
  }
  gap(t, to) {
    return this.loop && t > to + this.length * 0.5 ? to + this.length - t : to - t;
  }
}
export const LANES = network.tracks.map((t) => new Lane(t));
export const JUNCTIONS = network.junctions.map(([x, z]) => ({ x, z }));
// Test SAT per le quattro direzioni dei due veicoli.
function apart(a, b, dx, dz, pad) {
  const lateral = abs(a.n * b.m - a.m * b.n),
    along = abs(a.n * b.n + a.m * b.m);
  return (
    abs(dx * a.n + dz * a.m) > a.hd + b.hd * along + b.hw * lateral + pad ||
    abs(dx * a.m - dz * a.n) > a.hw + b.hw * along + b.hd * lateral + pad
  );
}
export function contact(a, b, pad = 0.018) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  return !apart(a, b, dx, dz, pad) && !apart(b, a, dx, dz, pad);
}
function nearBody(a, p, pad = 0.33) {
  const x = p.x - a.x,
    z = p.z - a.z;
  return abs(x * a.n + z * a.m) < a.hd + pad && abs(x * a.m - z * a.n) < a.hw + pad;
}
const cfg = TRAFFIC;

export function doppler(delta) {
  return max(0.84, min(1.21, 343 / (343 + delta)));
}
export class Autista {
  constructor() {
    this.junctions = JUNCTIONS.map((p) => ({ ...p, owner: null }));
    this.pool = Array.from({ length: cfg.limit }, (_, serial) => ({
      serial,
      x: 0,
      y: 0,
      z: 0,
      disabled: true,
      look: {},
      future: {},
      test: {},
      axis: {},
      active: false,
      layer: 0,
      solid: true,
      pad: 0.224,
      material: 'Metallo',
      kind: 'traffic',
    }));
    this.reset();
  }
  reset() {
    for (const j of this.junctions) j.owner = null;
    for (const a of this.pool) {
      a.disabled = true;
      a.active = false;
    }
    this.time = 0;
    this.cool = 0;
    this.listener = null;
    this.fleet = [];
    this.journeys = 0;
    this.brakes = 0;
    this.parked = 0;
    this.passes = 0;
    this.yields = 0;
    this.seen = new Set();
    this.stepIn = 0;
  }
  start(seed, night = false) {
    this.reset();
    this.rng = stream(seed ^ 82723);
    this.night = night;
    const models = [
      'panda',
      'bici',
      'ape',
      'furgone',
      'motorino',
      'panda2',
      'trattore',
      'berlina',
      'bus',
      'camion',
      'panda',
      'motorino',
      'bici',
      'ape',
      'berlina',
      'furgone',
      'panda2',
      'motorino',
      'bici',
      'panda2',
      'panda',
      'ape',
    ];
    // Una prima vettura è già sulla provinciale quando si entra in partita.
    const at = LANES[1].project({ x: 68, z: -138 });
    this.spawn('panda', 1, at - 34 - this.rng() * 23);
    this.spawn('ape', 10, LANES[10].project({ x: 68, z: -138 }) - 64 - this.rng() * 20);
    for (let k = 2; k < (night ? cfg.earlyNight : cfg.day); k++)
      this.randomVehicle(models[(k + 1) % models.length]);
    this.onWave(night ? 1 : 0);
  }
  onWave(w) {
    this.wave = w;
    this.wanted = this.night
      ? Math.ceil(cfg.earlyNight * max(0, 1 - (w - 1) / (cfg.nightStop - 1)) ** 1.65)
      : cfg.day;
    let kept = 0;
    for (const a of this.fleet) {
      if (a.event || a.retire) continue;
      if (++kept > this.wanted) {
        a.retire = true;
        if (a.type !== 'motorino' && a.type !== 'bici' && a.type !== 'camion' && a.type !== 'bus') {
          if (a.park > 0) a.park = Infinity;
          else this.selectStop(a, true);
        }
      }
    }
  }
  randomVehicle(type) {
    const keys = Object.keys(VEHICLES);
    type ??= keys[Math.floor(this.rng() * keys.length)];
    const allowed = VEHICLES[type][3];
    for (let tries = 0; tries < 12; tries++) {
      const j = allowed[Math.floor(this.rng() * allowed.length)];
      const road = LANES[j],
        s = road.length * this.rng();
      if (this.time > 0 && this.listener && dist2(road.raw(s, {}), this.listener) < 121 ** 2) continue;
      const a = this.spawn(type, j, s);
      if (a) return a;
    }
  }
  passing(type, s) {
    const lanes = VEHICLES[type][3];
    let nearest = null,
      d = Infinity;
    for (const k of lanes) {
      const lane = LANES[k],
        t = lane.project(s);
      const gap = dist2(lane.raw(t, {}), s) + this.rng() * 132;
      if (gap < d) {
        nearest = { k, lane, t };
        d = gap;
      }
    }
    const { k, lane, t } = nearest;
    for (const d of [73, 88, 105, 122, 145, 177]) {
      if (!lane.loop && t < d) continue;
      const v = this.spawn(type, k, lane.fix(t - d), true);
      if (v) return v;
    }
  }
  selectStop(a, urgent = false) {
    a.toPark = Infinity;
    if (a.hd > 2.42 || a.type === 'bici' || a.type === 'motorino' || a.event) return;
    if (!urgent && this.rng() > cfg.parkingChance) return;
    let d = Infinity;
    for (const t of a.lane.stops) {
      const gap = a.lane.gap(a.progress, t);
      if (gap > 20 && gap < d && (urgent || this.rng() < 0.67)) {
        const occupied = this.fleet.some(
          (b) =>
            b !== a &&
            b.toPark !== Infinity &&
            dist2(b.lane.at(b.toPark, b.test, cfg.parkShift), a.lane.at(t, a.test, cfg.parkShift)) < 35,
        );
        if (!occupied) {
          d = gap;
          a.toPark = t;
        }
      }
    }
  }
  spawn(type, j, t, event = false) {
    const stats = VEHICLES[type];
    if (!stats || !stats[3].includes(j)) return;
    const a = this.pool.find((v) => !v.active);
    if (!a) return;
    const [length, width, speed] = stats,
      lane = LANES[j],
      p = lane.fix(t);
    lane.at(p, a);
    if (
      this.fleet.some((b) => dist2(a, b) < 10 ** 2) ||
      (this.listener && dist2(a, this.listener) < 9 ** 2)
    )
      return;
    Object.assign(a, {
      type,
      lane,
      track: j,
      progress: p,
      active: true,
      disabled: false,
      age: 0,
      velocity: speed * 0.67,
      y: 0,
      signal: 0,
      hw: width * 0.5,
      hd: length * 0.5,
      h:
        type === 'bus'
          ? 2.81
          : type === 'camion'
            ? 3.04
            : type === 'trattore'
              ? 2.67
              : type === 'furgone'
                ? 2.25
                : 1.45,
      radius: hypot(width, length) * 0.5,
      span: max(0.68, length * 0.38),
      speed: speed * (0.83 + 0.25 * this.rng()),
      sound: 0,
      offset: 0,
      turn: 0,
      retire: false,
      event,
      yielded: false,
      bias: 0,
      clock: 0,
      park: 0,
      stop: null,
      wait: 0,
      junction: null,
      slide: 0,
      travel: 0,
      lights: 0,
      beep: 0,
      skin: Math.floor(this.rng() * 9),
      hornDelay: 0,
      fright: 0,
      brake: false,
      blocked: 0,
      ready: false,
      out: false,
      toPark: Infinity,
      stuck: 0,
      door: null,
    });
    this.selectStop(a);
    this.fleet.push(a);
    this.seen.add(type);
    return a;
  }
  remove(a) {
    if (a.junction?.owner === a) a.junction.owner = null;
    a.active = false;
    a.disabled = true;
    this.fleet.splice(this.fleet.indexOf(a), 1);
  }
  cross(a, dt, v) {
    if (
      a.junction &&
      (dist2(a, a.junction) > 14 ** 2 ||
        a.travel - a.holdAt > 19 ||
        (a.stuck > 5.74 && a.travel > a.holdAt + 0.1))
    ) {
      if (a.junction.owner === a) {
        a.junction.owner = null;
        this.passes++;
      }
      a.junction = null;
    }
    let nearest = 18 + v * 0.5,
      p = null;
    for (const [id, t] of a.lane.joins) {
      const d = a.lane.gap(a.progress, t);
      if (d >= -a.hd && d < nearest) {
        nearest = d;
        p = this.junctions[id];
      }
    }
    if (!p) {
      a.stop = null;
      return v;
    }
    const front = nearest - a.hd - 5.384;
    v = min(v, 5.11 + max(0, front) * 0.373);
    const minor = a.lane.road !== 0;
    if (a.stop !== p) {
      a.stop = p;
      a.wait = minor ? 0.75 + this.rng() * 0.59 : 0;
    }
    if (front < 0.31 && a.velocity < 0.7) a.wait = max(0, a.wait - dt);
    if (
      p.owner &&
      a.n * p.owner.n + a.m * p.owner.m > 0.89 &&
      dist2(a, p) < dist2(p.owner, p) &&
      dist2(a, p.owner) < 144
    ) {
      p.owner.junction = null;
      p.owner = null;
    }
    const conflict =
      p.owner &&
      p.owner !== a &&
      p.owner.track !== a.track &&
      (a.n * p.owner.n + a.m * p.owner.m < 0.84 || dist2(p.owner, p) < dist2(a, p));
    if (front > -0.93 && (a.wait > 0 || conflict)) {
      if (front < 0.5 && !a.yielded) {
        this.yields++;
        a.yielded = true;
      }
      return min(v, sqrt(8 * max(0, front)));
    }
    if (front < 5 && !p.owner && !a.junction && a.stuck < 5.74) {
      p.owner = a;
      a.junction = p;
      a.holdAt = a.travel;
      a.yielded = false;
    }
    return v;
  }
  avoid(a, p, v, big = false, pad = 0.482) {
    const x = p.x - a.x,
      z = p.z - a.z;
    const u = x * a.n + z * a.m;
    const w = abs(x * a.m - z * a.n);
    if (u <= -0.24 || u > a.hd + cfg.reaction + v * 0.42 || w > a.hw + 5) return v;
    let r = pad,
      l = pad;
    if (big) {
      const parallel = abs(a.n * p.n + a.m * p.m),
        side = abs(a.n * p.m - a.m * p.n);
      r = p.hw * parallel + p.hd * side;
      l = p.hd * parallel + p.hw * side;
      if (a.n * p.n + a.m * p.m < -0.61) {
        if (a.stuck > 1.12 || a.bias > 0.176) return v;
        // Su una curva le proiezioni trasversali si sovrappongono anche quando le corsie divergono.
        if (w > r + a.hw - 0.09 || u < a.hd + 0.1) return v;
        const test = a.test;
        test.hd = a.hd;
        test.hw = a.hw;
        let risk = false;
        for (let d = 0.51; d <= min(u + 1.46, 9); d += 1.18) {
          a.lane.at(a.progress + d, test, a.slide + a.bias, 0, a.span);
          if (contact(test, p, 0.06)) {
            risk = true;
            break;
          }
        }
        if (!risk) return v;
      }
      if (parallel < 0.84 && a.junction?.owner === a && (u < l || a.stuck > 0.88)) return v;
      if (a.stuck > 2.53 && parallel < 0.813) return min(v, 0.89);
    }
    if (w > a.hw + r + 0.218) return v;
    if (!big) {
      const test = a.test;
      test.hw = a.hw;
      test.hd = a.hd;
      let risk = false;
      for (let d = 0.12; d < max(0.53, min(16, u + 0.74)); d += 0.49) {
        a.lane.at(a.progress + d, test, a.slide + a.bias, 0, a.span);
        if (nearBody(test, p, pad)) {
          risk = true;
          break;
        }
      }
      if (!risk) return v;
    }
    const gap = u - a.hd - l - 0.957;
    if (gap < 1.51 && !big) a.beep = max(a.beep, 0.3);
    return min(v, sqrt(max(0, 8.7 * gap)));
  }
  drive(a, dt, s, obstacles) {
    const lane = a.lane;
    a.age += dt;
    a.signal = max(0, a.signal - dt);
    if (a.park > 0) {
      if (a.park === Infinity) return;
      a.park -= dt;
      if (a.park > 0) return;
      if (this.fleet.some((p) => p !== a && dist2(p, a) < 16 ** 2)) {
        a.park = 1.84;
        return;
      }
      a.toPark = Infinity;
      a.out = true;
    }
    const stop = lane.gap(a.progress, a.toPark);
    let v = a.speed * (a.event && a.type === 'ape' ? 1.59 : 1);
    lane.at(a.progress + 8, a.look);
    const curve = 1 - a.n * a.look.n - a.m * a.look.m;
    v *= 1 - min(0.564, max(0, curve * 1.666));
    v = this.cross(a, dt, v);
    if (a.fright > 0) {
      a.fright = max(0, a.fright - dt);
      v = 0;
    }
    if (stop < 19 && stop >= -0.1) {
      v = min(v, sqrt(5.28 * max(0, stop)), 2.91 + stop * 0.19);
      a.signal = 0.38;
    }
    if (a.out) v = min(v, 3.784);
    if (s && s.layer === 0 && !s.indoor) v = this.avoid(a, s, v);
    let room = 0;
    for (const b of this.fleet)
      if (b !== a) {
        if (dist2(a, b) < 24 ** 2 && b.n * a.n + b.m * a.m < -0.56) {
          const u = (b.x - a.x) * a.n + (b.z - a.z) * a.m;
          if (u > -8) {
            const lateral = (b.x - a.x) * a.m - (b.z - a.z) * a.n;
            const margin = (a.hw + b.hw + 1.05 - lateral + a.bias + b.bias) * 0.55;
            if (lateral > -0.92)
              room = max(
                room,
                min(margin, a.hd > 2.44 ? 0.693 : a.track === 10 ? 0.585 : 0.73) * smooth((21 - u) / 8),
              );
          }
        }
        v = this.avoid(a, b, v, true);
      }
    let edge = 1;
    for (const [lo, hi, w] of lane.limits)
      if (a.progress >= lo - 1.7 && a.progress <= hi + 1.21) edge = min(edge, w);
    room = min(room, edge);
    const oldBias = a.bias;
    a.bias += min(1.146 * dt, max(-dt * 0.77, room - oldBias));
    if (!s || dist2(s, a) < 58 ** 2)
      for (const b of obstacles) {
        if (!b.disabled && !b.dead && !b.layer && !b.ghost) v = this.avoid(a, b, v, b.hw > 0);
      }
    const old = a.velocity;
    a.velocity = old + min(dt * 2.81, max(-dt * 6.8, v - old));
    if (v < old - 0.4) {
      if (!a.brake) this.brakes++;
      a.brake = true;
    } else a.brake = a.velocity < 0.21;
    const d = min(stop >= 0 ? stop : Infinity, dt * (old + a.velocity) * 0.5);
    if (stop < 0.042 && stop >= -0.001) {
      a.park = a.retire ? Infinity : cfg.parkDelay[0] + this.rng() * (cfg.parkDelay[1] - cfg.parkDelay[0]);
      a.velocity = 0;
      this.parked++;
      return;
    }
    let slide = a.slide,
      bank = 0;
    if (stop < 12 && stop >= 0) {
      slide = cfg.parkShift * smooth((12 - stop + d) / 12);
      bank = sin(PI * sat((12 - stop + d) / 12)) * 0.311;
    } else if (a.out) {
      slide = max(0, a.slide - d * 0.323);
      bank = -0.325 * sin((PI * slide) / cfg.parkShift);
      a.signal = 0.336;
      if (slide <= 0) a.out = false;
    }
    const offset = a.type === 'ape' && a.event ? min(0.145 * sin(a.age * 2.31), max(0, edge - a.bias)) : 0;
    const next = lane.at(a.progress + d, a.future, slide + offset + a.bias, bank, a.span);
    next.hw = a.hw;
    next.hd = a.hd;
    let halt = s && !s.layer && !s.indoor && nearBody(next, s, 0.42) && !nearBody(a, s, 0.39);
    for (const other of this.fleet)
      if (
        a !== other &&
        dist2(other, next) < (other.radius + a.radius + 0.26) ** 2 &&
        contact(next, other, 0.047)
      ) {
        halt = true;
        break;
      }
    if (halt) {
      a.velocity = 0;
      a.brake = true;
    }
    if (a.velocity < 0.12) a.stuck += dt;
    else a.stuck = 0;
    if (halt) {
      a.bias = oldBias;
      return;
    }
    a.turn = min(0.34, max(-0.34, ((a.n * next.m - a.m * next.n) / max(0.06, d)) * 2.64));
    a.n = next.n;
    a.m = next.m;
    a.x = next.x;
    a.z = next.z;
    a.slide = slide;
    a.progress = lane.fix(a.progress + d);
    a.travel += d;
    if (a.progress < d && lane.loop) {
      this.journeys++;
      this.selectStop(a);
    }
  }
  tick(dt, s, obstacles = []) {
    this.time += dt;
    this.listener = s;
    for (let j = this.fleet.length - 1; j >= 0; j--) {
      const a = this.fleet[j],
        far = dist2(a, s) > 134 ** 2;
      a.clock += dt;
      if (far && a.clock < cfg.distantTick) continue;
      const d = a.clock;
      a.clock = 0;
      this.drive(a, d, s, obstacles);
      const finished = !a.lane.loop && a.progress >= a.lane.length - 0.02;
      if (
        far &&
        a.park !== Infinity &&
        (finished ||
          (a.retire && a.toPark === Infinity && a.slide === 0) ||
          (a.event && a.age > 36) ||
          a.stuck > 12)
      ) {
        if (finished) this.journeys++;
        this.remove(a);
      }
    }
    if ((this.cool -= dt) <= 0) {
      this.cool = 1.76;
      if (this.fleet.filter((q) => !q.retire && !q.event).length < this.wanted) this.randomVehicle();
    }
  }
}
