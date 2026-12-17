import { Vector3 } from 'three';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import { interpolaChiavi } from './Chiavi.js';
import bank from '../../assets/moto/banca.json' with { type: 'json' };

export const nomi = [
  'bacino',
  'torace',
  'testa',
  'sguardo',
  'spalla D',
  'spalla S',
  'gomito D',
  'gomito S',
  'polso D',
  'polso S',
  'anca D',
  'anca S',
  'ginocchio D',
  'ginocchio S',
  'caviglia D',
  'caviglia S',
  'punta D',
  'punta S',
];
export const padri = [-1, 0, 1, 2, 1, 1, 4, 5, 6, 7, 0, 0, 10, 11, 12, 13, 14, 15];
export const ossa = {
  tutto: 0x3ffff,
  gambe: 0x3fc01,
  busto: 0x03fe,
  braccia: 0x03f0,
  capo: 12,
  dx: 0x150,
  sx: 0x2a0,
};
export const provenienza = {
  '100STYLE': '100STYLE · Ian Mason · Xsens · CC BY 4.0',
  CMU: 'Carnegie Mellon Graphics Lab · Vicon · uso in opere',
  KayKit: 'KayKit Character Animations 1.1 · Kay Lousberg · CC0',
  Quaternius: 'Quaternius · Animated Zombie · CC0',
  Kenney: 'Kenney · Animated Characters Retro · CC0',
  Luco: 'Luco · fotogrammi chiave in Blender',
};
export const tracce = Object.keys(bank).map((id) => ({
  id,
  source: bank[id][0],
  duration: bank[id][1],
  loop: !!bank[id][2],
  stride: bank[id][3],
}));
export const indice = Object.fromEntries(tracce.map((a) => [a.id, a]));
const cache = new Map();
const vec = () => new Vector3();
const { sqrt, min, max, floor, abs } = Math;
const axis = vec(),
  bend = vec(),
  end = vec(),
  anchor = vec();
export const saturate = (t) => max(0, min(1, t));
export const smooth = (t) => ((t = saturate(t)), t * t * (3 - 2 * t));
export const windowed = (t, a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
export const expFade = (k, dt) => 1 - Math.exp(-dt * k);
export const wrap = (x) => x - floor(x);
export const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));

export function memoria() {
  let bytes = 0;
  for (const frame of cache.values()) bytes += frame.byteLength;
  return { clips: cache.size, bytes };
}
export function campioni(id) {
  let q = cache.get(id);
  if (q) {
    cache.delete(id);
    cache.set(id, q);
    return q;
  }
  const item = bank[id];
  if (!item) throw Error('Traccia sconosciuta ' + id);
  const s = atob(item[4]),
    b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const raw = unzlibSync(b),
    header = new DataView(raw.buffer, raw.byteOffset, 216);
  const count = (raw.length - 216) / 54;
  if (count < 2 || !Number.isInteger(count)) throw Error('Traccia non valida ' + id);
  if (item[5] === 1) interpolaChiavi(raw);
  q = new Float32Array(count * 54);
  for (let i = 0; i < 54; i++) {
    const base = header.getInt16(i * 2, true) / 1000;
    const factor = header.getUint16(i * 2 + 108, true) / 255000;
    const k = 216 + count * i;
    for (let j = 0; j < count; j++) q[54 * j + i] = base + factor * raw[k + j];
  }
  if (cache.size >= 80) cache.delete(cache.keys().next().value);
  cache.set(id, q);
  return q;
}

export function dueOssa(start, target, pole, upper, lower, mid, tip) {
  end.copy(target);
  axis.subVectors(end, start);
  const n = axis.length(),
    d = max(abs(upper - lower) + 0.0003, min(upper + lower - 0.00002, n));
  if (n < 1e-6) axis.set(0, -1, 0);
  else axis.multiplyScalar(1 / n);
  bend.copy(pole).addScaledVector(axis, -pole.dot(axis));
  if (bend.lengthSq() < 1e-7) bend.set(1, 0, 0).cross(axis);
  if (bend.lengthSq() < 1e-7) bend.set(0, 0, 1).cross(axis);
  const f = (upper * upper - lower * lower + d * d) / (2 * d);
  mid
    .copy(start)
    .addScaledVector(axis, f)
    .addScaledVector(bend.normalize(), sqrt(max(0, upper * upper - f * f)));
  tip.copy(start).addScaledVector(axis, d);
  return d;
}

// v[0] è lo spostamento del bacino. Ogni altro punto è riferito al bacino, in metri.
export class Posa {
  constructor() {
    this.v = Array.from({ length: 18 }, vec);
    this.root = this.v[0];
  }
  leggi(id, phase, loop = indice[id]?.loop) {
    const raw = campioni(id),
      n = raw.length / 54 - 1;
    const frame = (loop ? wrap(phase) : saturate(phase)) * n;
    let i = floor(frame),
      w = frame - i,
      k = i * 54,
      h = min(i + 1, n) * 54;
    for (let j = 0; j < 18; j++, k += 3, h += 3) {
      const p = this.v[j];
      p.x = raw[k] + (raw[h] - raw[k]) * w;
      p.y = raw[k + 1] + (raw[h + 1] - raw[k + 1]) * w;
      p.z = raw[k + 2] + (raw[h + 2] - raw[k + 2]) * w;
    }
    return this;
  }
  copia(b) {
    for (let i = 0; i < 18; i++) this.v[i].copy(b.v[i]);
    return this;
  }
  interpola(b, w, mask = ossa.tutto) {
    if (w > 0) for (let i = 0; i < 18; i++) if (mask & (1 << i)) this.v[i].lerp(b.v[i], min(w, 1));
    return this;
  }
  somma(b, base, w, mask = ossa.tutto) {
    if (w)
      for (let i = 0; i < 18; i++)
        if (mask & (1 << i)) this.v[i].addScaledVector(end.subVectors(b.v[i], base.v[i]), w);
    return this;
  }
  ruota(q, mask, pivot = 0) {
    if (pivot) anchor.copy(this.v[pivot]);
    else anchor.set(0, 0, 0);
    for (let i = 1; i < 18; i++) if (mask & (1 << i)) this.v[i].sub(anchor).applyQuaternion(q).add(anchor);
    return this;
  }
  arto(i, piede, goal, pole) {
    const j = (piede ? 10 : 4) + i;
    dueOssa(
      this.v[j],
      goal,
      pole,
      piede ? 0.417 : 0.299,
      piede ? 0.418 : 0.266,
      this.v[j + 2],
      this.v[j + 4],
    );
    return this;
  }
  ricomponi() {
    const p = this.v;
    for (let i = 0; i < 2; i++) {
      p[4 + i].sub(p[1]).setLength(0.191).add(p[1]);
      p[10 + i].setLength(0.095);
      for (let j = 0; j < 2; j++) {
        const k = (j ? 10 : 4) + i;
        bend.copy(p[k + 2]).sub(p[k]);
        const a = j ? 0.417 : 0.299,
          b = j ? 0.418 : 0.266;
        p[k + 2].copy(bend).setLength(a).add(p[k]);
        p[k + 4]
          .sub(p[k + 2])
          .setLength(b)
          .add(p[k + 2]);
      }
      p[16 + i]
        .sub(p[14 + i])
        .setLength(0.181)
        .add(p[14 + i]);
    }
    return this;
  }
}

// Una transizione riparte dalla posa effettiva, anche se quella precedente era a metà.
export class Canale {
  constructor() {
    this.pose = new Posa();
    this.before = new Posa();
    this.reset();
  }
  reset() {
    this.id = null;
    this.t = 0;
    this.fade = 0;
    this.last = -1e-7;
    this.cycles = 0;
  }
  leggi(id, phase, dt, fade = 0.16, loop = indice[id].loop) {
    if (id !== this.id) {
      this.before.copia(this.pose);
      this.fade = this.id ? fade : 0;
      this.duration = fade;
      this.id = id;
      this.last = -1e-7;
      this.cycles = 0;
    } else this.last = this.t;
    this.t = loop ? wrap(phase) : saturate(phase);
    if (loop && this.t < this.last - 0.5) this.cycles++;
    this.pose.leggi(id, this.t, loop);
    if (this.fade > 0) {
      this.fade = max(0, this.fade - dt);
      this.pose.interpola(this.before, smooth(this.fade / this.duration));
    }
    return this.pose;
  }
  passato(at) {
    return this.t < this.last - 0.5 ? at > this.last || at <= this.t : at > this.last && at <= this.t;
  }
}
