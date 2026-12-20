import { ORDA } from './bilanciamento.js';

export const MUTATIONS = [
  { id: 'echo', name: 'Eco lungo', boost: 1.22 },
  { id: 'surge', name: 'Impeto', boost: 1.12 },
  { id: 'frost', name: 'Brina nera', boost: 1.17 },
  { id: 'lantern', name: 'Lanterna rossa', boost: 1.24 },
  { id: 'crust', name: 'Crosta di ferro', boost: 1.32 },
];
export function mutateBoss(base, danger, seen) {
  const stage = Math.floor(danger / 5);
  if (!seen && stage < 2) return { ...base, iteration: 1, danger };
  const mutation = MUTATIONS[(Math.max(0, stage - 2) + seen) % MUTATIONS.length];
  // Varia anche quando il rimescolamento riporta lo stesso sfidante dopo cinque turni.
  return {
    ...base,
    danger,
    iteration: seen + 1,
    mutation,
    name: base.name + ' · ' + mutation.name,
    ability: base.ability + ' + ' + mutation.name,
  };
}
export class HordeDirector {
  constructor(config = ORDA) {
    this.config = config;
    this.bins = new Map();
    this.empty = [];
    this.noises = [];
    this.counter = 0;
  }
  clear() {
    this.noises.length = 0;
    this.bins.clear();
    this.counter = 0;
  }
  capacity(seconds) {
    const m = seconds / 60;
    return Math.min(this.config.maxActive, Math.round(7 + 3.55 * m + 0.81 * m * m));
  }
  interval(seconds, rng) {
    const m = seconds / 60;
    return (0.088 + 2.45 / (1 + 0.31 * m + 0.119 * m * m)) * (0.79 + 0.42 * rng());
  }
  group(x, z) {
    return Math.floor(x / 2) * 8192 + Math.floor(z / 2);
  }
  index(actors) {
    for (const row of this.bins.values()) {
      row.length = 0;
      this.empty.push(row);
    }
    this.bins.clear();
    for (const a of actors) {
      if (a.dead) continue;
      const key = this.group(a.x, a.z);
      let row = this.bins.get(key);
      if (!row) this.bins.set(key, (row = this.empty.pop() || []));
      row.push(a);
    }
  }
  neighbors(a, after = -1) {
    const near = (a.nearby ??= []);
    near.length = 0;
    const key = this.group(a.x, a.z);
    for (let x = -8192; x <= 8192; x += 8192)
      for (let z = -1; z <= 1; z++) {
        const group = this.bins.get(key + x + z);
        if (!group) continue;
        for (const other of group)
          if (
            (after < 0 ? a !== other : other.serialNo > after) &&
            !other.dead &&
            a.layer === other.layer &&
            Math.abs(a.y - other.y) < 1.75
          )
            near.push(other);
      }
    return near;
  }
  signal(point, loudness = 12, kind = 'noise', ttl = 2) {
    if (!point || ![point.x, point.z, loudness].every(Number.isFinite)) return;
    if (this.noises.length === 28) this.noises.shift();
    this.noises.push({
      x: point.x,
      y: point.feet ?? point.y,
      z: point.z,
      layer: point.layer || 0,
      scala: point.scala,
      sale: point.sale,
      loudness,
      kind,
      ttl,
      id: ++this.counter,
    });
  }
  tick(dt) {
    for (let i = this.noises.length - 1; i >= 0; i--)
      if ((this.noises[i].ttl -= dt) <= 0) this.noises.splice(i, 1);
  }
  attention(a, sensi) {
    let heard,
      score = 0;
    for (const n of this.noises) {
      if (n.id <= a.lastSound || (!sensi && n.layer !== a.layer)) continue;
      const r = Math.hypot(a.x - n.x, a.z - n.z, (n.y ?? a.y) - a.y);
      const value = sensi
        ? sensi.ascolta(a, n, Math.hypot(a.x - n.x, a.z - n.z), n.loudness)
        : n.loudness - r;
      if (value > score) {
        heard = n;
        score = value;
      }
    }
    return heard;
  }
}
