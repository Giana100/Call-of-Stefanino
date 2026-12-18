import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { creaScultura } from '../src/officina.js';
import { EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { stampo } from '../src/dispensa/Modello.js';
import { VARIANTI } from '../src/dispensa/Ricette.js';
import { GRIPS } from '../src/sistemi/AnimationController.js';

test('DISPENSA · 255 sculture a tre distanze con indici e normali valide e senza etichette commerciali', () => {
  const tot = [0, 0, 0];
  for (const w of EQUIPMENT) {
    assert.ok(GRIPS[w.key].flat().every(Number.isFinite));
    let costo = Infinity;
    for (let lod = 0; lod < 3; lod++) {
      const data = stampo(w, lod);
      assert.ok(Number.isFinite(data.end + data.grip));
      assert.ok(
        lod === 0 ? data.inserti >= 2 : data.inserti === 0,
        w.key + ' · inserti della matrice Blender',
      );
      let n = 0,
        etichetta = 0;
      for (const b of data.parts.filter(Boolean)) {
        assert.ok(b.pivot.every(Number.isFinite) && b.pos.every(Number.isFinite));
        assert.equal(b.idx.length % 3, 0);
        assert.ok(b.idx.length);
        assert.ok(b.idx.every((i) => i < b.pos.length / 3));
        assert.equal(b.n.length, b.pos.length);
        assert.equal(b.col.length * 3, b.pos.length * 4);
        assert.equal(b.uv.length * 3, b.pos.length * 2);
        for (let i = 3; i < b.col.length; i += 4)
          if (b.col[i] === 15) {
            etichetta++;
            // I primi due terzi dell'atlante contengono la vecchia scatola.
            assert.ok(w.gruppo && b.uv[(i - 3) / 2] >= 43690, w.key + ' · stampa sulla scultura');
          }
        n += b.idx.length / 3;
      }
      assert.ok(n < costo, w.name);
      assert.equal(etichetta > 0, Boolean(w.gruppo), w.key + ' · strumenti, non marchi');
      costo = n;
      tot[lod] += n;
      if (w.throwable) assert.ok(data.parts[1]);
    }
  }
  assert.ok(tot[0] < 2100000 && tot[1] < 440000 && tot[2] < 125000);
});
test('DISPENSA · stessa matrice dello stampo, trasformazioni e materiale indipendenti', () => {
  assert.equal(VARIANTI.length, 10);
  for (const [i, w] of EQUIPMENT.entries()) {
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
  for (const w of EQUIPMENT) {
    const cost = ['fps', 'squadra', 'terra'].map((uso) =>
      creaScultura(new T.Group(), w, uso).pieces.reduce((n, o) => n + (o.geometry?.index.count ?? 0), 0),
    );
    assert.ok(cost[2] < cost[1] && cost[1] < cost[0], w.name);
  }
});
