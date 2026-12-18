import { Vector3 } from 'three';
import { EVENTI } from '../dispensa/Sagre.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
const { min, max } = Math;
const vector = (v) => (v ? new Vector3(...v) : null);
// Il disegno interpola i dati del server. Un cambio di direzione (rimbalzo)
// non provoca una seconda esplosione da una simulazione locale del colpo.
export class Traiettorie {
  constructor(rep) {
    this.rep = rep;
    this.c = rep.c;
    this.shots = [];
    this.zones = [];
    this.map = new Map();
    this.feste = [];
    this.attese = [];
    this.stati = new Map();
    this.sequence = 0;
    this.catastrophe = 0;
    this.personal = 0;
  }
  packet(m) {
    const pack = m.flights;
    if (!pack) return;
    const [moving, fields, flashes] = pack;
    if (m.full) this.map.clear();
    for (const row of moving) {
      const [id, item] = row;
      let v = this.map.get(id);
      if (!v) {
        const tool = EQUIPMENT[item];
        v = {
          id,
          key: tool.key,
          tool,
          live: true,
          pos: new Vector3(),
          dir: new Vector3(),
          velocity: new Vector3(),
          samples: [],
        };
        this.map.set(id, v);
      }
      v.expire = Infinity;
      v.samples.push([m.at, row]);
      if (v.samples.length > 9) v.samples.shift();
      v.seen = m.n;
    }
    for (const q of this.map.values()) if (q.seen !== m.n) q.expire = min(q.expire, m.at);
    if (fields) {
      const [areas, gas, show, [manifestazioni, cadute, stati] = [[], [], []]] = fields;
      this.stati.clear();
      for (let i = 0; i < stati.length; i += 2) this.stati.set(stati[i], stati[i + 1]);
      this.feste = manifestazioni.map(([id, item, x, y, z, dx, dz, until, seed]) => {
        const w = EQUIPMENT[item];
        return {
          id,
          w,
          key: w.key,
          pos: new Vector3(x, y, z),
          dir: new Vector3(dx, 0, dz).normalize(),
          life: EVENTI[w.key][0],
          until,
          seed,
        };
      });
      this.attese = cadute.map(([id, x, y, z, life, until]) => ({
        id,
        pos: new Vector3(x, y, z),
        life,
        until,
        w: EQUIPMENT.find((a) => a.key === 'sagra'),
      }));

      this.zones = areas.map(([id, kind, x, y, z, r, life, until]) => ({
        id,
        kind,
        pos: new Vector3(x, y, z),
        r,
        life,
        until,
      }));
      this.rep.z.ai.patches = gas.map(([id, x, y, z, r, layer, until]) => ({
        id,
        x,
        y,
        z,
        r,
        layer,
        until,
      }));
      this.show = show;
      if (show) {
        const [, x, y, z, angle] = show;
        this.c.fx.angle = angle;
        this.c.fx.anchor = new Vector3(x, y, z);
      }
    }
    for (const [seq, k, id, item, from, to, n, color, key] of flashes) {
      if (seq <= this.sequence) continue;
      this.sequence = seq;
      const start = vector(from),
        end = vector(to);
      const tool = EQUIPMENT[item];
      if (
        id === this.rep.net.me &&
        k === 'trace' &&
        this.muzzle &&
        this.muzzle.distanceToSquared(start) < 3
      )
        start.copy(this.muzzle);
      this.c.fx.shock(k, {
        pos: start,
        start,
        end,
        normal: end,
        dir: end,
        n,
        tool,
        key: key || tool.key,
        color: color ?? tool.color,
      });
    }
  }
  event(k, d) {
    const c = this.c,
      own = d.id === this.rep.net.me;
    if (['siren', 'mito', 'zoccolo', 'mortadella', 'blast', 'bounce'].includes(k)) {
      const data = { ...d, pos: vector(d.pos) };
      // Posizione e traiettoria dell'aereo arrivano nello scatto successivo.
      if (k === 'mito') data.tool = EQUIPMENT.find((w) => w.key === d.key);
      if (k === 'siren' || k === 'mito') c.gui?.event(k, data);
      c.foley.emit(k, data);
      c.fx.shock(k, data);
      return;
    }
    if (['shield', 'dodge', 'dash', 'slide', 'fall', 'synergy'].includes(k)) {
      if (own) {
        c.foley.emit(k, d);
        if (k === 'shield' || k === 'fall') c.risposta.subisci(d, k);
        if (k === 'synergy' || k === 'shield') c.gui.event(k, d);
      }
      const q = this.rep.members.get(d.id)?.last;
      if (!q || k === 'fall') return;
      const loc = new Vector3(q.x, q.y + 0.08, q.z);
      if (!own && (k === 'slide' || k === 'dash'))
        c.foley.play('jet', loc, 0.47, k === 'dash' ? 1.43 : 0.71);
      if (k !== 'slide')
        c.fx.ring(loc, k === 'synergy' ? 2.7 : 1.35, k === 'synergy' ? 0xfbc759 : 0x93cfeb, 0.47);
    }
  }
  frame(time) {
    const now = this.rep.sky.now;
    this.shots.length = 0;
    for (const [id, v] of this.map) {
      if (v.expire <= time) {
        this.map.delete(id);
        continue;
      }
      const s = v.samples;
      while (s.length > 1 && s[1][0] <= time) s.shift();
      const [t, x] = s[0];
      if (time < t - 180) continue;
      const [u, y] = s[1] || s[0];
      const f = min(1, max(0, (time - t) / max(1, u - t)));
      const dt = s.length === 1 ? min(0.065, max(0, (time - t) * 0.001)) : 0;
      const at = (i) => x[i] + (y[i] - x[i]) * f;
      v.velocity.set(at(5), at(6), at(7));
      v.dir.copy(v.velocity).normalize();
      v.pos.set(at(2), at(3), at(4)).addScaledVector(v.velocity, dt);
      v.age = at(8) + dt;
      this.shots.push(v);
    }
    for (const m of this.feste) m.left = max(0, min(m.life, m.until - now));
    for (const a of this.attese) {
      a.left = max(0, min(a.life, a.until - now));
      a.live = a.left > 0;
    }
    for (const z of this.zones) {
      z.left = min(z.life, max(0, z.until - now));
      z.live = z.left > 0;
    }
    for (const v of this.rep.z.ai.patches) v.duration = max(0, min(5, v.until - now));
    this.catastrophe = this.c.combat.catastrophe = this.show ? max(0, min(8.4, this.show[5] - now)) : 0;
    // Gli altri vedono il passaggio sul paese senza perdere il controllo della propria mira.
    this.personal = this.show?.[6] === this.rep.net.me ? this.catastrophe : 0;
  }
}
