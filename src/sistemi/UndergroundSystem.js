import { Rete, PIPE_EDGE } from './Rete.js';
import { Sottopasso } from './Sottopasso.js';
import { V, distance2 } from './Scena.js';
import { Ray } from 'three';
export class UndergroundSystem extends Rete {
  constructor(c) {
    super(c.level);
    this.c = c;
    const ray = new Ray(V(), V(0, -1, 0));
    for (const a of this.portals) {
      // Tiene conto delle lastre rialzate attorno al chiusino.
      for (let i = 0; i < 14; i++) {
        const x = a.x + 0.73 * Math.cos(i * 0.449),
          z = a.z + 0.73 * Math.sin(i * 0.449),
          y = c.level.alt(x, z);
        ray.origin.set(x, y + 0.44, z);
        const hit = c.level.hit(ray, 1);
        if (hit) a.top = Math.max(a.top, hit.point.y + 0.019);
      }
    }
    this.vis = new Sottopasso(c, this);
    this.reset();
  }
  reset() {
    for (const p of this.portals) {
      p.open = false;
      p.angle = 0;
    }
    this.clock = 0;
    this.fxIn = 6;
    this.splash = 0;
    this.vis.reset();
    this.visited = new Set();
  }
  open(s, p, manual = true) {
    if (s.climbing || s.action) return false;
    p.open = !p.open;
    if (manual) {
      s.action = { kind: 'lid', t: 0, duration: 0.91, world: V(p.x, p.top + 0.07, p.z + 0.598), portal: p };
      this.c.run.discover('Pozzo · ' + p.name);
    }
    this.c.foley.play('creak', p, 0.88, 0.69);
    this.c.foley.play('stepiron', p, 0.71, 0.69, 5, 0.62);
    this.c.game.zombies.director.signal(p, 22, 'botola', 2);
    return true;
  }
  blocked(x, z, pad = 0.29) {
    return !this.sector(x, z, pad);
  }
  line(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 2.5);
    for (let i = 1; i < n; i++)
      if (!this.sector(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, 0.08)) return false;
    return true;
  }
  tick(dt, s) {
    this.clock += dt;
    for (const p of this.portals) {
      const act = s.action;
      if (act?.portal === p && act.t < 0.24) continue;
      p.angle = Math.max(0, Math.min(1, p.angle + dt * (p.open ? 2.17 : -2.47)));
      if (act?.portal === p) {
        act.world.y = p.top + 0.08 + 1.31 * Math.sin(p.angle * 1.64);
        act.world.z = p.z - 0.711 + 1.31 * Math.cos(p.angle * 1.64);
      }
    }
    s.wading = false;
    if (s.layer >= 0 || s.climbing) return;
    const room = this.sector(s.x, s.z);
    if (!room) return;
    if (room.room && !this.visited.has(room.id)) {
      this.visited.add(room.id);
      this.c.run.discover('Sottosuolo · ' + room.name, room.kind === 'segreto');
      if (room.kind === 'segreto')
        this.c.loot?.prize({ x: room.x + 1.6, y: room.y, z: room.z + 0.6, layer: -1 }, 3);
    }
    s.wading = room.wet || room.kind === 'allagata';
    if ((this.splash -= dt) <= 0 && s.speed > 0.22 && s.wading) {
      this.splash = 0.36;
      this.c.foley.play('splash', null, 0.53, 0.95 + 0.25 * Math.cos(this.clock));
    }
    if ((this.fxIn -= dt) <= 0) {
      this.fxIn = 7 + this.c.rng() * 15;
      const position = V(s.x + Math.cos(this.clock) * 4, s.feet + 1, s.z + Math.sin(this.clock) * 6);
      this.c.foley.play(this.c.rng() < 0.5 ? 'rat' : 'stepiron', position, 0.61, 0.52 + this.c.rng());
      if (this.c.rng() < 0.46) this.c.emit('subtitle', { line: 'Passi oltre la volta…' });
    }
  }
  render(dt, s) {
    this.vis.draw(s, this.clock, dt);
  }
}
