import { Batch, Model, group, distance2, V } from './Scena.js';
import { box, lid, cellId, candidates } from './LootDistributionManager.js';
import { stream, RANDOM } from './bilanciamento.js';
const { PI, cos, sin, min, max, abs } = Math;
function silk() {
  const m = new Model();
  for (let i = 0; i < 12; i++) {
    const dot = (r, y, k) => [r * sin((PI * k) / 6), y, r * cos((PI * k) / 6)];
    const tint = i % 2 ? 0xffb040 : 0xf3f2da;
    const a = dot(0.91, 1.612, i),
      b = dot(0.91, 1.612, i + 1);
    const u = dot(0.72, 2.07, i),
      v = dot(0.72, 2.07, i + 1);
    for (const sign of [-1, 1]) {
      if (sign > 0) m.quad(a, b, v, u, tint).tri(u, v, [0, 2.24, 0], tint);
      else m.quad(b, a, u, v, tint).tri(v, u, [0, 2.24, 0], tint);
    }
    if (i % 2 === 0) m.pipe(dot(0.219, 0.26, i), a, 0.012, 0xebcda6, 5);
  }
  return m;
}
export class Rifornimenti {
  constructor(c) {
    this.c = c;
    this.root = group(c.root, 'La consegna');
    this.box = new Batch(this.root, box(), 4);
    this.lid = new Batch(this.root, lid(), 4);
    this.canopy = new Batch(this.root, silk(), 4);
    this.boxes = [];
    this.food = Array.from({ length: 57 }, () => ({ p: V(), active: false }));
  }
  reset() {
    this.boxes.length = 0;
    for (const m of this.food) m.active = false;
    this.box.flush();
    this.lid.flush();
    this.canopy.flush();
  }
  start() {
    this.reset();
    this.rng = stream(this.c.seed ^ 17578);
  }
  ground(x, z) {
    const c = this.c;
    if (x < -993 || x > 993 || z < -844 || z > 944 || c.level.blocked(x, z)) return null;
    const a = { x, z, y: c.level.alt(x, z), layer: 0 };
    const y = c.engine.roofs.roof(x, z);
    if (
      (Number.isFinite(y) && y > a.y + 0.7) ||
      c.props.ceiling(a) ||
      c.under.portals.some((p) => distance2(a, p) < 2.1)
    )
      return null;
    if (
      this.boxes.some((p) => distance2(p, a) < 5) ||
      c.loot.all.some((p) => !p.taken && distance2(p, a) < 3)
    )
      return null;
    for (const [dx, dz] of [
      [0, 0],
      [0, 0.54],
      [0, -0.54],
      [0.54, 0],
      [-0.54, 0],
    ]) {
      if (
        c.interactions.pathBlocked(x + dx, z + dz, 0) ||
        c.level.blocked(x + dx, z + dz) ||
        abs(c.level.alt(x + dx, z + dz) - a.y) > 0.176
      )
        return null;
    }
    return a;
  }
  spot(x, z) {
    // Le zone più dense possono avere aggetti. In quel caso scegli una delle
    // postazioni libere della cella prima di rinunciare al lancio.
    for (let k = 0; k < 48; k++) {
      const r = k * 0.229,
        u = k * 2.39996;
      const p = this.ground(x + r * sin(u), z + r * cos(u));
      if (p) return p;
    }
    const i = cellId(x, z);
    if (i < 0 || i > 359) return;
    for (const p of candidates(i).sort((a, b) => distance2(a, { x, z }) - distance2(b, { x, z }))) {
      if (distance2(p, { x, z }) > 27 * 27) continue;
      const valid = this.ground(p.x, p.z);
      if (valid) return valid;
    }
  }
  drop(x, z, y, tier) {
    const a = this.spot(x, z);
    if (!a || this.boxes.length >= 4) return;
    this.boxes.push({ ...a, tier, bottom: a.y, y: max(y, a.y + 8), age: 0 });
    return true;
  }
  rain(s) {
    const { rng, c } = this;
    const a = this.food.find((f) => !f.active);
    if (!a) return;
    const yaw = s.yaw + (rng() - 0.5) * 3.7,
      r = 1.36 + rng() * 13.9;
    const x = s.x + sin(yaw) * r,
      z = s.z - cos(yaw) * r;
    a.p.set(x, s.feet + 12.5 + rng() * 6, z);
    a.bottom = max(
      c.level.alt(x, z),
      c.engine.roofs.roof(x, z) || -Infinity,
      c.props.ceiling(a.p) || -Infinity,
    );
    a.yaw = rng() * PI;
    a.spin = 2.25 + rng() * 3.88;
    a.speed = 5 + rng() * 4;
    a.key = ['pizza', 'pane', 'schiaccio', 'filone', 'pecorino'][Math.floor(rng() * 5)];
    a.active = true;
  }
  tick(dt, s) {
    const { c } = this;
    this.root.visible = s.layer >= 0 && !s.indoor;
    for (let k = this.boxes.length - 1; k >= 0; k--) {
      const a = this.boxes[k];
      a.age += dt;
      a.y -= dt * (a.tier === 3 ? 6.8 : 5.1);
      if (a.y <= a.bottom) {
        this.boxes.splice(k, 1);
        if (c.coop) continue;
        const b = this.ground(a.x, a.z) || this.spot(a.x, a.z);
        if (!b) continue;
        c.loot.prize(b, a.tier);
        c.foley.play('creak', b, 0.9, 0.56, 12);
        c.game.zombies.director.signal(b, 17, 'consegna', 1.38);
        if (this.root.visible) {
          c.fx.ring(b, 1.92, 0xffcb44);
          c.emit('subtitle', {
            line: 'Rifornimento a terra   /   ' + Math.round(Math.sqrt(distance2(s, b))) + ' m',
          });
        }
        continue;
      }
      const yaw = a.age * 0.533,
        x = a.x + 0.31 * sin(a.age * 1.873) * min(1, a.y - a.bottom),
        y = a.y;
      this.box.at(x, y, a.z, yaw);
      this.lid.at(x - 0.212 * sin(yaw), y + 0.35, a.z - 0.212 * cos(yaw), yaw);
      this.canopy.at(x, y, a.z, yaw);
    }
    this.box.flush();
    this.lid.flush();
    this.canopy.flush();
    for (const f of this.food)
      if (f.active) {
        f.p.y -= dt * f.speed;
        f.yaw += f.spin * dt;
        if (f.p.y < f.bottom + 0.07) {
          f.active = false;
          if (!c.low && this.root.visible)
            for (let i = 0; i < 3; i++) c.fx.piece(f.p, 0xffdd74, 1, 0.055, 0.381);
        } else if (this.root.visible)
          c.fx.flying[f.key].at(f.p.x, f.p.y, f.p.z, f.yaw, 1.48, 1.48, 1.48, 0.6 * f.yaw, f.yaw * 0.23);
      }
  }
}
