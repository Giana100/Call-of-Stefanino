// Timbri sintetizzati localmente. Gli inviluppi di meccanica, aria e risonanza
// condividono panner, riverbero e compressore dell'audio principale.
const { sin, exp, PI, max, min, random } = Math;
const food = [
  [142, 0.31, 0.56],
  [762, 0.19, 0.14],
  [559, 0.16, 0.53],
  [97, 0.43, 0.78],
  [60, 0.71, 0.8],
  [540, 0.14, 0.91],
  [176, 0.36, 0.64],
  [209, 0.136, 0.25],
  [419, 0.23, 0.21],
  [115, 0.36, 0.74],
  [245, 0.22, 0.26],
  [323, 0.34, 0.32],
  [628, 0.42, 0.42],
  [128, 0.29, 0.56],
  [184, 0.22, 0.41],
  [281, 0.092, 0.11],
  [472, 0.17, 0.75],
  [948, 0.37, 0.26],
  [119, 0.37, 0.29],
  [321, 0.85, 0.14],
];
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
  const [freq, len, noise] = palette[key] || food[+key] || palette.tone;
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
