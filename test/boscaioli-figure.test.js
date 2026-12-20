import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as leggi } from 'node:fs';
import {
  figure,
  preparaBoscaioli,
  apriBoscaioli,
  ritratto,
  Figura,
  liberaFigure,
  memoriaFigure,
  HD,
} from '../src/boscaioli/Officina.js';
import { NOMI, breve } from '../src/boscaioli/Nomi.js';
import { Vector3 } from 'three';
const leggiGruppo = (k) => leggi('assets/boscaioli/' + k + '.bin');

test('Ogni riferimento ha ritratto, tre mesh con pesi coerenti e animazioni leggibili dopo la compressione', async () => {
  const extra = new Map([['compagnia', leggiGruppo('compagnia')]]);
  await preparaBoscaioli(extra);
  assert.equal(extra.size, 0);
  assert.equal(figure().length, 21);
  assert.equal(HD(), false);
  const g = new Figura('pietro', { lod: 0 });
  assert.equal(g.lod, 1);
  await apriBoscaioli(leggiGruppo('vicini'));
  assert(HD());
  g.dettaglio(0);
  assert.equal(g.lod, 0);
  g.chiudi();
  let az = 0;
  for (const id of figure()) {
    assert.match(ritratto(id), /^blob:/);
    const m = new Figura(id);
    assert.equal(m.root.name, NOMI[id].nome);
    assert.equal(breve(id), NOMI[id].nome);
    assert.match(NOMI[id].nome, /^(?:\p{L}+|NPC [1-4])$/u);
    let old = Infinity;
    for (let l = 0; l < 3; l++) {
      m.dettaglio(l);
      const geo = m.root.geometry;
      const { skinWeight, skinIndex, position } = geo.attributes;
      assert(position.count > 380);
      assert(geo.index.count < old);
      old = geo.index.count;
      if (l === 2) assert(old / 3 < 3100);
      for (let i = 0; i < position.count; i++) {
        assert(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-6);
        assert(skinIndex.getX(i) < m.ossa.length && skinIndex.getY(i) < m.ossa.length);
        assert(Number.isFinite(position.getZ(i)));
      }
      const p = new Vector3();
      for (const k of Object.keys(m.f.azioni)) {
        if (!l) az++;
        m.posa(k, 0.31);
        m.root.updateMatrixWorld(true);
        m.root.skeleton.update();
        for (let i = 0; i < position.count; i += 120) {
          m.root.getVertexPosition(i, p);
          assert(Number.isFinite(p.y) && p.y < 2.76 && p.y > -1.03, id + ' ' + k);
        }
      }
      m.posa('corsa', 4 / 15);
      const th = m.byName['Coscia.L'].rotation.x;
      assert(Math.abs(th - (id === 'cassano' ? 0.642 : -0.904)) < 0.009);
    }
    m.chiudi();
  }
  assert.equal(az, 418);
  liberaFigure(true);
  assert.deepEqual(memoriaFigure(), []);
});
