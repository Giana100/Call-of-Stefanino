import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { creaScultura } from '../src/officina.js';
import { FOOD } from '../src/sistemi/Dispensa.js';
import { stampo } from '../src/dispensa/Modello.js';
import { VARIANTI } from '../src/dispensa/Ricette.js';
import { GRIPS } from '../src/sistemi/AnimationController.js';

test('DISPENSA · 588 sculture, sette livelli, UV di marca e ingredienti, normali e budget separati', () => {
  const tot = Array(7).fill(0);
  for (const w of FOOD) {
    assert.ok(GRIPS[w.key].flat().every(Number.isFinite));
    const costi = [];
    for (let lod = 0; lod < tot.length; lod++) {
      const data = stampo(w, lod);
      assert.ok(Number.isFinite(data.end + data.grip));
      assert.ok(
        lod === 0 || lod === 3 ? data.inserti > 0 : data.inserti === 0,
        w.key + ' · inserti della matrice Blender',
      );
      let n = 0,
        pagine = [0, 0, 0];
      for (const b of data.parts.filter(Boolean)) {
        assert.ok(b.pivot.every(Number.isFinite) && b.pos.every(Number.isFinite));
        assert.equal(b.idx.length % 3, 0);
        assert.ok(b.idx.length);
        assert.ok(b.idx.every((i) => i < b.pos.length / 3));
        assert.equal(b.n.length, b.pos.length);
        assert.equal(b.col.length * 3, b.pos.length * 4);
        assert.equal(b.uv.length * 3, b.pos.length * 2);
        for (let i = 0; i < b.n.length; i += 3) {
          const d = b.n[i] ** 2 + b.n[i + 1] ** 2 + b.n[i + 2] ** 2;
          if (d < 126 ** 2 || d > 128 ** 2) assert.fail(w.key + ' · normale fuori scala ' + lod + ' ' + i);
          const s = b.col[(4 * i) / 3 + 3];
          if (s !== 15 && s !== 31) continue;
          const pagina = Math.min(2, Math.floor(b.uv[(2 * i) / 3] / 21845));
          pagine[pagina]++;
        }
        n += b.idx.length / 3;
      }
      assert.ok(
        pagine[0] >= 4 && pagine[1] >= 4 && (!w.gruppo || pagine[2] >= 4),
        w.key + ' · pagine ' + pagine.join('/') + ' · ' + lod,
      );
      costi.push(n);
      tot[lod] += n;
      if (w.throwable) assert.ok(data.parts[1]);
    }
    const [fps, vicino, terra, hero, medio, lontano] = costi;
    assert.ok(
      hero > fps && fps > vicino && vicino > medio && medio > lontano && terra < vicino,
      w.key + ' · ' + costi.join('/'),
    );
  }
  assert.ok(tot[3] < 3900000 && tot[4] < 190000 && tot[5] < 110000 && tot[6] < 540000);
  assert.ok(tot[0] < 2100000 && tot[1] < 440000 && tot[2] < 125000);
});
test('DISPENSA · stessa matrice dello stampo, trasformazioni e materiale indipendenti', () => {
  assert.equal(VARIANTI.length, 10);
  for (const [i, w] of FOOD.entries()) {
    const a = creaScultura(new T.Group(), w),
      b = creaScultura(new T.Group(), w, 'fps', 1 + (i % 9));
    const index = a.pieces.findIndex((o) => o.isMesh);
    const p = a.pieces[index],
      q = b.pieces[index];
    assert.equal(p.geometry.attributes.position.array, q.geometry.attributes.position.array);
    assert.notEqual(p.geometry, q.geometry);
    assert.notEqual(p.material, q.material);
    assert.notEqual(a.movimento, b.movimento);
    p.position.x += 41;
    assert.notEqual(p.position.x, q.position.x);
    assert.equal(a.pack.visible, false);
    assert.ok(a.root.name.includes(w.name));
    assert.ok(new T.Box3().setFromObject(a.root).getSize(new T.Vector3()).length() > 100);
  }
});
test('DISPENSA · modelli per la cooperativa e per il loot a complessità decrescente', () => {
  for (const w of FOOD) {
    const cost = ['fps', 'squadra', 'terra'].map((uso) =>
      creaScultura(new T.Group(), w, uso).pieces.reduce((n, o) => n + (o.geometry?.index.count ?? 0), 0),
    );
    assert.ok(cost[2] < cost[1] && cost[1] < cost[0], w.name);
  }
});
