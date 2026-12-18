import { Ray, Vector3 } from 'three';

// Ritorni laterali L/R (secondi), riflessioni, diffusione, rigenerazione,
// assorbimento, apertura verso l'esterno e fattore di propagazione.
export const sale = {
  strada: [0.107, 0.185, 0.14, 0.035, 0.13, 4800, 1, 1],
  vicolo: [0.018, 0.032, 0.29, 0.12, 0.25, 6400, 0.82, 0.94],
  casa: [0.009, 0.016, 0.073, 0.24, 0.13, 2450, 0.19, 0.86],
  valeri: [0.026, 0.041, 0.21, 0.27, 0.19, 4650, 0.24, 0.88],
  chiesa: [0.069, 0.101, 0.25, 0.46, 0.62, 3750, 0.38, 1.1],
  cunicoli: [0.124, 0.207, 0.32, 0.34, 0.49, 4900, 0.049, 1.15],
  tetti: [0.205, 0.308, 0.047, 0.022, 0.04, 5900, 1.34, 1.11],
  bosco: [0.045, 0.086, 0.071, 0.071, 0.082, 1770, 0.81, 0.78],
};
export function ambiente(c, s) {
  if (s.layer < 0) return 'cunicoli';
  if (s.indoor || c?.level?.inside) return 'valeri';
  if (s.layer > 0) return 'tetti';
  const { x, z } = s;
  if (Math.hypot(x - 135, z + 98) < 14) return 'chiesa';
  const edificio = c?.notte?.interno?.(s);
  if (edificio) return edificio;
  if (c?.props?.ceiling?.(s) > s.feet + 1.3) return 'casa';
  const b = c?.engine?.blocked;
  if (!b) return 'strada';
  // Anche le coppie diagonali contano. La misura resta stabile al ruotare della testa.
  let count = 0;
  for (const [dx, dz] of [
    [1, 0],
    [0, 1],
    [0.707, 0.707],
    [-0.707, 0.707],
  ]) {
    let sides = 0;
    for (const k of [-1, 1]) {
      for (let r = 1; r <= 5; r += 1.33)
        if (b(x + dx * r * k, z + dz * r * k)) {
          count++;
          sides++;
          break;
        }
    }
    if (sides === 2) return 'vicolo';
  }
  const mat = c.level?.surface(x, z) || '';
  return count > 2
    ? 'vicolo'
    : /alber|siepe|bosc|prato|erb|campagna/i.test(mat) && Math.hypot(x, z) > 320
      ? 'bosco'
      : 'strada';
}
const min = Math.min,
  max = Math.max;
export function trasmissione(materiale, separati = false) {
  // Guadagno residuo e frequenza di taglio, in Hz.
  if (separati) return [0.16, 480];
  const m = String(materiale || '');
  if (!m) return [1, 19700];
  if (/rete|foglie|siepe|arbust|alber|grata/i.test(m)) return [0.8, 7850];
  if (/vetro|vetrin|finestra|glass/i.test(m)) return [0.61, 3350];
  if (/legno|port|persian|wood/i.test(m)) return [0.47, 1430];
  if (/ferro|carrozz|metall|auto/i.test(m)) return [0.39, 1060];
  return [0.29, 790];
}
export const doppler = (separazione) => min(1.26, max(0.8, 343 / (343 + min(100, max(-92, separazione)))));

// Linee laterali smorzate, con un solo convolutore stereo condiviso per il campo diffuso.
export function spazio(ctx, fx, out, gain) {
  const riflessi = gain(0.14, out),
    diffusione = gain(0.04, out),
    coda = ctx.createConvolver();
  const ir = ctx.createBuffer(2, Math.round(0.78 * ctx.sampleRate), ctx.sampleRate);
  const low = ctx.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 4350;
  fx.connect(low);
  low.connect(coda);
  coda.connect(diffusione);
  const tap = [];
  for (let k = 0; k < 2; k++) {
    const a = ir.getChannelData(k);
    for (let i = 302; i < a.length; i++) a[i] = (Math.random() - 0.5) * Math.pow(1 - i / a.length, 4.1);
    const delay = ctx.createDelay(0.42),
      pan = ctx.createStereoPanner();
    delay.delayTime.value = sale.strada[k];
    pan.pan.value = k ? 0.71 : -0.71;
    low.connect(delay);
    delay.connect(pan);
    pan.connect(riflessi);
    const bounce = ctx.createBiquadFilter();
    bounce.type = 'lowpass';
    bounce.frequency.value = 2950;
    delay.connect(bounce);
    const send = gain(0.13, delay);
    bounce.connect(send);
    tap.push({ delay, send });
  }
  coda.buffer = ir;
  const move = (p, v, t = 0.22) => p.setTargetAtTime(v, ctx.currentTime, t);
  return (values) => {
    move(riflessi.gain, values[2]);
    move(diffusione.gain, values[3]);
    move(low.frequency, values[5]);
    for (let i = 0; i < 2; i++) {
      move(tap[i].delay.delayTime, values[i], 0.5);
      move(tap[i].send.gain, values[4]);
    }
  };
}
export class Acustica {
  constructor() {
    this.ray = new Ray();
    this.nome = 'strada';
    this.profilo = sale.strada;
    this.timer = 0;
    this.ascolto = new Vector3();
    this.vel = new Vector3();
    this.prev = new Vector3();
    this.t = 0;
    this.id = 0;
    this.raggi = 0;
    this.memo = new Map();
  }
  aggiorna(s, dt, place) {
    this.t += dt;
    if (dt > 0.0001) {
      this.vel.subVectors(place, this.prev).multiplyScalar(1 / dt);
      if (this.vel.lengthSq() > 45 * 45) this.vel.set(0, 0, 0);
    }
    this.prev.copy(place);
    this.ascolto.copy(place);
    this.raggi = 0;
    const revisione = this.c?.interactions?.navRevision;
    if (
      (this.timer -= dt) > 0 &&
      s.layer === this.layer &&
      s.indoor === this.indoor &&
      revisione === this.revisione
    )
      return;
    this.revisione = revisione;
    this.timer = 0.23;
    this.layer = s.layer;
    this.indoor = s.indoor;
    this.memo.clear();
    const nome = ambiente(this.c, s);
    if (nome === this.nome) return;
    this.nome = nome;
    this.profilo = sale[nome];
    return this.profilo;
  }
  ostacolo(p) {
    const c = this.c,
      ray = this.ray;
    if (!c || !c.player?.s) return '';
    const key = Math.round(p.x * 1.45) + ',' + Math.round(p.y * 1.4) + ',' + Math.round(p.z * 1.45);
    if (this.memo.has(key)) return this.memo.get(key);
    const d = this.ascolto.distanceTo(p);
    if (d < 0.75 || d > 75 || this.raggi >= 5) return '';
    this.raggi++;
    ray.origin.copy(this.ascolto);
    ray.direction.subVectors(p, this.ascolto).normalize();
    const other = p.y < c.level.alt(p.x, p.z) - 0.62 !== this.layer < 0;
    // Le ante diurne sono ancora nel BVH originale. La stessa interrogazione
    // dei colpi tiene conto di porte aperte, vetri rotti e recinti caduti.
    const hit = c.raycast
      ? c.raycast(ray, d - 0.22)
      : c.fisica?.ostruzione?.(ray, d - 0.22) ||
        (this.layer < 0 || this.indoor
          ? c.traversal?.raycast(ray, d - 0.22)
          : c.engine.hit?.(ray, d - 0.22));
    const mat = hit?.material || (other && d > 3 ? 'solaio' : '');
    this.memo.set(key, mat);
    return mat;
  }
  campiona(p, velocity) {
    const d = this.ascolto.distanceTo(p);
    const mat = this.ostacolo(p);
    const [gain, hz] = trasmissione(mat, mat === 'solaio');
    let radial = 0;
    if (d > 0.01)
      radial =
        ((p.x - this.ascolto.x) * ((velocity?.x || 0) - this.vel.x) +
          (p.y - this.ascolto.y) * ((velocity?.y || 0) - this.vel.y) +
          (p.z - this.ascolto.z) * ((velocity?.z || 0) - this.vel.z)) /
        d;
    return { d, mat, gain, hz: min(hz, 21400 / (1 + 0.028 * d)), pitch: doppler(radial) };
  }
}
