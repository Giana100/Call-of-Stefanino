import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MODIFIERS,
  WORLD_EVENTS,
  FLIGHTS,
  RANDOM,
  TRAFFIC,
  VEHICLES,
} from '../src/sistemi/bilanciamento.js';
import { Calendario, compatible, decay } from '../src/sistemi/Calendario.js';
import { EnvironmentalEventManager } from '../src/sistemi/EnvironmentalEventManager.js';
import { Autista, LANES, contact, doppler } from '../src/sistemi/Autista.js';
import { fase, condizioni } from '../src/atmosfera.js';

test('Nessun salto del decadimento prima del boss. Ogni vittoria apre una fase', () => {
  for (let i = 0; i < 5; i++) {
    for (let k = 1; k <= 5; k++) assert.equal(fase(decay(i, 5 * i + k)), i + 1);
    assert.equal(fase(decay(i + 1, 5 * i + 5)), i + 2);
  }
  assert.ok(decay(7, 36) > decay(6, 33));
  const mist = condizioni({ mode: 'night', wave: 6, mist: true });
  assert.ok(mist.haze > condizioni({ mode: 'night', wave: 6 }).haze * 5);
  assert.equal(condizioni({ mode: 'night', wave: 3, bloodMoon: true }).scarlet, 1);
  assert.equal(condizioni({ mode: 'night', wave: 3, blackout: 1 }).power, 0);
});
test('Dodici modificatori, prima ondata introduttiva, estrazioni compatibili, con recupero', () => {
  const kinds = new Set();
  let pairs = 0;
  assert.equal(MODIFIERS.length, 12);
  for (let seed = 1; seed <= 40; seed++) {
    const a = new Calendario(seed),
      b = new Calendario(seed);
    const last = new Map();
    for (let w = 1; w <= 85; w++) {
      const v = a.plan(w);
      // I fotogrammi, i sorvoli e le comunicazioni non cambiano le ondate.
      b.event(w * 13, true, [], true);
      b.event(w * 13, false, [], false);
      assert.deepEqual(v, b.plan(w));
      assert.ok(v.length <= 2);
      if (w < RANDOM.specialAt) assert.equal(v.length, 0);
      if (v.length === 2) {
        pairs++;
        assert.ok(compatible(v[0].id, v[1].id));
      }
      for (const { id, from } of v) {
        assert.ok(from <= w);
        assert.ok(w - (last.get(id) ?? -99) >= RANDOM.repeatAfter);
        kinds.add(id);
        last.set(id, w);
      }
    }
  }
  assert.equal(kinds.size, 12);
  assert.ok(pairs > 100);
  assert.equal(compatible('strike', 'sunday'), false);
  assert.equal(compatible('blackout', 'power'), false);
  assert.equal(compatible('sunday', 'bells'), false);
});
test('Ogni imprevisto e volo ha una propria finestra di recupero. Solo di notte il rifornimento speciale', () => {
  const e = new Calendario(531);
  assert.equal(WORLD_EVENTS.length, 10);
  assert.equal(FLIGHTS.length, 6);
  for (const a of [...WORLD_EVENTS, ...FLIGHTS]) {
    assert.ok(a.cooldown > 0);
    e.mark(a, 24);
    assert.equal(e.allowed(a.id, 24 + a.cooldown - 0.001), false);
    assert.equal(e.allowed(a.id, 24 + a.cooldown), true);
  }
  for (let i = 0; i < 250; i++) assert.notEqual(e.event(999, true, [], false)?.id, 'night');
  for (const a of FLIGHTS) if (a.id !== 'night') e.mark(a, 999);
  assert.equal(e.event(1002, true, [], true).id, 'night');
  assert.equal(e.event(1002, true, [], false), null);
});
test('Domenica, sciopero, bonus una volta sola, mercato e saldi fino alla fine della tregua', () => {
  const e = Object.create(EnvironmentalEventManager.prototype),
    z = { rig: { physics: {} } };
  const g = { zombies: z, state: { total: 30, remaining: 30 }, waiting: 30 };
  const shop = {
    active(value) {
      this.visible = value;
    },
  };
  let bonus = 0;
  e.c = {
    game: g,
    props: { market: [shop] },
    foley: { chord() {} },
    run: {
      reward(kind) {
        assert.equal(kind, 'event');
        bonus++;
        return 250;
      },
    },
  };
  Object.assign(e, { calendar: new Calendario(4), forced: 'sunday' });
  e.onWave(6);
  assert.deepEqual([g.waiting, g.state.total, g.state.remaining], [39, 39, 39]);
  assert.ok(g.cadence < 1);
  let d = { money: 150 };
  e.reward(d);
  e.reward(d);
  assert.equal(bonus, 1);
  assert.equal(d.money, 400);
  assert.equal(e.label, '');
  e.forced = 'strike';
  e.onWave(7);
  assert.equal(g.spawn, RANDOM.strikeTime);
  e.reward(d);
  e.forced = 'market';
  e.onWave(8);
  e.reward(d);
  assert.ok(shop.visible);
  e.forced = 'sale';
  e.onWave(9);
  e.reward(d);
  assert.ok(!shop.visible && e.has('sale'));
  e.forced = 'none';
  e.onWave(10);
  e.reward(d);
  assert.ok(!e.has('sale'));
  assert.equal(bonus, 4);
});
test('Ogni mezzo segue corsie continue e orientate. Arresto, ripartenza, sorpasso acustico', () => {
  assert.equal(Object.keys(VEHICLES).length, 10);
  for (const lane of LANES) {
    const p = {},
      q = {};
    assert.ok(lane.length > 80);
    for (let i = 0; i < lane.length - 2; i += 1.12) {
      lane.at(i, p);
      lane.at(i + 1.12, q);
      assert.ok(Math.abs(Math.hypot(p.n, p.m) - 1) < 1e-6);
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1.13);
    }
  }
  assert.ok(doppler(-20) > 1 && doppler(20) < 1 && doppler(0) === 1);
  const t = new Autista();
  t.start(126);
  for (const a of [...t.fleet]) t.remove(a);
  t.wanted = 0;
  const a = t.spawn('panda', 1, 206);
  a.speed = 7;
  const s = a.lane.at(222, { layer: 0 });
  for (let i = 0; i < 140; i++) t.tick(0.05, s);
  assert.ok(a.velocity < 0.01 && a.progress < 221);
  s.layer = -1;
  for (let i = 0; i < 140; i++) t.tick(0.05, s);
  assert.ok(a.progress > 224);
});
test('Incroci e parcheggi diurni, paese evacuato dalla prima ondata e ripristino a fine partita', () => {
  const t = new Autista(),
    s = { x: 68, z: -137, layer: 0 };
  t.start(3);
  for (let j = 0; j < 2400; j++) {
    t.tick(0.05, s);
    for (const a of t.fleet) for (const b of t.fleet) if (b.serial > a.serial) assert.ok(!contact(a, b));
  }
  assert.ok(t.brakes > 0 && t.passes > 0 && t.parked > 0);
  t.start(7, true);
  for (let w = 1; w <= 24; w++) {
    t.onWave(w);
    assert.equal(t.wanted, 0);
    for (let k = 0; k < 450; k++) t.tick(0.05, s);
    assert.equal(t.fleet.length, 0);
    assert(t.pool.every((a) => a.disabled && !a.active));
    assert(!t.passing('ape', s));
    assert(!t.randomVehicle('bus'));
    assert(!t.spawn('camion', 1, 206));
  }
  t.start(3);
  assert.ok(t.fleet.length > 0 && t.fleet.length <= TRAFFIC.day);
  assert.ok(t.passing('ape', s)?.event);
});
