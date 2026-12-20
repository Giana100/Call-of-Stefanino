import { CaricoContinuo } from './Portatile.js';
import { portatile } from './Profili.js';
const min = Math.min,
  max = Math.max;
const sequenze = {
  pixel: [
    'scala',
    'scala',
    'effetti',
    'scala',
    'campo',
    'scala',
    'effetti',
    'campo',
    'scala',
    'effetti',
    'campo',
    'scala',
  ],
  effetti: [
    'effetti',
    'campo',
    'effetti',
    'scala',
    'campo',
    'scala',
    'effetti',
    'campo',
    'scala',
    'scala',
    'scala',
    'scala',
  ],
  orizzonte: [
    'campo',
    'effetti',
    'campo',
    'scala',
    'campo',
    'effetti',
    'scala',
    'effetti',
    'scala',
    'scala',
    'scala',
    'scala',
  ],
};
// La frequenza della simulazione sul server resta indipendente dai fotogrammi.
export class Cadenza {
  constructor() {
    this.reset();
    this.hz = 60;
    this.ultimo = null;
    this.nativi = [];
  }
  reset() {
    this.prossimo = 0;
    this.goal = -1;
  }
  accetta(t, goal) {
    const delta = this.ultimo === null ? 0 : t - this.ultimo;
    this.ultimo = t;
    if (delta > 2 && delta < 48) {
      this.nativi.push(delta);
      if (this.nativi.length === 60) {
        // I timer arrotondati con jitter (WebKit) possono far apparire 71 Hz
        // su uno schermo a 60. La mediana di finestre consecutive assorbe i picchi.
        const tempi = [];
        for (let i = 0; i < 60; i += 10) {
          let durata = 0;
          for (let j = i; j < i + 10; j++) durata += this.nativi[j];
          tempi.push(durata);
        }
        tempi.sort((a, b) => a - b);
        const picco = 20000 / (tempi[2] + tempi[3]);
        if (picco > this.hz + 2) this.hz = min(360, Math.round(picco));
        this.nativi.length = 0;
      }
    }
    if (!goal) {
      this.reset();
      return true;
    }
    const passo = 1000 / goal;
    if (goal !== this.goal || !this.prossimo || delta < 0 || t - this.prossimo > passo * 2) {
      this.goal = goal;
      this.prossimo = t + passo;
      return true;
    }
    // Lieve tolleranza al jitter della callback. Si conserva il residuo:
    // su 120 Hz il limite a 90 segue una cadenza 1,1,2.
    if (t + 0.63 < this.prossimo) return false;
    this.prossimo += passo;
    if (this.prossimo <= t) this.prossimo = t + passo;
    return true;
  }
}
export function regolazioni(opt, step) {
  const cost = { scala: 0, effetti: 0, campo: 0 };
  const list = sequenze[opt.priority] || sequenze.pixel;
  for (let k = 0; k < min(list.length, step); k++) cost[list[k]]++;
  const e = cost.effetti,
    h = cost.campo;
  const base = opt.resolution ?? 1;
  return {
    step,
    resolution: max(0.5, base * (1 - 0.076 * cost.scala)),
    range: 1 - 0.087 * h,
    foliage: Math.max(0.1, opt.foliage * (1 - 0.144 * h)),
    particles: Math.max(0.15, opt.particles * (1 - e * 0.219)),
    volumeLight: max(0, opt.volumeLight - e),
    reflections: max(0, opt.reflections - e),
    ambient: max(0, opt.ambient - max(0, e - 1)),
    bloom: opt.bloom * (1 - 0.24 * e),
  };
}
export class Regolatore {
  constructor() {
    this.carico = new CaricoContinuo();
    this.reset();
  }
  reset() {
    this.carico.reset();
    this.step = this.stretti = this.ampi = this.franco = 0;
  }
  alleggerisci() {
    this.carico.memoria();
    this.step = max(this.step, this.carico.minimo);
    this.ampi = 0;
    return this.step;
  }
  valuta(fps, opt, hz = 60, heap) {
    if (!opt.dynamic || !opt.goal || !Number.isFinite(fps) || fps <= 0) return false;
    const q = fps / min(opt.goal, hz);
    const minimo = portatile(opt) ? this.carico.registra(q, heap) : 0;
    if (this.franco && this.step >= minimo) {
      this.franco--;
      return false;
    }
    this.stretti = q < 0.921 ? this.stretti + 1 : 0;
    this.ampi = q > 0.982 ? this.ampi + 1 : 0;
    const n = max(
      minimo,
      this.stretti >= 2
        ? min(12, this.step + (q < 0.685 ? 2 : 1))
        : this.ampi >= 5
          ? max(0, this.step - 1)
          : this.step,
    );
    if (n === this.step) return false;
    this.step = n;
    this.stretti = this.ampi = 0;
    this.franco = 1;
    return true;
  }
}
export function riepilogo(valori) {
  const validi = valori.filter((t) => t > 0 && Number.isFinite(t)).sort((a, b) => a - b);
  const n = validi.length,
    low = max(1, Math.ceil(n * 0.01));
  if (!n) return { fps: 0, ms: 0, low: 0, p95: 0 };
  const ms = validi.reduce((a, b) => a + b, 0) / n;
  return {
    fps: 1000 / ms,
    ms,
    low: (low * 1000) / validi.slice(-low).reduce((a, b) => a + b, 0),
    p95: validi[Math.ceil(n * 0.95) - 1],
  };
}
