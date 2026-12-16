// Fotoni, suono e nebbia. Parametri di gioco in unità arcade.
export const rarita = ['Dotazione', 'Comune', 'Raro', 'Epico', 'Segreto'];
export const luci = [
  // Gli ID rimangono stabili per riusare scoperte, depositi e oggetto equipaggiato.
  ['Argine', 'Impulso', 28, 0.096, 1.72, 34, 0xf2b766, 0x545b49, 0, 'Basalto', 'Valeri'],
  ['Vico', 'Compatte', 14, 0.179, 1.37, 55, 0x93d1db, 0x454747, 0, 'Grafite', 'Valeri'],
  [
    'Rondine',
    'Compatte',
    24,
    0.078,
    1.61,
    28,
    0xcae989,
    0x616451,
    1,
    'Bosco',
    'Terrazza del Valeri',
    66.0,
    -138.65,
  ],
  [
    'Saetta',
    'Flusso',
    42,
    0.061,
    2.2,
    23,
    0xf38654,
    0x584e44,
    1,
    'Rame',
    'Piazzetta del Jimmy',
    -154.2,
    121.5,
  ],
  ['Falco', 'Prisma', 18, 0.147, 1.56, 59, 0xbdd5eb, 0x757c79, 1, 'Pietra', 'Banco Fiorentino', -92, 82],
  ['Grecale', 'Impulso', 36, 0.082, 1.97, 39, 0x80c6ec, 0x394352, 2, 'Ferro', 'La Bottega', -133.2, 153.0],
  ['Orma', 'Eco', 9, 0.278, 1.42, 121, 0xd9b1f1, 0x464549, 2, 'Ardesia', 'Farmacia', -255.2, 250.4],
  [
    'Astore',
    'Impulso',
    32,
    0.073,
    1.82,
    38,
    0x79ccff,
    0x3a4143,
    2,
    'Antracite',
    'Poste Italiane',
    -288.4,
    400.1,
  ],
  ['Selce', 'Compatte', 20, 0.116, 1.58, 57, 0xffcc8d, 0x86765b, 2, 'Tufo', 'Miomarket', -202, 328],
  [
    'Nibbio',
    'Prisma',
    13,
    0.191,
    1.65,
    105,
    0xee8d6a,
    0x282e32,
    3,
    'Carbone',
    'Via Gino Innocenti',
    349,
    -443,
  ],
  ['Atlante', 'Flusso', 55, 0.065, 2.54, 34, 0x8ddabd, 0x49523e, 3, 'Alloro', 'Via Campagna', -482.7, 98.3],
  ['Caligo', 'Prisma', 16, 0.16, 1.67, 88, 0xffbf74, 0x8d7452, 3, 'Ocra', 'Via Montessori', -261.55, 112.1],
  [
    'Il Fornaio',
    'Eco',
    7,
    0.34,
    1.85,
    232,
    0xffc565,
    0x956943,
    4,
    'Cotto',
    'Dove si sforna all’alba',
    -329.7,
    311.95,
  ],
  [
    'Conto Aperto',
    'Flusso',
    61,
    0.052,
    2.39,
    35,
    0xebdb7a,
    0x696755,
    4,
    'Ottone',
    'Oltre i tavolini rossi',
    -165.5,
    124.8,
  ],
  [
    'Ultima Corsa',
    'Eco',
    23,
    0.107,
    1.55,
    81,
    0xffa699,
    0x623f37,
    4,
    'Ruggine',
    'La strettoia a ovest',
    -245.37,
    41.23,
  ],
].map(([name, family, capacity, cycle, sec, power, color, shell, rank, pattern, place, x, z], id) => ({
  id,
  name: name.toUpperCase(),
  family,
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
