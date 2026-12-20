import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { EnvironmentDecayManager, condizioni, crepuscolo, fase } from '../src/atmosfera.js';
import { luciSerali } from '../src/luce6.js';
import { superficie } from '../src/res6.js';
import { cinema } from '../src/render/cinema.js';
import { cascata } from '../src/render/cascate.js';
import { patina } from '../src/patina.js';

const stadi = [1, 5, 10, 15, 20, 30];
function scene() {
  const e = {
    scene: new T.Scene(),
    skyMat: new T.ShaderMaterial({
      uniforms: Object.fromEntries(
        ['zenith', 'horizon', 'glow', 'lightdir'].map((k) => [
          k,
          { value: k === 'lightdir' ? new T.Vector3() : new T.Color() },
        ]),
      ),
    }),
    alt: () => 4.34,
    blocked: () => false,
    cam: new T.PerspectiveCamera(),
    model: new T.Group(),
    fill: new T.HemisphereLight(),
    sun: new T.DirectionalLight(),
    wind: { value: 0 },
    segni6: new Set(),
  };
  e.cam.position.set(68.35, 6.01, -137.95);
  e.scene.fog = new T.FogExp2();
  e.scene.add(e.model, e.sun, e.fill);
  return e;
}

test('Meteo · le sei fasi e le forzature di orario e pioggia sono indipendenti', () => {
  assert.deepEqual(
    [0, 1, 3, 4, 6, 7, 10, 11, 15, 16, 20, 21, 90].map(fase),
    [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6],
  );
  const weather = stadi.map((degrado) => condizioni({ mode: 'night', degrado }).weather);
  assert.deepEqual(weather, ['sereno', 'sereno', 'pioggia', 'temporale', 'cenere', 'cenere']);
  let ultimo = 0;
  for (let degrado = 1; degrado <= 100; degrado++) {
    const h = crepuscolo(degrado);
    assert.ok(h >= ultimo && h <= 1);
    ultimo = h;
    const q = condizioni({ mode: 'night', degrado, weather: 'pioggia', night: 0 });
    assert.equal(q.weather, 'pioggia');
    assert.equal(q.night, 0);
    assert.equal(q.power, 0);
  }
  const menu = condizioni({ mode: 'menu', night: 1 });
  assert.ok(menu.hover === 1 && menu.scarlet > 0 && menu.degrado === 0);
  assert.equal(condizioni({ mode: 'day', degrado: 100 }).degrado, 0);
});

test('Decadimento · stessa scena per i sei stadi, cedimenti reversibili e assenza di particelle negli interni', () => {
  const e = scene();
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([67.13, 10.99, -149.77, 67.13, 4.34, -149.77, 60, 9, -149.77], 3),
  );
  const roof = new T.Mesh(g, new T.MeshStandardMaterial());
  roof.name = 'Borgo_Cotto';
  e.model.add(roof);
  const before = Array.from(g.attributes.position.array);
  const a = new EnvironmentDecayManager(e),
    layers = e.scene.children.length;
  for (const [i, degrado] of stadi.entries()) {
    const p = a.update(0.042, { mode: 'night', degrado });
    assert.equal(p.stage, i + 1);
    assert.equal(e.scene.children.length, layers);
    assert.equal(a.ruins.group.visible, degrado >= 4);
    if (degrado >= 4) assert.ok(a.ruins.assi.count > 0);
    if (degrado >= 7) assert.ok(a.ruins.cocci.count > 0 && a.ruins.fiamme.count > 0);
    if (degrado >= 11) assert.ok(a.ruins.erba.count > 0);
    if (degrado >= 16) assert.ok(g.attributes.position.getY(0) < before[1]);
    else assert.deepEqual(Array.from(g.attributes.position.array), before);
    assert.equal(g.attributes.position.getY(1), before[4]);
    assert.ok(e.sun.intensity > 0 && e.fill.intensity > 0);
    for (const o of [...a.ruins.blocchi, a.ruins.sagome, a.ruins.fiamme]) {
      assert.ok(o.instanceMatrix.array.every(Number.isFinite));
      assert.ok(o.count <= o.instanceMatrix.count);
    }
    assert.ok(Math.abs(e.skyMat.uniforms.lightdir.value.length() - 1) < 1e-5);
  }
  e.model.visible = false;
  a.update(0.03, { mode: 'night', degrado: 30 });
  assert.equal(a.layer.visible, false);
  e.model.visible = true;
  a.reset();
  assert.deepEqual(Array.from(g.attributes.position.array), before);
  assert.equal(a.ruins.group.visible, false);
  assert.equal(a.weather.sunken, 0);
  assert.equal(a.u.rovinaLuco.value, 0);
  assert.equal(a.u.incuboLuco.value, 0);
});

test('Illuminazione · insegne, aloni e sorgenti si spengono insieme nel blackout', () => {
  const e = scene(),
    m = new T.MeshStandardMaterial();
  e.segni6.add(m);
  const lights = luciSerali(T, e.scene, [[68, 138, 9, 5]], [[69, 138, 7, 3]]);
  const a = new EnvironmentDecayManager(e);
  for (let i = 0; i < 8; i++) {
    a.update(0.1, { mode: 'night', degrado: 5 });
    lights(e.cam.position, false);
  }
  const p = e.scene.getObjectByName('Riflesso locale 1');
  assert.ok(p?.intensity > 0 && m.emissiveIntensity > 0.014);
  a.update(0.1, { mode: 'night', degrado: 5, blackout: 1 });
  lights(e.cam.position, false);
  assert.equal(p.intensity, 0);
  assert.equal(m.emissiveIntensity, 0.014);
  for (let i = 0; i < 40; i++) a.update(0.1, { mode: 'night', degrado: 15 });
  assert.ok(a.weather.serial > 0);
  a.reset();
  lights(e.cam.position, false);
  assert.equal(e.scene.getObjectByName('Luci del borgo').visible, false);
});

test('Materiali · le estensioni di pioggia e degrado mantengono patina e riflessi', () => {
  const e = scene(),
    U = e.skyMat.uniforms;
  const names = ['Strade', 'Calce', 'Vetro botteghe', 'Vernice auto', 'Serramenti', 'Alberi'];
  const mats = names.map((name) => {
    const m = new T.MeshStandardMaterial();
    m.name = name;
    const mesh = new T.Mesh(new T.BoxGeometry(), m);
    e.model.add(mesh);
    superficie(T, m, { lucoSky: U.zenith, lucoHorizon: U.horizon, lucoSun: U.lightdir });
    return m;
  });
  patina(T, e.model, e.alt);
  const a = new EnvironmentDecayManager(e);
  a.update(0.1, { mode: 'night', degrado: 10 });
  for (const mat of mats) {
    const shader = { ...T.ShaderLib.standard, uniforms: {} };
    mat.onBeforeCompile(shader, {});
    assert.equal(shader.uniforms.bagnatoLuco, a.u.bagnatoLuco);
    assert.ok(shader.uniforms.bagnatoLuco.value > 0);
    assert.ok(shader.fragmentShader.includes('paeseP'));
    if (mat.name === 'Strade') assert.match(shader.fragmentShader, /lucoPatina|vLucoPatina/);
    if (mat.name === 'Vernice auto') assert.match(shader.fragmentShader, /refl6/);
  }
});

test('HDR · lettura e scrittura alternate su due buffer indipendenti', () => {
  const gl = { getExtension: () => true, getInternalformatParameter: () => [2] },
    targets = [],
    passes = [];
  const renderer = {
    getContext: () => gl,
    capabilities: { maxSamples: 2, maxTextureSize: 4096 },
    getDrawingBufferSize: (v) => v.set(1024, 512),
    setRenderTarget: (o) => targets.push(o),
    render: (o) => passes.push(o),
  };
  const post = cinema(T, renderer, false, cascata(renderer));
  const e = scene(),
    a = new EnvironmentDecayManager(e);
  a.update(1 / 60, { mode: 'night', degrado: 5 });
  const prima = e.cam.projectionMatrix.clone();
  post.tune({ quality: 2, aa: 'taa', bloom: 0.15, grain: true });
  for (let i = 0; i < 2; i++) post(e.scene, e.cam, false, {}, new T.Vector3(-1, 0.5, -1), true);
  // Per le prove senza un atlante di profondità non si disegna la foschia.
  assert.equal(targets[0], targets[4]);
  assert.notEqual(targets[1], targets[5]);
  assert.notEqual(targets[2], targets[6]);
  assert.equal(targets[1].width, 1);
  assert.equal(targets[5].height, 1);
  assert.equal(targets[7], null);
  assert.equal(passes[6].material.uniforms.exposure.value, targets[5].texture);
  assert.equal(passes[6].material.uniforms.prima.value, targets[2].texture);
  assert.equal(passes[7].material.uniforms.immagine.value, targets[6].texture);
  assert.deepEqual(e.cam.projectionMatrix, prima);
  assert.equal(passes[6].material.uniforms.lente.value.z, 1);
  post.invalidate();
  post(e.scene, e.cam, false, { indoor: true }, null, false);
  assert.equal(passes[10].material.uniforms.lente.value.x, 0);
  assert.equal(passes[10].material.uniforms.lente.value.z, 0);
  assert.equal(passes[10].material.uniforms.effetti.value.x, 0);
});

test('Incubo · variabilità anche dopo il quindicesimo minuto, senza perdere il danno', () => {
  const campioni = Array.from({ length: 180 }, (_, i) =>
    condizioni({ mode: 'night', degrado: 47, time: i * 0.1 }),
  );
  assert.ok(campioni.some((p) => p.evento === 1));
  assert.ok(campioni.some((p) => p.evento === 0));
  assert.ok(campioni.every((p) => p.damage === 1 && p.horror <= 1));
});
