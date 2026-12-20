import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { createAudio } from '../src/audio.js';
import { DynamicAudioManager } from '../src/suono.js';
import { FOOD } from '../src/sistemi/Dispensa.js';
import { Foley } from '../src/sistemi/Foley.js';
import { BOSSES } from '../src/incubo.js';

// Esegue il sintetizzatore reale senza altoparlanti. Il contesto registra
// gli inviluppi e i campioni che verrebbero affidati a Web Audio.
class Param {
  setValueAtTime(v, t) {
    assert.ok(Number.isFinite(v + t));
    this.value = v;
  }
  cancelScheduledValues() {}
  linearRampToValueAtTime(v, t) {
    this.setValueAtTime(v, t);
  }
  exponentialRampToValueAtTime(v, t) {
    assert.ok(v > 0);
    this.setValueAtTime(v, t);
  }
  setTargetAtTime(v, t) {
    this.setValueAtTime(v, t);
  }
}
class Nodo extends EventTarget {
  constructor() {
    super();
    for (const k of 'gain delayTime threshold knee ratio attack release pan frequency playbackRate positionX positionY positionZ'.split(
      ' ',
    ))
      this[k] = new Param();
  }
  connect(n) {
    assert.ok(n);
    return n;
  }
  disconnect() {}
  start(t = 0) {
    assert.ok(Number.isFinite(t));
    this.started = true;
  }
  stop(t = 0) {
    assert.ok(this.started);
    if (!t && !this.ended) {
      this.ended = true;
      this.onended?.();
      this.dispatchEvent(new Event('ended'));
    }
  }
}
class Contesto {
  currentTime = 0;
  sampleRate = 32000;
  state = 'running';
  destination = {};
  listener = { setPosition() {}, setOrientation() {} };
  createBuffer(ch, size) {
    const channels = Array.from({ length: ch }, () => new Float32Array(size));
    return { getChannelData: (i) => channels[i] };
  }
  async suspend() {
    this.state = 'suspended';
  }
  async resume() {
    this.state = 'running';
  }
}
for (const k of [
  'Oscillator',
  'BufferSource',
  'Gain',
  'Panner',
  'DynamicsCompressor',
  'StereoPanner',
  'BiquadFilter',
  'Delay',
  'Convolver',
])
  Contesto.prototype['create' + k] = () => new Nodo();

function energia(buffer) {
  const a = buffer.getChannelData(0);
  const power = Math.sqrt(a.reduce((total, x) => total + x * x, 0) / a.length);
  assert.ok(Number.isFinite(power) && power > 0.001 && power < 0.72, String(power));
  return power;
}

test('Suono · 84 timbri riutilizzabili, cinque temi e voci distinte, temporale e pause', async (t) => {
  const originale = globalThis.AudioContext;
  globalThis.AudioContext = Contesto;
  t.after(() => {
    globalThis.AudioContext = originale;
  });
  const audio = createAudio(),
    mix = new DynamicAudioManager(audio);
  const cam = new PerspectiveCamera();
  const frame = { mode: 'menu', night: 0, cam };
  mix.update(0.04, frame);
  assert.equal(mix.ctx, undefined);
  await audio.unlock();
  assert.ok(audio.context);
  const ctx = audio.context;
  for (const n of [0, 0.19, 0.45, 0.72, 1, 0.53, 0]) {
    ctx.currentTime += 0.28;
    mix.update(0.04, { ...frame, night: n });
  }
  assert.ok(mix.notes.size > 0);
  mix.reset();
  assert.equal(mix.notes.size, 0);
  const timbri = new Set();
  const foley = new Foley({ audio });
  for (const { id } of FOOD) {
    const first = foley.play(id);
    energia(first.buffer);
    timbri.add(first.buffer);
    assert.equal(foley.play(id).buffer, first.buffer);
  }
  assert.equal(timbri.size, 84);
  const themes = new Set();
  for (const boss of BOSSES) {
    const info = { ...boss, x: 9, y: -3, z: -7, boss: true };
    const s = { mode: 'night', danger: 12, weather: 'temporale', cam, active: 26 };
    mix.emit('chapter', { danger: 12 });
    mix.update(0.04, s);
    assert.ok(mix.rainLevel > 0);
    mix.emit('warning', info);
    mix.update(0.04, { ...s, phase: 'warning' });
    assert.equal(mix.musicLevel, 0);
    assert.equal(mix.notes.size, 0);
    assert.equal(mix.quiet, true);
    assert.ok(mix.duck < 0.1);
    mix.update(0.21, s);
    energia(mix.voices.get(info.id));
    ctx.currentTime += 4;
    assert.equal(mix.quiet, false);
    mix.emit('boss', info);
    mix.update(0.05, { ...s, phase: 'boss', lightning: 1 });
    assert.equal(mix.duck, 1);
    assert.equal(mix.flash, 1);
    themes.add([...mix.notes][0].frequency.value);
    for (const type of ['groan', 'ability', 'damage', 'kill']) mix.emit(type, info);
    mix.update(0.04, { ...s, phase: 'hunt' });
    assert.equal(mix.quiet, false);
    assert.equal(mix.boss, null);
    mix.reset();
    assert.equal(mix.sources.size, 0);
    assert.equal(mix.rainLevel, 0);
  }
  assert.equal(themes.size, BOSSES.length);
  for (const kind of ['laugh', 'thunder', 'radio', 'shutter', 'bark', 'chime', 'moan', 'power', 'heart']) {
    energia(audio.play(kind, { ambient: true }).buffer);
  }
  mix.update(0.01, { mode: 'intro', cam, blackout: 1 });
  mix.update(0.39, { mode: 'intro', cam, blackout: 1 });
  assert.equal(mix.quiet, true);
  await audio.suspend(true);
  assert.equal(audio.context, null);
  assert.equal(mix.notes.size, 0);
  await audio.unlock();
  mix.reset();
  mix.update(0.03, { mode: 'day', cam });
  assert.equal(mix.musicLevel, 0);
  assert.equal(mix.quiet, false);
  mix.dispose();
});

test('Lanciamortadelle · sirena e impatto sono pronti, sei voci comuni più il boss', async (t) => {
  const ctx = new Contesto();
  const old = globalThis.AudioBuffer;
  globalThis.AudioBuffer = class {
    constructor({ numberOfChannels, length }) {
      return ctx.createBuffer(numberOfChannels, length);
    }
  };
  t.after(() => {
    if (old) globalThis.AudioBuffer = old;
    else delete globalThis.AudioBuffer;
  });
  const audio = { context: ctx, onPause() {}, atmosphere() {}, play: (kind, d) => d.buffer };
  const foley = new Foley({ audio });
  await foley.preparaEffetti();
  const size = foley.cache.size;
  assert.ok(size >= 40);
  for (const key of ['horn', 'blast', 'cloud', 'boom', 'snap']) {
    const sample = foley.cache.get(key);
    energia(sample);
    assert.equal(foley.play(key), sample);
  }
  assert.equal(foley.cache.size, size);
  const mix = new DynamicAudioManager(audio);
  mix.ctx = ctx;
  mix.connect = () => true;
  const voices = [];
  mix.sound = (name) => voices.push(name);
  for (let i = 0; i < 100; i++) mix.emit('kill', { x: i, y: 0, z: 8 });
  assert.equal(voices.length, 6);
  mix.emit('kill', { x: 4, y: 0, z: 2, boss: true });
  assert.deepEqual(voices.slice(6), ['moan', 'chime']);
  ctx.currentTime += 0.056;
  mix.emit('kill', { x: 8, y: 0, z: 4 });
  assert.equal(voices.length, 9);
});

import { AerialEventManager } from '../src/sistemi/AerialEventManager.js';
test('Stormo · il passaggio rimane nella simulazione senza cinguettii in cuffia', () => {
  const plays = [],
    effects = [];
  const sky = Object.create(AerialEventManager.prototype);
  sky.c = {
    foley: { play: (k) => plays.push(k) },
    level: { alt: () => 0 },
    game: { zombies: { director: { signal: (_, d, k) => effects.push(k) } } },
  };
  for (const id of ['birds', 'heli', 'liner']) {
    const f = { id, height: 18, speed: 14, n: 1, m: 0, pos: { x: 50, y: 18, z: 3 } };
    sky.sound(f, { x: 23, feet: 0, z: 3 });
    assert(f.sound > 0);
  }
  assert.deepEqual(plays, ['helicopter', 'plane']);
  assert.deepEqual(effects, ['stormo', 'rotore']);
});
