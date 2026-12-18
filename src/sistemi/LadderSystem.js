import * as T from 'three';
import { profilo, quota } from '../fisica/Contorni.js';
import { pinza, puntiScala, calata } from '../moto/Passaggi.js';
import access from './accessi.json' with { type: 'json' };
import { Batch, V, group, Model, distance2, matte, lit } from './Scena.js';
const { PI, ceil, sin, cos, min, max, abs, atan2, hypot, round } = Math;
const { clamp, lerp, smoothstep } = T.MathUtils;
const style = ['Scala di servizio', 'Scala di legno', 'Scala antincendio', 'Impalcatura', 'Pozzo'];
const color = [0x819397, 0x946038, 0x9e4527, 0xc4ad75, 0x56635c];
function rung(type) {
  const m = new Model(),
    wood = type === 1,
    iron = type === 4 ? 0x344844 : 0x434745;
  if (wood) {
    m.box([0, 0, 0], [0.66, 0.055, 0.055], 0xc68b4d);
    m.box([0, 0.025, 0.011], [0.64, 0.012, 0.04], 0xe1b875);
  } else {
    m.pipe([-0.327, 0, 0], [0.327, 0, 0], 0.022, iron, 7);
    m.box([0, 0.019, 0.003], [0.5, 0.011, 0.033], 0xb1aea1);
  }
  for (const sign of [-1, 1]) {
    m.box([sign * 0.304, 0, 0], [0.058, 0.321, 0.07], color[type]);
    m.box([sign * 0.303, 0, 0.04], [0.019, 0.023, 0.019], iron);
  }
  return m;
}
function parapet(type) {
  const m = new Model(),
    c = color[type];
  for (const i of [-1, 1]) {
    const x = i * 0.32;
    m.pipe([x, -0.09, 0], [x, 0.86, 0], 0.031, c);
    m.pipe([x, 0.86, 0], [x, 0.95, -0.125], 0.031, c);
    m.pipe([x, 0.95, -0.125], [x, 0.91, -0.36], 0.031, c);
    m.pipe([x, 0.91, -0.36], [x, -0.055, -0.36], 0.029, c);
    m.pipe([x, 0.66, 0], [x, 0.815, 0], 0.034, 0xf0bc53);
  }
  return m;
}
function walk() {
  const m = new Model();
  for (let j = 0; j < 6; j++) {
    const x = j * 0.46;
    m.box([x, 0.0, -0.52], [0.45, 0.105, 1.73], j % 2 ? 0x6c7372 : 0x7e807a);
    for (let k = 0; k < 4; k++) m.box([x - 0.15 + k * 0.1, 0.056, -0.52], [0.02, 0.01, 1.61], 0x333c3b);
    if (!j || j === 5 || j === 3) {
      m.pipe([x, 0, 0.31], [x, 1.035, 0.31], 0.029, 0x80523d);
      m.pipe([x, -1.43, -1.12], [x, 0, 0.28], 0.046, 0x4b4c4a);
      m.pipe([x, -0.098, -1.3], [x, -0.098, 0.25], 0.046, 0x484d4c);
    }
  }
  for (const h of [1.03, 0.58, 0.19]) {
    m.pipe([-0.21, h, 0.31], [2.5, h, 0.31], 0.026, 0x9b5b36);
    m.pipe([2.3, h, 0.31], [2.3, h, -1.19], 0.026, 0x9b5b36);
  }
  return m;
}
function frame() {
  const m = new Model();
  for (const side of [-1, 1]) {
    const x = side * 1.53;
    m.pipe([x, 0, 0.58], [x, 2, 0.58], 0.04, 0x737874);
    m.pipe([x, 0, -0.32], [x, 2, -0.32], 0.04, 0x737874);
    m.pipe([x, 0, 0.58], [x, 0, -0.32], 0.032, 0xb68035);
    m.box([x * 0.64, 0.018, 0], [1.13, 0.093, 1.2], 0x877860);
    m.pipe([x * 0.28, 0, 0.58], [x * 0.28, 1, 0.58], 0.021, 0xc18432);
    m.pipe([x, 1, 0.58], [x * 0.28, 1, 0.58], 0.028, 0xc18432);
    m.pipe([x, 0.1, 0.58], [x * 0.28, 1, 0.58], 0.02, 0x59666d);
  }
  return m;
}
function bridge() {
  const m = new Model();
  for (let j = 0; j < 12; j++)
    m.box([0, -0.04, (j - 5.5) / 12], [1.24, 0.08, 0.08], j % 3 ? 0x936a40 : 0xa98553);
  for (const x of [-0.55, 0.55]) {
    m.box([x, -0.11, 0], [0.095, 0.15, 1], 0x424e50);
    for (const z of [-0.48, 0, 0.48]) m.box([x, 0.45, z], [0.06, 0.93, 0.015], 0x5f5a4f);
    for (const y of [0.51, 0.92]) m.box([x, y, 0], [0.052, 0.051, 1], 0xc4a561);
  }
  return m;
}
const grip = (x = 0, y = 0, z = 0) => ({ left: V(x, y, z), right: V(x, y, z), openL: 0, openR: 0 });
export class LadderSystem {
  constructor(ctx, underground) {
    this.c = ctx;
    this.roofs = ctx.engine.roofs;
    this.root = group(ctx.root, 'Accessi in quota');
    this.list = [];
    this.outdoor = [];
    this.lids = [];
    if (!ctx.engine.simulation) {
      this.rungs = color.map((_, t) => new Batch(this.root, rung(t), 1200));
      this.tips = color.map((_, t) => new Batch(this.root, parapet(t), 40));
      this.brackets = new Batch(
        this.root,
        new Model().box([0, 0, -0.26], [0.053, 0.069, 0.55], 0x404744),
        740,
      );
      this.reflect = new Batch(
        this.root,
        new Model().box([0, 0, 0.042], [0.065, 0.093, 0.015], 0xf5c575),
        240,
        lit,
      );
      this.balcony = new Batch(this.root, walk(), 40);
      this.staging = new Batch(this.root, frame(), 77);
      this.bridge = new Batch(this.root, bridge(), 32);
    }
    this.bridges = [];
    this.hands = grip();
    this.plants = pinza();
    this.monta(ctx, access.scale, access.ponti);
    for (const a of underground.portals) {
      const { x, z, y, top, id } = a;
      const lo = { x, z: z + 0.78, y, layer: -1 },
        hi = { x, z: z + 1.23, y: ctx.level.alt(x, z + 1.23), layer: 0 };
      const ladder = this.make(id, 4, 0, 1, x, z - 0.44, lo, hi, top);
      ladder.portal = a;
      a.ladder = ladder;
      this.lids.push(ladder);
    }
  }
  monta(ctx, scale, ponti) {
    for (const [x, z, n, m, type, id] of scale) {
      const len = hypot(n, m),
        nx = n / len,
        nz = m / len;
      const lo = { x: x + nx * 1.3, z: z + nz * 1.3, layer: 0 },
        hi = { x: x - nx * 0.92, z: z - nz * 0.92, layer: 1 };
      lo.y = ctx.level.alt(lo.x, lo.z);
      hi.y = this.roofs.tile(hi.x, hi.z) + 0.04;
      if (!Number.isFinite(hi.y) || hi.y - lo.y < 1.85) continue;
      // Lascia libero un appoggio intero anche sulle falde a ridosso
      // della parete laterale del corpo adiacente.
      const mappa = ctx.engine.contorni;
      if (mappa) {
        for (const d of [0, 0.28, -0.28, 0.455, -0.455, 0.708, -0.708]) {
          const u = hi.x + d * nz,
            v = hi.z - d * nx,
            Y = this.roofs.tile(u, v) + 0.04;
          if (!(abs(Y - hi.y) < 0.395)) continue;
          if (
            mappa
              .zona(u, v)
              .some((o) => profilo(o, u, v, 0.236) && quota(o, u, v) > Y + 0.088 && o.y < Y + 1.67)
          )
            continue;
          hi.x = u;
          hi.z = v;
          hi.y = Y;
          break;
        }
      }
      const a = this.make(id, type, nx, nz, x + nx * 0.55, z + nz * 0.55, lo, hi);
      this.outdoor.push(a);
      if (type === 2 || type === 3) {
        const sx = x + n * 0.85 + nz * 1.15,
          sz = z + m * 0.85 - nx * 1.15;
        const room = ctx.level.blocked(sx, sz);
        if (!room) {
          a.platform = true;
          this.roofs.deck(
            a.x + nz * 1.15 - nx * 0.52,
            a.z - nx * 1.15 - nz * 0.52,
            hi.y,
            nx,
            nz,
            2.74,
            1.73,
          );
        }
      }
    }
    for (const [x, z, ex, ez] of ponti) {
      const dx = ex - x,
        dz = ez - z,
        d = hypot(dx, dz),
        h = this.roofs.tile(x, z),
        end = this.roofs.tile(ex, ez);
      if (!Number.isFinite(h + end) || abs(h - end) > 1) continue;
      const deck = this.roofs.deck(
        x + dx / 2,
        z + dz / 2,
        (h + end) * 0.5 + 0.105,
        dx / d,
        dz / d,
        1.22,
        d + 0.25,
        (end - h) / d,
      );
      this.bridges.push(deck);
    }
  }
  make(id, type, n, m, x, z, lo, hi, cap = hi.y) {
    const height = cap - lo.y,
      count = ceil(height / 0.315);
    const a = {
      id,
      type,
      n,
      m,
      x,
      z,
      angle: atan2(n, m),
      base: lo.y,
      cap,
      lo,
      hi,
      height,
      count,
      gap: height / count,
      name: style[type],
    };
    this.list.push(a);
    return a;
  }
  reset() {
    for (const a of this.list) a.next = -1;
    this.active = null;
    this.past = -1;
    this.near = null;
    this.used = null;
  }
  cancel(s) {
    this.reset();
    s.grips = s.rungs = null;
    s.climbing = false;
    s.autoDescend = false;
    s.mantle = 0;
  }
  nearest(s, maxDist = 1.92) {
    let d = maxDist * maxDist,
      result;
    for (const a of this.list) {
      const end = s.layer === a.lo.layer ? a.lo : s.layer === a.hi.layer ? a.hi : null;
      if (!end || abs(s.feet - end.y) > 1.28) continue;
      const h = distance2(end, s);
      if (h >= d) continue;
      if (a.portal && s.layer === 0 && distance2(s, a.portal) > 2.35 ** 2) continue;
      result = a;
      d = h;
    }
    return result;
  }
  attach(s, a) {
    if (!a || s.climbing || s.action || s.vault > 0.01) return false;
    const goingUp = s.layer === a.lo.layer;
    if (a.portal && !a.portal.open && goingUp) this.c.under.open(s, a.portal, false);
    this.active = a;
    this.move = 0;
    this.fast = false;
    this.used = a;
    this.mode = 'enter';
    this.up = goingUp;
    this.u = 0;
    this.past = -1;
    this.from = { x: s.x, z: s.z, y: s.feet, angle: s.yaw, pitch: s.pitch };
    this.height = goingUp ? 0 : a.height - 1.19;
    this.holdX = a.x + a.n * 0.476;
    this.holdZ = a.z + a.m * 0.476;
    s.climbing = true;
    s.onGround = false;
    s.grips = s.rungs = null;
    s.hidden = false;
    s.posture = s.sprint = s.ads = s.slide = s.vx = s.vz = s.vertical = 0;
    s.reload = -1;
    s.inspect = 0;
    this.c.foley.play(a.type === 1 ? 'creak' : 'stepiron', null, 0.57, 0.75);
    return true;
  }
  detach(s, jump = false) {
    if (!s.climbing || !this.active) return;
    this.jumpOff = jump;
    this.mode = 'detach';
  }
  step(s, k, dt) {
    const a = this.active;
    if (!a) {
      this.cancel(s);
      return 'ground';
    }
    const c = this.c;
    if (!k.interact || k.forward) s.autoDescend = false;
    const f = +!!k.forward - +!!(k.back || s.autoDescend);
    const side = +!!k.right - +!!k.left;
    if (this.mode === 'detach') {
      if (a.portal && s.feet > a.lo.y + 1.4) {
        this.exit(s, s.feet > a.cap - 1.42);
      } else {
        s.vx = (a.n * 0.81 + side * a.m) * (this.jumpOff ? 4.3 : 2);
        s.vz = (a.m * 0.81 - side * a.n) * (this.jumpOff ? 4.3 : 2);
        s.vertical = this.jumpOff ? 4.12 : -0.2;
        s.layer = a.lo.layer;
        this.cancel(s);
        c.audio.play('jump');
        return 'air';
      }
    }
    if (this.mode === 'enter') {
      this.u = min(1, this.u + dt / 0.43);
      const t = smoothstep(this.u, 0, 1);
      s.x = lerp(this.from.x, this.holdX, t);
      s.z = lerp(this.from.z, this.holdZ, t);
      s.feet = lerp(this.from.y, a.base + this.height, t);
      const to = atan2(-a.n, a.m) - this.from.angle;
      s.yaw = this.from.angle + t * atan2(sin(to), cos(to));
      s.pitch = lerp(this.from.pitch, this.up ? -0.217 : -0.69, t);
      s.mantle = sin(PI * t);
      if (this.u === 1) {
        this.mode = 'hold';
        s.mantle = 0;
        s.layer = a.lo.layer;
      }
    } else if (this.mode === 'hold') {
      this.move = f;
      this.fast = !!k.sprint;
      const speed = (k.sprint ? (f < 0 ? 4.91 : 2.79) : 1.84) * (1 + 0.17 * c.run.lv.climb);
      this.height = clamp(this.height + f * dt * speed, 0, a.height - 1.09);
      s.feet = a.base + this.height;
      const beat = round(this.height / a.gap);
      if (this.past !== beat) {
        this.past = beat;
        c.foley.play(a.type === 1 ? 'creak' : 'stepiron', null, 0.36, 0.86 + 0.18 * (beat % 2));
        c.game.zombies.director.signal(
          { x: s.x, z: s.z, feet: s.feet, layer: s.layer, scala: a, sale: f > 0 },
          11,
          'scala',
          0.67,
        );
      }
      s.x = this.holdX + a.m * 0.018 * sin((PI * this.height) / a.gap);
      s.z = this.holdZ - a.n * 0.018 * sin((PI * this.height) / a.gap);
      if (f > 0 && this.height >= a.height - 1.096) this.exit(s, true);
      else if (f < 0 && this.height <= 0.01) this.exit(s, false);
    } else if (this.mode === 'exit') {
      this.u = min(1, this.u + dt / (this.up ? 0.63 : 0.34));
      const q = this.up ? a.hi : a.lo,
        t = smoothstep(this.u, 0, 1);
      s.mantle = sin(PI * t);
      const v = smoothstep(this.u, this.up ? 0.25 : 0, 1);
      s.x = lerp(this.from.x, q.x, v);
      s.z = lerp(this.from.z, q.z, v);
      s.feet = lerp(this.from.y, q.y, t) + s.mantle * (this.up ? 0.58 : 0.09);
      if (this.up) s.pitch = lerp(this.from.pitch, -0.13, t);
      if (this.u === 1) {
        s.layer = q.layer;
        s.groundY = s.feet = q.y;
        s.land = 0.52;
        s.onGround = true;
        s.airJumps = s.glideTime = 0;
        c.run.discover(
          a.portal
            ? (this.up ? 'Uscita · ' : 'Cunicolo · ') + a.portal.name
            : a.id === '103761'
              ? 'Sopra il Valeri'
              : a.id === '104405'
                ? 'Sopra il Jimmy'
                : a.id === '104453'
                  ? 'Sopra l’Edicola'
                  : 'Tetti · settore ' +
                    String.fromCharCode(65 + Math.floor((a.hi.x + 1000) / 100)) +
                    String(1 + Math.floor((a.hi.z + 850) / 100)).padStart(2, '0'),
        );
        c.audio.play('land', { intensity: 0.52, material: 'Pietre' });
        this.cancel(s);
        return 'ground';
      }
    }
    s.groundY = a.base;
    if (a.portal && s.feet < a.cap - 0.66) s.layer = -1;
    return 'climbing';
  }
  exit(s, up) {
    this.from = { x: s.x, z: s.z, y: s.feet, pitch: s.pitch };
    this.up = up;
    this.u = 0;
    this.mode = 'exit';
  }
  pose(s, cam) {
    const a = this.active;
    if (!a) {
      s.grips = s.rungs = null;
      return;
    }
    const yaw = Math.PI - s.yaw;
    const r = (s.rungs = puntiScala(
      this.plants,
      a,
      this.mode,
      this.height,
      this.u,
      this.up,
      this.move,
      this.fast,
      yaw,
    ));
    s.grips = r.on > 0.001 ? calata(this.hands, r, cam) : null;
  }
  draw(s) {
    const cam = this.c.engine.cam;
    const limit = Math.cos(
      Math.min(
        1.58,
        Math.atan(Math.tan((cam.fov * PI) / 360) * cam.aspect) + Math.abs(s.pitch) * 0.91 + 0.09,
      ),
    );
    const range = this.c.low ? 57 : 95,
      dx = sin(s.yaw),
      dz = -cos(s.yaw);
    for (const a of this.list) {
      const d = distance2(a, s);
      if (d > range * range || (d > 100 && (a.x - s.x) * dx + (a.z - s.z) * dz + 5 < limit * Math.sqrt(d)))
        continue;
      if (a.portal && !a.portal.open && s.layer === 0) continue;
      if (!a.portal && s.layer < 0 && !s.climbing) continue;
      const { n, m, x, z, angle: t, base, cap, gap, count, type } = a;
      for (let i = 0; i < count; i++) {
        this.rungs[type].at(x, base + (i + 0.5) * gap, z, t, 1, gap / 0.321, 1);
        if (i % 5 === 1 && !a.portal)
          for (const j of [-1, 1])
            this.brackets.at(x + j * 0.297 * m, base + (i + 0.5) * gap, z - j * 0.297 * n, t);
      }
      if (!a.portal) {
        this.tips[type].at(x, cap, z, t);
        for (const j of [-1, 1]) {
          this.reflect.at(x + m * j * 0.31, base + 1.43, z - n * j * 0.31, t);
          this.reflect.at(x + m * j * 0.31, cap + 0.59, z - n * j * 0.31, t);
        }
        if (a.platform) this.balcony.at(x, cap - 0.05, z, t);
        if (type === 3) {
          const num = ceil(a.height / 2);
          for (let i = 0; i < num; i++)
            this.staging.at(x, base + (i * a.height) / num, z, t, 1, a.height / num / 2, 1);
        }
      }
    }
    for (const d of this.bridges)
      if (distance2(s, d) < range * range) {
        this.bridge.at(d.x, d.y, d.z, atan2(d.n, d.m), 1, 1, d.hl * 2, -Math.atan(d.rise));
      }
    for (const b of [
      ...this.rungs,
      ...this.tips,
      this.balcony,
      this.brackets,
      this.staging,
      this.reflect,
      this.bridge,
    ])
      b.flush();
  }
}
