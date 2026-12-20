import test from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { prova } from '../net/Collaudo.js';
import { lanciabile } from '../src/dispensa/Scorte.js';
import { EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { mask } from '../src/online/Protocollo.js';
import { unpack } from '../src/online/Pacchetti.js';
import { Vector3 } from 'three';
const snapshot = (p) => unpack(p.buf.slice().buffer);
function crea(n = 2) {
  const ctx = squadra(n, 7211, { frequency: 0 }),
    { hub, list, g, step, send } = ctx;
  hub.debug = true;
  prova(list[0].player, { op: 'safe' });
  const fire = (item, i = 0) => {
    prova(list[0].player, { op: 'kit', item, id: i + 1 });
    step(8);
    const lancio = lanciabile(EQUIPMENT[item]);
    send(i, { pitch: -0.23 }, lancio ? mask.grenade : mask.fire);
    step(lancio ? 9 : 2);
    send(i);
    step(3);
  };
  const read = (p) => {
    g.snapshot(p.player, true);
    return snapshot(p);
  };
  return { ...ctx, fire, read };
}
test('Dispensa · i lanci attraversano il distacco del tiratore e scoppiano una volta', () => {
  const { list, fire, read, step, hub, g } = crea();
  fire(15);
  const launch = read(list[0]).flights[0];
  assert.equal(launch[0][1], 15);
  assert.deepEqual(launch, read(list[1]).flights[0]);
  const owner = list[0].player;
  hub.leave(list[0]);
  step(6);
  const continuation = read(list[1]).flights[0];
  assert.equal(continuation[0][0], launch[0][0]);
  assert(continuation[0][8] > launch[0][8]);
  step(44);
  assert.equal(g.shots.entities, 0);
  const blasts = list[1].events.filter((e) => e.kind === 'blast' && e.d.key === 'pane');
  assert.equal(blasts.length, 1);
  assert.equal(blasts[0].d.id, owner.id);
  assert.equal(read(list[1]).flights[0].length, 0);
});
test('Dispensa · zone e spore a durata finita, recupero del filmato e consumo del Lanciamortadelle', () => {
  const { g, list, fire, read, step, connect } = crea();
  fire(17);
  step(13);
  g.z.ai.patches.push({ x: 69, y: 4, z: -136, r: 3.3, layer: 0, duration: 5, active: 0 });
  step(2);
  const [areas, gas] = read(list[0]).flights[1];
  assert(areas.some((a) => a[1] === 'fire'));
  assert.equal(gas.length, 1);
  fire(19);
  const u = read(list[1]);
  assert(u.flights[1][2]);
  assert(!read(list[0]).you.weapons.includes(19));
  const late = connect();
  late.write('loaded', { round: g.room.round });
  const q = snapshot(late);
  assert.deepEqual(q.flights[1], u.flights[1]);
  assert(q.flights[1][2][5] - q.time > 7);
  step(282);
  assert.deepEqual(read(late).flights[1], [[], [], null]);
  for (const p of list) assert.equal(p.events.filter((e) => e.kind === 'mortadella').length, 1);
});
test('Dispensa · traccianti vincolati alla distanza, scatti successivi senza duplicati', () => {
  const { g, list, read, step } = crea();
  const a = g.people[0],
    d = { pos: new Vector3(a.s.x, 5, a.s.z), key: 'caffe', n: 3 };
  g.people[1].s.x = 185;
  g.effect(a, 'crumbs', d);
  g.snapshot(a.p);
  const seq = snapshot(list[0]).flights[2][0][0];
  assert(seq > 0);
  g.snapshot(list[1].player);
  assert.equal(snapshot(list[1]).flights?.[2]?.length || 0, 0);
  assert.deepEqual(read(list[0]).flights[2], []);
  step(4);
  assert.equal(snapshot(list[0]).flights, undefined);
});

test('Dispensa · passare a un oggetto monouso a grilletto premuto non lo consuma', () => {
  const { list, g, step, send } = crea();
  send(0, {}, mask.fire);
  step(2);
  prova(list[0].player, { op: 'kit', item: 19 });
  for (let i = 0; i < 13; i++) {
    send(0, {}, mask.fire);
    step();
  }
  const a = g.people[0];
  assert(!a.c.loadout.consumed);
  assert.equal(a.s.ammo, 1);
  send(0);
  step(2);
  send(0, {}, mask.fire);
  step(2);
  assert(a.c.loadout.consumed);
  assert.equal(a.deli[6], a.id);
});

test('Movimento · un altro giocatore riceve le fasi della discesa nel tombino aperto tenendo F', () => {
  const { g, list, send, step } = crea();
  const a = g.people[0];
  prova(a.p, { op: 'place', kind: 'lid' });
  step(14);
  const phases = new Set();
  let last;
  for (let i = 0; i < 184; i++) {
    send(0, { pitch: a.s.pitch, yaw: a.s.yaw }, mask.interact);
    step();
    if (g.n % 2) continue;
    const packet = snapshot(list[1]);
    last = { ...last, ...packet.players.find((v) => v.id === a.id) };
    if (last.action === 'lid') assert(last.hand.every(Number.isFinite));
    if (last.ladderPhase) phases.add(last.ladderPhase);
    if (last.climb) {
      assert(Number.isFinite(last.ladderH));
      assert(last.ladder >= 0);
      assert(g.world.ladders.list[last.ladder].portal);
    }
  }
  assert.deepEqual([...phases], ['enter', 'hold', 'exit']);
  assert.equal(last.layer, -1);
  assert.equal(last.climb, false);
  assert(g.world.under.portals[0].open);
});

test('Orda · ogni bersaglio distante si aggiorna almeno una volta al secondo', () => {
  const { g, list, read, step } = crea();
  prova(list[0].player, { op: 'load', seconds: 350, count: 100 });
  step(26);
  const p = list[0],
    observer = p.player.actor.s;
  if (g.n % 2) step(1);
  observer.x += 450;
  const initial = read(p);
  const counts = new Map(initial.zombies.map((z) => [z.serialNo, 0]));
  assert.equal(counts.size, 100);
  for (let n = 2; n <= 30; n += 2) {
    g.n += 2;
    g.snapshot(p.player);
    const m = snapshot(p);
    assert.equal(m.full, false);
    for (const z of m.zombies) counts.set(z.serialNo, counts.get(z.serialNo) + 1);
  }
  for (const [id, n] of counts) assert.equal(n, id === initial.boss.serial ? 15 : 1);
});

test('Orda · richiamo leggero, recupero completo e risincronizzazione dopo coda piena', () => {
  const { g, list, step, read } = crea(8);
  prova(list[0].player, { op: 'load', seconds: 350, count: 200 });
  step(27);
  const p = list[0];
  const state = read(p),
    size = p.buf.length;
  assert.equal(state.spawn.length, 200);
  assert(state.spawn.every((s) => s.length > 1));
  g.n = 120;
  g.snapshot(p.player);
  const refresh = snapshot(p);
  assert(refresh.full);
  assert.deepEqual(refresh.zombies, state.zombies);
  assert.deepEqual(refresh.players, state.players);
  assert.deepEqual(
    refresh.spawn,
    state.spawn.map((a) => [a[0]]),
  );
  assert(p.buf.length < size * 0.45);
  const other = list[1];
  g.snapshot(other.player);
  assert(!snapshot(other).full);
  const late = read(other);
  assert.deepEqual(late.spawn, state.spawn);
  p.queued = 250000;
  g.snapshot(p.player);
  assert.equal(p.player.state, null);
  p.queued = 0;
  g.n += 2;
  g.snapshot(p.player);
  assert.deepEqual(snapshot(p).spawn, state.spawn);
});
test('Contagio · effetti contemporanei, boss vivo, arma corretta dopo il consumo del monouso', () => {
  const { g, step, list, read, fire } = crea(8);
  prova(list[0].player, { op: 'load', seconds: 690, count: 101, incantesimo: 'copies' });
  step(32);
  assert.equal(g.z.count, 101);
  assert.equal(g.state.boss.id, 'specchio');
  assert.equal(g.spells.index, 4);
  const id = list[1].player.id;
  fire(19, 1);
  assert.equal(read(list[0]).flights[1][2][6], id);
  assert(!read(list[1]).you.weapons.includes(19));
  step(98);
  for (const p of list) {
    const scatti = p.events.filter((e) => e.kind === 'kill' && e.d.id === id);
    assert.equal(scatti.length, 100);
    assert(scatti.every((e) => e.d.item === 19));
  }
  assert(g.state.boss.hp > 0);
  const s = read(list[0]);
  assert(s.reduced >= 0 && s.reduced <= s.active);
});
