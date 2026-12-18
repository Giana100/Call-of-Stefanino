import { RANDOM, WAVE_CONFIG, MODIFIERS, WORLD_EVENTS, FLIGHTS, stream } from './bilanciamento.js';
import { Calendario, decay, compatible, evacuato } from './Calendario.js';
import { AerialEventManager } from './AerialEventManager.js';
import { Rifornimenti } from './Rifornimenti.js';
import { distance2 } from './Scena.js';

const { max, min, sin, cos, floor } = Math;
const radio = [
  'Qui Radio Mugello. In via Piave la coda ha cominciato a mordere.',
  'Attenzione. La corriera per Borgo salta la corsa. Anche l’autista.',
  'Bollettino agricolo. Le zucche stanno bene, i contadini un po’ meno.',
  'Chi ha lasciato l’Ape sul campanile è pregato di spostarla.',
  'La sagra è rinviata. Le tavolate si sono alzate da sole.',
];
const davanzale = [
  'Oh, domattina lavoro!',
  'Richiudi quel cancello, che entra il freddo!',
  'Lasciami almeno due cantucci!',
  'L’è la terza volta che mi rompete i gerani!',
  'L’uscio si chiude, anche alla fine del mondo!',
];
const between = (a, b, r) => a + r() * (b - a);

export class EnvironmentalEventManager {
  constructor(c, { air, supplies } = {}) {
    this.c = c;
    this.air = air ?? new AerialEventManager(c);
    this.supplies = supplies ?? new Rifornimenti(c);
    this.mods = new Set();
    this.reset();
  }
  reset() {
    this.air.reset();
    this.supplies.reset();
    this.mods.clear();
    this.inverted = false;
    this.label = '';
    this.elapsed = 0;
    this.paid = true;
    this.blackout = this.storm = this.dark = this.after = this.age = 0;
    this.worldWait = this.airWait = 0;
    this.script = null;
    for (const b of this.c.props.market) b.active(false);
    const z = this.c.game.zombies;
    z.blind = z.redMoon = false;
    z.rig.physics.gravity = 1;
    this.c.game.cadence = 1;
  }
  start(test) {
    this.reset();
    const c = this.c;
    this.calendar = new Calendario(c.seed);
    this.rng = stream(c.seed ^ 70131);
    this.air.start();
    this.supplies.start();
    this.worldWait = between(9, 21, this.rng);
    this.airWait = between(12, 31, this.rng);
    this.previous = floor(((test?.wave || 1) - 1) / WAVE_CONFIG.bossEvery);
    this.script = test?.incident || null;
    this.forced = test?.modifier || '';
    this.msg = floor(this.rng() * radio.length);
    this.voice = floor(this.rng() * davanzale.length);
  }
  has(id) {
    return this.mods.has(id);
  }
  get gravity() {
    return this.has('gravity') ? RANDOM.gravityScale : 1;
  }
  onWave(w) {
    const { c } = this,
      g = c.game,
      z = g.zombies;
    const choices = this.calendar.plan(w, this.forced, this.rate, this.team);
    this.forced = '';
    this.mods = new Set(choices.map((a) => a.id));
    this.paid = false;
    this.age = 0;
    this.label = choices.map((a) => a.name).join('   ·   ');
    this.nextPass = this.ring = this.flock = this.rain = this.delivery = this.spray = 0;
    this.delivered = this.auto = 0;
    if (choices.some((a) => !compatible(a.id, 'power'))) this.dark = 0;
    if (choices.some((a) => !compatible(a.id, 'storm'))) this.storm = 0;
    for (const b of c.props.market) b.active(this.has('market'));
    z.redMoon = this.has('bloody');
    z.rig.physics.gravity = this.gravity;
    if (this.has('strike')) g.spawn = RANDOM.strikeTime;
    g.cadence = this.has('sunday') ? RANDOM.sundayCadence : 1;
    if (this.has('sunday')) {
      const add = Math.ceil(g.state.total * RANDOM.sundayExtra);
      g.state.total += add;
      g.state.remaining += add;
      g.waiting += add;
    }
    for (const b of choices) c.gui?.notice(b.name, b.hint, b.icon, true);
    if (choices.length) c.foley.chord(0.56, [1, 1.198, 1.61, 2]);
  }
  reward(d) {
    if (this.paid) return;
    this.paid = true;
    const c = this.c;
    if (this.mods.size && !this.c.sim) {
      const money = c.run.reward('event');
      d.money += money;
      c.run.diary?.inc('events');
      c.gui?.notice('Evento superato', '+' + money + ' Stefanini   ·   ' + this.label, 'coin');
    }
    // I banchi e le offerte restano utilizzabili durante la tregua.
    for (const id of this.mods) if (id !== 'sale' && id !== 'market') this.mods.delete(id);
    this.calendar.chosen = this.calendar.chosen.filter((a) => this.has(a.id));
    this.label = this.calendar.chosen.map((a) => a.name).join('   ·   ');
    const z = c.game.zombies;
    z.redMoon = false;
    z.rig.physics.gravity = 1;
    if (d.boss)
      c.gui?.notice(
        'Il paese cambia',
        'Decadimento   /   ' + min(6, 1 + this.previous + c.game.defeated),
        'shock',
      );
  }
  climate(extra) {
    const { game: g, manager, run } = this.c;
    if (!run) return extra;
    const opt = { ...extra, blackout: this.blackout };
    if (run.night) {
      opt.wave = manager.test?.stage || decay(this.previous + g.defeated, g.state.wave);
      if (this.has('mist')) opt.mist = true;
      if (this.has('bloody')) opt.bloodMoon = true;
      if (this.has('purple')) {
        opt.weather = 'pioggia';
        opt.purple = true;
      }
    }
    if (this.storm > 0) opt.weather = 'temporale';
    if (this.c.coop?.sky?.state) Object.assign(opt, this.c.coop.sky.light());
    if (this.c.coop?.last?.spell?.kind === 'dusk')
      Object.assign(opt, { mist: true, blackout: 0.75, bloodMoon: true, weather: 'temporale' });
    return opt;
  }
  point(s, high) {
    const facade = this.c.ladders.outdoor;
    let d = Infinity,
      best;
    for (const a of facade) {
      const n = distance2(s, a);
      if (n < d && n > 3.76) {
        d = n;
        best = a;
      }
    }
    if (best && d < 75 ** 2)
      return { x: best.x, y: best.base + (high ? min(4.3, best.height - 0.5) : 0.51), z: best.z, layer: 0 };
    if (high) return;
    const yaw = this.rng() * 6.28,
      x = s.x + sin(yaw) * 12,
      z = s.z + cos(yaw) * 12;
    return { x, y: this.c.level.alt(x, z) + 0.38, z, layer: 0 };
  }
  ringBells(n) {
    for (const b of this.c.props.bells) b.sound(n);
  }
  trigger(id, s = this.c.player.s) {
    const { c, calendar } = this;
    const row = WORLD_EVENTS.find((a) => a.id === id) || FLIGHTS.find((a) => a.id === id);
    if (!row || (c.run?.night && !evacuato(id))) return false;
    switch (id) {
      case 'night': {
        if (!c.run?.night || s.layer < 0 || s.indoor) return false;
        // Conserva la consegna speciale. La cassa scende senza aeromobili.
        const x = s.x + sin(s.yaw) * 9,
          z = s.z - cos(s.yaw) * 9;
        if (!this.supplies.drop(x, z, max(c.level.alt(x, z), s.feet) + 32, 3)) return false;
        break;
      }
      case 'trattore':
      case 'motorino':
        if (!c.traffic.driver.passing(id, s)) return false;
        break;
      case 'dog': {
        const p = this.point(s, false);
        for (const d of [0, 0.924, 2.34]) c.foley.play('dog', p, 0.8, 0.89 + 0.193 * this.rng(), 14, d);
        c.game.zombies.director.signal(p, 28, 'cane', 3.2);
        break;
      }
      case 'alarm': {
        const a = c.parking.nearest(s);
        if (!a || a.timer) return false;
        a.alarm(8);
        break;
      }
      case 'bells':
        this.ringBells(4);
        break;
      case 'power':
        this.dark = RANDOM.powerTime;
        c.foley.play('switch', null, 0.86, 0.48);
        c.emit('subtitle', { line: 'È saltata la corrente.' });
        break;
      case 'storm':
        this.storm = RANDOM.stormTime;
        break;
      case 'message':
        c.emit('radio', { line: radio[this.msg++ % radio.length] });
        break;
      case 'window': {
        const pos = this.point(s, true);
        if (!pos) return false;
        c.foley.play('hinge', pos, 0.71, 1.34, 12);
        c.emit('announce', { pos, line: '«' + davanzale[this.voice++ % davanzale.length] + '»' });
        c.game.zombies.director.signal(pos, 26, 'finestra', 2.53);
        break;
      }
      default:
        if (!this.air.launch(id, s)) return false;
    }
    calendar.mark(row, this.elapsed);
    return true;
  }
  advance(dt, s) {
    const { c } = this;
    if (this.has('three') && (this.nextPass -= dt) <= 0) {
      const vicine = c.parking.cars.filter((a) => !a.timer && distance2(a, s) < 87 ** 2);
      vicine.sort((a, b) => distance2(a, s) - distance2(b, s));
      const a = vicine.length && vicine[this.auto++ % Math.min(3, vicine.length)];
      if (a) a.alarm(5);
      this.nextPass = a ? 10.9 : 3.7;
    }
    if (this.has('sunday') && (this.ring -= dt) <= 0) {
      this.ring = 13;
      this.ringBells(6);
    }
    if (this.has('pigeons') && (this.flock -= dt) <= 0) {
      this.flock = this.air.launch('birds', s, true) ? 24.1 : 2;
    }
    if (this.has('fair')) {
      this.rain -= dt;
      while (this.rain <= 0) {
        this.rain += c.low ? 0.137 : 0.074;
        this.supplies.rain(s);
      }
      if (this.delivered < RANDOM.maxSupplies && (this.delivery -= dt) <= 0) {
        const dir = s.yaw + (this.rng() - 0.5) * 0.918;
        const ok = this.supplies.drop(s.x + sin(dir) * 6.91, s.z - cos(dir) * 6.91, s.feet + 14, 2);
        if (ok) this.delivered++;
        this.delivery = ok ? RANDOM.foodInterval : 2.3;
      }
    }
    if (this.has('purple') && (this.spray -= dt) <= 0) {
      this.spray = 0.43;
      for (const a of c.game.zombies.actors) {
        if (
          a.dead ||
          a.layer < 0 ||
          a.ink > 0.59 ||
          c.props.ceiling(a) ||
          c.engine.roofs.roof(a.x, a.z) > a.y + 1.7
        )
          continue;
        a.ink = 0.58;
        a.translucent = false;
      }
    }
  }
  sample(s, air) {
    const blockers = this.air.live();
    if (this.dark) blockers.push('power');
    if (this.storm || this.c.manager.env.state.weather === 'temporale') blockers.push('storm');
    const row = this.calendar.event(this.elapsed, air, blockers, this.c.run.night);
    return !!row && this.trigger(row.id, s);
  }
  tick(dt, s) {
    this.elapsed += dt;
    this.age += dt;
    this.storm = max(0, this.storm - dt);
    this.dark = max(0, this.dark - dt);
    const power = this.has('blackout') || this.dark > 0;
    this.blackout = power ? min(1, this.blackout + dt * 3.72) : max(0, this.blackout - dt * 0.994);
    this.c.game.zombies.blind = !!(this.blackout > 0.64 || this.has('mist'));
    const clear = s.layer >= 0 && !s.indoor;
    if (clear) {
      if (this.script && this.elapsed > 1.33) {
        this.trigger(this.script, s);
        this.script = null;
      }
      const safe = this.c.combat.catastrophe <= 0 && this.c.game.state.phase !== 'warning';
      if (safe && (this.airWait -= dt * (this.rate ?? 1)) <= 0)
        this.airWait = this.sample(s, true) ? between(RANDOM.airMin, RANDOM.airMax, this.rng) : 5;
      if (safe && (this.worldWait -= dt * (this.rate ?? 1)) <= 0)
        this.worldWait = this.sample(s, false) ? between(RANDOM.worldMin, RANDOM.worldMax, this.rng) : 5;
      if (this.mods.size && !this.paid) this.advance(dt, s);
    }
    this.air.tick(dt, s);
    this.supplies.tick(dt, s);
  }
}
