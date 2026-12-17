import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { FOOD } from '../src/sistemi/Dispensa.js';
import { Rete } from '../src/sistemi/Rete.js';
import { Superfici } from '../src/sistemi/Superfici.js';
import { RARITIES, stream } from '../src/sistemi/bilanciamento.js';
import {
  candidates,
  cellId,
  drawFood,
  drawRarity,
  selectSites,
} from '../src/sistemi/LootDistributionManager.js';
import access from '../src/sistemi/accessi.json' with { type: 'json' };
test('Bottino · 3.6 km², dodici candidati e tre confezioni distinte per cella, sempre una in strada', () => {
  const extra = [];
  for (const [x, z] of access.scale) extra.push({ x, z, layer: 1 });
  for (const a of new Rete({ alt: () => 0 }).rooms) extra.push({ x: a.x, z: a.z, layer: -1 });
  let last;
  for (let t = 1; t <= 32; t++) {
    const list = selectSites(t, extra);
    assert.equal(list.length, 1080);
    assert.deepEqual(selectSites(t, extra), list);
    assert.notDeepEqual(last, list);
    last = list;
    for (let cell = 0; cell < 360; cell++) {
      const a = candidates(cell),
        b = list.slice(cell * 3, cell * 3 + 3);
      assert.equal(a.length, 12);
      assert.equal(new Set(a.map((x) => x.x + ',' + x.z)).size, 12);
      assert.ok([...a, ...b].every((p) => cellId(p.x, p.z) === cell));
      assert.equal(new Set(b.map((x) => x.x + ',' + x.z)).size, 3);
      assert.ok(b.some((p) => p.layer === 0));
    }
    assert.ok(list.some((p) => p.layer === -1) && list.some((p) => p.layer === 1));
  }
});
test('Probabilità · 200 mila estrazioni, rarità di base e superarma mitologica', () => {
  const rng = stream(2026),
    counter = Array(6).fill(0),
    set = new Set();
  let myth = 0;
  for (let i = 0; i < 2e5; i++) {
    const r = drawRarity(rng);
    counter[r]++;
    const v = drawFood(r, rng);
    set.add(v.id);
    assert.ok(v.rarity <= r);
    if (v.oneUse) {
      assert.equal(r, 5);
      myth++;
    }
  }
  assert.equal(set.size, FOOD.length);
  assert.ok(myth > 50 && myth < 250);
  for (const { id, weight } of RARITIES) assert.ok(Math.abs(counter[id] / 2000 - weight) < 0.245);
});
test('Rete · condotti, sale e botole comunicano a quota continua in entrambe le direzioni', () => {
  const net = new Rete({ alt: (x, z) => 0.034 * x - 0.014 * z });
  assert.equal(net.rooms.length, 19);
  assert.equal(net.portals.length, 7);
  for (const a of net.rooms) {
    assert.equal(net.floor(a.x, a.z), a.y);
    assert.ok(net.portals.filter((p) => net.waypoints(a, p)[0] === a).length >= 2);
    for (const p of net.portals) assert.equal(net.waypoints(a, p).at(-1), p);
  }
  for (const { a, b, n, m, l, len } of net.segments) {
    assert.ok(Math.abs(a.y - b.y) < len * 0.1);
    let prev = a.y;
    for (let j = 0; j < l; j += 0.09) {
      const x = a.x + n * j,
        z = a.z + m * j;
      assert.ok(net.sector(x, z, 0.36));
      assert.ok(Math.abs(net.floor(x, z) - prev) < 0.011);
      prev = net.floor(x, z);
    }
  }
});
test('Falde · supporto sul triangolo reale, bordo di caduta e passerella inclinata', () => {
  const roof = new Superfici(new T.Group());
  roof.triangle(0, 3, 0, 0, 5, 10, 12, 3, 0);
  assert.equal(roof.tile(2, 2), 3.4);
  assert.equal(roof.roof(8, 9), -Infinity);
  roof.deck(8, 9, 5, 1, 0, 1.2, 4, 0.2);
  assert.equal(roof.roof(9, 9), 5.2);
  assert.equal(roof.roof(9, 9.7), -Infinity);
});
