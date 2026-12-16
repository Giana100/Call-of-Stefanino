// Fotoni, suono e nebbia. Parametri di gioco in unità arcade.
export const rarita = ['Dotazione', 'Comune', 'Raro', 'Epico', 'Segreto'];
export const luci = [
  // nome, unità, intervallo, ciclo, impulso, colore, finitura, rarità, impronta, luogo, x,z
  ['Lume 07', 28, 0.096, 1.72, 34, 0xffaf3c, 0x657269, 0, 'Prisma', 'Valeri'],
  ['Vela 02', 14, 0.179, 1.37, 55, 0x43e3dd, 0xb5bcb8, 0, 'Eco', 'Valeri'],
  [
    'Scintilla',
    24,
    0.078,
    1.61,
    28,
    0xc3ed63,
    0x536c3e,
    1,
    'Lucciola',
    'Terrazza del Valeri',
    66.0,
    -138.65,
  ],
  ['Cicala', 42, 0.061, 2.2, 23, 0xff793e, 0x765443, 1, 'Coro', 'Piazzetta del Jimmy', -154.2, 121.5],
  ['Tramontana', 18, 0.147, 1.56, 59, 0xc6e8ff, 0x8598a1, 1, 'Gelo', 'Banco Fiorentino', -92, 82],
  ['Aliseo', 36, 0.082, 1.97, 39, 0x8ad9ff, 0x394358, 2, 'Vortice', 'La Bottega', -133.2, 153.0],
  ['Rifrazione', 9, 0.278, 1.42, 121, 0xb191f4, 0x594763, 2, 'Specchio', 'Farmacia', -255.2, 250.4],
  ['Cobalto', 32, 0.073, 1.82, 38, 0x519dff, 0x264880, 2, 'Onda', 'Poste Italiane', -288.4, 400.1],
  ['Ortensia', 20, 0.116, 1.58, 57, 0xed83b6, 0x77465e, 2, 'Petalo', 'Miomarket', -202, 328],
  ['Corvo 13', 13, 0.191, 1.65, 105, 0xff5536, 0x29262b, 3, 'Eclisse', 'Via Gino Innocenti', 349, -443],
  ['Marea', 55, 0.065, 2.54, 34, 0x40efba, 0x287b72, 3, 'Spirale', 'Via Campagna', -482.7, 98.3],
  ['Vespro', 16, 0.16, 1.67, 88, 0xffca78, 0xc78c44, 3, 'Corona', 'Via Montessori', -261.55, 112.1],
  [
    'Pane di ieri',
    7,
    0.34,
    1.85,
    232,
    0xfba433,
    0xab783b,
    4,
    'Crosta',
    'Dove si sforna all’alba',
    -329.7,
    311.95,
  ],
  [
    'Il resto del Jimmy',
    61,
    0.052,
    2.39,
    35,
    0xdbff63,
    0xaaaf7e,
    4,
    'Spiccioli',
    'Oltre i tavolini rossi',
    -165.5,
    124.8,
  ],
  [
    'Ultimo giro',
    23,
    0.107,
    1.55,
    81,
    0xff5a90,
    0x8f3044,
    4,
    'Amaro',
    'La strettoia a ovest',
    -245.37,
    41.23,
  ],
].map(([name, capacity, cycle, sec, power, color, shell, rank, pattern, place, x, z], id) => ({
  id,
  name: name.toUpperCase(),
  capacity,
  cycle,
  duration: [sec, id === 0 ? 2.14 : id === 1 ? 1.71 : +(sec + 0.34 + id * 0.01).toFixed(2)],
  power,
  color,
  shell,
  rank,
  pattern,
  place,
  x,
  z,
  force: [0.024, 0.038][id] ?? 0.013 + power * 0.00021,
  compact: [1, 2, 4, 6, 8, 9, 12].includes(id),
}));
export class ProgressionManager {
  constructor(storage) {
    try {
      this.storage = storage ?? window.localStorage;
      const value = JSON.parse(this.storage.getItem('luco.scoperte.2'));
      if (value && Array.isArray(value.found)) this.data = value;
    } catch {}
    this.data ??= { found: [0, 1], record: 0, current: 0 };
    const ids = new Set([0, 1, ...this.data.found.filter((i) => Number.isInteger(i) && luci[i])]);
    this.data.found = [...ids];
    if (!ids.has(this.data.current)) this.data.current = 0;
    this.data.record = Number(this.data.record) || 0;
  }
  has(id) {
    return this.data.found.includes(id);
  }
  save() {
    try {
      this.storage.setItem('luco.scoperte.2', JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }
  discover(id) {
    if (!luci[id] || this.has(id)) return false;
    this.data.found.push(id);
    this.save();
    return true;
  }
  equip(id) {
    if (!this.has(id)) return false;
    this.data.current = id;
    this.save();
    return true;
  }
  record(points) {
    this.data.record = Math.max(this.data.record, points);
    this.save();
    return this.data.record;
  }
}
