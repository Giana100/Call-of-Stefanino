import { Vector3, Group } from 'three';
import { strutture, firma, coordinateAuto, tipoAuto } from './Oggetti.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { gesto } from '../moto/Repertorio.js';
const { round, abs, min, max, hypot } = Math;
const apply = (o, names, values) => {
  for (let j = 0; j < names.length; j++) o[names[j]] = values[j];
};
export class Ricezione {
  constructor(rep) {
    this.rep = rep;
    this.c = rep.c;
    this.c.provviste.id = this.rep.net.me;
    this.blocks = strutture(rep.c);
    this.sig = firma(rep.c);
    this.cars = new Map();
    this.c.run.discover = () => false;
    this.c.run.powers.team();
    this.orbs = new Map();
  }
  packet(m) {
    const c = this.c,
      w = m.world;
    c.incontri.ricevi(m.time, w.e);
    if (w.catalog) {
      for (const [i, [x, z, layer, id, rank, y]] of w.catalog.entries()) {
        const item = c.loot.items[i];
        Object.assign(item, {
          x,
          z,
          layer,
          id,
          rank,
          y: y ?? undefined,
          name: EQUIPMENT[id].name,
          mat: null,
        });
      }
      this.sig = w.sig;
      c.loot.next = 0;
    }
    if (m.full && this.sig !== w.sig) this.rep.net.send({ t: 'state', repair: true });
    if (m.full && w.count !== this.blocks.length) this.rep.net.stats.errors++;
    for (const row of w.b || []) {
      const [i, ...data] = row;
      const match = this.blocks[i];
      if (!match) continue;
      const { o, keys, k } = match;
      if (o.applyNetwork) o.applyNetwork(...data);
      else {
        if (k === 'stall' && o.disabled !== data[0]) o.active(!data[0]);
        if (k === 'lid' && o.open !== data[0]) c.foley.play('creak', o, 0.65, 0.73);
        apply(o, keys, data);
      }
    }
    for (const [i, state, rank, id, x, y, z, layer, angle] of w.l || []) {
      let o = c.loot.all[i];
      if (!o) {
        o = c.loot.make({ x, y: y ?? undefined, z, layer }, rank);
        o.angle = angle;
        c.loot.next = 0;
      }
      if (state === 2 && !o.taken) {
        o.die = 0.1;
        o.takenAt = c.loot.time;
      }
      if (state === 1 && !o.open) c.foley.play('creak', o, 0.67, 1.24);
      Object.assign(o, { id, rank, name: EQUIPMENT[id].name, open: state > 0, taken: state === 2 });
    }
    for (const [i, ...row] of w.r || []) c.provviste.applica(i, row, m.full);
    if (w.d) this.drops(w.d[0].slice(1));
    const d = c.traffic.driver;
    if (w.a && !d.night) {
      for (const [i, ...v] of w.a) {
        const a = d.pool[i];
        a.active = !!v.length;
        a.disabled = !a.active;
        if (a.active) {
          apply(a, tipoAuto, v);
          a.sound ??= 0;
        } else this.cars.delete(i);
      }
      d.fleet = d.pool.filter((q) => q.active);
    }
    for (const [i, ...v] of d.night ? [] : w.cars || []) {
      const a = d.pool[i],
        from = { x: a.x, z: a.z, n: a.n, m: a.m };
      const t = this.cars.get(i);
      apply(a, coordinateAuto, v);
      const span = t && !m.full ? min(800, max(35, m.at - t.at)) : 0;
      const entry = { at: m.at, progress: 0, span, from, to: { x: a.x, z: a.z, n: a.n, m: a.m } };
      if (t && hypot(a.x - from.x, a.z - from.z) > 13) entry.span = 0;
      if (entry.span) Object.assign(a, from);
      this.cars.set(i, entry);
    }
    d.time = m.time;
    const { host } = this.rep,
      market = m.market,
      r = c.radar;
    const was = r.left;
    if (market.radar) {
      const [left, wave, time] = market.radar;
      if (!was) {
        r.reset();
        r.radio = 0;
      }
      r.left = left < 0 ? Infinity : left;
      r.time = time;
      r.wave = wave;
    } else if (was > 0) r.land();
    c.shops.online = market;
    c.game.nextBoss = market.forecast ? true : null;
    if (host.ui.view === 'shop' && (host.redrawShop || m.n % 15 === 0)) {
      host.redrawShop = false;
      c.gui.commerce(host.invoice || '');
    }
    if (m.full) {
      c.xp.reset();
      this.orbs.clear();
    }
    if (m.orbs) {
      for (const id of m.orbs[1]) {
        const a = this.orbs.get(id);
        if (a) a.live = false;
        this.orbs.delete(id);
      }
      for (const [id, x, y, z, layer, kind, at] of m.orbs[0]) {
        const a = c.xp.drop({ x, y, z, layer, kind });
        a.age = max(0, m.time - at);
        this.orbs.set(id, a);
      }
    }
    this.traversal(m);
  }
  drops(rows) {
    const loot = this.c.loot;
    const ids = new Set(rows.map((row) => row[0]));
    for (const q of loot.dropped)
      if (!ids.has(q.uid)) {
        if (q.supporto != null && loot.all[q.supporto]) loot.all[q.supporto].sostiene = false;
        loot.forget(q);
      }
    loot.next = 0;
    loot.dropped = rows.map(([uid, id, rank, x, y, z, layer, yaw, charge, reserve, guard, supporto]) => {
      const prev = loot.dropped.find((q) => q.uid === uid);
      if (supporto != null && loot.all[supporto]) loot.all[supporto].sostiene = true;
      if (prev) return prev;
      const tool = EQUIPMENT[id],
        pivot = new Group();
      const home = new Vector3(x, y + 0.15, z),
        origin = new Vector3(x, y + 0.54, z);
      return {
        uid,
        id,
        rank,
        x,
        y,
        z,
        layer,
        yaw,
        charge,
        reserve,
        guard,
        supporto,
        home,
        origin,
        pivot,
        age: 0,
        open: true,
        name: tool.name,
      };
    });
  }
  traversal(m) {
    const v = this.rep.me;
    if (!v) return;
    const c = this.c,
      s = c.player.s;
    const { steps, reach } = this.rep.you;
    if (v.climb && steps) {
      const l = c.ladders,
        q = l.list[v.ladder];
      if (!q) return;
      if (!s.climbing) {
        s.action = null;
        l.attach(s, q);
      }
      if (s.climbing) {
        const [mode, up, u, h, auto] = steps;
        if (mode === 'hold' && l.mode === 'enter') {
          l.u = 1;
          l.mode = 'hold';
          s.layer = v.layer;
          s.yaw = v.yaw;
        }
        if (mode === 'exit' && l.mode === 'hold') l.exit(s, up);
        if (l.mode === mode && abs(l.u - u) > 0.25) l.u = u;
        if (abs(l.height - h) > 0.31) l.height = h;
        s.autoDescend = auto;
      }
    } else if (s.climbing && m.at > (this.climbAt || 0) + 500) {
      c.ladders.cancel(s);
      s.x = v.x;
      s.z = v.z;
      s.feet = s.groundY = v.y;
      s.layer = v.layer;
    }
    if (reach && reach[0] !== 'lid' && !s.climbing) {
      const [kind, t, duration, x, y, z] = reach;
      if (!s.action || s.action.kind !== kind)
        s.action = { kind, t, duration, world: new Vector3(x, y, z) };
      else {
        s.action.t = t;
        s.action.world.set(x, y, z);
      }
    }
  }
  predict(k) {
    if (k !== 'interact' || this.rep.me?.life !== 'up') return;
    const c = this.c,
      s = c.player.s;
    c.interactions.detect(s);
    const o = c.interactions.near;
    if (o?.portal || o?.ladder || o?.detach) {
      this.climbAt = this.rep.net.now();
      c.interactions.activate(s);
    }
  }
  event(k, d) {
    if (k === 'supply') this.c.provviste.senti(d, d.id === this.rep.net.me);
    if (k === 'pickup') {
      if (d.id === this.rep.net.me) {
        gesto(this.c.player.s, 'raccogli', 0.63, d.item);
        this.c.foley.chord(0.67, [1, 1.26, 1.5]);
        this.c.display(EQUIPMENT[d.item].name, 2);
        this.c.diary.add('equipment', EQUIPMENT[d.item].key);
        this.c.diary.save();
      }
    }
  }
  frame(dt, s) {
    const c = this.c;
    for (const [i, q] of this.cars) {
      if (!q.span) continue;
      const a = c.traffic.driver.pool[i];
      const t = (q.progress = min(1, q.progress + (dt * 1000) / q.span));
      for (const k of ['x', 'z', 'n', 'm']) a[k] = q.from[k] + (q.to[k] - q.from[k]) * t;
      if (t >= 1) q.span = 0;
    }
    c.traffic.tick(dt, s);
    c.xp.tick(dt, s);
  }
}
