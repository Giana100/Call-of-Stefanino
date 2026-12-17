import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { cells } from '../src/cells.js';
import { portali } from '../src/render/portali.js';
import { stadio, scalaOttica, Ottica } from '../src/render/ottica.js';
import { leggiLivelli, firmaIndici } from '../src/avvio/livelli.js';
const V = (...a) => new T.Vector3(...a);
function punto(d = 0) {
  const cam = new T.PerspectiveCamera(72, 16 / 9, 0.1, 2500);
  cam.position.z = d;
  cam.updateMatrixWorld(true);
  return cam;
}
test('Livelli di Luco · tutti i gruppi hanno indici validi e un costo non crescente', async () => {
  const rows = await leggiLivelli(readFileSync('assets/livelli.bin'));
  let groups = 0,
    close = 0,
    far = 0;
  for (const [name, row] of rows) {
    const counts = new Uint32Array(row.groups);
    groups += counts.length;
    for (const k of row.labels) counts[k] += 3;
    close += row.labels.length;
    assert.equal(row.lods.length, 4);
    for (const level of row.lods) {
      let n = 0;
      for (let i = 0; i < counts.length; i++) {
        const c = level.counts[i];
        assert(c <= counts[i] && c % 3 === 0, name);
        n += c;
        counts[i] = c;
      }
      assert.equal(level.indices.length, n);
      let max = 0;
      for (const j of level.indices) if (j > max) max = j;
      assert(max < row.n);
    }
    far += row.lods[3].indices.length / 3;
  }
  assert(close >= 2e6);
  assert(groups >= 6000);
  assert(far < 0.1 * close);
});
test('La risoluzione e il mirino scalano le soglie. L’isteresi evita oscillazioni', () => {
  const cam = punto();
  assert.deepEqual(
    [1, 22, 60, 115, 220, 500].map((x) => stadio(x)),
    [0, 1, 2, 3, 4, 5],
  );
  assert.equal(stadio(21.2, 0), 0);
  assert.equal(stadio(19.2, 1), 1);
  const normal = scalaOttica(cam);
  assert.ok(scalaOttica(cam, 600) < normal);
  cam.fov = 17;
  cam.updateProjectionMatrix();
  assert.ok(scalaOttica(cam) > 4 * normal);
  const vis = new Ottica();
  vis.aggiorna(cam, 2);
  assert.equal(vis.vista(V(0, 0, -80), 1, 80), true);
  assert.equal(vis.vista(V(0, 0, 80), 1, 80), false);
  assert.equal(vis.vista(V(260, 0, -40), 1, 263), false);
  cam.position.z = -2;
  vis.aggiorna(cam, 2);
  assert(vis.lead.z < cam.position.z);
});
test('Il profilo degli isolati mantiene l’impronta corretta, il BVH le facce originali', () => {
  const model = new T.Group(),
    geo = new T.BoxGeometry(4, 5, 6),
    o = new T.Mesh(geo, new T.MeshStandardMaterial({ name: 'Calce' }));
  o.name = 'Borgo_Calce';
  model.add(o);
  model.updateMatrixWorld();
  const b = cells(model);
  const cam = punto(14);
  const ray = new T.Ray(V(0, 0, 7), V(0, 0, -1));
  for (const d of [14, 240, 540, 1900, 12]) {
    cam.position.z = d;
    cam.updateMatrixWorld(true);
    b.cull(cam, 2);
    assert.equal(b.hit(ray, 7).distance, 4);
    assert.equal(o.visible, !b.blocks.obj.visible);
    assert.equal(b.stats.triangles, 12);
    if (d > 300) assert.equal(b.stats.isolati, 1);
  }
});
test('Una variazione del livello non modifica il risultato delle collisioni', () => {
  const g = new T.BoxGeometry(3, 3, 3),
    mat = new T.MeshStandardMaterial({ name: 'Arredo' });
  const row = {
    labels: new Uint16Array(g.index.count / 3),
    groups: 1,
    n: g.attributes.position.count,
    firma: firmaIndici(g.index.array),
    lods: [24, 12, 6, 0].map((n) => ({ counts: [n], indices: g.index.array.slice(0, n) })),
  };
  const mesh = new T.Mesh(g, mat);
  mesh.name = 'Spazio';
  const m = new T.Group();
  m.add(mesh);
  const system = cells(m, null, new Map([['Spazio', row]]));
  const ray = new T.Ray(V(0, 0, 6), V(0, 0, -1));
  for (const [z, n] of [
    [15, 36],
    [32, 24],
    [70, 12],
    [130, 6],
    [330, 0],
    [10, 36],
  ]) {
    system.cull(punto(z), 2, 1);
    assert.equal(system.hit(ray).distance, 4.5);
    assert.equal(g.drawRange.count, n);
  }
});
test('Niente facciate in cantina. Il portello aperto è visibile dal basso e le maschere si ripristinano', () => {
  const sky = new T.Group(),
    map = new T.Group(),
    doors = portali(map, sky);
  const hidden = new T.Group();
  hidden.visible = false;
  doors.registra(hidden);
  const c = punto();
  doors.hole = V(0, 0, 0);
  doors.top = 7;
  c.lookAt(0, 7, 0);
  doors.inizio(c, { layer: -1 });
  assert(!map.visible && !sky.visible);
  doors.fine();
  assert(map.visible && sky.visible && !hidden.visible);
  doors.hole.z = 0.68;
  doors.inizio(c, { layer: -1 });
  assert(map.visible && sky.visible);
  c.lookAt(0, 0, -3);
  doors.inizio(c, { layer: -1 });
  assert(!map.visible);
  doors.fine();
  doors.inizio(c, { layer: -1, climbing: true });
  assert(map.visible);
});

test('Gli alberi a distanza ridotta si preparano senza istanziare un intero settore', async () => {
  const { territorio } = await import('../src/territorio.js');
  const model = new T.Group(),
    container = new T.Group(),
    geometry = new T.BoxGeometry(0.3, 4, 0.3);
  const mats = [];
  for (const ruolo of ['fronde', 'tronco']) {
    const mat = new T.MeshStandardMaterial();
    mats.push(mat);
    for (let n = 0; n < 2; n++) {
      const o = new T.InstancedMesh(geometry, mat, 2);
      o.userData.ruolo = ruolo;
      model.add(o);
    }
  }
  const sectors = territorio(
    model,
    container,
    () => 0,
    () => {},
    {},
  );
  // La griglia successivamente sostituisce i materiali per sfumare il passaggio di LOD.
  for (const o of model.children) o.material = o.material.clone();
  const campioni = sectors.campioniBosco();
  assert.equal(sectors.active.size, 0);
  assert.equal(container.children.length, 0);
  assert.equal(campioni.length, 3);
  for (const m of mats) {
    const o = campioni.find((q) => q.material === m);
    assert(o?.isInstancedMesh);
    assert.equal(o.geometry, geometry);
    assert.equal(o.count, 1);
  }
  assert(campioni.find((o) => o.material.name === 'Macchia')?.instanceColor);
  for (const o of campioni) o.dispose();
});
