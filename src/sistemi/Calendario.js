import { RANDOM, MODIFIERS, WORLD_EVENTS, FLIGHTS, weighted, stream } from './bilanciamento.js';

// Anche gli eventi brevi rispettano le esclusioni reciproche. I modificatori
// meteo hanno precedenza su una perturbazione iniziata nell'ondata precedente.
const conflicts = [
  ['blackout', 'mist', 'purple', 'bloody', 'power', 'storm'],
  ['fair', 'purple', 'mist', 'storm'],
  ['strike', 'sunday', 'bells', 'alarm', 'three'],
  ['pigeons', 'birds', 'mist'],
  ['three', 'motorino', 'trattore'],
  ['market', 'fair'],
  ['sunday', 'bells'],
  ['heli', 'night', 'tour', 'liner', 'balloon'],
];
// Il vecchio ID "night" indica la cassa. Non fa più decollare un mezzo.
const civili = new Set(['trattore', 'motorino', 'liner', 'tour', 'heli', 'balloon', 'window']);
export const evacuato = (id) => !civili.has(id);
export function compatible(a, b) {
  return a !== b && !conflicts.some((group) => group.includes(a) && group.includes(b));
}
export function decay(cleared, w) {
  const base = [1, 4, 7, 11, 16, 21];
  if (cleared >= 5) return 21 + Math.max(0, w - 26);
  const progress = Math.max(0, Math.min(4, w - 5 * cleared - 1));
  return base[cleared] + Math.floor((progress * (base[cleared + 1] - base[cleared])) / 5);
}
const bag = (row) => row.weight;
export class Calendario {
  constructor(seed) {
    this.waves = stream(seed ^ 58478);
    this.world = stream(seed ^ 70985);
    this.air = stream(seed ^ 31559);
    this.played = new Map();
    this.recent = new Map();
    this.chosen = [];
  }
  allowed(id, t, extra = []) {
    return (
      t >= (this.played.get(id) ?? 0) &&
      this.chosen.every((v) => compatible(v.id, id)) &&
      extra.every((v) => compatible(v, id))
    );
  }
  mark(row, t) {
    this.played.set(row.id, t + row.cooldown);
  }
  event(t, air = false, extra = [], night = false) {
    const pool = air ? FLIGHTS : WORLD_EVENTS;
    const choices = pool.filter(
      (a) => a.weight > 0 && this.allowed(a.id, t, extra) && (night ? evacuato(a.id) : a.id !== 'night'),
    );
    return weighted(choices, bag, air ? this.air : this.world);
  }
  plan(w, forced = '', rate = 1, team = 1) {
    this.chosen = [];
    if (forced) {
      const row = MODIFIERS.find((b) => b.id === forced);
      if (row) this.chosen.push(row);
    } else {
      const late = w >= RANDOM.lateAt;
      if (
        rate <= 0 ||
        w < RANDOM.specialAt ||
        this.waves() >= Math.min(0.96, rate * (late ? RANDOM.lateWaveChance : RANDOM.waveChance))
      )
        return [];
      const n =
        (late || (team >= 5 && w >= 6)) && this.waves() < RANDOM.doubleWaveChance + (team - 1) * 0.025
          ? 2
          : 1;
      for (let i = 0; i < n; i++) {
        const item = weighted(
          MODIFIERS.filter(
            (a) =>
              w >= a.from &&
              w >= (this.recent.get(a.id) || 0) &&
              this.chosen.every((b) => compatible(a.id, b.id)),
          ),
          bag,
          this.waves,
        );
        if (item) this.chosen.push(item);
      }
    }
    for (const item of this.chosen) this.recent.set(item.id, w + RANDOM.repeatAfter);
    return this.chosen;
  }
}
