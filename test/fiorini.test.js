import test from 'node:test';
import assert from 'node:assert/strict';
import { Diario } from '../src/sistemi/Diario.js';
import { CHIAVE_FIORINI, COFANETTO, CIMELIO, CAMBIO, LISTA } from '../src/sistemi/Fiorini.js';
import { foodUnlocked, Loadout, STARTERS, PRODUCTS_BY_ID as P } from '../src/sistemi/Dispensa.js';
import { ricordi } from '../src/paese/Atlante.js';

const memoria = () => {
  const m = new Map();
  const store = { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v) };
  function apri() {
    const diario = new Diario(store);
    diario.importa();
    return diario;
  }
  return { m, store, apri };
};
const acquista = (f, p) => f.registra('compra', p.arma.id, p.prezzo);
test('La dote della legatoria è unica, le ricevute sopravvivono a due schede e al rientro', async () => {
  const { apri } = memoria();
  const a = apri(),
    b = apri(),
    f = a.fiorini,
    g = b.fiorini;
  assert.equal(f.saldo, 0);
  assert.equal(await acquista(f, LISTA[0]), 'fondi');
  assert.deepEqual(await Promise.all([f.registra('ritira'), g.registra('ritira')]), ['ok', 'ritirato']);
  const p = LISTA[0];
  assert.deepEqual(await Promise.all([acquista(g, p), acquista(f, p), acquista(f, LISTA[1])]), [
    'ok',
    'presente',
    'fondi',
  ]);
  assert.equal(f.saldo, COFANETTO - p.prezzo);
  assert.equal(a.data.dayKit, -1);
  assert.equal(a.carry(p.arma.id), true);
  const c = apri();
  assert.equal(c.fiorini.saldo, 45);
  assert.equal(c.fiorini.posseduta(p.arma.key), true);
  assert.equal(c.data.equipment.filter((k) => k === p.arma.key).length, 1);
  assert.equal(foodUnlocked(c, p.arma.id), true);
  assert.deepEqual(new Loadout(c, false).items, [p.arma.id, P.uvetta.id]);
  assert.deepEqual(new Loadout(c, true).items, [STARTERS[0]]);
  assert.deepEqual(new Loadout(c, true, true).items, [P.cantucci.id]);
});
test('Compatibilità · i ritrovamenti, anche precedenti, non si pagano e non sono acquisti', async () => {
  const { apri, m } = memoria();
  m.set(
    'luco.diario.1',
    JSON.stringify({
      edizione: 14,
      dayKit: 40,
      earned: 101,
      ricordi: ['no', ricordi[0].id, ricordi[0].id],
      equipment: ['tortello'],
      games: 11,
    }),
  );
  const a = apri(),
    f = a.fiorini;
  assert.equal(f.saldo, 2 + CIMELIO);
  assert.equal(await acquista(f, LISTA[0]), 'presente');
  assert(!f.posseduta('tortello'));
  a.add('ricordi', ricordi[1].id);
  a.inc('earned', 2 * CAMBIO);
  assert.equal(await f.registra('ritira'), 'ok');
  assert.equal(f.saldo, COFANETTO + 4 + 2 * CIMELIO);
  assert.equal(await acquista(f, LISTA[1]), 'ok');
  const d = apri();
  assert.equal(d.data.games, 11);
  assert.equal(d.data.dayKit, 40);
  assert.equal(d.data.earned, 201);
  assert.equal(d.fiorini.saldo, COFANETTO + 4 + 2 * CIMELIO - LISTA[1].prezzo);
});
test('Tutti gli articoli sono univoci, acquistabili, permanenti e usabili solo come scelta di giorno', async () => {
  const { apri } = memoria();
  const d = apri(),
    f = d.fiorini;
  d.inc('earned', 100000);
  d.save();
  const iniziali = new Loadout(d, false);
  let tot = 0;
  for (const p of LISTA) {
    const w = p.arma;
    assert(!w.oneUse && w.id !== 1);
    assert.equal(await acquista(f, p), 'ok');
    assert.equal(await acquista(f, p), 'presente');
    tot += p.prezzo;
    assert.equal(f.saldo, 2000 - tot);
    const di = apri();
    di.carry(w.id);
    const fresh = apri();
    assert.equal(new Loadout(fresh, false).items[0], w.id);
    assert.deepEqual(new Loadout(fresh, true).items, [STARTERS[0]]);
  }
  assert.deepEqual(iniziali.items, [0, 22]);
  assert.equal(apri().fiorini.registro.acquisti.length, LISTA.length);
});
test('Niente ID ritirato, prezzo alterato, credito arbitrario o saldo sotto zero', async () => {
  const { apri } = memoria(),
    f = apri().fiorini;
  for (const [id, prezzo] of [
    [1, 1],
    ['40', 75],
    [40, -75],
    [40, 0],
    [40, NaN],
    [null, 1],
    [Infinity, 0],
    [{}, 1],
  ])
    assert.equal(await f.registra('compra', id, prezzo), 'assente');
  assert.equal(await f.registra('incassa', 1, 120), 'assente');
  assert.equal(f.saldo, 0);
});
test('Archivio pieno, negato o incompatibile · nessuna vendita fantasma, nessuna riscrittura', async () => {
  const { apri, m, store } = memoria(),
    d = apri(),
    f = d.fiorini;
  await f.registra('ritira');
  const dati = m.get(CHIAVE_FIORINI);
  const scrivi = store.setItem;
  store.setItem = () => {
    throw Error('Quota');
  };
  assert.equal(await acquista(f, LISTA[0]), 'memoria');
  assert.equal(f.saldo, COFANETTO);
  assert(!foodUnlocked(d, 40));
  assert.equal(m.get(CHIAVE_FIORINI), dati);
  assert.equal(d.carry(22), false);
  assert.equal(d.data.dayKit, -1);
  store.setItem = scrivi;
  for (const str of [
    '{',
    'null',
    '{"v":3}',
    dati.replace('[],"acquisti":[]', '[],"acquisti":["tortello","tortello"]'),
  ]) {
    m.set(CHIAVE_FIORINI, str);
    assert.equal(await acquista(f, LISTA[0]), 'memoria');
    assert.equal(m.get(CHIAVE_FIORINI), str);
  }
  assert.equal(
    await new Diario({
      getItem() {
        throw Error('Bloccata');
      },
    }).fiorini.registra('ritira'),
    'memoria',
  );
});
test('Se manca spazio per il secondo salvataggio la ricevuta ricostruisce lo sblocco', async () => {
  const { apri, m, store } = memoria(),
    d = apri(),
    f = d.fiorini;
  await f.registra('ritira');
  const originale = store.setItem;
  store.setItem = (k, v) => {
    if (k !== CHIAVE_FIORINI) throw Error('Pieno');
    m.set(k, v);
  };
  assert.equal(await acquista(f, LISTA[0]), 'ok');
  store.setItem = originale;
  const a = apri();
  assert.equal(a.fiorini.saldo, 45);
  assert(foodUnlocked(a, 40));
  assert.equal(await acquista(a.fiorini, LISTA[0]), 'presente');
});

test('Una vecchia scheda che salva non cancella cimeli, ricette gratuite, saldo o scelta di giorno', async () => {
  const { apri } = memoria();
  const prima = apri(),
    altra = apri();
  const p = LISTA[0];
  const q = LISTA[1];
  assert.equal(await prima.fiorini.registra('ritira'), 'ok');
  assert.equal(await acquista(prima.fiorini, p), 'ok');
  assert.equal(prima.carry(p.arma.id), true);
  prima.add('equipment', q.arma.key);
  prima.add('ricordi', ricordi[1].id);
  prima.inc('earned', 100);
  prima.save();
  altra.add('ricordi', ricordi[0].id);
  altra.save();
  const r = apri();
  assert.equal(r.data.dayKit, p.arma.id);
  assert.equal(foodUnlocked(r, q.arma.id), true);
  assert.equal(r.fiorini.saldo, COFANETTO - p.prezzo + CIMELIO * 2 + 2);
  assert.equal(await acquista(altra.fiorini, q), 'presente');
  assert.equal(altra.carry(q.arma.id), true);
  prima.inc('games', 1);
  prima.save();
  assert.equal(apri().data.dayKit, q.arma.id);
});

test('Uno sblocco in una seconda finestra impedisce un addebito da una vetrina già aperta', async () => {
  const { apri } = memoria();
  const prima = apri(),
    altra = apri(),
    p = LISTA[0];
  assert.equal(await prima.fiorini.registra('ritira'), 'ok');
  altra.add('equipment', p.arma.key);
  altra.save();
  assert.equal(await acquista(prima.fiorini, p), 'presente');
  assert.equal(apri().fiorini.saldo, COFANETTO);
});
