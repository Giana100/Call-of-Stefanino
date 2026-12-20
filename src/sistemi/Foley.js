// Timbri sintetizzati localmente. Gli inviluppi di meccanica, aria e risonanza
// condividono panner, riverbero e compressore dell'audio principale.
const { sin, cos, exp, PI, max, min, random, floor } = Math;
import { oggetto } from '../suono/Dispensa.js';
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
  [1229, 0.18, 0.99, 6],
  [533, 0.28, 0.17, 1],
  [302, 0.61, 0.36, 5],
  [478, 0.34, 0.38, 3],
  [377, 0.82, 0.29, 4],
];
// La compagnia ha frequenze, durate e transienti propri, indipendenti
// dall'ordine del vecchio scaffale. Il cinghiale non emette un colpo.
const suoni = {
  meganavi: [932, 0.267, 0.014, 2],
  mimetico: [385, 0.302, 0.162, 4],
  divano: [67, 0.519, 0.61, 2],
  teseo: [184, 0.202, 0.37, 3],
  nofly: [99, 0.512, 0.47, 2],
  comune: [1109, 0.36, 0.092, 7],
  cinghiale: [227, 0.132, 0.11, 2],
  foto: [613, 0.567, 0.72, 3],
  yogurt: [232, 0.15, 0.77, 7],
  dado: [566, 0.287, 0.33, 6],
  usucapione: [315, 0.387, 0.29, 4],
  quattordici: [106, 0.527, 0.109, 3],
  tornio: [87, 0.64, 0.43, 6],
  nonci: [784, 0.392, 0.07, 2],
  undici: [267, 0.45, 0.81, 6],
  fune: [329, 0.39, 0.54, 6],
  pinguino: [1066, 0.481, 0.043, 3],
  sondaggio: [611, 0.324, 0.22, 5],
  proloco: [141, 0.164, 0.42, 6],
  retro: [362, 0.746, 0.14, 8],
};
const food = Object.fromEntries(LISTINO.map((w) => [w.id, suoni[w.key] || voci[w.number - 1]]));
const nome = Object.fromEntries(LISTINO.map((w) => [w.id, w.key]));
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
  const id = nome[key];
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
    } else if (key === 'dog') {
      const v = (u * 2.51) % 1;
      envelope = v > 0.69 ? 0 : sin(v * 4.55) ** 2;
      tone = 1 + 0.32 * sin(v * 6.29);
    } else if (key === 'tone') tone = 1;
    else if (key === 'howl' || key === 'echo' || key === 'creak') {
      tone = 0.76 + 0.5 * sin(t * 4.6) + 0.047 * sin(t * 72);
      envelope = sin(PI * u) ** 0.67;
    } else if (key === 'drip' || key === 'dodge') tone = 0.65 + u * 0.93;
    if (id === 'meganavi') {
      // Due note di notifica originali accordate a una quinta.
      const v = t < 0.084 ? t : t - 0.084;
      tone = t < 0.084 ? 1 : 1.499;
      envelope = min(1, v * 260) * exp(-v * 21);
    } else if (id === 'foto') {
      // Apertura, chiusura e rullo di trascinamento.
      const tendi = min(1, max(0, (t - 0.14) / (len - 0.14)));
      tone = u < 0.25 ? 0.463 : 1.71 - 0.18 * tendi + 0.073 * sin(115 * t);
      envelope = t < 0.14 ? exp(-97 * (t % 0.078)) : 0.33 * sin(PI * tendi) ** 0.54;
    } else if (id === 'dado') {
      tone = 0.7 + floor(u * 6) * 0.103;
      envelope = exp(-u * 1.38 - 5.2 * ((u * u * 10) % 1));
    } else if (id === 'pinguino' || id === 'nonci') {
      tone =
        id === 'pinguino'
          ? 0.69 + 0.34 * sin(4 * u) + 0.041 * cos(41 * u)
          : u < 0.32
            ? 1.4
            : u < 0.52
              ? 1.12
              : 0.81;
      envelope *= 0.69 + 0.31 * cos(t * 44);
    } else if (id === 'retro') {
      tone = 0.39 + u * 1.87;
      envelope = 0.078 + u * u * 0.68 + exp(-29 * u) * 0.91;
    } else if (id === 'comune' || id === 'fune') tone = 0.82 + 1.7 * exp(-8 * u) + 0.19 * sin(57 * u);
    else if (id === 'tornio') {
      tone = 0.67 + 1.53 * u;
      envelope = 0.52 + 0.18 * sin(73 * u * u);
    } else if (id === 'mimetico') {
      tone = 0.34 + 1.1 * sin(PI * u);
      envelope = sin(PI * u) * 0.8;
    }
    phase += (2 * PI * freq * tone) / rate;
    color = sin(phase) + 0.4 * sin(2.01 * phase + sin(u * 14)) + 0.25 * sin(phase * 3.07);
    if (id === 'meganavi') color = sin(phase) + 0.13 * sin(2 * phase) + 0.088 * sin(3 * phase);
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
    this.lastHit = this.lastKill = -1e3;
    this.lastType = 0;
    this.hapticPower = 0;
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
  async preparaEffetti() {
    let t = performance.now();
    for (const name of Object.keys(palette)) {
      this.prepara(name);
      if (performance.now() - t > 7) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        t = performance.now();
      }
    }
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
    if (!this.c.opt.haptic || (now < this.hapticAt && value <= this.hapticPower)) return;
    this.hapticPower = value;
    this.hapticAt = now + 64;
    try {
      if (this.c.controlli?.touch && this.c.controlli.config.vibra && value > 0.18)
        navigator.vibrate?.(Math.min(54, Math.round(time * 0.52)));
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
  // Conferma centrata anche per tiri lontani. Il rumore del materiale
  // invece percorre la stessa strada dei passi del bersaglio.
  impatto(d) {
    const now = performance.now();
    const tipo = d.killed ? 4 : d.detached ? 3 : d.critical ? 2 : d.armored ? 1 : 0;
    // Un solo accento per una rosata, ma nessuna perdita di una conferma più importante.
    if (now - this.lastHit < 41 && tipo <= this.lastType) return;
    this.lastType = tipo;
    this.lastHit = now;
    const urto =
      { ferro: 'clang', gelo: 'break', crosta: 'chip', spora: 'squash', osso: 'knuckle', tessuto: 'melon' }[
        d.materia
      ] || 'hit';
    const peso = d.boss ? 0.66 : 1;
    if (d.point)
      this.c.audio.presa?.(urto, {
        position: d.point,
        intensity: d.boss ? 0.86 : 0.71,
        rate: peso * (0.928 + 0.161 * random()),
        priority: 5,
        reference: 6.5,
      });
    this.play(
      d.detached ? 'shatter' : d.critical ? 'crit' : d.armored ? 'stepiron' : 'snap',
      null,
      d.killed ? 0.42 : 0.5,
      peso * (d.armored ? 1.55 : 1.029),
    );
    if (d.killed && now - this.lastKill > 58) {
      this.lastKill = now;
      // Due note di vetro sopra la chiusura bassa, in quinte per il capobanda.
      const toni = 2 ** (min(10, max(0, (d.serie || 1) - 1) * 2) / 12);
      this.play('shield', null, d.boss ? 0.92 : 0.57, d.boss ? 0.56 : 1.24);
      this.play('tone', null, 0.32, 0.63 * toni * peso, 1, 0.012);
      this.play('tone', null, 0.245, (d.boss ? 0.945 : 0.826) * toni * peso, 1, 0.072);
    } else if (d.boss) this.play('shield', null, 0.46, 0.828);
    this.feedback(
      d.killed ? (d.boss ? 1 : 0.796) : d.detached ? 0.69 : d.critical ? 0.616 : d.armored ? 0.49 : 0.301,
      d.killed ? 131 : d.armored ? 77 : 48,
    );
  }
  emit(k, d) {
    const c = this.c;
    switch (k) {
      case 'fireFood':
        oggetto(c.audio, d.tool, 'usa', null, c.player?.s.serie);
        if (d.tool.key === 'cinghiale') return;
        this.play(d.tool.index, null, 0.87, d.tool.key === 'meganavi' ? 1 : 0.96 + 0.09 * random());
        if (d.tool.key === 'teseo' && c.player?.s.gruppo?.barca === 9) this.play('boom', null, 0.64, 0.74);
        if (d.tool.key === 'nonci') this.play('paper', null, 0.58, 0.77);
        if (d.tool.key === 'quattordici') this.play('cork', null, 0.49, 0.63);
        this.feedback(min(0.78, 0.126 + 4 * d.tool.force));
        break;
      case 'drop':
        oggetto(c.audio, d.tool, 'lascia', d.pos);
        break;
      case 'impact':
        this.impatto(d);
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
        c.audio.presa?.('cloth', { rate: 0.56, intensity: 0.42 });
        if (k === 'slide') c.audio.presa?.('gravel', { rate: 0.72, intensity: 0.37 });
        this.play('jet', null, 0.81, k === 'dash' ? 1.43 : 0.71);
        break;
      case 'fall':
      case 'damage':
        c.audio.presa?.('pain', { intensity: 0.68, rate: 0.96, priority: 7 });
        c.audio.presa?.(k === 'fall' ? 'strain' : 'hit', { intensity: 0.67, rate: 0.87, priority: 7 });
        c.audio.presa?.('gasp', { intensity: 0.46, delay: 0.18, priority: 6 });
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
