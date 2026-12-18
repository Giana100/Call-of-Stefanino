import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POWER_UPS, CARDS } from '../src/sistemi/PowerUpManager.js';
import { RoguelikeProgression } from '../src/sistemi/RoguelikeProgression.js';
import { EVOLUTIONS } from '../src/sistemi/SynergyManager.js';
import { EconomyManager } from '../src/sistemi/EconomyManager.js';
import { Loadout } from '../src/sistemi/Dispensa.js';
import { ShopManager, PRODUCTS, SHOPS } from '../src/sistemi/ShopManager.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { Diario } from '../src/sistemi/Diario.js';
import { BossManager } from '../src/incubo.js';

const play = (seed = 18, extra = {}) => new RoguelikeProgression({ random: stream(seed), ...extra });
test('Carte · cinque scelte distinte, costo, coda, speciali, esaurimento e maestrie', () => {
  const r = play();
  assert.equal(POWER_UPS.length, 30);
  assert.equal(r.gain(29), 29);
  assert.equal(r.deal(), null);
  r.gain(43);
  assert.equal(r.pending.length, 2);
  const first = r.deal();
  assert.equal(first.level, 2);
  const old = first.cards.map((c) => c.id);
  assert.equal(new Set(old).size, 5);
  assert.equal(r.reroll(), false);
  assert.equal(r.choose(7), false);
  r.reward('wave');
  assert.equal(r.economy.balance, 150);
  assert.ok(r.reroll());
  assert.equal(r.economy.balance, 100);
  assert.equal(r.rollCost, 75);
  const h = r.deal();
  assert.ok(h.cards.every((c) => !old.includes(c.id)));
  assert.ok(r.choose(2));
  assert.equal(r.lv[h.cards[2].id], 1);
  assert.equal(r.choose(2), false);
  assert.equal(r.deal().level, 3);
  r.choose(1);
  assert.equal(r.deal(), null);
  r.reward('boss');
  assert.ok(r.deal().special);
  assert.ok(r.hand.cards.some((c) => c.rarity >= 4));
  r.choose(0);
  for (const [id, , max] of POWER_UPS) {
    while (r.upgrade(id)) assert.ok(r.lv[id] <= max);
    assert.equal(r.lv[id], max);
    const hand = r.powers.deal();
    assert.equal(new Set(hand.map((a) => a.id)).size, 5);
    assert.ok(!hand.find((c) => c.id === id));
    for (const c of hand) {
      assert.equal(c.rank + 1, c.next);
      assert.ok(c.description);
      assert.ok(c.next <= CARDS[c.id].max);
    }
  }
  assert.ok(r.powers.deal().every((c) => !Number.isFinite(c.max)));
});
test('Sinergie · dieci coppie attive una volta sola con effetti misurabili e reset a fine partita', () => {
  const seen = [],
    r = play(38, {
      emit: (k, v) => {
        if (k === 'synergy') seen.push(v.id);
      },
    });
  for (const pair of EVOLUTIONS) {
    assert.ok(r.upgrade(pair.left));
    assert.ok(r.upgrade(pair.right));
    assert.ok(r.syn[pair.id]);
  }
  assert.equal(new Set(seen).size, 10);
  assert.equal(seen.length, 10);
  assert.equal(r.lives, 2);
  assert.equal(r.dashes, 2);
  assert.ok(r.dash());
  assert.equal(r.dash(), false);
  assert.ok(r.timers.ghost);
  r.tick(0.35);
  assert.ok(r.dash());
  assert.equal(r.dashes, 0);
  assert.equal(r.maxHp, 120);
  assert.equal(r.reward('common'), 22);
  assert.ok(r.magnet > 6);
  assert.ok(r.multiplier > 1.34);
  r.hurt(1000);
  assert.equal(r.lives, 1);
  assert.equal(r.hp, 120);
  r.end();
  assert.equal(r.lives, 0);
  assert.equal(r.hp, 120);
  assert.ok(Object.values(r.lv).every((a) => a === 0));
  assert.deepEqual(Object.keys(r.syn), []);
  assert.equal(r.deal(), null);
});
test('Stefanini · tariffe base, tre negozi, validazione acquisti e sconti', () => {
  const e = new EconomyManager();
  assert.deepEqual(
    ['common', 'special', 'elite', 'wave', 'boss', 'event', 'secret'].map((k) => e.earn(k)),
    [10, 30, 75, 150, 750, 250, 100],
  );
  for (const amount of [-1, 1.2, NaN, Infinity, 1e5]) assert.equal(e.pay(amount), false);
  const r = play(),
    g = { nextBoss: { name: 'Re', ability: 'Gelo' }, state: { wave: 3 } },
    calls = [],
    radar = { covers: () => false, start: (v) => calls.push(v.duration) },
    shop = new ShopManager(r, radar, g, { has: () => true }, new Loadout());
  assert.equal(SHOPS.length, 3);
  assert.equal(PRODUCTS.length, 23);
  assert.equal(shop.buy('jimmy', 'heal').ok, false);
  assert.equal(shop.buy('jimmy', 'energy').ok, false);
  assert.equal(r.economy.balance, 0);
  r.economy.balance = 30000;
  r.hurt(85);
  for (const item of PRODUCTS) {
    const receipt = shop.buy(item.shop, item.id);
    assert.ok(receipt.ok, item.id);
    assert.equal(receipt.cost, Math.ceil(item.price / 2));
  }
  assert.equal(r.freeRolls, 1);
  assert.equal(r.hp, r.maxHp);
  assert.equal(r.lives, 1);
  assert.deepEqual(calls, [30, 60, 90, Infinity]);
  assert.ok(r.damage > 2);
  assert.ok(r.cadence > 1);
  r.tick(95);
  assert.equal(r.damage, 1);
  assert.equal(r.cadence, 1);
});
test('Profilo · conserva scoperte, record e traguardi, esclude il portafoglio e i ranghi', () => {
  const save = new Map(),
    storage = { getItem: (k) => save.get(k), setItem: (k, v) => save.set(k, v) };
  const diary = new Diario(storage);
  const r = play(16, { diary });
  r.discover('cantina', true);
  assert.equal(r.discover('cantina', true), false);
  r.upgrade('double');
  r.upgrade('feather');
  r.killed({ tier: 'common', kind: 'paesano' });
  r.killed({ boss: true });
  r.tick(62);
  r.end();
  const read = new Diario(storage);
  assert.equal(read.data.kills, 2);
  assert.equal(read.data.bosses, 1);
  assert.equal(read.data.minutes, 1);
  assert.ok(read.data.achievements.includes('cantina'));
  assert.deepEqual(read.data.secrets, ['cantina']);
  assert.deepEqual(read.data.evolutions, ['bird']);
  assert.ok(read.data.earned >= 860);
  const b = play(255, { diary: read });
  assert.equal(b.economy.balance, 0);
  assert.equal(b.lv.double, 0);
  assert.ok(!save.has('luco.scoperte.2'));
  assert.doesNotThrow(() => new Diario({ getItem: () => '{' }));
});
test('Boss · uno stesso avversario cambia mutazione e mantiene il contatore delle apparizioni', () => {
  const m = new BossManager(stream(41));
  let last;
  for (let i = 1; i <= 30; i++) {
    const b = m.prepare(i * 5, 'nebbia');
    assert.equal(b.iteration, i);
    if (i > 1) assert.notEqual(b.mutation?.id, last?.mutation?.id);
    last = b;
    m.appeared(b);
  }
});
