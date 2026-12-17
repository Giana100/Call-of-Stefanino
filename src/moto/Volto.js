import { MathUtils } from 'three';
import { expFade, saturate, smooth, windowed } from './Archivio.js';
const { sin, cos, abs, min, max, floor, PI } = Math,
  { lerp, clamp } = MathUtils;
// Peso bilaterale di palpebra, arcata, guancia, angolo delle labbra, apertura, asimmetria e convergenza.
export const mimica = {
  riposo: [0, 0, 0, 0, 0.03, 0, 0],
  attesa: [0.16, 0.25, 0.02, -0.22, 0.09, -0.1, 0.51],
  ascolto: [-0.15, 0.53, 0, 0.15, 0.12, 0.21, 0.29],
  pensiero: [0.29, -0.15, 0.16, -0.19, 0.01, 0.57, 0.6],
  occhietto: [0.43, 0.16, 0.79, 0.73, 0.13, 0.92, 0],
  sonno: [0.78, -0.31, -0.25, -0.34, 0.27, -0.13, 0],
  sorpresa: [-0.56, 0.97, 0.15, 0.02, 0.75, 0, -0.52],
  sussulto: [-0.39, 0.82, -0.08, -0.51, 0.38, -0.24, -0.38],
  gioia: [0.36, 0.13, 0.82, 0.97, 0.48, 0, 0.05],
  risata: [0.64, 0.08, 0.98, 1, 0.87, 0.27, 0.09],
  sorriso: [0.14, 0.12, 0.43, 0.69, 0.09, 0.02, 0.12],
  benevolenza: [0.27, 0.43, 0.5, 0.52, 0.23, 0.22, -0.13],
  ironia: [0.25, 0.24, 0.34, 0.48, 0.06, 0.81, -0.19],
  sogghigno: [0.19, -0.49, 0.74, 0.4, 0.27, -0.91, 0.14],
  paura: [-0.53, 0.71, -0.41, -0.77, 0.63, 0.15, 0.85],
  panico: [-0.59, 0.58, -0.25, -0.45, 1, -0.21, 0.33],
  dolore: [0.69, -0.77, 0.58, -0.7, 0.41, 0.42, 0.45],
  fitta: [0.95, -0.52, 0.83, -0.24, 0.91, -0.13, 0.12],
  disgusto: [0.35, -0.16, 0.84, -0.8, 0.28, -0.71, -0.19],
  rabbia: [0.17, -0.93, 0.51, -0.67, 0.37, 0, 0.36],
  ira: [-0.28, -0.97, 0.37, -0.85, 0.84, -0.19, -0.25],
  irritazione: [0.48, -0.59, 0.15, -0.4, 0.04, -0.15, 0.69],
  indignazione: [-0.13, -0.56, 0.42, -0.59, 0.6, 0.67, 0.57],
  perplesso: [-0.01, 0.37, 0.21, -0.37, 0.18, 0.98, 0.07],
  dubbio: [0.21, 0.11, 0.06, -0.39, 0.07, -0.81, 0.69],
  curioso: [-0.21, 0.47, 0.18, 0.31, 0.29, -0.64, 0.49],
  diffidenza: [0.53, -0.42, 0.38, -0.23, 0.07, 0.59, 0.63],
  delusione: [0.25, 0.37, -0.47, -0.83, 0.11, -0.21, 0.21],
  tristezza: [0.48, 0.43, -0.73, -0.91, 0.26, 0.31, -0.44],
  stanchezza: [0.44, -0.29, -0.35, -0.2, 0.47, -0.21, 0.39],
  sforzo: [0.31, -0.75, 0.46, -0.33, 0.19, 0.37, 0.74],
  sbadiglio: [0.83, 0.36, -0.21, -0.09, 1, 0.06, -0.43],
  starnuto: [1, -0.96, 0.9, -0.59, 0.6, 0.07, 0.07],
  soffio: [0.54, 0.16, 0.69, -0.1, 0.27, 0.04, 0.9],
  fischio: [0.14, 0.38, 0.23, 0.08, 0.31, -0.05, 1],
  mastica: [0.08, -0.15, 0.37, 0.28, 0.39, -0.56, 0.23],
  grido: [-0.18, -0.31, 0.11, -0.35, 1, 0.04, -0.72],
  minaccia: [0.29, -0.83, 0.12, -0.11, 0.15, -0.72, 0.76],
  fame: [-0.19, -0.62, -0.37, -0.36, 0.75, 0.53, -0.3],
  vuoto: [-0.18, -0.08, -0.78, -0.43, 0.47, 0.34, -0.91],
  morso: [0.46, -0.75, 0.73, 0.32, 1, -0.27, -0.22],
  terrore: [-0.65, 0.34, -0.72, -0.83, 0.79, 0.59, -0.82],
  trance: [0.31, 0.01, -0.39, -0.68, 0.62, -0.7, -0.92],
  saluto: [-0.12, 0.65, 0.39, 0.75, 0.31, -0.31, 0.04],
  esulta: [0.45, 0.81, 0.85, 0.88, 0.86, 0.41, -0.12],
  ammicca: [0.36, -0.08, 0.52, 0.59, 0.23, -0.99, 0.18],
};
export const espressioni = Object.keys(mimica).map((key, n) => ({
  id: 'viso.' + key,
  name: key,
  classe: 'Espressioni',
  persona: 'Tutti',
  mode: key,
  n,
  seconds: 2.8,
  loop: true,
}));
const vowels = { a: [0.91, 0.21], e: [0.48, 0.77], i: [0.25, 0.96], o: [0.68, -0.68], u: [0.38, -0.95] };
export function sillabe(text) {
  // Durata relativa. La sorgente sonora può fornire un inviluppo al posto dell'ampiezza sintetica.
  let u = 0;
  const suoni = [];
  for (let c of text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')) {
    const pausa = /[.?!,;:]/.test(c),
      v = vowels[c],
      stop = /[bpm]/.test(c);
    const d = pausa ? 3.4 : v ? 1.3 : c === ' ' ? 0.55 : stop ? 0.81 : 0.72;
    suoni.push({
      from: u,
      to: u + d,
      gap: pausa,
      open: v ? v[0] : stop || pausa || c === ' ' ? 0 : 0.16,
      wide: v ? v[1] : /[zsfv]/.test(c) ? 0.64 : 0,
    });
    u += d;
  }
  return suoni.map((a) => ({ ...a, from: a.from / u, to: a.to / u }));
}
export function visema(tracks, t) {
  for (let i = 0; i < tracks.length; i++)
    if (t < tracks[i].to) {
      const a = tracks[i],
        b = tracks[i + 1] || a;
      const f = smooth(((t - a.from) / (a.to - a.from) - 0.51) / 0.49);
      return { open: lerp(a.open, b.open, f), wide: lerp(a.wide, b.wide, f), pause: a.gap };
    }
  return { open: 0, wide: 0, pause: true };
}
export class Volto {
  constructor(seed = 0) {
    this.seed = seed;
    this.last = null;
    this.val = new Float32Array(7);
    this.mouth = 0;
    this.diction = 0;
  }
  update(b, dt, time, args) {
    const {
      emotion = 'riposo',
      affect = 1,
      line = '',
      speech = 0,
      level = 0,
      gazeX = 0,
      gazeY = 0,
      fatigue = 0,
    } = args;
    const weights = mimica[emotion] || mimica.riposo,
      s = time + this.seed;
    for (let i = 0; i < 7; i++) this.val[i] = lerp(this.val[i], weights[i] * affect, expFade(13, dt));
    let [squint, brow, cheek, corners, jaw, asym, focus] = this.val;
    const laugh = emotion === 'risata',
      period = s * 0.223 + sin(s * 0.84) * 0.081;
    const beat = period - floor(period),
      blink =
        windowed(beat, 0.162, 0.181, 0.186, 0.215) +
        0.87 * windowed(beat, 0.222, 0.236, 0.24, 0.263) * (sin(s * 0.225) > 0.47 ? 1 : 0);
    const view = floor(s * 1.83),
      dx = sin(view * 22.677) * 0.27,
      dy = cos(view * 37.137) * 0.15;
    if (line !== this.last) {
      this.last = line;
      this.tracks = line ? sillabe(line) : null;
    }
    const voice = this.tracks ? visema(this.tracks, speech) : null;
    if (voice) {
      jaw = (voice.pause ? 0.02 : voice.open * (0.71 + 0.53 * level)) + 0.136 * jaw;
      corners += 0.24 * voice.wide;
      focus -= 0.77 * voice.wide;
    }
    if (laugh) {
      jaw *= 0.76 + 0.22 * sin(33 * s);
      cheek += 0.11 * cos(33 * s);
    }
    if (emotion === 'mastica') jaw *= 0.51 + 0.45 * cos(13 * s);
    jaw = saturate(jaw + 0.06 * fatigue + (0.018 + 0.045 * fatigue) * sin(s * 2.65));
    this.mouth = lerp(this.mouth, jaw, expFade(42, dt));
    this.diction = lerp(this.diction, voice?.wide || 0, expFade(24, dt));
    b[18].rotation.x = this.mouth * 0.188;
    const lip = b[19];
    lip.scale.set(clamp(1 - 0.29 * focus + 0.23 * corners, 0.53, 1.28), max(0.025, this.mouth * 0.946), 1);
    lip.position.set(
      0.0026 * asym,
      -0.07 - this.mouth * 0.007,
      0.0873 + 0.001 * focus + 0.0006 * this.mouth,
    );
    for (let k = 0; k < 2; k++) {
      const g = k ? 1 : -1,
        r = 20 + k * 5,
        bias = g * asym;
      const wink = (emotion === 'occhietto' || emotion === 'ammicca') && bias > 0.5;
      b[r].scale.y = clamp((1 - blink) * (1 - squint - 0.148 * bias - (wink ? 0.69 : 0)), 0.04, 1.48);
      b[r + 1].position.set(
        0.0047 * clamp(gazeX + dx + 0.124 * sin(s * 8 + k * 0.45) - g * focus * 0.12, -1, 1),
        0.0022 * clamp(gazeY + dy + 0.086 * cos(s * 12 + k), -1, 1),
        0.00093,
      );
      b[r + 2].position.set(
        g * 0.032,
        0.013 + 0.0055 * (brow + 0.61 * bias) + 0.00056 * cos(2 * s + g),
        0.079 + 0.0014 * abs(brow),
      );
      b[r + 2].rotation.z = g * (-0.239 * brow - 0.142 * bias);
      b[r + 3].position.set(
        g * (0.041 + 0.0023 * cheek),
        -0.033 + 0.0038 * cheek + 0.0018 * bias,
        0.073 + 0.0021 * cheek,
      );
      b[r + 4].position.set(
        g * (0.021 + 0.0033 * corners - 0.004 * focus),
        -0.069 + 0.0071 * (corners + 0.68 * bias) - 0.005 * this.mouth,
        0.084 + 0.0046 * focus,
      );
    }
  }
}
