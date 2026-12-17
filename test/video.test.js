import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, BoxGeometry, Vector3, MeshBasicMaterial } from 'three';
import { PROFILI, NOMI, TRAGUARDI, videoDati, matrice, imposta, massimi } from '../src/video/Profili.js';
import { Cadenza, Regolatore, regolazioni, riepilogo } from '../src/video/Regolatore.js';
import { consiglia } from '../src/video/BancoProva.js';
import { Misure, TempoGPU } from '../src/video/Telemetria.js';
import { cells } from '../src/cells.js';

test('Video · cinque profili, nove impostazioni di qualità e cap reali', () => {
  assert.equal(NOMI.potato, 'PC DEL COMUNE');
  assert.equal(NOMI.ultra, 'CERN DI GINEVRA');
  const keys = [
    'textureSize',
    'shadows',
    'foliage',
    'distance',
    'ambient',
    'volumeLight',
    'reflections',
    'particles',
    'lod',
  ];
  assert.deepEqual(
    PROFILI.map((id) => keys.map((k) => matrice(id)[k])),
    [
      [512, 0, 0.1, 0, 0, 0, 0, 0.15, 0],
      [1024, 1, 0.3, 1, 0, 0, 1, 0.35, 1],
      [2048, 2, 0.6, 2, 1, 1, 2, 0.6, 2],
      [2048, 3, 0.85, 3, 2, 2, 3, 0.85, 3],
      [4096, 4, 1, 4, 3, 3, 4, 1, 4],
    ],
  );
  const o = videoDati({ preset: 'ultra' });
  assert.equal(massimi(o).fpsTextures, 4096);
  assert.equal(massimi(o).worldTextures, 2048);
  assert.equal(massimi(o, { maxTextureSize: 1024 }).fpsTextures, 1024);
  assert.equal(massimi(o, {}, true).fpsTextures, 1024);
  const px = massimi(o).pixels;
  imposta(o, 'distance', 0);
  assert.equal(massimi(o).pixels, px);
  assert.equal(o.preset, 'custom');
  assert.ok(massimi(o).view < massimi(matrice('ultra')).view);
});
test('Video · conserva il profilo modificato, la stagione e le preferenze precedenti', () => {
  const o = videoDati({ quality: 2, ao: false, evening: true, blur: true, dynamic: false });
  assert.deepEqual(
    [o.preset, o.quality, o.ambient, o.ao, o.blur, o.evening, o.goal],
    ['custom', 2, 0, false, true, true, 0],
  );
  imposta(o, 'goal', 120);
  imposta(o, 'season', 3);
  imposta(o, 'sharp', 0.53);
  imposta(o, 'preset', 'medium');
  assert.equal(o.ambient, 1);
  imposta(o, 'preset', 'custom');
  assert.equal(o.ambient, 0);
  assert.equal(o.season, 3);
  assert.equal(o.goal, 120);
  assert.equal(o.sharp, 0.53);
  assert.deepEqual(videoDati(JSON.parse(JSON.stringify(o))), o);
  imposta(o, 'goal', 0);
  assert.equal(o.dynamic, false);
  imposta(o, 'dynamic', true);
  assert.equal(o.goal, 60);
  imposta(o, 'goal', 0);
  imposta(o, 'preset', 'potato');
  assert.equal(o.goal, 0);
  assert.equal(o.dynamic, false);
});
test('Video · un salvataggio corrotto non attiva valori fuori scala', () => {
  const o = videoDati({
    preset: 'custom',
    textureSize: 60000,
    ambient: 13,
    quality: 7,
    sharp: -4,
    lod: -1,
    season: 6,
    goal: 500,
    priority: 'toString',
    resolution: 1e4,
  });
  assert.deepEqual(
    [o.textureSize, o.ambient, o.quality, o.sharp, o.lod, o.season, o.goal, o.priority, o.resolution],
    [2048, 1, 1, 0, 2, 1, 60, 'pixel', 1],
  );
});
test('Cadenza · 30/60/90/120 o liberi su schermi 60–240 Hz, senza accumulare ritardo', () => {
  for (const hz of [60, 75, 90, 120, 144, 165, 240])
    for (const goal of TRAGUARDI) {
      const c = new Cadenza();
      let n = 0;
      for (let i = 0; i < hz * 10; i++) n += Number(c.accetta(Math.round((i * 10000) / hz) / 10, goal));
      assert.ok(Math.abs(n - 10 * Math.min(hz, goal || hz)) <= 1, [hz, goal, n].join(' / '));
      assert.ok(c.accetta(27003, goal));
      assert.ok(c.accetta(27004, 0));
    }
});
test('Cadenza · il jitter di WebKit non aumenta il budget di uno schermo a 60 Hz', () => {
  const c = new Cadenza();
  for (let i = 0; i < 360; i++) c.accetta(Math.round((i * 1000) / 60) + (i % 2 ? 1.6 : -1.6), 120);
  assert.equal(c.hz, 60);
  for (let i = 0; i < 360; i++) c.accetta(6000 + Math.round((i * 1000) / 120), 120);
  assert.ok(Math.abs(c.hz - 120) <= 1);
});
test('Regolatore · evita scatti isolati, rispetta la priorità e ripristina il budget gradualmente', () => {
  const o = videoDati({ preset: 'high', dynamic: true, goal: 120 });
  const r = new Regolatore();
  for (let i = 0; i < 6; i++) assert.equal(r.valuta(60, o, 60), false);
  assert.equal(r.valuta(51, o), false);
  assert.equal(r.valuta(60, o), false);
  assert.equal(r.valuta(51, o), false);
  assert.equal(r.valuta(51, o), true);
  assert.equal(r.step, 1);
  for (let i = 0; i < 5; i++) assert.equal(r.valuta(60, o), false);
  assert.equal(r.valuta(60, o), true);
  assert.equal(r.step, 0);
  for (let i = 0; i < 56; i++) r.valuta(15, o);
  assert.equal(r.step, 12);
  assert.ok(regolazioni(o, r.step).resolution >= 0.5);
  for (const [priority, target] of [
    ['pixel', 'resolution'],
    ['effetti', 'particles'],
    ['orizzonte', 'foliage'],
  ]) {
    const step = regolazioni({ ...o, priority }, 1);
    for (const key of ['resolution', 'particles', 'foliage'])
      assert.equal(step[key] < o[key], key === target);
  }
  assert.equal(r.valuta(90, { ...o, dynamic: false }), false);
});
test('Calibrazione · 1% low, P95, migliore qualità stabile e ripiego misurato', () => {
  const values = Array(100).fill(16);
  values[12] = 100;
  const s = riepilogo([...values, NaN, 0, Infinity]);
  assert.equal(s.low, 10);
  assert.equal(s.p95, 16);
  assert.ok(Math.abs(s.fps - 100000 / (99 * 16 + 100)) < 0.0001);
  const risultati = [
    { fps: 118, p95: 11 },
    { fps: 76, p95: 15 },
    { fps: 58, p95: 18 },
    { fps: 59, p95: 39 },
    { fps: 39, p95: 33 },
  ];
  assert.equal(consiglia(risultati, 60), risultati[2]);
  assert.equal(consiglia(risultati, 30), risultati[4]);
  assert.equal(consiglia(risultati, 120, 60), risultati[2]);
  assert.equal(consiglia(risultati, 0, 120), risultati[0]);
  assert.equal(consiglia(risultati.slice(2), 120, 120), risultati[3]);
});
test('F10 · tick misurati sul tempo server, azzerati al cambio di partita', () => {
  const d = new Misure();
  d.rete({ round: 1, n: 120, at: 1000 });
  d.rete({ round: 1, n: 150, at: 2000 });
  assert.equal(d.rate, null);
  d.rete({ round: 1, n: 165, at: 2500 });
  assert.equal(d.rate, 30);
  d.rete({ round: 2, n: 2, at: 2900 });
  assert.equal(d.rate, null);
  d.rete(null);
  assert.equal(d.start, null);
  d.misura(12, 35, 2);
  d.misura(90, 51, 1);
  d.misura(290, 17, 2);
  assert.deepEqual([d.jump, d.bad], [2, 1]);
});
test('F10 · la query GPU è opzionale, asincrona e viene eliminata anche alla chiusura', () => {
  const missing = new TempoGPU({ getExtension: () => null });
  missing.inizia();
  missing.fine();
  missing.stop();
  assert.equal(missing.ms, null);
  let ready = false,
    letti = 0,
    eliminati = 0,
    active = 0;
  const g = {
    QUERY_RESULT_AVAILABLE: 7,
    getExtension: () => ({}),
    getParameter: () => false,
    isContextLost: () => false,
    getQuery: () => null,
    createQuery: () => ({}),
    beginQuery: () => active++,
    endQuery: () => active--,
    deleteQuery: () => eliminati++,
    getQueryParameter: (q, k) => {
      if (k === 7) return ready;
      letti++;
      return 4500000;
    },
  };
  const gpu = new TempoGPU(g);
  gpu.inizia();
  gpu.fine();
  gpu.inizia();
  assert.equal(letti, 0);
  ready = true;
  gpu.inizia();
  assert.equal(gpu.ms, 4.5);
  assert.equal(eliminati, 1);
  for (let i = 0; i < 3; i++) gpu.inizia();
  gpu.stop();
  assert.equal(active, 0);
  assert.equal(eliminati, 2);
});
test('F10 · la vista degli impatti interroga la geometria completa e ignora il LOD', () => {
  const root = new Group(),
    m = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  root.add(m);
  const bins = cells(root);
  m.geometry.setDrawRange(0, 0);
  const p = new Vector3();
  assert.equal(
    bins.vicine(p, 3).reduce((n, k) => n + k.ids.length, 0),
    36,
  );
  assert.equal(bins.vicine(p.set(30, 0, 0), 3).length, 0);
});
