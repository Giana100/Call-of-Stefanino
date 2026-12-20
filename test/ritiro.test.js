import assert from 'node:assert/strict';
import test from 'node:test';
import { ProgressionManager } from '../src/catalogo.js';
import { Diario } from '../src/sistemi/Diario.js';
import {
  EQUIPMENT,
  FOOD,
  Loadout,
  GIORNO,
  PRODUCTS_BY_ID,
  STARTERS,
  foodUnlocked,
  mealCards,
} from '../src/sistemi/Dispensa.js';
import { schede } from '../src/arsenale.js';
import { squadra } from './supporto12.js';

test('Ritiro · il vecchio ID non è contiguo e non cambia gli altri numeri', () => {
  assert.deepEqual(
    FOOD.map((w) => w.id),
    [0, ...Array.from({ length: 83 }, (_, i) => i + 2)],
  );
  assert.equal(EQUIPMENT[1], undefined);
  assert.equal(PRODUCTS_BY_ID.pistacchio, undefined);
  assert.match(PRODUCTS_BY_ID.cannolo.ingredients, /pistacchio/);
  assert.equal(PRODUCTS_BY_ID.uvetta.id, 22);
  assert(![...GIORNO, ...STARTERS].includes(1));
  for (const w of FOOD) assert.equal(EQUIPMENT[w.id], w);
  assert.equal(foodUnlocked({ data: { equipment: ['pistacchio'] } }, 1), false);
  assert(!mealCards(null, 1, [1]).some((a) => a.id === 1 || a.worn));
});
test('Ritiro · entrambe le generazioni di profili passano ai rigatoni senza perdere scoperte o record', () => {
  const db = new Map();
  const store = { getItem: (k) => db.get(k), setItem: (k, s) => db.set(k, s) };
  store.setItem('luco.scoperte.2', JSON.stringify({ current: 1, found: [0, 1, 9, 14], record: 701 }));
  store.setItem(
    'luco.diario.1',
    JSON.stringify({
      edizione: 14,
      dayKit: 1,
      equipment: ['rigatoni', 'pistacchio', 'vinsanto'],
      prodotti: { pistacchio: { usi: 2 }, vinsanto: { usi: 7 } },
      contatori: { 1: [1, 4], 9: [2, 3] },
      kills: 901,
    }),
  );
  for (let i = 0; i < 2; i++) {
    const p = new ProgressionManager(store),
      d = new Diario(store);
    d.importa(p.data);
    assert.deepEqual(p.data, { current: 0, found: [0, 22, 9, 14], record: 701 });
    assert(!p.has(1) && !p.equip(1) && !p.discover(1));
    assert.equal(d.data.dayKit, 0);
    assert.equal(d.data.kills, 901);
    assert.equal(d.data.prodotti.vinsanto.usi, 7);
    assert.deepEqual(d.data.contatori, { 9: [2, 3] });
    assert(!JSON.stringify(d.data).includes('pistacchio'));
    assert(!d.add('equipment', 'pistacchio'));
    assert(!d.carry(1));
    const v = schede(d, 'Tutte', d.data.dayKit);
    assert.equal(v.length, 84);
    assert.deepEqual(
      v.filter((a) => a.worn).map((a) => a.id),
      [0],
    );
    for (const night of [true, false]) {
      const kit = new Loadout(d, night);
      assert(!kit.items.includes(1));
      assert.equal(kit.pickup({ id: 1 }), false);
      assert.equal(new Set(kit.items).size, night ? 1 : 2);
    }
  }
});
test('Ritiro · niente oggetti, selezione o scambi server con ID 1', () => {
  for (const seed of [88, 1234, 32892]) {
    const { g } = squadra(2, seed);
    assert(g.world.loot.items.length > 50);
    assert(g.world.loot.items.every((v) => v.id !== 1));
    for (const a of g.people) {
      const before = a.s.weapon;
      a.player.equip(1, true);
      assert.equal(a.s.weapon, before);
      assert(!a.c.loadout.pickup({ id: 1 }, a.player, a.c.run));
      assert(!a.c.loot.rilascia({ id: 1 }));
    }
    g.dispose();
  }
});
