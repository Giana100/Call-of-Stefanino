import { test } from 'node:test';
import assert from 'node:assert/strict';
import { videoDati, massimi, imposta, portatile, matrice } from '../src/video/Profili.js';
import { PORTATILI, limitiAutomatici, scegliPortatile, CaricoContinuo } from '../src/video/Portatile.js';
import { Cadenza, Regolatore, regolazioni } from '../src/video/Regolatore.js';
import { consiglia } from '../src/video/BancoProva.js';

test('Telefono · preset, memoria, cap e controlli indipendenti dal PC', () => {
  const attesi = [
    [30, 0.6, 512, 0.2, 0.2, 0, 0, 0],
    [45, 0.75, 1024, 0.4, 0.4, 2, 1, 1],
    [60, 0.9, 2048, 0.65, 0.7, 3, 2, 3],
  ];
  const device = { mobile: true, core: 6, memoria: 0 };
  assert.equal(scegliPortatile(device), 'mobileMedium');
  assert.equal(scegliPortatile({ ...device, core: 8, memoria: 8 }), 'mobileHigh');
  assert.equal(scegliPortatile({ ...device, ios: true, core: 8 }, { compresso: false }), 'mobileMedium');
  assert.equal(scegliPortatile(device, { maxTextureSize: 4096 }), 'mobileLow');
  assert.equal(videoDati({ preset: 'ultra', goal: 120 }, device).goal, 45);
  assert.equal(videoDati({ preset: 'mobileHigh', goal: 45 }, { mobile: false }).preset, 'medium');
  for (const [i, id] of PORTATILI.entries()) {
    const o = videoDati({ preset: id }, device);
    assert(portatile(o));
    assert.deepEqual(
      [
        'goal',
        'resolution',
        'textureSize',
        'foliage',
        'particles',
        'shadows',
        'volumeLight',
        'reflections',
      ].map((k) => o[k]),
      attesi[i],
    );
    const info = massimi(o);
    assert.equal(info.luci, i + 1);
    assert(info.fpsTextures <= 2048);
    assert(massimi(o, {}, true).worldTextures <= 1024);
    assert.equal(regolazioni(o, 0).resolution, o.resolution);
    imposta(o, 'preset', 'ultra');
    assert.equal(o.preset, id);
    imposta(o, 'textureSize', 4096);
    assert.equal(o.textureSize, attesi[i][2]);
    imposta(o, 'goal', 120);
    assert.equal(o.goal, attesi[i][0]);
    imposta(o, 'resolution', 0.675);
    imposta(o, 'aa', 'taa');
    assert.equal(o.aa, 'fxaa');
    assert.equal(o.preset, 'custom');
    const r = videoDati(JSON.parse(JSON.stringify(o)), device);
    assert.equal(r.resolution, 0.675);
    assert.equal(r.baseVideo, id);
    imposta(r, 'preset', 'mobileLow');
    assert.equal(r.goal, 30);
    imposta(r, 'preset', 'custom');
    assert.equal(r.resolution, 0.675);
  }
});
test('Telefono · ritmo a 45 fps su display 60, 90 e 120 Hz', () => {
  for (const fps of [60, 90, 120]) {
    const c = new Cadenza();
    let ok = 0;
    for (let i = 0; i < fps * 60; i++) if (c.accetta((i * 1000) / fps, 45)) ok++;
    assert(Math.abs(ok - 2700) <= 1, String(ok));
  }
});
test('Telefono · subisce carico prolungato e pressione di memoria, poi recupera con isteresi', () => {
  const c = new CaricoContinuo();
  for (let i = 0; i < 6; i++) assert.equal(c.registra(0.7), 0);
  assert.equal(c.registra(0.7), 2);
  for (let i = 0; i < 30; i++) assert.equal(c.registra(1), 2);
  assert.equal(c.registra(1), 1);
  const r = new Regolatore(),
    o = videoDati({ preset: 'mobileHigh' });
  const heap = { usedJSHeapSize: 82, jsHeapSizeLimit: 100 };
  assert(r.valuta(60, o, 60, heap));
  assert.equal(r.step, 8);
  for (let i = 0; i < 78; i++) r.valuta(60, o, 60, heap);
  assert(r.step >= 8);
  assert.equal(r.carico.tagli, 1);
  for (let i = 0; i < 350; i++) r.valuta(60, o, 60);
  assert.equal(r.step, 0);
  for (let i = 0; i < 60; i++) r.valuta(24, o, 60);
  const l = limitiAutomatici(o, r.step);
  assert.equal(l.texture, 512);
  assert.equal(l.luci, 0);
  assert.equal(l.ombre, 1);
  assert.equal(l.dettaglio, 1);
  assert(l.velocita < 0.6);
  const pc = videoDati({ preset: 'ultra' });
  r.reset();
  assert(!r.valuta(60, pc, 60, heap));
  assert.equal(r.step, 0);
  assert.equal(regolazioni(matrice('mobileLow'), 12).resolution, 0.5);
});
test('Telefono · il consiglio considera la cadenza specifica dei tre profili', () => {
  const v = PORTATILI.map((id, i) => ({ id, fps: [60, 49, 41][i], p95: [19, 26, 28][i] }));
  assert.equal(consiglia(v, 60, 60).id, PORTATILI[1]);
});
