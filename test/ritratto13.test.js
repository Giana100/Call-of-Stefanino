import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createViewmodel } from '../src/viewmodel.js';
import { Corpo } from '../src/moto/Corpo.js';
import { Miraggio } from '../src/online/Ritratto.js';
import { filato, sporco } from '../src/render/tessuto.js';
import { PELLE, OCCHIO, RIFLESSO, CAPELLI, DENTI } from '../src/render/ritratto.js';
import { identita } from '../src/render/epidermide.js';
import { Botteghe } from '../src/sistemi/Botteghe.js';
import { fisica } from '../src/sistemi/Scena.js';
import { pulsantiEsistenti } from '../src/render/accessi.js';
import { ZombieManager } from '../src/incubo.js';
import { stream } from '../src/sistemi/bilanciamento.js';

function pesi(mesh) {
  const { skinWeight: w, skinIndex: i, position: p } = mesh.geometry.attributes;
  const bones = mesh.skeleton.bones.length;
  const f = new Set();
  assert.equal(w.count, p.count);
  for (let j = 0; j < p.count; j++) {
    let s = 0;
    for (let k = 0; k < 4; k++) {
      const ix = j * 4 + k;
      assert.ok(w.array[ix] >= 0 && i.array[ix] < bones);
      if (w.array[ix] > 0.15) f.add(i.array[ix]);
      s += w.array[ix];
    }
    assert.ok(Math.abs(s - 1) < 1e-5);
  }
  assert.ok(mesh.geometry.index.array.every((j) => j < p.count));
  return f;
}

test('Prima persona · carpo, pollice e falangi, polsini, dita aperte, contatti e divise', () => {
  const vm = createViewmodel();
  for (const a of vm.arms) {
    const g = a.hand.geometry;
    assert.equal(a.hand.skeleton.bones.length, 15);
    assert.equal(pesi(a.hand).size, 15);
    assert.equal(pesi(a.part).size, 3);
    const tags = g.attributes.superficie13;
    let unghie = 0,
      cuciture = 0;
    for (let j = 0; j < tags.count; j++) {
      if (tags.getY(j) > 0) unghie++;
      if (tags.getY(j) < 0) cuciture++;
    }
    assert.ok(unghie > 500 && cuciture > 100);
    const p = a.part.geometry.attributes.position,
      v = p.array.slice();
    vm.customize({ outfit: 1 });
    assert.ok(p.array.some((d, i) => Math.abs(d - v[i]) > 1));
    vm.customize({ outfit: 0 });
    assert.deepEqual(p.array, v);
    const r = a.hand.skeleton.bones.at(-1).rotation.clone();
    a.pose(0, -124, -161, 1, 0.5, 0.3, 0.4, 1.82);
    assert.ok(!a.hand.skeleton.bones.at(-1).rotation.equals(r));
    assert.equal(a.apertura.value, 1);
  }
  for (const u of Object.values(vm.contatto.uniformi)) assert.ok(u.value.toArray().every(Number.isFinite));
});

test('Meteo · lesioni, pioggia e sporco senza riallocare le due tessere', () => {
  const { tracce, update } = sporco();
  const actor = { speed: 5, time: 12, prone: 0.5, slide: 1 };
  for (let i = 0; i < 120; i++) update(1 / 60, actor, { wet: 0.73, damage: 0.26 });
  assert.ok(Math.abs(tracce.value.x - 0.38) < 0.002);
  assert.equal(tracce.value.y, 0.73);
  assert.equal(tracce.value.z, 0.26);
  update(0.03, { time: 0 }, { mode: 'menu' });
  assert.equal(tracce.value.x, 0);
  assert.equal(filato(true), filato(true));
  assert.notEqual(filato().image.data, filato(true).image.data);
  assert.equal(filato().image.width, 512);
});
test('Cooperativa · LOD progressivi, occhi e denti nella stessa mesh, zoom e isteresi', () => {
  const a = new Corpo({ outfit: 7 }).preparaLod(),
    cam = new T.PerspectiveCamera(72, 16 / 9, 0.05, 400);
  const zone = new Set(a.mesh.geometry.attributes.zona.array);
  for (const i of [PELLE, OCCHIO, RIFLESSO, CAPELLI, DENTI]) assert.ok(zone.has(i));
  let last = Infinity;
  for (const [expected, d] of [2, 14, 32, 71, 128].entries()) {
    assert.equal(a.dettaglio(d, cam, 1080), expected);
    const g = a.mesh.geometry;
    assert.ok(g.index.count < last);
    last = g.index.count;
    pesi(a.mesh);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
  }
  assert.ok(last / 3 < 500);
  cam.fov = 14;
  assert.equal(a.dettaglio(31, cam, 1080), 0);
  cam.fov = 72;
  assert.equal(a.dettaglio(10.31, cam, 1080), 0);
  assert.equal(a.dettaglio(10.99, cam, 1080), 1);
  assert.equal(a.dettaglio(9.69, cam, 1080), 1);
  assert.equal(a.dettaglio(9.16, cam, 1080), 0);
  a.dispose();
});

test('Botteghe · saluto e ritorno alla posa, collisioni identiche sul server senza i modelli', () => {
  const engine = { scene: new T.Scene(), cam: new T.PerspectiveCamera(72, 16 / 9, 0.05, 400) };
  const c = {
    engine,
    root: engine.scene,
    run: { time: 1 },
    level: { hit() {}, alt: () => 0 },
    interactions: { add: (o) => o },
  };
  const index = ({ id, x, y, z, n, m, h, w, d, label, reach }) => [
    id,
    x,
    y,
    z,
    n,
    m,
    h,
    w,
    d,
    label,
    reach,
  ];
  const lab = new Botteghe(c);
  let server;
  fisica(() => {
    server = new Botteghe(c);
  });
  assert.deepEqual(lab.stores.map(index), server.stores.map(index));
  assert.ok(server.stores.every((o) => !o.actor));
  assert.equal(lab.stores.length, 3);
  for (const o of lab.stores) {
    const s = { x: o.x + o.n * 2, z: o.z + o.m * 2, y: 0, eye: 1.62, layer: 0 };
    engine.scene.userData.atmosfera = { night: 1 };
    o.wave = 1.35;
    for (let i = 0; i < 27; i++) {
      c.run.time += 0.017;
      lab.tick(0.017, s);
    }
    assert.ok(o.actor.point[1].y > 1.52);
    assert.equal(o.actor.lod, 0);
    assert.ok(o.actor.banco.value > 0.47);
    engine.scene.userData.atmosfera.blackout = 1;
    for (let i = 0; i < 70; i++) {
      c.run.time += 0.017;
      lab.tick(0.017, s);
    }
    assert.equal(o.wave, 0);
    assert.equal(o.actor.banco.value, 0);
    assert.ok(o.actor.point[1].y < 1.28);
    s.x = o.x + 32 * o.n;
    s.z = o.z + 32 * o.m;
    lab.tick(0.017, s);
    assert.equal(o.actor.lod, 2);
    assert.ok(o.body.visible);
    o.actor.dispose();
  }
});

test('Orda · identità stabile, abiti, dentatura e danni individuali, attributi a istanze', () => {
  const a = { serialNo: 17, style: 5, type: 1, hp: 120, maxHp: 120 };
  const u = identita(a, new T.Vector3());
  const v = identita({ ...a, age: 86 }, new T.Vector3());
  assert.deepEqual(v, u);
  assert.ok(identita({ ...a, hp: 7 }, v).z > u.z);
  assert.ok(identita({ ...a, serialNo: 19 }, v).distanceTo(u) > 0.05);
  const z = new ZombieManager(
    { scene: new T.Scene(), cam: new T.PerspectiveCamera(72, 16 / 9, 0.05, 400) },
    { alt: () => 0, blocked: () => false },
    () => {},
    stream(135),
    12,
  );
  const p = { x: 0, z: 0, yaw: 0 };
  const list = [4, 6].map((d) => z.add(p, 4, null, { x: 0, z: -d }, 0));
  for (const a of list) {
    a.birth = 1;
    a.age = 3;
  }
  z.rig.draw(list, p, 3);
  const m = z.rig.meshes;
  assert.ok(m.head.geometry.index.count > m.farhead.geometry.index.count * 2);
  for (const key of ['head', 'jacket', 'jaw', 'hair']) {
    const g = m[key].geometry,
      f = g.attributes.fisionomia;
    assert.ok(f.isInstancedBufferAttribute && m[key].count === 2);
    assert.ok(f.array.every(Number.isFinite));
    assert.notEqual(f.getX(0), f.getX(1));
    assert.equal(f.getX(1), m.jacket.geometry.attributes.fisionomia.getX(1));
  }
});

test('Portoni · rimozione dei doppioni delle finiture e tutela del segnale del Valeri', () => {
  const model = new T.Group(),
    geom = new T.PlaneGeometry(0.092, 0.18);
  geom.setAttribute('position', new T.Float32BufferAttribute([1, 1, 2, 1.092, 1, 2, 1.092, 1.18, 2], 3));
  geom.setIndex([0, 1, 2]);
  const part = new T.Mesh(geom, new T.MeshBasicMaterial());
  part.name = 'Finiture 1_1';
  part.material.name = 'Dettagli';
  model.add(part);
  const a = new Float32Array(32);
  new T.Matrix4().makeTranslation(1.103, 1.12, 2.03).toArray(a);
  new T.Matrix4().makeTranslation(-4.1, 1.34, 2).toArray(a, 16);
  const item = { o: { name: 'Istanze Citofoni | Arredo' }, a };
  const m = pulsantiEsistenti(model, [item]);
  assert.equal(m.stats.fissi, 1);
  assert.equal(m.stats.rimossi, 1);
  assert.equal(item.a.length, 16);
  assert.ok(!m.libero(1.14, 1.09, 2.11));
  assert.ok(!m.libero(-4.03, 1.35, 2.01));
  assert.ok(!m.libero(65.17, 5.93, -146.61));
  assert.ok(m.libero(112, 2, 66));
});

test('Operatore · il taglio degli indici in soggettiva esclude solo i triangoli scartati dallo shader', () => {
  const a = new Corpo({ outfit: 7 });
  const g = a.mesh.geometry,
    limit = g.userData.soggettiva,
    zone = g.attributes.zona.array;
  assert.ok(limit > 0 && limit < g.index.count && limit % 3 === 0);
  // Il collo nel busto può restare nella prima sezione. Il taglio è sicuro
  // se tutti i vertici omessi passerebbero comunque dal discard.
  for (let i = limit; i < g.index.count; i++) {
    assert.ok(zone[g.index.array[i]] > 0.5);
  }
  a.dispose();
});

test('Specchio · il miraggio condivide la posa e conserva una posizione indipendente', () => {
  const scene = new T.Scene();
  const remoto = new Corpo({ outfit: 4 }).preparaLod();
  const locale = new Corpo({ outfit: 4 });
  const copia = new Miraggio(remoto.mesh);
  scene.add(remoto.mesh, locale.mesh, copia);
  assert.equal(copia.visible, false);
  copia.visible = true;
  const geometria = remoto.livelli[2];
  let liberati = 0;
  geometria.addEventListener('dispose', () => liberati++);
  copia.material.addEventListener('dispose', () => liberati++);
  assert(copia.material.transparent && !copia.material.depthWrite && !copia.castShadow);
  for (const corpo of [remoto, locale]) {
    corpo.place(18, 2, -4, -0.5);
    corpo.bones[0].rotation.y += 0.17;
    corpo.bones[0].position.y += 0.13;
    copia.segui(corpo.mesh, geometria);
    assert.equal(copia.geometry, geometria);
    assert.equal(copia.skeleton, corpo.mesh.skeleton);
    copia.position.set(-9, 3, 7);
    copia.rotation.y = 2.3;
    scene.updateMatrixWorld(true);
    copia.onBeforeRender();
    // Il cambio di LOD conserva il rig originale. Controlliamo i vertici
    // della copia sia vicino all'origine sia a distanza dal compagno.
    const v = new T.Vector3();
    const p = new T.Vector3();
    const mondo = new T.Vector3();
    for (const i of [0, 7, 41]) {
      corpo.mesh.getVertexPosition(i, v);
      copia.getVertexPosition(i, p);
      assert(v.distanceTo(p) < 1e-5);
      mondo.copy(v).applyMatrix4(corpo.mesh.matrixWorld);
      assert(mondo.distanceTo(p.applyMatrix4(copia.matrixWorld)) > 15);
    }
  }
  copia.dispose();
  assert.equal(copia.parent, null);
  assert.equal(liberati, 1);
  remoto.dispose();
  locale.dispose();
  assert.equal(liberati, 2);
});
