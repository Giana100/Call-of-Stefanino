import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, BufferGeometry, Float32BufferAttribute, Ray, Vector3 } from 'three';
import { squadra } from './supporto12.js';
import { placeNear } from '../src/sistemi/InteractionManager.js';
import { sezioni } from '../src/render/Sezioni.js';
import { apriVarchi, steccati } from '../src/brigata/Varchi.js';

test('Prospetto · apertura su due triangoli, area netta, UV, collisioni e ripristino dei livelli diurni', () => {
  const g = new BufferGeometry();
  const p = new Float32BufferAttribute([-3, 0, 0, 3, 0, 0, 3, 3, 0, -3, 3, 0], 3);
  g.setAttribute('position', p);
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const ids = g.index.array,
    levels = [ids, ids.slice()],
    k = { ids, p, levels, box: new Box3().setFromBufferAttribute(p) };
  const b = { items: [k], o: { name: 'Borgo' }, g };
  const portali = sezioni({ buckets: [b] }, [
    { x: 0, z: 0, m: 1, n: 0, hw: 1, hd: 0.18, bottom: -0.25, top: 2 },
  ]);
  assert.equal(k.levels, levels);
  portali.attiva(true);
  assert.equal(k.ids, ids);
  assert.equal(portali.stats.celle, 1);
  for (const q of k.levels) {
    let area = 0;
    assert(q.length > ids.length && q.length <= g.index.count);
    for (let i = 0; i < q.length; i += 3) {
      const [a, b, c] = Array.from(q.slice(i, i + 3), (u) => new Vector3().fromBufferAttribute(k.p, u));
      const medio = a
        .clone()
        .add(b)
        .add(c)
        .multiplyScalar(1 / 3);
      assert(Math.abs(medio.x) >= 1 || medio.y >= 2);
      area += b.sub(a).cross(c.sub(a)).z * 0.5;
    }
    assert(Math.abs(area - 14) < 0.0001);
    for (const id of q) {
      assert(Math.abs(g.attributes.uv.getX(id) * 6 - 3 - k.p.getX(id)) < 1e-6);
      assert(Math.abs(g.attributes.uv.getY(id) * 3 - k.p.getY(id)) < 1e-6);
    }
  }
  portali.attiva(false);
  assert.equal(k.levels, levels);
});

test('Recinti · il varco sopravvive a un cambio del livello di dettaglio e al ripristino GPU', () => {
  const v = steccati[164];
  const p = new Float32BufferAttribute(
    [v.x, 0, v.z, v.x, 1, v.z, v.x + 0.025, 0, v.z, v.x + 9, 0, v.z, v.x + 9, 1, v.z, v.x + 9.1, 0, v.z],
    3,
  );
  const ids = Uint16Array.of(0, 1, 2, 3, 4, 5),
    levels = [ids, ids.slice()],
    k = { ids, p, levels, box: new Box3().setFromBufferAttribute(p) };
  const b = { items: [k], o: { name: 'Muri_Rete' } };
  const bins = { buckets: [b] },
    m = { sfondati: new Set([164]) };
  apriVarchi(bins, m);
  assert(b.dirty);
  for (const q of k.levels) assert.deepEqual([...q], [3, 4, 5]);
  assert.equal(k.ids.length, 6);
  m.sfondati.clear();
  apriVarchi(bins, m);
  assert.equal(k.levels, levels);
});

test('Corti · attraversamento nei due versi a passo di 4 cm e raggi attraverso i varchi sbloccati', () => {
  const { g, step } = squadra(1);
  step(3);
  const w = g.world,
    c = g.people[0].c,
    n = w.notte;
  c.interactions.local = c.interactions.solids;
  n.avanza(684);
  for (const b of n.locali) for (const o of b.infissi) o.applyNetwork(true, 1, false, 1);
  w.passaggi.refresh();
  const s = { layer: 0, posture: 0, onGround: true };
  for (const b of n.locali) {
    const lungo = b.name === 'fondo';
    const o = b.porte.find((o) => o.kind !== 'window'),
      u = o.u;
    const ray = new Ray(new Vector3(o.x + o.n, b.y + 1.462, o.z + o.m), new Vector3(-o.n, 0, -o.m));
    const max = lungo ? b.depth + 1.76 : 2.5;
    assert(w.level.hit(ray, max));
    assert(!w.hit(c, ray, max), b.id);
    const d = lungo ? b.depth + 1.54 : 1.42;
    const N = Math.ceil((d + 1.54) / 0.04);
    for (const side of [-1, 1]) {
      let feet;
      for (let i = 0; i <= N; i++) {
        const v = 1.54 - ((d + 1.54) * (side < 0 ? i : N - i)) / N;
        const { x, z } = placeNear(b, u, v);
        const y = c.traversal.ground(x, z);
        assert(feet === undefined || Math.abs(y - feet) <= 0.3, b.id + ' gradino');
        assert(c.fisica.libero(s, x, z, y, 1.82), b.id + ' giocatore');
        assert(!w.passaggi.blocked(x, z), b.id + ' navigazione');
        assert(!w.passaggi.blocked(x, z, { x, z, y: feet ?? y }), b.id + ' infetto');
        feet = y;
      }
    }
  }
});

test('Edizione notturna · due stanze simultanee, negozi, spari e ritorno alla geometria diurna', () => {
  const A = squadra(1),
    B = squadra(1);
  A.step(2);
  B.step(2);
  const a = A.g.world,
    b = B.g.world,
    n = a.notte;
  n.avanza(648);
  assert(a.game.piazza.sfondati.size > 20);
  assert.equal(b.game.piazza.sfondati.size, 0);
  assert(!b.notte.locali.some((v) => v.apertura && v.apreA > 0));
  const nb = a.ladders.list.length,
    np = a.ladders.bridges.length;
  for (const q of n.locali.slice(0, 3)) {
    const o = q.infissi.find((t) => !t.window);
    const r = new Ray(placeNear(o, 0, 1.44, 1.31), new Vector3(-o.n, 0, -o.m));
    assert.equal(a.hit(null, r, 2.52).interaction, o);
    o.applyNetwork(true, 1, false, 1);
    assert(!a.hit(null, r, 2.52));
    const u = q.porte.find((v) => v.kind !== 'window').u;
    const lat = placeNear(q, u - 1, 0.93, 1.55);
    r.origin.copy(lat);
    assert(a.hit(null, r, 1.62));
  }
  n.avvia(false);
  assert.equal(nb - a.ladders.list.length, n.tetti.aggiunte.length);
  assert.equal(np - a.ladders.bridges.length, n.tetti.ponti.length);
  assert(n.locali.filter((v) => !v.contrada).every((v) => v.oggetti.every((o) => o.disabled)));
  assert(n.permanenti.every((v) => v.oggetti.every((o) => !o.disabled)));
  assert(!n.root.visible && b.notte.root.visible);
  const v = n.locali[0].porte[1],
    r = new Ray(placeNear({ ...v, y: n.locali[0].y }, 0, 0.86, 1.48), new Vector3(-v.n, 0, -v.m));
  assert(a.hit(null, r, 1.22));
  n.avvia(true);
  assert.equal(a.ladders.list.length, nb);
  assert.equal(a.ladders.bridges.length, np);
});
