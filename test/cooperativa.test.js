import test from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { unpack } from '../src/online/Pacchetti.js';
import { coefficienti } from '../net/Orda.js';
import { PROTOCOLLO, iniziali, mask } from '../src/online/Protocollo.js';
const snap = (p) => unpack(p.buf.slice().buffer);
test('Squadra · progressione da uno a otto, intensità e capienza', () => {
  for (const [n, w, b] of [
    [1, 1, 1],
    [2, 1.65, 1.75],
    [3, 2.25, 2.4],
    [4, 2.8, 3.1],
    [5, 3.3, 3.75],
    [6, 3.75, 4.35],
    [7, 4.15, 4.9],
    [8, 4.5, 5.5],
  ]) {
    const f = coefficienti(n, iniziali);
    assert.equal(f.volume, w);
    assert.equal(f.boss, b);
    assert.equal(coefficienti(n, { ...iniziali, dynamic: false }).boss, 1);
  }
  const { g, list, hub, step } = squadra(8);
  assert.equal(g.state.total, 36);
  step(120 - g.n);
  // I richiami periodici sono sfalsati. Chiedi una fotografia completa
  // allo stesso istante per confrontare fra loro gli otto punti di vista.
  for (const p of list) g.snapshot(p.player, true);
  const states = list.map(snap);
  for (const m of states) {
    assert.equal(m.n, 120);
    assert.equal(m.total, 36);
    assert.equal(m.players.length, 8);
    assert(m.spawn.length > 8);
    assert.equal(m.spawn.length, m.zombies.length);
    assert.deepEqual(m.zombies, states[0].zombies);
  }
  assert(new Set(g.z.actors.map((a) => a.aimId)).size >= 3);
  hub.leave(list[1]);
  g.game.begin(2);
  assert.equal(g.orda.factor.n, 7);
  assert.equal(g.state.total, Math.round(g.game.waves.count(2) * 4.15));
});
test('Boss · preavvisi, gravità, falsi bersagli, ritorno e ricompensa unica', () => {
  const { g, list, step } = squadra(8);
  for (const a of g.people) a.c.run.timer('grace', 80);
  g.game.start(10, 'specchio');
  g.game.summon();
  step(172);
  const b = g.state.boss;
  assert(b.hp > 0 && b.boss);
  for (const m of list.map(snap)) assert.equal(m.boss.hp, b.hp);
  const strike = (a) => {
    g.source = g.people[0];
    g.z.limbs.apply(a, 99999, 1);
    g.source = null;
  };
  strike(b);
  assert.equal(b.hp, 0);
  assert(!b.dead);
  step(70);
  assert.equal(b.hp, Math.round(0.38 * b.maxHp));
  g.spells.warn('copies');
  step(55);
  const echoes = g.z.actors.filter((q) => q.echo);
  assert.equal(echoes.length, 3);
  strike(echoes[0]);
  assert.equal(g.state.boss, b);
  assert(!g.game.done);
  g.spells.active = null;
  g.spells.warn('flip');
  const a = g.people[0],
    floor = a.s.feet;
  step(65);
  assert(a.s.feet > floor + 0.9);
  step(66);
  assert(Math.abs(a.s.feet - floor) < 0.08);
  g.spells.warn('shuffle');
  step(53);
  assert(g.people.every((q) => q.moveID === 2));
  strike(b);
  assert(b.dead && g.game.done);
  assert.equal(g.game.defeated, 1);
  assert(g.people.every((q) => q.stats.bosses === 1));
  for (const p of list) {
    const events = p.events.filter((e) => e.t === 'event');
    assert.equal(events.filter((e) => e.kind === 'kill' && e.d.boss).length, 1);
    for (const msg of events.filter((e) => e.kind === 'spell'))
      assert(events.some((e) => e.kind === 'portent' && e.d.kind === msg.d.kind && e.at < msg.at));
  }
});
test('Input · sequenza, stop senza comandi, niente teletrasporti', () => {
  const { g, list, step, send } = squadra();
  const a = g.people[0],
    x = a.s.x;
  send(0, { x: 999, ammo: 1000, hp: 1000, yaw: Math.PI / 2 }, mask.forward);
  send(0, { seq: 1, yaw: NaN }, mask.back);
  step(30);
  assert(a.s.x > x + 0.28 && a.s.x < x + 2);
  assert.equal(a.ack, 1);
  assert.equal(a.c.run.hp, 100);
  assert.equal(a.s.ammo, 48);
  const x1 = a.s.x;
  step(30);
  assert(Math.abs(a.s.x - x1) < 0.04);
  assert(snap(list[0]).ack === 1);
});

import { prova } from '../net/Collaudo.js';
import { COOP } from '../src/sistemi/PowerUpManager.js';
test('Bottino e scambio · concorrenza, accettazione singola e saldo', () => {
  const { g, hub, step, send } = squadra();
  hub.debug = true;
  const [a, b] = g.people;
  prova(a.p, { op: 'place', kind: 'chest' });
  step(4);
  const q = g.world.loot.all[450];
  assert(!q.taken);
  for (const i of [0, 1]) send(i, { pitch: -0.91, yaw: 0, press: mask.interact }, mask.interact);
  step(30);
  assert(q.taken);
  const [donor, recipient] = a.c.loadout.items.includes(q.id) ? [a, b] : [b, a];
  assert(!recipient.c.loadout.items.includes(q.id));
  assert.equal(g.action(donor.p, { do: 'offer', item: q.id, to: recipient.id }), null);
  const acceptance = { do: 'acceptItem', to: donor.id, serial: donor.offered.serial };
  assert.equal(g.action(recipient.p, acceptance), null);
  assert.equal(g.action(recipient.p, acceptance), 'unavailable');
  assert(!donor.c.loadout.items.includes(q.id));
  assert(recipient.c.loadout.items.includes(q.id));
  a.c.run.economy.balance = 125;
  b.c.run.economy.balance = 0;
  for (const amount of [-1, 0, 1.1, Infinity, '10', 126])
    assert.equal(g.action(a.p, { do: 'give', to: b.id, amount }), 'income');
  assert.equal(g.action(a.p, { do: 'give', to: b.id, amount: 75 }), null);
  assert.deepEqual(
    g.people.map((p) => p.c.run.economy.balance),
    [50, 75],
  );
});
test('Edicola · un solo addebito, radar di squadra e quote non riutilizzabili', () => {
  const { g, hub, step, send, list } = squadra(4);
  hub.debug = true;
  const [a, b] = g.people;
  prova(a.p, { op: 'money' });
  prova(a.p, { op: 'place', kind: 'edicola' });
  step(4);
  send(0, { yaw: a.s.yaw, pitch: a.s.pitch, press: mask.interact });
  step(6);
  assert.equal(a.shop, 'edicola');
  const order = { do: 'buy', shop: a.shop, quote: a.quote, id: 'uav1' };
  assert.equal(g.action(b.p, order), 'unavailable');
  assert.equal(g.action(a.p, order), null);
  assert.equal(g.action(a.p, order), 'unavailable');
  step(8);
  assert.deepEqual(
    g.people.map((p) => p.c.run.economy.balance),
    [5000 + 18 - 750, 5000, 5000, 5000],
  );
  for (const p of list) assert(snap(p).market.radar[0] > 0);
  a.s.x = 35;
  assert.equal(g.action(a.p, { ...order, quote: a.quote }), 'range');
});
test('Carte · EXP condivisa, coda e scelte individuali, limiti di squadra', () => {
  const { g, step } = squadra(8);
  const [a, b] = g.people;
  assert.equal(COOP.length, 12);
  assert.equal(g.experience.earn(87, a), 87);
  step(2);
  const ids = [];
  for (const q of g.people) {
    const r = q.c.run;
    assert.deepEqual([r.level, r.xp, r.pending.length], [3, 15, 2]);
    const set = r.hand.cards.map((x) => x.id);
    assert.equal(new Set(set).size, 5);
    ids.push(set.join('/'));
  }
  assert.equal(new Set(ids).size, 8);
  const cmd = { do: 'choose', hand: a.offerID, index: 0 };
  assert.equal(g.action(a.p, cmd), null);
  assert.equal(g.action(a.p, cmd), 'unavailable');
  assert.equal(a.c.run.pending.length, 1);
  assert.equal(b.c.run.pending.length, 2);
  assert.equal(g.action(b.p, { do: 'reroll', hand: b.offerID }), 'income');
  b.c.run.economy.balance = 90;
  assert.equal(g.action(b.p, { do: 'reroll', hand: b.offerID }), null);
  assert.equal(b.c.run.economy.balance, 40);
  for (const q of g.people)
    for (const [id, , max] of COOP) {
      for (let i = 0; i < max; i++) q.c.run.upgrade(id);
      assert.equal(q.c.run.upgrade(id), false);
    }
  assert.equal(g.market.discount, 0.27);
  assert.equal(g.experience.earn(50, b), 70);
});

test('Soccorso · interruzione, trasporto, cure ed Extra Life', () => {
  const { g, step, send } = squadra(3);
  const [a, b, c] = g.people;
  for (const q of [a, c]) q.c.run.timer('grace', 95);
  step(4);
  b.c.run.upgrade('life');
  g.damage(b, 300, 'Orda');
  assert.equal(b.life, 'up');
  assert.equal(b.c.run.lives, 0);
  b.c.run.timers.grace = b.c.run.timers.cool = 0;
  g.damage(b, 300, 'Orda');
  assert.equal(b.bleed, 30);
  const hold = (k, n = 1) => {
    for (let i = 0; i < n; i++) {
      send(0, {}, k);
      step();
    }
  };
  hold(mask.interact, 38);
  assert.equal(b.helper, a.id);
  hold(0);
  assert.equal(b.helper, 0);
  hold(mask.discard);
  assert.equal(a.carry, b.id);
  hold(mask.forward | mask.fire, 20);
  assert.equal(a.s.x, b.s.x);
  assert.equal(a.s.z, b.s.z);
  assert(!a.shot);
  hold(mask.discard);
  assert.equal(b.carriedBy, 0);
  hold(0);
  hold(mask.interact, 89);
  assert.equal(b.life, 'down');
  hold(mask.interact);
  assert.equal(a.stats.revives, 1);
  assert.equal(a.c.run.economy.balance, 90);
  assert.equal(b.c.run.hp, 42);
  assert.equal(b.life, 'up');
  g.damage(b, 1000, 'Orda');
  assert.equal(b.c.run.hp, 42);
});
test('Soccorso · tempo limite, spettatore e rientro con penalità', () => {
  const { g, step, room } = squadra(2);
  const [a, b] = g.people;
  a.c.run.timer('grace', 90);
  b.c.run.economy.balance = 600;
  room.settings.penalty = 15;
  g.damage(b, 350, 'Orda');
  step(899);
  assert.equal(b.life, 'down');
  step();
  assert.equal(b.life, 'dead');
  assert.equal(g.action(b.p, { do: 'observe', to: a.id }), null);
  g.game.begin(2);
  assert.equal(b.life, 'up');
  assert.equal(b.c.run.economy.balance, 510);
  assert(g.close(a.p, b.p, 4));
  for (const t of g.people) {
    t.c.run.timers.grace = 0;
    g.damage(t, 5000, 'Orda');
  }
  step();
  assert.equal(room.phase, 'over');
});

test('Rinforzo · preset, 3 s di protezione, recupero con token e anti-duplicazione', () => {
  const { g, hub, room, step, list } = squadra(2);
  const [a, b] = g.people;
  a.c.run.timer('grace', 120);
  b.c.run.timer('grace', 120);
  g.game.start(7);
  g.experience.earn(87);
  const fresh = (device) => {
    const p = {
      device,
      queued: 0,
      events: [],
      send(m) {
        if (m.t) this.events.push(m);
      },
      close() {},
    };
    p.write = (t, d) => hub.message(p, { t, ...d });
    p.write('hi', { v: PROTOCOLLO });
    return p;
  };
  const code = room.code,
    p = fresh('Terzo');
  p.write('join', { code: code.toLowerCase(), preset: 1 });
  const c = p.player.actor;
  assert.equal(c.active, false);
  p.write('loaded', { round: room.round });
  step(2);
  assert(c.active && c.c.run.timers.grace > 2.9 && c.c.run.timers.grace < 3);
  assert.equal(c.s.weapon, 33);
  assert.equal(c.c.run.level, a.c.run.level);
  assert.equal(c.c.run.lv.medic, 1);
  assert(g.close(a.p, c.p, 4));
  const m = { seq: 1, mask: mask.fire, press: mask.fire, yaw: 0, pitch: 0, round: room.round };
  p.write('input', m);
  step(5);
  assert.equal(c.c.run.timers.grace, 0);
  g.damage(c, 2000, 'Orda');
  step(4);
  assert.equal(c.life, 'down');
  const token = p.player.token;
  hub.leave(p);
  step(66);
  const other = fresh('Terzo');
  other.write('join', { code });
  assert.equal(other.events.at(-1).error, 'reserved');
  other.write('resume', { code, token });
  other.write('loaded', { round: room.round });
  assert.equal(other.player.actor, c);
  assert.equal(c.life, 'down');
  assert(c.bleed < 28);
  other.write('leave', {});
  other.write('join', { code });
  assert.equal(other.events.at(-1).error, 'abandoned');
});
test('Risultato comune, premi effettivi, rivincita, niente stato ereditato', () => {
  const { g, hub, room, step, list } = squadra(3);
  const { code, seed } = room;
  const a = g.people[1];
  a.stats.revives = 3;
  a.stats.meters = 302.6;
  for (const q of g.people) g.damage(q, 900, 'Orda');
  step(2);
  assert.equal(room.phase, 'over');
  const results = room.view().board;
  assert.equal(results.rows[0].id, a.id);
  assert.equal(results.awards.find((z) => z.name === 'Croce Rossa di Luco').id, a.id);
  assert.equal(results.awards.find((z) => z.name === 'Forrest Gump').value, 302);
  assert.equal(
    results.awards.find((z) => z.name === 'Gastone'),
    undefined,
  );
  list[0].write('again');
  assert.equal(room.phase, 'countdown');
  assert.equal(room.code, code);
  assert.notEqual(room.seed, seed);
  for (const p of list) p.write('loaded', { round: room.round });
  step(340);
  assert.equal(room.phase, 'play');
  assert.equal(room.game.actors.size, 3);
  assert(room.game.people.every((q) => q.stats.revives === 0 && q.life === 'up' && q.c.run.hp === 100));
});

test('Fuoco amico · la regola è fissata dal caposquadra prima della partita', () => {
  for (const friendly of [false, true]) {
    const { g, send, step } = squadra(2, 153, { friendly });
    const [a, b] = g.people;
    step(3);
    send(0, { yaw: Math.PI * 0.5, pitch: -0.25, press: mask.fire }, mask.fire);
    step(1);
    assert.equal(a.shot, 1);
    assert.equal(b.c.run.hp < 100, friendly);
    assert.equal(a.c.run.hp, 100);
  }
});

test('Boss · maggioranza dei giocatori pronti, voto singolo e avviso prima di attaccare', () => {
  const { g, list, room, step, connect } = squadra(2, 904);
  for (const q of g.people) q.c.run.timer('grace', 100);
  g.game.start(10, 'specchio');
  g.game.summon();
  step(12);
  assert.equal(g.state.phase, 'warning');
  const other = connect();
  other.write('vote');
  assert.equal(room.votes.size, 0);
  list[0].write('vote');
  list[0].write('vote');
  step(6);
  assert.equal(room.votes.size, 1);
  assert.equal(g.state.phase, 'warning');
  const v = snap(list[0]);
  assert(v.boss.line && v.boss.ability && v.boss.duration > v.timer);
  list[1].write('vote');
  step(3);
  assert.equal(g.state.phase, 'boss');
  assert.equal(room.votes.size, 0);
  step(220);
  const cues = (q) =>
    q.events
      .filter((e) => ['omen', 'ability'].includes(e.kind))
      .map((e) => [e.kind, e.at, e.d.serial, e.d.ability]);
  const out = cues(list[0]);
  assert.deepEqual(out, cues(list[1]));
  assert.equal(out[0][0], 'omen');
  assert.equal(out[1][0], 'ability');
  assert(out[1][1] - out[0][1] > 740);
  assert.equal(out[0][2], out[1][2]);
  g.state.phase = 'rest';
  g.state.timer = 20;
  list[0].write('vote');
  step(2);
  assert.equal(g.state.phase, 'rest');
  list[1].write('vote');
  step(2);
  assert.equal(g.state.wave, 11);
  assert.equal(g.orda.factor.n, 2);
  assert.equal(room.votes.size, 0);
});

test('La classifica libera il simulatore e resta accessibile durante una seconda partita', () => {
  const { g, room, hub, list, step } = squadra(2);
  const [a, b] = list;
  const { code, round } = room,
    token = b.player.token;
  hub.capacity = 1;
  const c = { ...a, player: null, device: 82, events: [] };
  c.write('create');
  c.write('ready', { value: true });
  c.write('start');
  assert.equal(c.events.at(-1).error, 'busy');
  for (const q of g.people) g.damage(q, 900, 'Orda');
  step();
  assert.equal(room.phase, 'over');
  const board = structuredClone(room.view().board);
  assert.equal(board.rows.length, 2);
  assert.equal(room.game, null);
  assert.equal(a.player.actor, null);
  assert.equal(a.player.state, null);
  assert.equal(g.actors.size, 0);
  c.write('start');
  assert.equal(c.player.room.phase, 'countdown');
  hub.leave(b);
  b.write('resume', { code, token });
  assert.equal(b.player.room, room);
  assert.deepEqual(b.events.filter((x) => x.t === 'seat').at(-1).room.board, board);
  a.write('again');
  assert.equal(a.events.at(-1).error, 'busy');
  assert.deepEqual(room.view().board, board);
  c.write('leave');
  a.write('again');
  assert.equal(room.round, round + 1);
  assert.equal(room.view().board, undefined);
});
