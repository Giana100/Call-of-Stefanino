// Timbri sintetizzati localmente. Gli inviluppi di meccanica, aria e risonanza
// condividono panner, riverbero e compressore dell'audio principale.
const { sin, cos, exp, PI, max, min, random } = Math;
import { LISTINO } from '../dispensa/Ricette.js';
// Frequenza della cassa, secondi di decadimento, quota di fruscio, articolazione.
const voci = [
  [563, 0.16, 0.46, 2],
  [419, 0.23, 0.21, 1],
  [214, 0.29, 0.31, 2],
  [114, 0.29, 0.61, 1],
  [139, 0.31, 0.54, 2],
  [692, 0.144, 0.35, 3],
  [711, 0.105, 0.43, 4],
  [258, 0.21, 0.56, 5],
  [336, 0.125, 0.34, 2],
  [387, 0.155, 0.66, 3],
  [815, 0.112, 0.74, 6],
  [479, 0.194, 0.24, 5],
  [188, 0.205, 0.48, 2],
  [296, 0.217, 0.33, 3],
  [359, 0.168, 0.59, 1],
  [174, 0.191, 0.26, 2],
  [123, 0.25, 0.42, 1],
  [318, 0.232, 0.15, 4],
  [133, 0.279, 0.53, 3],
  [209, 0.136, 0.25, 3],
  [148, 0.156, 0.62, 2],
  [701, 0.156, 0.78, 6],
  [236, 0.19, 0.36, 3],
  [110, 0.233, 0.54, 4],
  [115, 0.36, 0.74, 4],
  [98, 0.42, 0.65, 2],
  [181, 0.266, 0.83, 6],
  [271, 0.32, 0.68, 7],
  [462, 0.395, 0.8, 5],
  [146, 0.35, 0.37, 3],
  [368, 0.55, 0.21, 2],
  [83, 0.437, 0.43, 1],
  [581, 0.26, 0.45, 2],
  [737, 0.313, 0.42, 3],
  [85, 0.54, 0.64, 2],
  [251, 0.635, 0.25, 2],
  [421, 0.371, 0.74, 4],
  [97, 0.43, 0.78, 2],
  [78, 0.59, 0.76, 3],
  [232, 0.52, 0.36, 2],
  [118, 0.463, 0.51, 4],
  [109, 0.637, 0.31, 2],
  [62, 0.74, 0.65, 5],
  [281, 0.26, 0.19, 3],
  [79, 0.75, 0.51, 6],
  [129, 0.218, 0.85, 4],
  [953, 0.43, 0.16, 3],
  [114, 0.36, 0.57, 4],
  [471, 0.195, 0.23, 3],
  [540, 0.14, 0.91, 2],
  [649, 0.31, 0.55, 7],
  [307, 0.326, 0.31, 3],
  [463, 0.412, 0.22, 5],
  [142, 0.31, 0.56, 2],
  [762, 0.19, 0.14, 3],
  [559, 0.16, 0.53, 4],
  [441, 0.226, 0.21, 1],
  [226, 0.23, 0.45, 3],
  [326, 0.36, 0.92, 2],
  [353, 0.29, 0.36, 1],
  [821, 0.31, 0.37, 4],
  [129, 0.42, 0.44, 5],
  [187, 0.49, 0.71, 3],
  [71, 0.633, 0.35, 2],
  [122, 0.24, 0.67, 1],
  [175, 0.263, 0.78, 3],
  [96, 0.43, 0.67, 1],
  [191, 0.244, 0.33, 2],
  [537, 0.65, 0.12, 2],
  [446, 0.46, 0.26, 3],
  [81, 0.57, 0.38, 2],
  [333, 0.189, 0.67, 3],
  [285, 0.28, 0.24, 2],
  [208, 0.437, 0.39, 3],
  [60, 0.98, 0.57, 5],
  [102, 1.39, 0.17, 3],
  [134, 0.965, 0.78, 4],
  [414, 1.29, 0.09, 6],
  [73, 1.17, 0.16, 4],
  [92, 1.01, 0.42, 5],
];
const food = Object.fromEntries(LISTINO.map((w) => [w.id, voci[w.number - 1]]));
const palette = {
  ball: [2412, 0.056, 0.18],
  flick: [491, 0.122, 0.56],
  crumb: [689, 0.153, 0.96],
  tap: [292, 0.116, 0.21],
  hiss: [914, 0.48, 0.973],
  seed: [1354, 0.32, 0.89],
  paper: [1300, 0.208, 0.954],
  cork: [410, 0.162, 0.26],
  chord: [339, 0.49, 0.043],
  snap: [685, 0.088, 0.6],
  crit: [1034, 0.14, 0.26],
  shatter: [1183, 0.31, 0.5],
  boom: [67, 0.81, 0.61],
  impulse: [91, 0.56, 0.67],
  horn: [313, 3.33, 0.05],
  blast: [49, 2.17, 0.73],
  tone: [802, 0.18, 0.012],
  jet: [145, 0.34, 0.91],
  dodge: [421, 0.22, 0.7],
  shield: [96, 0.19, 0.18],
  stepiron: [353, 0.23, 0.32],
  hornCar: [367, 0.462, 0.062],
  hinge: [456, 0.54, 0.32],
  motor: [94, 0.62, 0.34],
  tractor: [59, 0.68, 0.4],
  motorino: [134, 0.52, 0.33],
  helicopter: [74, 0.86, 0.52],
  plane: [126, 1.16, 0.73],
  flock: [834, 0.55, 0.13],
  drip: [815, 0.34, 0.09],
  dog: [243, 0.77, 0.43],
  alarm: [651, 2.5, 0.08],
  switch: [351, 0.12, 0.65],
  glass: [1874, 0.55, 0.44],
  creak: [216, 0.62, 0.54],
  hum: [73, 0.45, 0.14],
  splash: [240, 0.64, 0.92],
  rat: [1674, 0.21, 0.08],
  howl: [228, 1.23, 0.34],
  cloud: [68, 0.78, 0.86],
  leap: [157, 0.41, 0.48],
  echo: [598, 0.92, 0.05],
  sprint: [146, 0.46, 0.26],
  wake: [159, 0.61, 0.57],
  static: [1143, 0.23, 0.98],
  flap: [203, 0.22, 0.81],
};
export function synthEffect(ctx, key) {
  const [freq, len, noise, colpi] = palette[key] || food[+key] || palette.tone;
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * len), rate),
    data = buffer.getChannelData(0);
  let phase = 0,
    low = 0,
    high = 0;
  const steady = ['motor', 'tractor', 'motorino', 'helicopter', 'plane', 'hum'].includes(key);
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      u = t / len;
    const h = random() * 2 - 1;
    low += 0.12 * (h - low);
    high += 0.66 * (h - high);
    let tone = 0.58 + 1.61 * exp(-7 * u),
      envelope = exp(-3.1 * u),
      color = 0;
    if (colpi) {
      tone += 0.118 * sin(t * freq * 0.121) + 0.023 * colpi * cos(7 * u);
      envelope *= 0.674 + 0.413 * max(0, Math.cos(2 * PI * u * colpi)) ** 3;
    }
    if (steady) {
      tone = 1 + 0.043 * sin(37 * t) + 0.011 * sin(214 * t);
      envelope = 0.44 + 0.15 * sin(t * (key === 'helicopter' ? 76 : 152));
    } else if (key === 'hornCar') {
      tone = 1 + 0.035 * exp(-48 * t);
      envelope = u < 0.4 || u > 0.61 ? min(1, u * 36) : 0.013;
    } else if (key === 'alarm' || key === 'horn') {
      tone = key === 'alarm' ? (sin(t * 19) > 0 ? 1 : 1.45) : 1 + 0.33 * sin(8.6 * t - 1.1) + u * 0.44;
      envelope = (0.64 + 0.16 * sin(t * 17)) * min(1, t * 12);
    } else if (key === 'dog' || key === 'flock') {
      const v = (u * 2.51) % 1;
      envelope = v > 0.69 ? 0 : sin(v * 4.55) ** 2;
      tone = 1 + 0.32 * sin(v * 6.29);
    } else if (key === 'tone') tone = 1;
    else if (key === 'howl' || key === 'echo' || key === 'creak') {
      tone = 0.76 + 0.5 * sin(t * 4.6) + 0.047 * sin(t * 72);
      envelope = sin(PI * u) ** 0.67;
    } else if (key === 'drip' || key === 'dodge') tone = 0.65 + u * 0.93;
    phase += (2 * PI * freq * tone) / rate;
    color = sin(phase) + 0.4 * sin(2.01 * phase + sin(u * 14)) + 0.25 * sin(phase * 3.07);
    if (steady) color = Math.tanh(1.91 * color) + 0.36 * sin(phase * 0.5);
    if (key === 'blast' || key === 'boom') color += 0.42 * sin(phase * 0.5) + 1.25 * low;
    const mix = (1 - noise) * color + noise * (freq < 320 ? low * 3.5 : high * 1.54);
    data[i] = Math.tanh(mix * 1.21) * envelope * min(1, t * 600, (len - t) * 50) * 0.71;
  }
  return buffer;
}
export class Foley {
  constructor(c) {
    this.c = c;
    this.cache = new Map();
    this.lastHit = -1;
    this.hapticAt = 0;
  }
  prepara(id) {
    if (typeof AudioBuffer !== 'function' || this.cache.has(id)) return;
    const sampleRate = 24000;
    this.cache.set(
      id,
      synthEffect(
        {
          sampleRate,
          createBuffer: (numberOfChannels, length) =>
            new AudioBuffer({ numberOfChannels, length, sampleRate }),
        },
        id,
      ),
    );
  }
  play(key, position, intensity = 0.7, rate = 1, reference = 5, delay = 0) {
    const { audio } = this.c;
    if (!audio.context) return;
    if (!this.cache.has(key)) this.cache.set(key, synthEffect(audio.context, key));
    return audio.play('foley', {
      buffer: this.cache.get(key),
      position,
      intensity,
      rate,
      reference,
      delay,
    });
  }
  chord(start = 1, notes = [1, 1.25, 1.5], level = 0.48) {
    for (const [i, r] of notes.entries()) this.play('tone', null, level, r * start, 1, 0.069 * i);
  }
  feedback(value, time = 65) {
    const now = performance.now();
    if (!this.c.opt.haptic || now < this.hapticAt) return;
    this.hapticAt = now + 64;
    try {
      for (const pad of navigator.getGamepads?.() || []) {
        const v = pad?.vibrationActuator;
        if (v?.playEffect) {
          v.playEffect('dual-rumble', {
            duration: time,
            strongMagnitude: value * 0.7,
            weakMagnitude: value,
          }).catch(() => {});
          break;
        }
      }
    } catch {}
  }
  emit(k, d) {
    const c = this.c;
    switch (k) {
      case 'fireFood':
        this.play(d.tool.index, null, 0.87, 0.96 + 0.09 * random());
        this.feedback(min(0.78, 0.126 + 4 * d.tool.force));
        break;
      case 'impact':
        if (c.run.time - this.lastHit > 0.033 || d.critical || d.detached) {
          this.lastHit = c.run.time;
          this.play(
            d.detached ? 'shatter' : d.critical ? 'crit' : 'snap',
            null,
            0.55,
            d.killed ? 0.83 : 1.03,
          );
        }
        break;
      case 'shield':
      case 'dodge':
      case 'impulse':
        this.play(k);
        this.feedback(0.68);
        break;
      case 'xp':
        if (d.sound) this.play('tone', null, 0.35, 0.78 + min(0.74, c.run.combo * 0.045));
        break;
      case 'bounce':
        this.play('stepiron', d.pos, 0.66, 1.84);
        break;
      case 'blast':
        this.play('boom', d.pos, 0.92, 0.91 + random() * 0.19, 10);
        this.feedback(0.66);
        break;
      case 'mortadella':
        this.play('blast', null, 1);
        this.feedback(1, 340);
        break;
      case 'siren':
        c.sound.stopNotes();
        this.play('horn', null, 1);
        break;
      case 'revive':
      case 'synergy':
      case 'challenge':
        this.chord(0.71, [1, 1.26, 1.5, 2, 2.5], 0.65);
        break;
      case 'upgrade':
        this.chord(0.82);
        break;
      case 'purchase':
        this.chord({ valeri: 432, jimmy: 585, edicola: 737 }[d.shop] / 802);
        break;
      case 'dash':
      case 'slide':
        this.play('jet', null, 0.81, k === 'dash' ? 1.43 : 0.71);
        break;
      case 'fall':
      case 'damage':
        this.feedback(0.82, 129);
        break;
      case 'radio':
      case 'announce':
        if (c.sound.warning || c.combat.catastrophe > 0) break;
        if (k === 'radio') this.play('static', d.pos, 0.38);
        if (c.opt.voice) c.sound.say('radio', d.line, d.pos);
        break;
      case 'echo':
      case 'howl':
      case 'leap':
      case 'sprint':
      case 'cloud':
      case 'wake':
        this.play(k, d, 0.84, min(1.52, max(0.63, (d.hz || 130) / 130)), 9);
        break;
      case 'bell':
        c.audio.play('bell', { position: d, reference: 37 });
        break;
    }
  }
}
