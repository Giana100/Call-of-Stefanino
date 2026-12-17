import assert from 'node:assert/strict';
import test from 'node:test';
import { EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { FAMIGLIE, LISTINO } from '../src/dispensa/Ricette.js';
import { Diario } from '../src/sistemi/Diario.js';
import * as T from 'three';
import { device } from '../src/viewmodel.js';
import { distanzaVetrina, schede } from '../src/arsenale.js';

test('Vetrina · ogni modello appartiene a una sola famiglia e conserva il suo ID', () => {
  const p = new Diario();
  const all = schede(p, 'Tutte');
  assert.equal(all.length, 85);
  const ids = [];
  for (const family of FAMIGLIE) {
    const cards = schede(p, family);
    assert.ok(cards.length);
    for (const card of cards) {
      assert.equal(EQUIPMENT[card.id].family, family);
      assert.deepEqual(
        card,
        all.find((a) => a.id === card.id),
      );
      ids.push(card.id);
    }
  }
  assert.deepEqual(
    ids.sort((a, b) => a - b),
    all.map((card) => card.id).sort((a, b) => a - b),
  );
});

test('Vetrina · tutti visibili in ordine commerciale, solo gli sbloccati si possono equipaggiare', () => {
  const p = new Diario();
  assert.deepEqual(
    schede(p).map((c) => c.id),
    LISTINO.map((w) => w.id),
  );
  const pronti = () => schede(p, 'Disponibili', p.data.dayKit);
  assert.deepEqual(
    pronti()
      .map((c) => c.id)
      .sort((a, b) => a - b),
    [0, 1, 22, 29],
  );
  for (const w of EQUIPMENT.filter((w) => w.rarity >= 3)) {
    const card = (items) => schede(p, w.family, p.data.dayKit, items).find((c) => c.id === w.id);
    assert.equal(card().name, w.name);
    assert.equal(card().stato, 'Da scoprire');
    assert.ok(p.add('equipment', w.key));
    assert.equal(card().usable, !w.oneUse);
    assert.equal(card([w.id]).usable, true);
    if (!w.oneUse) {
      p.carry(w.id);
      assert.equal(card().stato, 'In uso');
      assert.deepEqual(
        pronti().filter((c) => c.worn),
        [card()],
      );
    }
  }
});

test('Vetrina · rotazione del modello completo senza tagli su display stretti e larghi', () => {
  const rig = new T.Group();
  for (const spec of EQUIPMENT) {
    const item = device(rig, spec.compact, spec.id);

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
