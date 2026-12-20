import test from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { BOSCAIOLI, NOMI } from '../src/boscaioli/Nomi.js';
import { xyz, dist, posti, capo } from '../src/boscaioli/Posti.js';
import { segui } from '../src/boscaioli/Sentieri.js';
import { attiva } from '../src/boscaioli/Specialita.js';
function mondo(seed = 195, allies = 4) {
  const m = squadra(2, seed, { frequency: 0, allies });
  m.step(2);
  const { g } = m,
    w = g.world,
    b = w.bosco,
    [a, d] = g.people,
    s = a.s,
    c = a.c;
  return { ...m, b, w, a, d, s, c };
}
const punto = (x, z, w) => ({ x, y: w.level.alt(x, z), z, layer: 0 });
test('Il Valeri · il server conferma una sola assunzione, avviso, congedo, fine e revoca del bonus', () => {
  const { b, w, a, c, s } = mondo();
  const o = b.lista.find((q) => q.posto === 'Valeri');
  assert(o && o.id === 'leonardo');
  s.yaw = Math.atan2(o.x - s.x, s.z - o.z);
  s.pitch = -0.11;
  assert.equal(w.nearby(a)?.kind, 'bosco');
  w.use(a);
  assert.equal(o.stato, 'attivo');
  assert.equal(o.resto, 45);
  assert(!b.usa(c, s, o));
  assert.equal(c.run.stat.reclute, 1);
  assert.equal(c.run.aiuto.rapido, 0.12);
  function aspetta(sec) {
    for (let i = 0; i < sec * 30; i++) b.tick(1 / 30);
  }
  aspetta(34);
  assert(!o.avvertito);
  aspetta(2);
  assert(o.avvertito);
  assert.equal(o.frasi & 4, 4);
  aspetta(9);
  assert.equal(o.stato, 'via');
  assert.equal(o.frasi & 8, 8);
  assert.equal(c.run.aiuto.rapido, undefined);
  const pos = xyz(o);
  aspetta(6);
  assert(dist(o, pos) > 1.2);
  aspetta(2);
  assert(!b.lista.includes(o));
});
test('Luoghi accessibili, sorpresa del boss, rarità dell’orologiaio e distribuzione riproducibile', () => {
  const { w, b } = mondo(416);
  assert.deepEqual(posti(w, 198), posti(w, 198));
  const capi = new Set();
  let rari = 0;
  for (let i = 1; i <= 180; i++) {
    capi.add(capo(i));
    b.avvia(i + 2143);
    assert(b.punti.length >= 13);
    assert(b.punti.some((p) => p.layer === -1));
    assert(b.punti.some((p) => p.layer === 1));
    for (const p of b.punti) {
      const id = b.estrai(p, p.id);
      if (id === 'matteo') rari++;
      assert.notEqual(id, b.riservato);
    }
  }
  assert(capi.size >= 17);
  assert(rari > 0 && rari < 65);
});
test('Due alleati seguono i pioli in salita e in discesa, anche nel sottosuolo, senza riposizionamenti', () => {
  const { b, w, c } = mondo();
  for (const scala of [w.ladders.outdoor[0], w.under.portals[0].ladder]) {
    const top = scala.hi.layer === 0 ? scala.lo : scala.hi,
      base = scala.hi.layer === 0 ? scala.hi : scala.lo;
    b.lista = [];
    const chi = ['tiziano', 'anna', 'npc1'].filter((k) => k !== b.riservato).slice(0, 2);
    const amici = chi.map((k) => b.nuovo(k, { ...base, posto: 'Scala' }));
    for (const q of [top, base]) {
      let target = { ...xyz(q), feet: q.y, yaw: 0 };
      c.paths.route = scala;
      for (let i = 0; i < 137; i++) for (const o of amici) segui(w, o, c, target, 1 / 30);
      for (const o of amici) {
        assert(!o.ritorni);
        assert.equal(o.layer, q.layer);
        assert(dist(q, o) < 1.67);
        assert(Math.abs(o.y - q.y) < 0.21);
      }
    }
  }
});
test('21 specialità, compagni temporanei e dialoghi sullo stesso mondo autorevole', () => {
  const { b, w, a, d, c, s, step } = mondo();
  b.lista = [];
  b.riservato = null;
  for (const x of BOSCAIOLI) {
    const o = b.nuovo(x.id, punto(s.x + 1, s.z, w), true);
    assert.equal(o.requisito, 'libero');
    assert(b.usa(c, s, o));
    assert.equal(o.totale, x.durata);
    attiva(b, o, c);
    assert.equal(o.carica, x.tempo);
    assert.equal(o.uso, 1);
    b.lista = [];
    b.coda = [];
  }
  const q = b.nuovo('francesco', punto(s.x + 2, s.z, w));
  assert(!b.usa(c, s, q, 1));
  q.ultimo = 0;
  assert(b.usa(c, s, q, 0));
  const m = b.nuovo('ilaria', punto(s.x + 0.7, s.z, w), true);
  assert(b.usa(c, s, m));
  assert.equal(b.attivi.length, 2);
  w.sim.aid.down(d);
  Object.assign(d.s, { x: s.x + 0.7, z: s.z - 0.1, feet: s.feet });
  step(127);
  assert.equal(d.life, 'up');
  assert.equal(q.rianimati + m.rianimati, 1);
  assert.equal(c.run.stat.reclute, 23);
});
test('Il limite di squadra è vincolante anche con Capobranco e il potenziamento aumenta la durata', () => {
  const { b, w, a, c, s } = mondo(77, 1);
  b.lista = [];
  b.riservato = null;
  c.run.upgrade('capobranco');
  c.run.upgrade('sagre');
  for (const id of ['tiziano', 'camilla']) {
    const o = b.nuovo(id, punto(s.x + 0.6, s.z, w), true);
    assert.equal(b.usa(c, s, o), id === 'tiziano');
  }
  assert.equal(b.attivi[0].totale, Math.round(45 * 1.45));
  assert.equal(b.attivi.length, 1);
});

import { Registro } from '../src/boscaioli/Registro.js';
import { pacco, applica } from '../src/boscaioli/Stato.js';
test('Diario personale, varianti, schede di rete complete e incrementali non duplicano i progressi', () => {
  const { g, b, w, a, c, s } = mondo();
  const storage = {
    getItem(k) {
      return this[k];
    },
    setItem(k, v) {
      this[k] = v;
    },
  };
  const r = new Registro(storage),
    replica = { lista: [] },
    last = new Map();
  const o = b.lista.find((o) => o.posto === 'Valeri');
  assert.equal(g.action(a.p, { do: 'tinte', varianti: { [o.id]: 2, cassano: 34, intruso: 1 } }), null);
  assert.deepEqual(a.looks, { [o.id]: 2 });
  assert(b.recluta(o, a));
  let i = 0;
  function invia(full) {
    const bosco = pacco(b, a, s, last, full, (i += 4));
    applica(replica, { bosco, time: b.t, full }, a.id);
    for (const z of replica.lista) r.aggiungi(195, z, a.id);
    r.salva();
  }
  invia(true);
  invia(false);
  assert.equal(replica.lista.find((v) => v.serial === o.serial).variante, 2);
  assert.equal(r.totale, 1);
  o.uccisi += 8;
  o.tempoSquadra += 11.1;
  o.rianimati += 1;
  o.frasi = 3;
  invia(false);
  invia(false);
  invia(true);
  r.cambia(o.id, 1);
  const q = new Registro(storage);
  q.aggiungi(195, o, a.id);
  assert.deepEqual(q.scheda(o.id), {
    incontri: 1,
    decimi: 111,
    uccisi: 8,
    rianimati: 1,
    frasi: 3,
    variante: 1,
    assunti: 1,
  });
  q.aggiungi(196, o, a.id);
  assert.equal(q.scheda(o.id).incontri, 2);
  assert.equal(q.scheda(o.id).decimi, 222);
  b.lista = [];
  invia(false);
  assert.equal(replica.lista.length, 0);
});

test('Alleati · liberano il mirino e restano su superfici percorribili mentre si mira dal Valeri', () => {
  const { b, w, a, s } = mondo();
  const o = b.lista.find((q) => q.posto === 'Valeri');
  assert(b.recluta(o, a));
  Object.assign(o, punto(s.x, s.z - 1.63, w));
  o.tempoSquadra = 3;
  s.yaw = 0;
  for (let i = 0; i < 45; i++) {
    b.tick(1 / 30);
    assert(!w.passaggi.blocked(o.x, o.z));
  }
  assert(Math.abs(o.x - s.x) > 0.85 || o.z > s.z + 0.55, [o.x, o.z, s.x, s.z].join(' '));
  assert(dist(s, o) < 4);
});
