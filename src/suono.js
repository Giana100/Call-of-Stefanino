// Partitura originale. Altezze in semitoni, pause con null. Il motivo di
// Stefano si rovescia nel doppio. Il Campanaro ha un metro di sei ottavi.
import { livelli, statoMusicale } from './suono/Presenze.js';
const temi = {
  luce: [69, 'sine', [12, null, 19, 16, null, null, 14, null, 9, null, 16, null, 19, 14, null, null]],
  ombra: [69, 'triangle', [12, null, null, 13, 6, null, null, null, 0, null, 6, null, 13, null, 12, null]],
  specchio: [73.42, 'triangle', [12, 5, 8, 10, null, 15, null, 8, 5, 10, null, 0]],
  campanaro: [58.27, 'sine', [12, null, 24, 19, 13, null]],
  merenda: [65.41, 'triangle', [0, 7, 3, 10, null, 6, 7, 6, null, 3]],
  edicola: [82.41, 'square', [12, 12, null, 6, null, 10, 10, null, 12, null, 13, 6]],
  nebbia: [55, 'sine', [24, null, 23, null, null, 18, 19, null, 13, null, 12, null, null, 6]],
};
const parti = {
  specchio: 'ti sei vestito proprjo kome me',
  campanaro: 'son ja le sei  da trentanni',
  merenda: 'il konto lo seNNo a te vero',
  edicola: 'editsjone straordinarja  sei rimasto solo',
  nebbia: 'la strada e sempre la stessa  o forse no',
};
const vocali = {
  a: [720, 1180, 2500],
  e: [470, 1840, 2540],
  i: [285, 2170, 2880],
  o: [482, 854, 2440],
  u: [320, 660, 2170],
  l: [390, 1200, 2540],
  m: [265, 987, 2290],
  n: [280, 1420, 2430],
  N: [320, 1870, 2600],
  r: [435, 1410, 2070],
  j: [335, 2050, 2700],
  v: [311, 1110, 2570],
};
const rand = (a, b) => a + Math.random() * (b - a);
const unit = (v) => Math.min(1, Math.max(0, v));
const TAU = Math.PI * 2;

// Voce di supporto posizionale, anche quando il browser non espone alcuna voce
// italiana locale. Impulsi glottali e tre formanti per sillaba, poi subarmoniche
// e una progressiva caduta di intonazione verso la fine della battuta.
function voce(ctx, id) {
  const frase = parti[id] || parti.specchio,
    sr = 22050;
  const durata = (c) => ('aeiou'.includes(c) ? 1.48 : c === ' ' ? 1.16 : 'fspkdt'.includes(c) ? 0.73 : 1);
  const passo = (sr * 3.05) / Array.from(frase).reduce((a, c) => a + durata(c), 0);
  const buffer = ctx.createBuffer(1, Math.ceil(sr * 3.1), sr),
    a = buffer.getChannelData(0);
  let start = 0,
    phase = 0,
    low = 0;
  const base = temi[id]?.[0] || 69;
  for (const c of frase) {
    const n = Math.floor(passo * durata(c)),
      f = vocali[c];
    const voiced = 'aeiou'.includes(c),
      fric = 'fsv'.includes(c);
    for (let i = 0; i < n; i++) {
      const k = start + i,
        t = k / sr,
        m = k / a.length,
        u = i / n;
      const hz = base * (2.15 - 0.99 * m + 0.14 * Math.sin(14 * t) + 0.055 * Math.sin(51 * t));
      phase += hz / sr;
      const tau = (phase % 1) / hz;
      const noise = Math.random() * 2 - 1;
      let v = 0;
      if (f) {
        const j = tau * (1 - 0.24 * m);
        v =
          Math.sin(TAU * j * f[0]) * Math.exp(-274 * j) +
          0.61 * Math.sin(TAU * j * f[1]) * Math.exp(-360 * j) +
          0.35 * Math.sin(TAU * j * f[2]) * Math.exp(-480 * j);
        v *= voiced ? 0.67 : c === 'r' ? 0.41 + 0.22 * Math.sin(150 * t) : 0.39;
        v += 0.085 * noise + m * m * (0.24 * Math.sin(phase * Math.PI) + 0.17 * noise);
      }
      if (fric) v += (noise - low) * (c === 's' ? 0.29 : 0.12);
      if (!f && !fric && c !== ' ') v += u > 0.45 ? 0.53 * noise * Math.exp(-8 * (u - 0.45)) : 0;
      low += 0.72 * (noise - low);
      a[k] = Math.tanh(v * (1 + 1.43 * m)) * Math.min(1, i / 135, (n - i) / 162);
    }
    start += n;
  }
  return buffer;
}
function pioggia(ctx, out) {
  // Due canali decorrelati con un velo di pioggia continua e gocce ravvicinate.
  const sr = ctx.sampleRate,
    n = Math.round(sr * 3.25),
    b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const a = b.getChannelData(c);
    let h = 0,
      l = 0,
      d = 0;
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 2 - 1;
      if (Math.random() < 60 / sr) d = rand(0.24, 1.9);
      d *= 0.991;
      h += 0.45 * (x - h);
      l += 0.072 * (h - l);
      a[i] = (h - l) * (0.55 + d);
    }
  }
  const src = ctx.createBufferSource(),
    gain = ctx.createGain();
  gain.gain.value = 0;
  src.buffer = b;
  src.loop = true;
  src.connect(gain);
  gain.connect(out);
  src.start();
  return { src, gain: gain.gain };
}

export class DynamicAudioManager {
  constructor(audio) {
    this.audio = audio;
    this.notes = new Set();
    this.sources = new Set();
    this.voices = new Map();
    this.reset();
    this.removePause = audio.onPause(() => {
      this.stopSpeech();
      this.stopNotes();
    });
    this.menuEvent = (e) => {
      if (this.mode !== 'menu' || !this.audio.context) return;
      const btn = e.target.closest?.('button,[role="button"]');
      if (!btn || btn.disabled || (e.relatedTarget?.nodeType && btn.contains(e.relatedTarget))) return;
      const click = e.type === 'click';
      const t = this.audio.context.currentTime;
      if (!click && t < this.lastHover + 0.085) return;
      this.lastHover = t;
      this.sound('ui', { rate: click ? 0.75 : 1.27, intensity: click ? 0.58 : 0.26 });
    };
    for (const k of ['pointerover', 'focusin', 'click'])
      globalThis.document?.addEventListener(k, this.menuEvent, true);
  }
  connect() {
    const c = this.audio.context;
    if (!c) return false;
    if (c !== this.ctx) {
      this.ctx = c;
      this.music = c.createGain();
      this.music.gain.value = 0;
      this.music.connect(this.audio.ambience);
      this.voices.clear();
    }
    return true;
  }
  dispose() {
    this.reset();
    this.removePause();
    this.music?.disconnect();
    this.rain?.src.stop();
    for (const k of ['pointerover', 'focusin', 'click'])
      globalThis.document?.removeEventListener(k, this.menuEvent, true);
  }
  stopSpeech() {
    this.pendingSpeech = null;
    if (this.speech) {
      this.speech = null;
      globalThis.speechSynthesis?.cancel();
    }
  }
  stopNotes() {
    for (const s of this.notes) s.stop();
    this.notes.clear();
  }
  reset() {
    this.stopSpeech();
    this.stopNotes();
    for (const s of this.sources) s.stop();
    this.sources.clear();
    this.boss = null;
    this.warning = false;
    this.nextBeat = 0;
    this.step = 0;
    this.nextEvent = 2.4;
    this.heart = 1.1;
    this.lastHover = -1;
    this.introClock = 0;
    this.blackout = false;
    this.flash = 0;
    this.duck = 1;
    this.quiet = false;
    this.survival = false;
    this.hover = false;
    this.mode = null;
    this.risk = 0;
    this.hush = 0;
    this.partitura = null;
    this.energia = 0;
    this.cambio = 0;
    this.musicLevel = 0;
    this.rainLevel = 0;
    this.lastCrowd = -1;
    this.moans = 0;
    this.audio.atmosphere(false, 1, false);
    if (this.music) this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.035);
    if (this.rain) this.rain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
  }
  sound(kind, data) {
    const src = this.audio.play(kind, data);
    if (src) {
      this.sources.add(src);
      src.addEventListener('ended', () => this.sources.delete(src), { once: true });
    }
  }
  say(id, line, position) {
    this.stopSpeech();
    const traccia = this.audio.battute?.prendi(id);
    if (traccia) {
      this.sound('voce', {
        buffer: traccia,
        position,
        delay: 0.086,
        reference: 14,
        intensity: 0.967,
        rate: 1,
        priority: 8,
      });
      this.sound('groan', {
        position,
        delay: Math.max(1.28, traccia.duration - 0.72),
        reference: 12,
        intensity: 0.36,
        rate: 0.683,
        priority: 4,
      });
      return;
    }
    const tts = globalThis.speechSynthesis,
      Utterance = globalThis.SpeechSynthesisUtterance;
    let spoken = false;
    if (tts && Utterance && line && this.audio.speechLevel > 0 && !tts.speaking && !tts.pending) {
      try {
        // Nessun servizio vocale remoto. La traccia posizionale resta attiva
        // durante l'intera battuta e segue il volume effetti e il riverbero 3D.
        const it = tts.getVoices().filter((v) => v.localService && /^it[-_]/i.test(v.lang));
        if (it.length) {
          const u = new Utterance(line);
          const n = Math.max(0, Object.keys(parti).indexOf(id));
          u.voice = it[n % it.length];
          u.lang = 'it-IT';
          u.volume = 0.82 * this.audio.speechLevel;
          u.pitch = [0.85, 0.51, 0.68, 0.98, 0.62][n] ?? 0.71;
          u.rate = [0.99, 0.91, 0.93, 1.19, 1.11][n] ?? 1;
          this.speech = u;
          u.onend = u.onerror = () => {
            if (this.speech === u) this.speech = null;
          };
          tts.speak(u);
          spoken = true;
        }
      } catch {
        this.speech = null;
      }
    }
    if (id === 'radio') {
      if (!spoken) this.sound('radio', { position, intensity: 0.49, rate: 1.1 });
      return;
    }
    if (!this.voices.has(id)) this.voices.set(id, voce(this.ctx, id));
    this.sound('voce', {
      buffer: this.voices.get(id),
      position,
      delay: 0.21,
      reference: 11,
      intensity: spoken ? 0.28 : 0.69,
      rate: 1,
    });
    this.sound('groan', { position, delay: 2.26, reference: 16, intensity: 0.68, rate: 0.76 });
  }
  emit(type, info = {}) {
    if (!this.connect()) return;
    const position = { x: info.x, y: info.y + 1.5, z: info.z };
    switch (type) {
      case 'wave':
        this.hush = 0;
        this.warning = false;
        this.boss = null;
        this.step = 0;
        this.nextBeat = 0;
        this.sound('bell', {
          ambient: true,
          position: { x: 132, y: 27, z: -89 },
          reference: 55,
          delay: 0.061,
          rate: 0.67,
          intensity: 0.64,
        });
        break;
      case 'warning':
        this.warning = true;
        this.hush = 0.18;
        this.audio.atmosphere(true, 0.085, true);
        this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        this.musicLevel = 0;
        this.stopNotes();
        this.pendingSpeech = [info.id, info.line, position];
        break;
      case 'boss':
        this.warning = false;
        this.boss = info.id;
        this.step = 0;
        this.nextBeat = 0;
        this.stopSpeech();
        this.sound('groan', { position, intensity: 1, rate: 0.72, reference: 11 });
        break;
      case 'ability':
        this.sound(
          { specchio: 'laugh', campanaro: 'bell', merenda: 'moan', edicola: 'radio', nebbia: 'groan' }[
            info.id
          ] || 'groan',
          { position, reference: 13, rate: 0.76 },
        );
        break;
      case 'groan':
        if (!this.warning)
          this.sound('groan', {
            position,
            intensity: 0.78,
            follow: this.audio.campo?.c?.game.zombies.actors.find((a) => a.serialNo === info.serial),
            rate: info.hz
              ? Math.max(0.47, Math.min(1.93, info.hz / 107)) * rand(0.92, 1.09)
              : rand(0.72, 1.35),
          });
        break;
      case 'damage':
        this.sound('moan', { position, rate: 0.97, intensity: 0.51 });
        this.sound('heart', { intensity: 1 });
        this.risk = 1;
        break;
      case 'kill':
        // Una scarica può eliminare tutta l'orda nello stesso istante.
        // Il missaggio conserva un piccolo coro spaziale e la voce del boss.
        if (!info.boss) {
          const t = this.ctx.currentTime;
          if (t - this.lastCrowd >= 0.055 || t < this.lastCrowd) {
            this.lastCrowd = t;
            this.moans = 0;
          }
          if (this.moans >= 6) break;
          this.moans++;
        }
        this.sound('moan', {
          position,
          rate: info.boss ? 0.61 : rand(0.91, 1.27),
          intensity: info.boss ? 1 : 0.43,
        });
        if (info.boss) {
          this.boss = null;
          this.stopNotes();
          this.sound('chime', { rate: 0.78 });
        }
        break;
      case 'rest':
        this.warning = false;
        this.boss = null;
        this.hush = 0.75;
        this.stopNotes();
        this.sound('chime', { delay: 0.88, rate: 1.04 });
        break;
    }
  }
  note(at, hz, duration, amp, type = 'sine', attack = 0.016) {
    if (amp < 0.0008 || this.notes.size >= 24) return;
    const c = this.ctx,
      src = c.createOscillator(),
      g = c.createGain();
    src.frequency.value = hz;
    src.type = type;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(amp, at + attack);
    g.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    src.connect(g);
    g.connect(this.music);
    this.notes.add(src);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
      this.notes.delete(src);
    };
    src.start(at);
    src.stop(at + duration + 0.01);
  }
  score(mode, night, tension) {
    const t = this.ctx.currentTime;
    if (t < this.nextBeat - 0.081) return;
    const at = Math.max(this.nextBeat, t + 0.008);
    const menu = mode === 'menu' || mode === 'intro';
    const n = this.step++;
    const tema = temi[this.boss] || temi.ombra;
    const base = tema[0];
    const dur = this.boss ? (this.boss === 'merenda' ? 0.211 : 0.255) : 0.472 - 0.156 * tension;
    const dark = menu ? night : 1;
    if (n % 4 === 0) {
      for (const [f, a] of [
        [base, 0.115],
        [base * 1.012, 0.067],
        [base * 1.5, 0.052 * (1 - dark)],
        [base * 1.059, 0.061 * dark],
      ]) {
        this.note(at, f, 4.5 * dur, a, 'sine', 0.34);
      }
    }
    const pulse = (theme, gain) => {
      const [root, shape, melody] = theme;
      const k = melody[n % melody.length];
      if (k == null) return;
      const hz = root * 2 ** (k / 12);
      this.note(at, hz * 2, 1.44, gain * (shape === 'square' ? 0.019 : 0.049), shape, 0.036);
      this.note(at + 0.061, hz * 4.007, 0.84, gain * 0.019);
      if (this.boss === 'campanaro') this.note(at, hz * 4.72, 1.85, 0.034, 'sine', 0.009);
    };
    if (menu) pulse(temi.luce, 1 - dark);
    const stato = this.partitura;
    if (stato === 'fine' || stato === 'sollievo') {
      const chord = stato === 'fine' ? [0, -2, -5, -9] : [0, 4, 7, 12];
      if (n % 2 === 0)
        this.note(at, base * 2 * 2 ** (chord[(n >> 1) % 4] / 12), 2.55, 0.084, 'sine', 0.133);
    } else if (stato === 'solo' || stato === 'esplora') {
      if (n % 8 === 0 && stato === 'solo') {
        this.note(at, base * 0.748, 3.63, 0.083, 'triangle', 1.3);
        this.note(at, base * 2.011, 3.77, 0.039, 'sine', 1.57);
      }
    } else {
      pulse(tema, dark);
      // Pulsazione e accenti indipendenti dalla melodia, sulla stessa griglia.
      if (stato === 'ultimo' || stato === 'boss' || stato === 'orda' || stato === 'caccia') {
        const peso = stato === 'caccia' ? 0.052 : 0.109;
        if (!(n % 2)) {
          this.note(at, base * 0.77, 0.286, peso, 'sine', 0.005);
          this.note(at, base * 1.41, 0.071, peso * 0.53, 'triangle', 0.003);
        }
        if (stato === 'ultimo') this.note(at, base * 1.49, 1.31, 0.087, 'triangle', 0.22);
        if (stato === 'boss' || stato === 'orda') {
          this.note(at + 0.71 * dur, base * 1.87, 0.135, 0.041, 'triangle', 0.004);
          if (n % 4 === 0) this.note(at, base * 0.56, 0.67, 0.126, 'sine', 0.015);
        }
      }
    }
    if (!menu && mode !== 'over') {
      if (n % 2 === 0) this.note(at, base * 0.8, 0.47, 0.14 * tension, 'triangle');
      if (tension > 0.46) this.note(at + 0.53 * dur, base * 3, 0.13, tension * 0.037, 'triangle');
    }
    this.nextBeat = at + dur;
  }
  environment(s) {
    const night = s.mode === 'night',
      wave = s.wave || 0;
    const origins = s.cam?.position || s.player;
    if (!origins) return;
    const theta = rand(0, TAU),
      range = rand(8, 23);
    const position = {
      x: origins.x + range * Math.cos(theta),
      z: origins.z + range * Math.sin(theta),
      y: origins.y ?? origins.feet ?? 0,
    };
    const options = ['bark', 'shutter'];
    if (night) options.push('step', 'bell', 'insects');
    if (night && wave >= 4) options.push('laugh', 'radio', 'groan', 'step');
    if (night && wave >= 11) options.push('laugh', 'groan', 'radio');
    const kind = options[Math.floor(Math.random() * options.length)];
    if (kind === 'step') {
      for (let i = 0; i < 5; i++) {
        const offset = { ...position, x: position.x + i * 0.65, z: position.z - i * 0.31 };
        this.sound('step', {
          ambient: true,
          position: offset,
          material: 'Strade',
          delay: i * 0.416,
          reference: 9,
          intensity: 0.74,
        });
      }
    } else
      this.sound(kind, { ambient: true, position, rate: rand(0.78, 1.12), reference: 8, intensity: 0.55 });
  }
  update(dt, s) {
    if (!this.connect()) return;
    const { mode, night = 0, phase, active = 0, wave = 0, weather, blackout = 0, lightning = 0 } = s;
    const c = this.ctx,
      t = c.currentTime,
      menu = mode === 'menu',
      survival = mode === 'night';
    if (menu || mode === 'intro' || mode === 'over') this.audio.listener(s.cam);
    if (this.speech && this.audio.speechLevel === 0) this.stopSpeech();
    if (this.mode !== mode) {
      if (mode === 'over') {
        this.stopSpeech();
        this.warning = false;
        this.boss = null;
        this.stopNotes();
        this.sound('bell', { rate: 0.51 });
      }
      this.mode = mode;
    }
    if (menu && !this.hover && night > 0.42) {
      this.hover = true;
      this.sound('groan', { rate: 0.79, intensity: 0.33, ambient: true });
      this.note(t + 0.015, 73.42, 1.77, 0.14, 'triangle', 0.29);
    }
    if (night < 0.24) this.hover = false;
    this.hush = Math.max(0, this.hush - dt);
    if (this.pendingSpeech && !this.hush) this.say(...this.pendingSpeech);
    this.risk = Math.max(0, this.risk - dt * 0.24);
    if (mode === 'intro') {
      // Passi sincronizzati con l'attraversamento nella sequenza introduttiva.
      const last = this.introClock;
      this.introClock += dt;
      for (let i = 0; i < 8; i++) {
        const f = i * 0.485;
        if (last < 9.6 + f && this.introClock >= 9.6 + f) {
          this.sound('step', {
            position: { x: 66.5 + f * 1.48, y: (s.cam?.position?.y ?? 0) - 1.6, z: -132.6 - f * 1.02 },
            intensity: 0.71,
            reference: 7,
            rate: 0.81,
            material: 'Strade',
          });
        }
      }
    }
    if (!this.blackout && blackout > 0.58) {
      this.sound('power');
      this.hush = 1.08;
    }
    this.blackout = blackout > 0.58;
    const quiet = this.hush > 0 && (this.warning || phase === 'rest' || this.hush < 0.81);
    const duck = s.atmosferaMuta ? 0 : this.warning ? 0.085 : mode === 'over' ? 0.19 : menu ? 0.56 : 1;
    if (this.duck !== duck || quiet !== this.quiet || survival !== this.survival) {
      this.audio.atmosphere(survival, duck, quiet);
      this.duck = duck;
      this.quiet = quiet;
      this.survival = survival;
    }
    const wet = weather === 'temporale' ? 0.19 : weather === 'pioggia' ? 0.116 : 0;
    if (wet !== this.rainLevel) {
      this.rainLevel = wet;
      this.rain ??= pioggia(c, this.audio.outdoors);
      this.rain.gain.setTargetAtTime(wet, t, 0.65);
    }
    if (lightning > this.flash && weather === 'temporale')
      this.sound('thunder', {
        ambient: true,
        delay: rand(0.31, 1.49),
        rate: rand(0.88, 1.07),
        intensity: 0.91,
      });
    this.flash = lightning;
    const score = statoMusicale({ ...s, boss: this.boss });
    if (
      this.partitura !== score &&
      (!survival || phase === 'rest' || this.boss || this.cambio <= t || score === 'ultimo')
    ) {
      this.partitura = score;
      this.cambio = t + 0.77;
      if (score === 'fine' || score === 'sollievo' || score === 'ultimo') this.step = 0;
    }
    const l = livelli[this.partitura] || [unit(night), 0.25];
    const regia = survival ? s.ritmo : null;
    const pressione = unit(l[0] + this.risk * 0.22 + (regia?.valore ?? 0) * 0.141);
    this.energia +=
      (pressione - this.energia) * (1 - Math.exp(-dt * (this.energia < pressione ? 3.7 : 1.7)));
    const tension = menu || mode === 'intro' ? unit(night) : this.energia;
    const level =
      s.silence || this.warning || mode === 'day' || s.horrorMute
        ? 0
        : menu || mode === 'intro'
          ? 0.79
          : l[1] *
            (regia
              ? regia.fase === 'relax'
                ? 0.43
                : regia.fase === 'recovery'
                  ? 0.59
                  : 0.78 + 0.224 * regia.valore
              : 1);
    if (Math.abs(this.musicLevel - level) > 0.014 || (!level && this.musicLevel)) {
      this.musicLevel = level;
      this.music.gain.setTargetAtTime(level, t, this.warning || s.silence || s.horrorMute ? 0.023 : 0.28);
    }
    if (level && !quiet) this.score(mode, night, tension);
    const deficit = unit(1 - (s.team?.hp ?? 1) / 0.3);
    if (survival && deficit > 0 && !quiet && (this.heart -= dt) <= 0) {
      this.sound('heart', { intensity: 0.31 + deficit * 0.63, rate: 0.89 + deficit * 0.29, priority: 6 });
      this.heart = 1.04 - 0.54 * deficit;
    }
    if (
      (mode === 'day' || (survival && !s.director)) &&
      !quiet &&
      !this.warning &&
      (this.nextEvent -= dt) <= 0
    ) {
      this.environment(s);
      this.nextEvent = survival ? rand(3.6, 10.3) - 2.2 * tension : rand(11, 24);
    }
  }
}
