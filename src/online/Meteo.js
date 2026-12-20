import { Vector3 } from 'three';
import { MODIFIERS } from '../sistemi/bilanciamento.js';
const { min, max, round, hypot } = Math;
export class Meteo {
  constructor(rep) {
    this.rep = rep;
    this.c = rep.c;
    this.clock = 0;
    this.rain = 0;
  }
  get now() {
    const r = this.rep,
      packet = r.last;
    return packet ? packet.time + max(0, min(0.35, (r.net.now() - packet.at) / 1000)) : 0;
  }
  packet(m) {
    const c = this.c,
      e = c.events,
      state = m.sky;
    if (!state) return;
    this.state = state;
    const sig = state.mods.join('|');
    if (this.sig !== sig || m.full) {
      this.sig = sig;
      e.mods = new Set(state.mods);
      e.label = state.mods
        .map((id) => MODIFIERS.find((m) => m.id === id)?.name)
        .filter(Boolean)
        .join('   ·   ');
      for (const b of c.props.market) b.active(e.has('market'));
      c.game.zombies.rig.physics.gravity = e.gravity;
      c.game.zombies.redMoon = e.has('bloody');
    }
    e.storm = state.weather === 'temporale' ? 1 : 0;
    e.blackout = state.blackout;
    c.game.zombies.blind = e.blackout > 0.64 || e.has('mist');
    for (const f of e.air.all) {
      const v = (!c.run?.night || f.id === 'birds') && state.air.find((j) => j[0] === f.id);
      if (!v) {
        if (f.active) {
          f.active = false;
          if (f.model) f.model.root.visible = false;
          f.shade.flush();
        }
        continue;
      }
      if (f.start !== v[1] || !f.active) {
        f.sound = 0;
        f.active = true;
        f.start = v[1];
        f.x = v[2];
        f.y = v[3];
        f.z = v[4];
        f.yaw = v[5];
        f.n = v[6];
        f.m = v[7];
        f.count = v[8];
        if (f.model) f.model.root.visible = true;
      }
    }
    e.supplies.boxes = state.boxes.map(([start, x, from, z, bottom, tier]) => ({
      start,
      x,
      from,
      z,
      bottom,
      tier,
      age: 0,
      y: from,
    }));
  }
  light() {
    const s = this.state;
    return {
      degrado: s.degrado,
      buio: s.degrado,
      night: s.night,
      mist: s.mist,
      weather: s.weather,
      blackout: s.blackout,
      time: this.now,
      sharedSky: s,
    };
  }
  event(k, d) {
    const c = this.c;
    if (k === 'modifier') {
      const card = MODIFIERS.find((m) => m.id === d.id);
      if (card) {
        c.gui?.notice(card.name, card.hint, card.icon, true);
        c.foley.chord(0.56, [1, 1.198, 1.61, 2]);
      }
    }
    if (k === 'eventPay' && d.id === this.rep.net.me)
      c.gui?.notice('Evento superato', '+' + d.money + ' Stefanini', 'coin');
    if (k === 'ambient') {
      if (d.pos) d.pos = new Vector3(d.pos.x, d.pos.y, d.pos.z);
      c.gui.event(d.type, d);
      c.foley.emit(d.type, d);
    }
    if (k === 'incident') {
      const pos = new Vector3(d.x, d.y, d.z);
      if (d.id === 'dog')
        for (const wait of [0, 0.924, 2.34]) c.foley.play('dog', pos, 0.8, 0.96, 14, wait);
      if (d.id === 'window') c.foley.play('hinge', pos, 0.71, 1.34, 12);
      if (d.id === 'power') c.foley.play('switch', null, 0.86, 0.48);
      if (d.id === 'bells') c.events.ringBells(4);
    }
    if (k === 'arrived') {
      const s = c.player.s,
        pos = new Vector3(d.x, d.y, d.z);
      c.foley.play('creak', pos, 0.9, 0.56, 12);
      c.fx.ring(pos, 1.92, 0xffcb44);
      c.gui.event('subtitle', {
        line: 'Rifornimento a terra   /   ' + round(hypot(s.x - d.x, s.z - d.z)) + ' m',
      });
    }
  }
  frame(dt, p) {
    if (!this.state) return;
    const e = this.c.events,
      now = this.now;
    e.elapsed = now;
    for (const f of e.air.all)
      if (f.active) {
        f.age = max(0, now - f.start - dt);
        f.progress = -f.span + f.speed * f.age;
      }
    for (const b of e.supplies.boxes) {
      b.age = max(0, now - b.start - dt);
      b.y = b.from - b.age * (b.tier === 3 ? 6.8 : 5.1);
    }
    if (e.has('fair') && p.layer >= 0 && (this.rain -= dt) <= 0) {
      this.rain = this.c.low ? 0.137 : 0.074;
      e.supplies.rain(p);
    }
    e.air.tick(dt, p);
    e.supplies.tick(dt, p);
  }
}
