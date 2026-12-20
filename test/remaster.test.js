import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Matrix4, Vector3 } from 'three';
import { FOOD, PRODUCTS_BY_ID } from '../src/sistemi/Dispensa.js';
import { createViewmodel } from '../src/viewmodel.js';
import { prepara } from '../src/dispensa/Stampi.js';
import { installaContatti, contatti } from '../src/dispensa/Occlusione.js';
import { poseDisponibili, statoGesto } from '../src/dispensa/Provamano.js';
import { quote } from '../src/dispensa/Inquadratura.js';
import { inVolo } from '../src/dispensa/InVolo.js';
import prese from '../assets/prese.json' with { type: 'json' };
import percorsi from '../assets/percorsi.json' with { type: 'json' };

test('Banco · tutte le prese e le quote sono associabili agli 84 articoli correnti', () => {
  const chiavi = FOOD.map((w) => w.key).sort();
  assert.equal(chiavi.length, 84);
  assert.ok(!chiavi.includes('pistacchio'));
  for (const d of [prese, percorsi, quote]) assert.deepEqual(Object.keys(d).sort(), chiavi);
  for (const k of chiavi) {
    assert.ok(quote[k].length >= 3 && quote[k].every(Number.isFinite));
    assert.ok(prese[k][0]);
    for (const p of prese[k]) if (p) assert.ok(p.length === 14 && p.every(Number.isFinite));
    for (const gesto of Object.values(percorsi[k]))
      for (const curva of gesto)
        if (curva) {
          assert.equal(curva.length % 4, 0);
          assert.equal(curva[0], 0);
          assert.equal(curva.at(-4), 10000);
          for (let i = 4; i < curva.length; i += 4) assert.ok(curva[i] > curva[i - 4]);
        }
  }
});

test('Banco · corrispondenza delle ombre di Blender e degli inchiostri su FPS e Hero', () => {
  const file = gunzipSync(readFileSync(new URL('../assets/contatti.bin', import.meta.url)));
  const attesi = installaContatti(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  let n = 0;
  for (const lod of [0, 3])
    for (const w of FOOD)
      for (const [i, b] of prepara(w, lod).parts.entries()) {
        if (!b || i === 6) continue;
        const t = contatti(w.id, lod, i, b);
        assert.ok(t, w.key + ' / ' + lod + ' / ' + i);
        n++;
        assert.equal(t.length, b.uv.length);
        for (let j = 0; j < t.length / 2; j++) {
          const m = b.col[4 * j + 3];
          if (m === 15 || m === 31) assert.equal(t[j * 2], b.uv[j * 2]);
          else if (t[2 * j] % 4369) assert.fail('Occlusione oltre quattro bit');
        }
      }
  assert.equal(n, attesi);
});
test('Banco · sezioni e indici validi su tutti i livelli usati dal banco e dal riepilogo mobile', () => {
  for (let livello = 0; livello <= 6; livello++)
    for (const w of FOOD) {
      const { parts } = prepara(w, livello);
      assert.ok(parts.some((b) => b?.idx.length > 0));
      for (const [i, b] of parts.entries()) {
        if (!b) continue;
        const nome = `${w.key} / ${livello} / ${i}`;
        const n = b.pos.length / 3;
        assert.ok(
          Number.isInteger(n) && b.n.length === n * 3 && b.uv.length === n * 2 && b.col.length === n * 4,
          nome,
        );
        for (const v of [b.pivot, b.pos, b.n, b.col, b.uv]) assert.ok(v.every(Number.isFinite), nome);
        assert.ok(
          b.idx.length % 3 === 0 && b.idx.every((x) => Number.isInteger(x) && x >= 0 && x < n),
          nome,
        );
      }
    }
});

test('Banco · la porzione in volo riusa il pane e la Gazzosa conserva il vetro', () => {
  const m = inVolo();
  assert.equal(m.filone.index.count, prepara(PRODUCTS_BY_ID.filone, 2).parts[1].idx.length);
  assert.ok(m.vetroGazzosa.index.count > 120);
  m.vetroGazzosa.computeBoundingBox();
  m.gazzosa.computeBoundingBox();
  assert.ok(m.vetroGazzosa.boundingBox.intersectsBox(m.gazzosa.boundingBox));
});
test('Banco · il cantuccio esce dalla guida da solo e il mestolo conserva il suo appoggio', () => {
  const vm = createViewmodel();
  const v = new Vector3(),
    p = new Vector3(46, 21, -102);
  for (const key of [
    'zuppa',
    'cantucci',
    'uvetta',
    'filone',
    'pizza',
    'schiaccio',
    'mortadella',
    'lampredotto',
    'doppi',
  ]) {
    const w = PRODUCTS_BY_ID[key];
    for (const g of poseDisponibili(w))
      for (const t of [0, 0.12, 0.285, 0.537, 0.77, 0.91, 1]) {
        const s = statoGesto(w, g, t);
        vm.update(1 / 240, s);
        vm.scene.updateMatrixWorld(true);
        const kit = vm.kits[w.id];
        for (const m of [...kit.pieces, ...vm.arms.map((a) => a.hand)])
          assert.ok(m.matrixWorld.elements.every(Number.isFinite), key + g.mode + t);
        if (key === 'zuppa') {
          v.copy(p).sub(kit.slide.userData.home).applyMatrix4(kit.slide.matrix);
          assert.ok(v.distanceTo(p) < 0.01);
        }
        if (g.mode === 'ricarica' && key === 'cantucci' && t === 0.537) {
          assert.ok(kit.cell.position.distanceTo(kit.cell.userData.home) < 0.01);
          assert.ok(kit.pieces[4].position.distanceTo(kit.pieces[4].userData.home) > 85);
        }
        if (key === 'lampredotto') assert.equal(kit.slide.visible, kit.cell.visible);
        if (key === 'uvetta' && g.mode === 'ricarica' && t === 0.537) {
          const M = new Matrix4().copy(vm.rig.matrixWorld).invert();
          v.setFromMatrixPosition(vm.arms[1].hand.matrixWorld).applyMatrix4(M);
          assert.ok(v.distanceTo(kit.pack.position) < 55);
        }
      }
  }
});
