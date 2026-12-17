import { Group, Vector3 } from 'three';
import { ambiente } from './Spazio.js';
import { LadderSystem } from '../src/sistemi/LadderSystem.js';
import { InteractionManager } from '../src/sistemi/InteractionManager.js';
import { Rete } from '../src/sistemi/Rete.js';
const { abs, sin, cos, max } = Math;
class Fogna extends Rete {
  blocked(x, z, pad = 0.29) {
    return !this.sector(x, z, pad);
  }
  line(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2.5);
    for (let i = 1; i < n; i++)
      if (!this.sector(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.08)) return false;
    return true;
  }
  hit(ray, limit) {
    for (let d = 0.02; d < limit; d += 0.094) {
      const x = ray.origin.x + ray.direction.x * d,
        z = ray.origin.z + ray.direction.z * d;
      const h = this.floor(x, z),
        y = ray.origin.y + ray.direction.y * d;
      if (y >= h && y <= h + 3.22) continue;
      const normal = Number.isFinite(h)
        ? new Vector3(0, y < h ? 1 : -1, 0)
        : ray.direction.clone().negate();
      return { distance: d, point: new Vector3(x, y, z), normal, material: 'Pietre' };
    }
    return null;
  }
}
export class Mondo {
  constructor(sim) {
    Object.assign(this, ambiente());
    this.sim = sim;
    this.root = new Group();
    this.under = new Fogna(this.level);
    this.events = { gravity: 1 };
    this.game = sim.game;
    this.ladders = new LadderSystem(this, this.under);
    this.interactions = new InteractionManager(this);
  }
  hit(c, r, d) {
    const underground = r.origin.y < this.level.alt(r.origin.x, r.origin.z) - 1.5;
    const wall = underground ? this.under.hit(r, d) : this.level.hit(r, d);
    return this.interactions.raycast(r, wall?.distance ?? d) || wall;
  }
  advance(dt) {
    for (const p of this.under.portals)
      p.angle = Math.max(0, Math.min(1, p.angle + (p.open ? 2.17 : -2.47) * dt));
  }
  packet() {
    return {};
  }
  use() {}
}
