import * as T from 'three';
import { RUN } from './bilanciamento.js';
import { Batch, lit } from './Scena.js';

const { hypot, sin, max, min } = Math;
const color = { common: 0x75ebdc, special: 0xb5f1ff, elite: 0xc68bff, boss: 0xffcf63 };
export class Esperienza {
  constructor(c) {
    this.ctx = c;
    this.orbs = Array.from({ length: RUN.xpLimit }, () => ({ live: false }));
    this.core = new Batch(c.root, new T.OctahedronGeometry(1), RUN.xpLimit, lit, true);
    this.glass = new Batch(
      c.root,
      new T.OctahedronGeometry(1),
      RUN.xpLimit,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      true,
    );
    this.time = 0;
    this.tap = 0;
  }
  reset() {
    for (const v of this.orbs) v.live = false;
    this.core.flush();
    this.glass.flush();
    this.time = this.tap = 0;
  }
  drop(info) {
    const a = this.orbs.find((a) => !a.live) ?? this.orbs.reduce((a, b) => (a.age > b.age ? a : b));
    Object.assign(a, {
      x: info.x,
      z: info.z,
      y: info.y,
      layer: info.layer || 0,
      kind: info.kind,
      value: info.xp,
      live: true,
      size: info.kind === 'boss' ? 0.146 : info.kind === 'elite' ? 0.115 : 0.092,
      angle: this.time * 7,
      age: 0,
      picked: false,
    });
    return a;
  }
  tick(dt, s) {
    const c = this.ctx,
      r = c.run;
    this.time += dt;
    this.tap -= dt;
    let xp = 0;
    for (const a of this.orbs) {
      if (!a.live) continue;
      if ((a.age += dt) > RUN.xpLife) {
        a.live = false;
        continue;
      }
      const x = s.x - a.x,
        z = s.z - a.z,
        y = s.feet - a.y;
      if (
        !c.coop &&
        !a.picked &&
        a.layer === s.layer &&
        a.age > 0.12 &&
        Math.abs(y) < 2.3 &&
        x * x + z * z < r.magnet ** 2
      ) {
        a.picked = true;
      }
      if (a.picked) {
        const d = hypot(x, y + 0.8, z),
          k = min(1, (dt * max(12, 5 * d) * (1 + 0.2 * r.lv.campo)) / max(0.01, d));
        a.x += x * k;
        a.z += z * k;
        a.y += (y + 0.8) * k;
        if (d < 0.52) {
          xp += r.gain(a.value, a.kind !== 'boss');
          if (r.syn.spuntino) r.heal(8);
          a.live = false;
          continue;
        }
      }
      if (x * x + z * z > 63 ** 2) continue;
      const h = a.y + 0.32 + 0.051 * sin(a.angle + 3.2 * this.time) + max(0, 0.6 - a.age) * 1.04;
      const scale = a.size * min(1, a.age * 7, (RUN.xpLife - a.age) * 0.5),
        tint = color[a.kind] ?? color.common;
      this.core.at(a.x, h, a.z, this.time * 2, scale, scale * 1.35, scale, 0, 0, tint);
      this.glass.at(a.x, h, a.z, -this.time, scale * 1.71, scale * 2, scale * 1.71, 0.35, 0.2, tint);
    }
    if (xp) {
      c.emit('xp', { xp, sound: this.tap <= 0 });
      if (this.tap <= 0) this.tap = 0.074;
    }
    this.core.flush();
    this.glass.flush();
  }
}
