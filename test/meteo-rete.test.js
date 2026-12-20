import { test } from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { MODIFIERS, FLIGHTS, WORLD_EVENTS } from '../src/sistemi/bilanciamento.js';
import { unpack } from '../src/online/Pacchetti.js';
import { prova } from '../net/Collaudo.js';
const parse = (q) => unpack(q.buf.slice().buffer);
test('Meteo · fotografia completa, oscuramento, consegna, temporale e orologio di un ritardatario', () => {
  const { g, list, step, connect } = squadra(2, 83783, { frequency: 0 });
  for (const p of g.people) p.c.run.timer('grace', 600);
  step(2);
  assert.equal(g.climate.luce.weather, 'sereno');
  g.climate.force('storm');
  g.climate.force('night');
  step(66);
  for (const q of list) g.snapshot(q.player, true);
  const a = parse(list[0]),
    b = parse(list[1]);
  assert.equal(a.sky.weather, 'temporale');
  assert(a.sky.serial > 0);
  assert.equal(a.sky.air.length, 0);
  assert(g.climate.supplies.boxes.length);
  assert.deepEqual(a.sky, b.sky);
  const other = connect();
  other.write('loaded', { round: g.room.round });
  const late = parse(other);
  assert.equal(late.time, a.time);
  assert.deepEqual(late.sky, a.sky);
  step(558);
  assert(g.world.loot.all.length > 1080);
  g.game.start(360);
  g.climate.force('power');
  step(32);
  g.snapshot(other.player, true);
  assert.equal(parse(other).sky.blackout, 1);
  assert.equal(Math.floor(parse(other).sky.degrado), 11);
  assert.equal(parse(other).sky.mist, true);
});
test('Meteo · blocca civili e velivoli, conserva stormi ed eventi senza renderer', () => {
  const { g, step } = squadra(3, 3, { frequency: 0 });
  step(4);
  for (const row of [...WORLD_EVENTS, ...FLIGHTS]) {
    const ok = g.climate.force(row.id);
    if (['trattore', 'motorino', 'window', 'tour', 'heli', 'liner', 'balloon'].includes(row.id))
      assert.equal(ok, false);
    step(4);
    assert(g.climate.air.live().every((id) => id === 'birds'));
    assert.equal(g.world.traffic.driver.fleet.length, 0);
  }
  for (const { id } of MODIFIERS) {
    assert(g.climate.force(id));
    assert(g.climate.has(id));
    step(6);
    assert(Number.isFinite(g.game.cadence));
    assert.equal(g.world.traffic.driver.fleet.length, 0);
    if (id === 'gravity') assert(g.people.every((q) => q.c.events.gravity < 1));
  }
});
test('Orda · riempimento graduale fino a 200 in una sola stanza con boss, UAV e temporale', () => {
  const { g, step, hub, list } = squadra(8, 314, { frequency: 0 });
  hub.debug = true;
  step(6);
  for (const count of [100, 150, 200]) {
    prova(list[0].player, { op: 'load', count });
    step(1);
    assert(g.count < count);
    step(26);
    assert.equal(g.count, count);
    assert.equal(g.state.phase, 'boss');
    for (const q of list) {
      g.snapshot(q.player, true);
      const b = parse(q);
      assert(b.boss.serial);
      assert.equal(b.sky.weather, 'temporale');
      assert(b.market.radar);
      assert.equal(b.zombies.filter((z) => !z.dead).length, count);
    }
  }
  for (const a of g.people) {
    a.c.run.timers.cool = 30;
    a.c.run.lives = 1;
  }
  prova(list[1].player, { op: 'all' });
  step(1);
  assert.equal(g.room.phase, 'play');
  prova(list[0].player, { op: 'all' });
  step(1);
  assert.equal(g.room.phase, 'over');
  assert.equal(g.room.game, null);
  assert.equal(g.room.view().board.rows.length, 8);
  for (const peer of list) {
    const end = peer.events.findLast((e) => e.t === 'room' && e.phase === 'over');
    assert.deepEqual(end.board, g.result);
  }
});

import { stream } from '../src/sistemi/bilanciamento.js';
import { FlowField } from '../src/infettiNav.js';
test('Indice viario · stessi esiti geometrici del controllo completo su mappa, strettoie e arredi', () => {
  const { g, step } = squadra();
  step(3);
  const rng = stream(7291),
    w = g.world,
    fast = w.passaggi;
  const ref = new FlowField({
    blocked: (x, z) => w.level.blocked(x, z) || w.interactions.pathBlocked(x, z, 0),
  });
  const pts = [
    [0, 0, 2200],
    [68, -137, 120],
    [-260, 30, 16],
    [-255, -13, 22],
    [136, -106, 32],
    [421, 673, 75],
  ];
  for (const [u, v, size] of pts) {
    for (let i = 0; i < 19760; i++) {
      const x = u + (rng() - 0.5) * size,
        z = v + (rng() - 0.5) * size;
      assert.equal(fast.fixed(x, z), w.level.blocked(x, z));
      if (i % 170 === 0) {
        const X = x + (rng() - 0.5) * 18,
          Z = z + (rng() - 0.5) * 18;
        assert.equal(fast.line(x, z, X, Z), ref.clearLine(x, z, X, Z));
      }
    }
  }
  for (const o of w.interactions.solids) {
    if (o.layer !== 0) continue;
    for (let i = 0; i < 5; i++) {
      const x = o.x + (rng() - 0.5) * o.w,
        z = o.z + (rng() - 0.5) * o.d;
      if (Number.isFinite(x + z)) assert.equal(fast.blocked(x, z), ref.level.blocked(x, z));
    }
  }
});

test('Indice viario · le collisioni dell’orda rispettano quota, ostacoli mobili e varchi aperti', () => {
  const { g, step } = squadra(3);
  step(3);
  const w = g.world,
    ref = w.interactions,
    fast = w.passaggi,
    prng = stream(1124);
  const q = { layer: 0, y: 0 };
  let compared = 0;
  for (const item of ref.solids) {
    if (item.layer !== 0 || item.force) continue;
    for (let i = 0; i < 7; i++) {
      const x = item.x + (prng() - 0.5) * (item.hw * 2 + 1),
        z = item.z + (prng() - 0.5) * (item.hd * 2 + 1);
      q.y = item.y + (i % 3 === 0 ? 3 : -0.1);
      const expected = w.level.blocked(x, z) || ref.blocked(x, z, 0, q.y, q);
      assert.equal(fast.blocked(x, z, q), expected);
      compared++;
    }
  }
  assert(compared > 400);
  const item = ref.add({ x: 420, z: 420, w: 1, d: 1, h: 1, y: 0, solid: true });
  q.y = 0;
  for (const x of [420, 427, 430]) {
    item.x = x;
    fast.refresh();
    assert.equal(fast.blocked(420, 420, q), w.level.blocked(420, 420) || ref.blocked(420, 420, 0, q.y, q));
    assert(fast.blocked(x, 420, q));
  }
});
