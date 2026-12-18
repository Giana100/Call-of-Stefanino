import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { proietta } from '../src/dispensa/Provino.js';
import { inquadra } from '../src/dispensa/Inquadratura.js';
import { stampo, creaScultura } from '../src/dispensa/Modello.js';
import { M } from '../src/dispensa/Impasto.js';
import { createViewmodel } from '../src/viewmodel.js';
import sagome from '../assets/sagra.json' with { type: 'json' };

test('La sagra · matrici Blender chiuse anche dopo la quantizzazione', () => {
  for (const [nome, matrici] of Object.entries(sagome)) {
    let costo = Infinity;
    assert.equal(matrici.length, 3);
    for (const [v, f] of matrici) {
      assert.ok(f.length < costo);
      costo = f.length;
      const lati = new Set();
      for (let i = 0; i < f.length; i++) {
        const a = f[i],
          b = f[i % 3 === 2 ? i - 2 : i + 1];
        assert.ok(a !== b && a >= 0 && a < v.length / 3, nome);
        assert.ok(!lati.has(a + ':' + b), nome);
        lati.add(a + ':' + b);
      }
      for (const l of lati) assert.ok(lati.has(l.split(':').reverse().join(':')), nome);
    }
  }
});
test('Sparauvetta · dosatore, manovella e frusta. Identità, snodi e costi', () => {
  const w = EQUIPMENT[22];
  assert.equal(w.key, 'uvetta');
  const a = creaScultura(new T.Group(), w);
  assert.equal(a.stampa, null);
  assert.equal(a.pack.visible, false);
  assert.equal(a.end, -463);
  assert.equal(a.grip, -235);
  assert.ok(a.pieces[4].isMesh);
  for (const lod of [0, 1, 2]) {
    const { parts } = stampo(w, lod);
    assert.deepEqual(parts[2].pivot, [0, -47, -405]);
    const tipi = parts.map((b) => new Set(b.col.filter((c, i) => i % 4 === 3)));
    assert.ok(tipi[1].has(M.pruina) && tipi[1].has(M.foglia));
    assert.ok(!tipi.some((t) => t.has(M.carta) || t.has(M.etichetta)));
    assert.ok(tipi[3].has(M.ottone));
    assert.ok(parts.reduce((n, b) => n + b.idx.length / 3, 0) < [25025, 6500, 2350][lod]);
  }
});
test('Zaino · 85 miniature distinte a margine libero, compresa la variante', () => {
  const impronte = new Set();
  for (const w of EQUIPMENT) {
    const { buffer, larghezza: l, altezza: h } = proietta(w, 0);
    let count = 0,
      checksum = 0;
    for (let i = 0; i < buffer.length; i += 4)
      if (buffer[i + 3]) {
        const p = i / 4;
        assert.ok(p % l > 2 && p % l < l - 3 && p >= 3 * l && p < (h - 3) * l, w.key);
        count++;
        checksum = Math.imul(checksum + buffer[i] + p, 31);
      }
    assert.ok(count > 1700, w.key);
    impronte.add(checksum);
  }
  assert.equal(impronte.size, 85);
  const variante = proietta(EQUIPMENT[22], 4).buffer;
  assert.ok(proietta(EQUIPMENT[22], 0).buffer.some((c, i) => c !== variante[i]));
});
test('Visore · centro libero in campo e in mira. Scostamenti azzerati durante le interazioni', () => {
  const vm = createViewmodel(),
    ray = new T.Raycaster(),
    target = new T.Vector2();
  vm.resize(16 / 9);
  for (const w of EQUIPMENT) {
    for (const ads of [0, 0.28, 0.55, 0.81, 1]) {
      const s = {
        weapon: w.id,
        ads,
        time: 31.52,
        inspect: 0,
        speed: 0,
        reload: -1,
        motionWeapon: -1,
        motionAge: 5,
        swap: 0,
        wall: 0,
        kick: 0,
      };
      vm.update(1 / 60, s);
      const cam = vm.camera;
      assert.ok(cam.position.toArray().every(Number.isFinite));
      if (!vm.rig.visible) continue;
      cam.updateMatrixWorld(true);
      vm.scene.updateMatrixWorld(true);
      ray.setFromCamera(target, cam);
      const hit = [];
      vm.kits[w.id].root.traverseVisible((o) => {
        if (o.isMesh) o.raycast(ray, hit);
      });
      assert.equal(hit.length, 0, w.key + ' ' + ads);
    }
    inquadra(vm.camera, w.key, 1, 0);
    assert.equal(vm.camera.position.length(), 0);
  }
});
