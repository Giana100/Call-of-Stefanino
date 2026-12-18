import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { banchi, luoghi, ricordi, punto, sorteggio } from '../src/paese/Atlante.js';
import { Incontri, cammino } from '../src/paese/Incontri.js';
import { RoguelikeProgression } from '../src/sistemi/RoguelikeProgression.js';
import { Campioni } from '../src/suono/Campioni.js';
import { squadra } from './supporto12.js';

function avvicina(a, o, d = 1.32, lato = 0) {
  const { s, c } = a,
    x = o.x + o.n * d + o.m * lato,
    z = o.z + o.m * d - o.n * lato;
  Object.assign(s, {
    x,
    z,
    layer: 0,
    yaw: Math.atan2(o.x - x, z - o.z),
    pitch: Math.atan2((o.spec.alto || 0.12) - s.eye, d),
    feet: c.traversal.ground(x, z),
    swap: 0,
  });
  c.engine.cam.position.set(x, s.feet + s.eye, z);
}
test('26 presenze, identiche per stanza, tutte sorteggiabili, nave rara', () => {
  const num = luoghi.map(() => 0),
    posti = luoghi.map(() => new Set());
  assert.equal(new Set(luoghi.map((l) => l.id)).size, 26);
  assert.equal(ricordi.length, 4);
  assert.deepEqual(sorteggio(-123), sorteggio(-123 >>> 0));
  for (let i = 0; i < 5000; i++)
    for (const [idx, v] of sorteggio(i).entries())
      if (v.presente) {
        num[idx]++;
        posti[idx].add(v.indice);
      }
  for (const [idx, s] of luoghi.entries()) {
    assert.equal(posti[idx].size, s.posti.length, s.id);
    assert.ok(Math.abs(num[idx] / 5000 - s.caso) < 0.026, s.id);
    if (s.id === 'nave') assert.ok(num[idx] > 90 && num[idx] < 225);
  }
});
test('Tutte le posizioni esterne, le salite e le vie di fuga sono libere anche per la capsula reale', () => {
  const { g } = squadra(),
    w = g.world,
    c = g.people[0].c;
  w.incontri.reset();
  c.interactions.local = w.interactions.solids;
  for (const night of [true, false]) {
    w.notte.avvia(night);
    w.passaggi.refresh();
    for (const spec of luoghi) {
      for (const [i, pos] of spec.posti.entries()) {
        const o = punto(spec, i, w.level.alt);
        const { x, z, n, m, lunghezza: L } = o;
        const id = spec.id + i + ' ' + (night ? 'notte' : 'giorno');
        assert.ok(Math.hypot(x - 68.35, z + 137.95) > 35, id);
        if (
          spec.id === 'nave' ||
          (pos.length === 5 && ['brochure', 'cartolina', 'citazione'].includes(spec.id))
        )
          continue;
        let prima = o.y;
        for (let j = 0; j <= L * 5; j++) {
          const X = x + (n * j) / 5,
            Z = z + (m * j) / 5,
            Y = c.traversal.ground(X, Z);
          assert.equal(w.passaggi.blocked(X, Z), false, id);
          assert.equal(c.traversal.blocked({ feet: Y, layer: 0 }, X, Z), false, id + ' ' + j);
          if (L) assert.ok(Math.abs(Y - prima) < 0.13, id + ' pendenza');
          prima = Y;
        }
        if (spec.id === 'pinguino') assert.ok(prima - o.y > 1.7, id);
      }
    }
  }
});
test('Interazione normale di due partecipanti, con contesa, reset e cooldown, in ogni posizione', () => {
  const { g } = squadra(),
    w = g.world,
    f = w.incontri;
  const griglia = Array.from({ length: 180 }, (_, i) => sorteggio(i));
  const [a, b] = g.people;
  for (let slot = 0; slot < 2; slot++)
    for (const [idx, spec] of luoghi.entries()) {
      if (!(spec.uso || spec.ricordo || spec.id === 'idromiele')) continue;
      const seed = griglia.findIndex((r) => r[idx].indice === slot && r[idx].presente);
      f.avvia(seed);
      const o = f.elenco[idx];
      assert.ok(o.presente);
      for (const u of g.people) {
        u.c.run.hp = 48;
        for (const lato of [-0.5, -0.26, 0, 0.28, 0.5]) {
          avvicina(u, o, 1.23, lato);
          assert.equal(w.nearby(u)?.incontro?.idx, idx, spec.id + ' · lato ' + lato);
        }
        avvicina(u, o, 1.23, u === a ? -0.26 : 0.28);
      }
      const inventario = a.c.loadout.items.slice();
      g.use(a);
      g.use(b);
      g.use(a);
      assert.equal(o.contatore, 1);
      assert.equal(o.autore, a.id);
      assert.deepEqual(a.c.loadout.items, inventario);
      assert.equal(a.c.run.hp, spec.id === 'idromiele' ? 73 : 48);
      assert.equal(b.c.run.hp, 48);
      f.ora = 4.95;
      g.use(b);
      assert.equal(o.contatore, 1);
      f.ora = 31;
      g.use(b);
      assert.equal(o.contatore, spec.uso ? 2 : 1);
      assert.notEqual(w.nearby(b)?.incontro?.idx, idx);
    }
});
test('Idromiele solo e co-op · salute massima, niente sprechi, cure percentuali, niente resurrezione né uso da un tetto', () => {
  const { g } = squadra(),
    w = g.world,
    a = g.people[0],
    c = a.c;
  const originale = c.run;
  for (const solo of [true, false]) {
    c.run = solo ? new RoguelikeProgression({ random: () => 0.5, emit() {}, night: true }) : originale;
    for (const bonus of [0, 3])
      for (const hp of [0, 8, 65, 98, 100]) {
        w.incontri.avvia(98);
        const o = w.incontri.usi.find((p) => p.spec.id === 'idromiele');
        const r = c.run;
        r.lv.hp = bonus;
        r.hp = (r.maxHp * hp) / 100;
        avvicina(a, o);
        a.s.layer = 1;
        g.use(a);
        assert.equal(o.contatore, 0);
        a.s.layer = 0;
        const avant = r.hp;
        for (let i = 0; i < 3; i++) {
          if (solo) {
            w.nearby(a);
            a.c.interactions.activate(a.s);
          } else g.use(a);
        }
        const consuma = hp > 0 && hp < 100;
        assert.equal(r.hp, consuma ? Math.min(r.maxHp, avant + Math.round(r.maxHp / 4)) : avant);
        assert.equal(o.contatore, +consuma);
      }
  }
});
test('Il salto del gatto non muove il giocatore e si replica una sola volta, anche dopo un pacchetto completo', () => {
  const { g } = squadra(),
    w = g.world,
    f = w.incontri,
    a = g.people[0];
  const o = f.attivi.find((o) => o.spec.id === 'gatto');
  avvicina(a, o, 2);
  const { x, z, yaw } = a.s;
  a.s.layer = -1;
  f.osserva(a.s);
  assert.equal(o.contatore, 0);
  a.s.layer = 0;
  f.ora = 1.75;
  for (let i = 0; i < 4; i++) f.osserva(a.s);
  assert.equal(o.contatore, 1);
  assert.deepEqual([a.s.x, a.s.z, a.s.yaw], [x, z, yaw]);
  const copia = new Incontri({ level: w.level, interactions: { add: (o) => o } });
  copia.avvia(g.seed);
  g.n++;
  const righe = w.packet(a.p, true).e;
  assert.ok(righe.length);
  copia.ricevi(1.78, righe);
  assert.equal(w.packet(a.p, false).e, undefined);
  copia.ricevi(2.06, righe);
  const q = copia.elenco[o.idx];
  assert.equal(q.contatore, 1);
  assert.equal(q.autore, a.id);
  for (const t of [0, 0.27, 0.54, 1, 2.91, 18]) {
    const p = cammino(o, t + 1.75, w.level.alt, {});
    assert.deepEqual(p, cammino(q, t + 1.75, w.level.alt, {}));
    if (t === 0.27) assert.ok(p.salto > 0.86);
    if (t >= 2.91) {
      assert.equal(p.d, o.lunghezza);
      assert.equal(p.salto, 0);
    }
  }
});
test('Banca paese · 10 cue PCM finiti senza richieste di riproduzione', async () => {
  const campioni = new Campioni();
  await campioni.prepara(readFileSync('assets/suono/paese.bin'), (n, hz) => {
    const ar = new Float32Array(n);
    return { getChannelData: () => ar, duration: n / hz };
  });
  assert.equal(campioni.numero, 10);
  for (const k of [
    'nave',
    'pinguino',
    'gatto',
    'idromiele',
    'skate',
    'dogana',
    'cartello',
    'gamba',
    'citofono',
    'piano',
  ]) {
    const clip = campioni.prendi(k),
      pcm = clip.getChannelData(0);
    assert.ok(clip.duration > 0.55 && clip.duration < 5, k);
    assert.ok(pcm.every(Number.isFinite));
    assert.ok(pcm.reduce((sum, x) => sum + x * x, 0) / pcm.length > 0.003, k);
  }
});

test('I due banchi richiedono presenza e visuale. Nessun acquisto di profilo è un ordine di partita', () => {
  const { g, list } = squadra(2),
    [a, b] = g.people;
  const apribili = (peer) => peer.events.filter((e) => e.t === 'banco').map((e) => e.id);
  a.c.run.economy.balance = 5000;
  const kit = a.c.loadout.items.slice(),
    somme = g.people.map((p) => p.c.run.economy.balance);
  for (const [i, q] of banchi.entries()) {
    const p = { ...q, spec: { alto: q.alto }, m: Math.cos(q.yaw), n: Math.sin(q.yaw) };
    for (const d of [-0.48, 0, 0.42]) {
      avvicina(a, p, 1.33, d);
      assert.equal(g.world.nearby(a)?.banco, q.id);
    }
    avvicina(a, p, 2.7);
    assert(!g.world.nearby(a)?.banco);
    g.use(a);
    assert.equal(apribili(list[0]).length, i);
    avvicina(a, p, 1.38);
    a.s.yaw += Math.PI;
    assert(!g.world.nearby(a)?.banco);
    avvicina(a, p, 1.38);
    a.s.layer = 1;
    assert(!g.world.nearby(a)?.banco);
    avvicina(a, p, 1.38);
    a.quote = 7;
    a.shop = 'jimmy';
    g.use(a);
    assert.equal(a.quote, 0);
    assert.equal(a.shop, null);
    assert.equal(apribili(list[0])[i], q.id);
    assert.deepEqual(apribili(list[1]), []);
    for (const m of [
      { do: 'buy', shop: q.id, id: 40, quote: 7, prezzo: 0 },
      { do: 'equip', id: 40 },
      { do: 'dotazione', id: 40 },
      { do: 'give', to: b.id, amount: -55 },
      { do: 'offer', item: 40, to: b.id },
      { do: 'ritira', amount: 120 },
    ])
      assert.ok(g.action(a.p, m), m.do);
    assert.deepEqual(a.c.loadout.items, kit);
    assert(!b.c.loadout.items.includes(40));
    assert.deepEqual(
      g.people.map((u) => u.c.run.economy.balance),
      somme,
    );
  }
});
