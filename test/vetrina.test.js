import assert from 'node:assert/strict';
import test from 'node:test';
import { luci, ProgressionManager } from '../src/catalogo.js';
import * as T from 'three';
import { device } from '../src/viewmodel.js';
import { distanzaVetrina, schede } from '../src/arsenale.js';

test('Vetrina · ogni modello appartiene a una sola famiglia e conserva il suo ID', () => {
  const p = new ProgressionManager();
  const all = schede(p, 'Tutte');
  assert.equal(all.length, 15);
  const ids = [];
  for (const family of ['Impulso', 'Compatte', 'Flusso', 'Prisma', 'Eco']) {
    const cards = schede(p, family);
    assert.ok(cards.length);
    for (const card of cards) {
      assert.equal(luci[card.id].family, family);
      assert.deepEqual(card, all[card.id]);
      ids.push(card.id);
    }
  }
  assert.deepEqual(
    ids.sort((a, b) => a - b),
    all.map((card) => card.id),
  );
});

test('Vetrina · scoperta, segretezza ed equipaggiamento sono coerenti fra i filtri', () => {
  const p = new ProgressionManager();
  const available = () => schede(p, 'Disponibili');
  assert.deepEqual(
    available().map((c) => c.id),
    [0, 1],
  );
  for (const model of luci.filter((l) => l.rank === 4)) {
    const card = () => schede(p, model.family).find((c) => c.id === model.id);
    assert.equal(card().name, 'Classificato');
    assert.equal(card().stato, 'Da scoprire');
    assert.ok(!available().some((c) => c.id === model.id));
    assert.ok(p.discover(model.id));
    assert.equal(card().name, model.name);
    assert.equal(card().stato, 'Disponibile');
    assert.ok(p.equip(model.id));
    assert.equal(card().stato, 'In uso');
    assert.deepEqual(
      available().filter((c) => c.worn),
      [card()],
    );
  }
});

test('Vetrina · rotazione del modello completo senza tagli su display stretti e larghi', () => {
  const rig = new T.Group();
  for (const spec of luci) {
    const item = device(rig, spec.compact, spec.id);
    item.cell.position.set(-51, -85, -34);
    const box = new T.Box3().setFromObject(item.root);
    const meta = box.getSize(new T.Vector3()).multiplyScalar(0.5);
    for (const aspect of [0.57, 1.54, 2.5]) {
      const camera = new T.PerspectiveCamera(34, aspect, 5, 3500);
      for (const pitch of [-1.24, 0.17, 0.72, 1.24])
        for (let yaw = 0; yaw < 6.28; yaw += 0.38) {
          const q = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, -0.08));
          camera.position.z = distanzaVetrina(camera, q, meta, spec.compact ? 585 : 745);
          camera.updateMatrixWorld();
          for (const x of [meta.x, -meta.x])
            for (const y of [meta.y, -meta.y])
              for (const z of [meta.z, -meta.z]) {
                const p = new T.Vector3(x, y, z).applyQuaternion(q).project(camera);
                assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 1, spec.name);
              }
        }
    }
    rig.remove(item.root);
  }
});
