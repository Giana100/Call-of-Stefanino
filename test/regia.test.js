import test from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { setup } from './banco.js';
import { leggiRitmo, FASI } from '../src/sistemi/RegiaOrda.js';
import { unpack } from '../src/online/Pacchetti.js';

test('Orda · sollievo temporaneo, ripresa e pressione continua', () => {
  const { game: g, s, loadout, run, context } = setup();
  const r = g.regia;
  r.solo = context;
  loadout.inizia(context);
  g.start(0);
  const fasi = new Set();
  function passa(sec) {
    for (let i = 0; i < sec * 30; i++) {
      g.state.seconds += 1 / 30;
      r.aggiorna(1 / 30, g, s);
      fasi.add(r.fase);
      assert.ok(r.attesa <= 2.3 && r.attesa >= 0.57);
    }
  }
  passa(12);
  assert.equal(r.fase, 'peak');
  assert.ok(r.attesa < 1);
  run.hp = 32;
  for (const id of loadout.items) loadout.reserve[id] = s.mag[id] = 0;
  passa(0.6);
  assert.equal(r.fase, 'recovery');
  assert.ok(r.limite >= 4 && r.attesa > 1);
  assert.equal(r.statistiche.munizioni, 0);
  assert.ok(r.statistiche.salute <= 0.32);
  const inizio = r.eta;
  while (r.fase === 'recovery' && r.eta < inizio + 7) passa(0.2);
  assert.ok(r.limite >= 4);
  assert.ok(r.eta - inizio < 6);
  assert.ok(r.attesa > 1);
  g.summon();
  passa(1);
  assert.equal(r.fase, 'climax');
  g.state.phase = 'hunt';
  g.state.timer = 20;
  g.state.boss = null;
  passa(5);
  assert.notEqual(r.fase, 'climax');
  assert.deepEqual([...fasi].sort(), [...FASI].sort());
  assert.ok(r.valore > 0 && r.valore < 1);
  assert.ok(r.limite >= 4);
});
test('Regia condivisa · la stessa intensità raggiunge tutti i membri, anche al rientro', () => {
  const { g, list, step } = squadra(8, 677253, { difficulty: 2 });
  step(78);
  const r = g.game.regia;
  assert.equal(r.statistiche.vivi, 8);
  assert.equal(r.statistiche.difficolta, 2);
  const d = r.statistiche.distanza;
  const q = g.people[5];
  q.s.x += 69;
  q.c.run.hp = 22;
  step(8);
  assert.ok(r.statistiche.distanza > d + 8);
  assert.ok(r.danni > 0.1);
  for (const p of list) {
    g.snapshot(p.player, true);
    const m = unpack(p.buf.slice().buffer);
    assert.deepEqual(leggiRitmo(m.ritmo), g.state.ritmo);
  }
});
test('Difficoltà fissa · il ritmo si sente, la cadenza dei rinforzi resta fissa', () => {
  const { g, step } = squadra(2, 3221, { dynamic: false });
  step(86);
  g.people[0].c.run.hp = 12;
  step(81);
  const r = g.game.regia;
  assert.equal(r.attesa, 1);
  assert.equal(r.limite, g.game.director.capacity(1));
  assert.ok(r.statistiche.salute < 0.65);
  assert.ok(Number.isInteger(r.codice));
});
