import { Vector3 } from 'three';
import { EnvironmentalEventManager } from '../src/sistemi/EnvironmentalEventManager.js';
import { AerialEventManager } from '../src/sistemi/AerialEventManager.js';
import { Rifornimenti } from '../src/sistemi/Rifornimenti.js';
import { decay } from '../src/sistemi/Calendario.js';
import { condizioni, crepuscolo } from '../src/atmosfera.js';
import { FLIGHTS, MODIFIERS, stream, RANDOM } from '../src/sistemi/bilanciamento.js';
const { min, max, round } = Math;
const n = (x) => round(x * 1000) / 1000;
// Stesso algoritmo di decollo e di scelta del punto di caduta del gioco
// locale. Il server usa soltanto le traiettorie logiche, senza mesh o luci.
class Rotte {
  constructor(c) {
    this.c = c;
    this.all = FLIGHTS.map((f) => ({ ...f, pos: new Vector3() }));
  }
  reset() {
    for (const f of this.all) f.active = false;
  }
  start() {
    AerialEventManager.prototype.start.call(this);
  }
  live() {
    return AerialEventManager.prototype.live.call(this);
  }
  launch(id, s, swarm) {
    const f = AerialEventManager.prototype.launch.call(this, id, s, swarm);
    if (f) f.start = n(this.c.sim.elapsed);
    return f;
  }
  tick(dt) {
    const c = this.c;
    for (const f of this.all)
      if (f.active) {
        f.progress += f.speed * dt;
        f.age += dt;
        if (f.progress > f.span) {
          f.active = false;
          continue;
        }
        if (f.id === 'night' && f.progress >= 0 && !f.passed) {
          f.passed = true;
          c.events.supplies.drop(f.x, f.z, f.y - 2.3, 3);
        }
        if ((f.sound -= dt) <= 0 && ['birds', 'heli', 'night'].includes(f.id)) {
          f.pos.set(f.x + f.n * f.progress, f.y, f.z + f.m * f.progress);
          const birds = f.id === 'birds';
          c.game.zombies.director.signal(
            { x: f.pos.x, z: f.pos.z, y: c.level.alt(f.pos.x, f.pos.z) },
            birds ? 21 : 38,
            birds ? 'stormo' : 'rotore',
            1.54,
          );
          f.sound = 0.85;
        }
      }
  }
  packet() {
    return this.all
      .filter((f) => f.active)
      .map((f) => [f.id, f.start, n(f.x), n(f.y), n(f.z), n(f.yaw), n(f.n), n(f.m), f.count]);
  }
}
class Consegne {
  constructor(c) {
    this.c = c;
    this.boxes = [];
  }
  start() {
    this.reset();
  }
  reset() {
    this.boxes.length = 0;
  }
  rain() {} // La pioggia di cibo decorativa viene prodotta dai client.
  ground(x, z) {
    return Rifornimenti.prototype.ground.call(this, x, z);
  }
  spot(x, z) {
    return Rifornimenti.prototype.spot.call(this, x, z);
  }
  drop(x, z, y, tier) {
    if (!Rifornimenti.prototype.drop.call(this, x, z, y, tier)) return false;
    const last = this.boxes.at(-1);
    last.start = n(this.c.sim.elapsed);
    last.from = last.y;
    return true;
  }
  tick(dt) {
    const c = this.c;
    for (let i = this.boxes.length - 1; i >= 0; i--) {
      const a = this.boxes[i];
      a.y -= dt * (a.tier === 3 ? 6.8 : 5.1);
      if (a.y > a.bottom) continue;
      this.boxes.splice(i, 1);
      const b = this.ground(a.x, a.z) || this.spot(a.x, a.z);
      if (!b) continue;
      c.loot.prize(b, a.tier);
      c.game.zombies.director.signal(b, 17, 'consegna', 1.38);
      c.sim.room.event('arrived', { x: b.x, y: b.y, z: b.z });
    }
  }
  packet() {
    return this.boxes.map((a) => [a.start, n(a.x), n(a.from), n(a.z), n(a.bottom), a.tier]);
  }
}
export class Clima extends EnvironmentalEventManager {
  constructor(g) {
    const c = g.world;
    super(c, { air: new Rotte(c), supplies: new Consegne(c) });
    this.g = g;
    this.rate = [0, 0.52, 1, 1.78][g.room.settings.frequency];
    c.combat = { catastrophe: 0 };
    c.manager = { env: { state: {} } };
    c.events = this;
    this.strikes = 0;
    this.strike = -100;
    this.flood = 0;
    this.nextBolt = Infinity;
    this.weatherRandom = stream(g.seed ^ 796163);
    this.start();
    this.light(0);
  }
  onWave(w) {
    const g = this.g;
    this.team = g.orda.factor.n;
    const cadence = g.game.cadence;
    this.previous = max(0, Math.floor((w - 1) / 5) - g.game.defeated);
    super.onWave(w);
    g.game.cadence *= cadence;
    for (const q of this.calendar.chosen) g.room.event('modifier', { id: q.id });
    this.light(0);
  }
  finish(d) {
    if (!this.paid && this.mods.size) {
      let exp = true;
      for (const a of this.g.people)
        if (a.p.loaded && a.p.peer) {
          const money = a.c.run.reward('event', null, exp);
          exp = false;
          this.g.room.event('eventPay', { id: a.id, money });
        }
    }
    super.reward(d);
    this.light(0);
  }
  force(id) {
    const actor = this.g.people.find((a) => a.active);
    if (!actor) return false;
    if (MODIFIERS.some((m) => m.id === id)) {
      this.forced = id;
      this.onWave(this.g.state.wave);
      return true;
    }
    return this.trigger(id, actor.s);
  }
  trigger(id, s) {
    if (!super.trigger(id, s)) return false;
    this.g.room.event('incident', { id, x: n(s.x), y: n(s.feet), z: n(s.z) });
    return true;
  }
  light(dt) {
    const g = this.g,
      wave = decay(this.previous + g.game.defeated, g.state.wave);
    const night = max(0.431, crepuscolo(g.state.wave));
    const opt = super.climate({ mode: 'night', time: g.elapsed, wave, night });
    opt.wave = wave;
    opt.onda = g.state.wave;
    if (g.spells.active?.kind === 'dusk')
      Object.assign(opt, { mist: true, blackout: 0.75, bloodMoon: true, weather: 'temporale' });
    const state = (this.c.manager.env.state = condizioni(opt));
    const { weather } = state;
    if (weather === 'temporale') {
      if (!Number.isFinite(this.nextBolt)) this.nextBolt = g.elapsed + 1.24;
      if (g.elapsed >= this.nextBolt) {
        this.strikes++;
        this.strike = g.elapsed;
        this.nextBolt = g.elapsed + 6 + this.weatherRandom() * 7;
      }
    } else this.nextBolt = Infinity;
    this.flood =
      weather === 'temporale' || weather === 'pioggia'
        ? min(1, this.flood + dt * 0.93)
        : max(0, this.flood - dt * 0.11);
    this.luce = {
      wave,
      night: n(night),
      weather,
      blackout: n(opt.blackout || 0),
      serial: this.strikes,
      strike: n(this.strike),
      wet: round(this.flood * 25) / 25,
    };
  }
  advanceWorld(dt) {
    const g = this.g;
    const outdoors = g.people.filter((a) => a.active && a.s.layer >= 0 && !a.s.indoor);
    const q =
      outdoors[Math.floor(g.elapsed / 14) % outdoors.length] ||
      g.people.find((a) => a.active) ||
      g.people[0];
    if (!q) return;
    this.c.actor = q;
    this.c.combat.catastrophe = g.people.reduce((v, a) => max(v, a.c.combat.catastrophe || 0), 0);
    this.running = true;
    try {
      super.tick(dt, q.s);
      this.light(dt);
    } finally {
      this.running = false;
    }
  }
  packet(p, full) {
    if (this.g.n !== this.stamp || full) {
      this.stamp = this.g.n;
      this.content = {
        ...this.luce,
        mods: [...this.mods],
        air: this.air.packet(),
        boxes: this.supplies.packet(),
      };
      this.sig = JSON.stringify(this.content);
    }
    if (!full && p.state.sky === this.sig) return;
    p.state.sky = this.sig;
    return this.content;
  }
}
