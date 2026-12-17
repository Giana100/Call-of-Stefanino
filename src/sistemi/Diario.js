// Archivio permanente separato dall'Officina e dalla partita in corso.
const KEY = 'luco.diario.1';
const empty = () => ({
  games: 0,
  wave: 0,
  level: 1,
  kills: 0,
  bosses: 0,
  combo: 0,
  earned: 0,
  minutes: 0,
  events: 0,
  dayKit: -1,
  equipment: [],
  evolutions: [],
  achievements: [],
  places: [],
  secrets: [],
  bestiary: [],
});
export const MILESTONES = [
  ['prima', 'Primo turno', (d) => d.kills >= 1],
  ['cinque', 'Suona la quinta', (d) => d.bosses >= 1],
  ['venti', 'L’ultima corriera', (d) => d.wave >= 20],
  ['catena', 'Una tira l’altra', (d) => d.combo >= 10],
  ['menu', 'Menù completo', (d) => d.equipment.length >= 20],
  ['cantina', 'Chi cerca trova', (d) => d.secrets.length > 0],
  ['coppia', 'Fatto in casa', (d) => d.evolutions.length >= 1],
  ['alchimia', 'Accademia del Mugello', (d) => d.evolutions.length >= 10],
  ['esplora', 'Di casa a Luco', (d) => d.places.length >= 12],
  ['orda', 'Paese che vai', (d) => d.bestiary.length >= 14],
  ['giornata', 'Giornata particolare', (d) => d.events >= 5],
  ['socio', 'Socio del Valeri', (d) => d.earned >= 10000],
];
export class Diario {
  constructor(storage, notify = () => {}) {
    this.data = empty();
    this.notify = notify;
    this.dirty = false;
    try {
      this.store = storage ?? window.localStorage;
      const raw = JSON.parse(this.store.getItem(KEY));
      for (const k in this.data) {
        const v = raw?.[k];
        if (Array.isArray(this.data[k])) {
          if (Array.isArray(v))
            this.data[k] = [...new Set(v.filter((x) => typeof x === 'string' && x.length < 98))];
        } else if (Number.isFinite(v) && v >= 0) this.data[k] = v;
      }
    } catch {}
  }
  add(key, value) {
    const list = this.data[key];
    if (!Array.isArray(list) || typeof value !== 'string' || list.includes(value)) return false;
    list.push(value);
    this.dirty = true;
    return true;
  }
  carry(id) {
    this.data.dayKit = id;
    this.dirty = true;
    this.save();
  }
  inc(key, value = 1) {
    this.data[key] += value;
    this.dirty = true;
  }
  high(key, value) {
    if (value > this.data[key]) {
      this.data[key] = value;
      this.dirty = true;
    }
  }
  save() {
    if (!this.dirty) return;
    for (const [key, name, when] of MILESTONES)
      if (when(this.data) && this.add('achievements', key)) this.notify('achievement', { name, key });
    try {
      this.store?.setItem(KEY, JSON.stringify(this.data));
      this.dirty = false;
      return true;
    } catch {
      return false;
    }
  }
}
