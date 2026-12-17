import { vending, bell, supplies, stall, skylights } from './Arredi.js';
import { Model, group, V, lit, place, distance2 } from './Scena.js';
import { fixtures, location } from './Serramenti.js';
import { local, placeNear } from './InteractionManager.js';
import { signboard } from './Botteghe.js';
import { workShed } from './Rimesse.js';
import points from './luoghi.json' with { type: 'json' };
const { PI, abs, sin, cos, max, min, hypot, atan2 } = Math;
const down = [PI / 2, 0, 0],
  across = [0, 0, PI / 2],
  wood = 0x905938,
  iron = 0x454a47,
  brass = 0xbc8246,
  cream = 0xefe4c2;
export class Luoghi {
  constructor(c) {
    this.c = c;
    this.root = group(c.root, 'Luoghi di gioco');
    this.places = [];
    this.list = [];
    this.sheds = this.build('rimessa', 'Rimessa', 0.138, workShed, true);
    this.drinks = this.build('bibite', 'Gassosa', 0.019, vending, true);
    this.bells = this.build('campana', 'Campana', 0.019, bell, true);
    this.pallets = this.build('merce', 'Magazzino', 0, supplies);
    this.market = this.build('mercato', 'Mercato', 0, stall);
    this.roof = skylights(c, this.root);
    this.list.push(...this.roof);
  }
  build(key, name, h, fn, marked = false) {
    return points[key].map((data, i) => {
      const b = location(this.c, this.root, name, data, h);
      b.id = key + '-' + i;
      b.node.visible = false;
      fn(this.c, b, i);
      this.list.push(b);
      if (marked) this.places.push(b);
      return b;
    });
  }
  ceiling(s) {
    for (const a of this.sheds)
      if (distance2(s, a) < 11) {
        const [u, v] = local(a, s.x, s.z);
        if (abs(u) < 2.48 && abs(v) < 1.73) return a.y + 2.685;
      }
  }
  tick(dt, s) {
    const far = (this.c.low ? 65 : 122) ** 2;
    for (const b of this.list) {
      const active = (b.node.visible = b.layer === s.layer || (b.layer >= 0 && s.layer >= 0));
      if (!active) continue;
      const d = distance2(b, s);
      b.node.visible = !s.indoor && d < (b.radius2 || far) && !b.disabled;
      if (b.node.visible) b.animate?.(dt, s, d);
    }
  }
}
