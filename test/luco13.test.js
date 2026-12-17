import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ordineOpachi } from '../src/render/ottica.js';
import { cascata } from '../src/render/cascate.js';
import { pellicola } from '../src/render/negativo.js';
import { nubi } from '../src/meteoCielo.js';
import { prato } from '../src/render/erba.js';
import { raccolto, stagione, usoDelSuolo } from '../src/render/stagioni.js';
import { orme } from '../src/render/orme.js';
import { calpestio, pota } from '../src/render/calpestio.js';
import { ferramenta, pezzi } from '../src/render/parti.js';

test('Ombre · il limite della GPU comprende entrambe le cascate, portali e cambio camera invalidano le matrici', () => {
  const r = { capabilities: { maxTextureSize: 2048 }, shadowMap: {} },
    cas = cascata(r);
  const sole = new T.Vector3(-1, 1, 0).normalize(),
    cam = new T.PerspectiveCamera(61, 16 / 9, 0.14, 680);
  cas.tune(4);
  const t = cas.stats;
  assert.equal(t.layers, 2);
  assert.equal(t.size, 1024);
  cas.update(cam, sole, 1 / 60, true);
  assert.ok(t.far > 100 && t.split > 18 && t.split < t.far);
  assert.equal(r.shadowMap.needsUpdate, true);
  let disposed = 0;
  cas.sun.shadow.map = {
    dispose() {
      disposed++;
    },
  };
  for (let i = 0; i < 60; i++) cas.update(cam, sole, 1 / 60, true, true);
  assert.equal(t.frames, 1);
  cas.invalidate();
  cas.update(cam, sole, 0.001, true);
  cam.fov -= 11;
  cas.update(cam, sole, 0.001, false);
  assert.equal(t.frames, 3);
  cas.tune(0);
  assert.equal(disposed, 1);
  cas.update(cam, sole, 1 / 60, true);
  assert.ok(t.far < 50 && t.size < 512);
  const plan = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 1600);
  plan.position.set(0, 311, 0);
  cas.update(plan, sole, 0.001, false);
  assert.ok(t.far > 311);
});

test('Grading · LUT monotona su tutto l’asse dei grigi e nubi indipendenti dalla sessione', () => {
  const { image: t } = pellicola();
  assert.equal(t.data.length, 33 ** 3 * 4);
  for (let i = 1; i < 33; i++) {
    const k = i * (1 + 33 + 33 * 33) * 4;
    for (let j = 0; j < 3; j++) assert.ok(t.data[k + j] >= t.data[k + j - 4492]);
    assert.equal(t.data[k + 3], 255);
  }
  const a = nubi(),
    b = nubi();
  assert.deepEqual(a.image.data, b.image.data);
  assert.equal(a.wrapT, T.RepeatWrapping);
  assert.ok(a.generateMipmaps && a.image.data.some((n) => n > 204));
});

test('Aie e vialetti · i bordi visivi restano sulla superficie più alta anche dopo la sostituzione degli indici di rendering', () => {
  const m = new T.Group();
  for (const [w, h, name] of [
    [3, 0.055, 'Strade'],
    [4, 0.023, 'Sentieri'],
    [6, 1.2, 'Vetro botteghe'],
  ]) {
    const g = new T.PlaneGeometry(w, w).rotateX(-Math.PI / 2).translate(0, h, 0);
    m.add(new T.Mesh(g, new T.MeshBasicMaterial({ name })));
  }
  const alt = (x, z, mat) => (mat ? 'Campagna' : 0),
    visual = calpestio(m, alt);
  m.children[0].geometry.index.array.fill(0);
  assert.equal(visual(-0.02, 0.02, true), 'Strade');
  assert.equal(visual(0.01, -0.04, true), 'Strade');
  assert.ok(Math.abs(visual(1, 0.25) - 0.055) < 1e-5);
  assert.equal(visual(1.9, 0.68, true), 'Sentieri');
  assert.equal(visual(2.1, -1, true), 'Campagna');
  assert.equal(alt(1, 0.25, true), 'Campagna');
  const a = new Float32Array(48);
  a[28] = 5;
  a[44] = -1.7;
  const row = { ruolo: 'prato', a };
  assert.equal(pota([row], visual), 2);
  assert.equal(row.a.length, 16);
  assert.equal(row.a[12], 5);
});

test('Vegetazione · campo sportivo rasato, colture in campo aperto, niente ricampionamento a camera ferma', () => {
  const t = usoDelSuolo();
  assert.equal(t.image.width * t.image.height, 225000);
  assert.equal(raccolto(-253, 194), 255);
  assert.equal(raccolto(50, 50), 20);
  assert.equal(raccolto(2048, 0), 0);
  const wind = { value: 0, stagione: stagione() };
  const p = prato(
    new T.Group(),
    (x, z, mat) => (mat ? 'Campagna' : 0),
    () => false,
    wind,
  );
  const eye = {
    q: 2,
    factor: 1,
    rev: 1,
    ortho: false,
    origin: new T.Vector3(50, 1.61, 50),
    vista: () => true,
  };
  p.update(eye, { damage: 0 }, 0.85);
  assert.ok(p.stats.grain > 2000);
  const used = p.stats.samples;
  eye.rev++;
  p.update(eye, { damage: 0.6 }, 0.85);
  assert.ok(used > p.stats.samples && !p.stats.samples);
  wind.stagione.set(3);
  p.update(eye, { damage: 0 }, 0.85);
  assert.equal(p.stats.flowers, 0);
  assert.equal(p.groups[5].count, 0);
  eye.origin.set(-253, 1.61, 194);
  eye.rev++;
  p.update(eye, {}, 0.1);
  assert.equal(p.stats.grain + p.stats.blades, 0);
  eye.origin.set(50, 1, 50);
  eye.ortho = true;
  eye.rev++;
  p.update(eye, {}, 1);
  assert.equal(p.groups.filter((x) => x.visible).length, 0);
});

test('Orme · nessuna traccia in volo o sul secco, battistrada sulla pavimentazione bagnata e massimo 44 passi', () => {
  const q = (x, z, mat) => (mat ? 'Strade' : 0.068);
  const { update, marks } = orme(new T.Group(), q, () => 0);
  const p = { phase: 0, yaw: 0, x: 1, z: 2, feet: 0, speed: 0.73, onGround: true };
  update(0.1, p, { wet: 0 });
  assert.equal(marks.count, 0);
  p.phase = 3.3;
  p.onGround = false;
  update(0.16, p, { wet: 1 });
  assert.equal(marks.count, 0);
  p.onGround = true;
  for (let j = 0; j < 58; j++) {
    p.phase = (j + 2) * Math.PI + 0.07;
    update(0.2, p, { wet: 0.41 });
    update(0.001, p, { wet: 0.41 });
    assert.equal(marks.count, Math.min(44, j + 1));
  }
  assert.equal(marks.visible, true);
  assert.ok(Math.abs(marks.instanceMatrix.array[13] - 0.072) < 1e-6);
  update(13.08, p, { wet: 1 });
  assert.equal(marks.visible, false);
  update(0.1, p, { mode: 'menu' });
  assert.equal(marks.count, 0);
});

test('Minuterie · una sola geometria per famiglia, pose finite incluse le pendenze', () => {
  const world = new T.Group(),
    rows = [],
    kit = ferramenta(world, rows);
  const place = kit.batch('Teste', () => {
    const p = pezzi();
    p.box(0, 1, 0, 0.09, 0.8, 0.1, 0xa9b9ac);
    p.asta([0, 0, 0], [0, 0.6, 0], 0.16, 0x445566, 6, 0.3);
    return p.unisci();
  });
  place(0, 1, 0, 0.6, 0.8, 1.3, 1.2, 1.1, 0.04, -0.1);
  place(3, 4, 5);
  const stats = kit.chiudi();
  assert.equal(stats.count, 2);
  assert.equal(rows.length, 1);
  const o = world.children[0];
  assert.ok(o.isInstancedMesh && o.count === 2);
  assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  for (const attr of Object.values(o.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
});

test('Profondità · i lotti opachi conservano le precedenze esplicite e gli spareggi del renderer', () => {
  const compare = ordineOpachi();
  function voce(name, id, override = {}) {
    return {
      object: { name: '' },
      material: { name, id },
      id,
      groupOrder: 0,
      renderOrder: 0,
      z: 0,
      materialVariant: 0,
      ...override,
    };
  }
  const p = voce('Calce', 1),
    m = voce('Arredo', 11),
    f = voce('Colline', 7),
    z = voce('Orda', 21, { object: { name: 'Presenze · head' } }),
    street = voce('Strade', 2);
  assert.deepEqual([m, p, street, f, z].sort(compare), [z, m, p, street, f]);
  assert.ok(compare({ ...m, groupOrder: 1 }, p) > 0);
  assert.ok(compare({ ...m, renderOrder: 1 }, p) > 0);
  assert.ok(compare({ ...p, materialVariant: 1 }, p) > 0);
  assert.ok(compare({ ...p, z: -0.9 }, p) < 0);
  assert.ok(compare({ ...p, id: 910 }, p) > 0);
  assert.equal(compare(p, p), 0);
});
