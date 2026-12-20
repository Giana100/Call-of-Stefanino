// Campagna di Luco. Tempi in secondi di simulazione, distanze in metri.
export const ORDA = {
  warningSeconds: 4.2,
  maxActive: 210,
  maxDetail: 11,
  maxCadavers: 16,
  maxDebris: 72,
};
export const REWARDS = {
  // Stefanini ed esperienza base. L'esperienza delle uccisioni cade nel mondo.
  aid: [90, 14],
  stipendio: [1, 0],
  common: [10, 8],
  special: [30, 13],
  elite: [75, 23],
  boss: [750, 108],
  event: [250, 45],
  secret: [100, 35],
  explore: [0, 12],
  challenge: [0, 58],
};
export const RUN = {
  firstThreshold: 30,
  growth: 8,
  rerollCost: 50,
  rerollStep: 25,
  maxChoices: 5,
  baseMagnet: 4.25,
  comboWindow: 3.2,
  dashDuration: 0.18,
  dashSpeed: 17,
  reviveTime: 2.8,
  xpLife: 160,
  xpLimit: 420,
  damageCooldown: 0.54,
  hardLanding: 10.2,
};
// Il valore dei nemici comuni scende gradualmente quando si supera il ritmo
// della notte. Le frazioni vengono sommate, anche con otto giocatori, per non
// arrotondare ogni goccia per eccesso o azzerare l'EXP dei piccoli ritrovamenti.
// Boss, esplorazione, incarichi e doni conservano il premio pieno.
export function expOrda(conto, valore, secondi, punti, volume = 1) {
  const minuti = secondi / 60;
  const scarto = Math.max(0, conto.level - 1 + punti / conto.threshold - 3.16 * minuti);
  const peso = 1 / (1 + (scarto / (0.64 + 0.142 * minuti)) ** 2);
  const somma = (conto.frazione ?? 0) + (valore * peso) / Math.max(1, volume) ** 0.8;
  const intero = Math.floor(somma);
  conto.frazione = somma - intero;
  return intero;
}

export const RARITIES = [
  ['Comune', 55, '#f7f5e8'],
  ['Non comune', 25, '#89de8d'],
  ['Rara', 13, '#6dbaff'],
  ['Epica', 5, '#ce91ff'],
  ['Leggendaria', 1.8, '#ffc455'],
  ['Mitologica', 0.2, '#ff605f'],
].map(([name, weight, color], id) => ({ id, name, weight, color }));
export const LOOT = {
  cell: 100,
  candidates: 12,
  perCell: 3,
  renderDistance: 66,
  reach: 2.25,
  mythicChance: 0.16,
  rareZoneBoost: 1.28,
  rollingLimit: 60,
};
export const RANDOM = {
  worldMin: 18,
  worldMax: 43,
  modifierChance: 0.38,
  lateModifierChance: 0.72,
  doubleModifierChance: 0.19,
  specialAt: 3,
};
export const UAV = [
  ['Ape di serie', 30, 350],
  ['Ape avanzata', 60, 750],
  ['Ape potenziata', 90, 1200],
  ['Ape notturna', 180, 2000],
].map(([name, duration, price], i) => ({ id: 'uav' + i, name, price, duration }));
export function randomSeed() {
  const values = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) return crypto.getRandomValues(values)[0];
  return (Math.random() * 4294967296) >>> 0;
}
// Flussi indipendenti. La frequenza di rendering non decide il contenuto dei depositi.
export function stream(seed) {
  let n = seed >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function weighted(items, weight, rng) {
  let n = 0;
  for (const item of items) n += weight(item);
  if (!(n > 0)) return null;
  let r = Math.min(0.999999999, rng()) * n;
  for (const item of items) if ((r -= weight(item)) < 0) return item;
  return items.at(-1);
}

// Lunghezza, larghezza, velocità in m/s, corsie consentite e timbro.
export const VEHICLES = {
  panda: [3.46, 1.48, 8.6, [0, 1, 6], 'motor'],
  panda2: [3.69, 1.62, 9.6, [0, 1, 3, 6], 'motor'],
  berlina: [3.86, 1.64, 10.6, [0, 1, 6], 'motor'],
  ape: [2.69, 1.27, 6.76, [0, 3, 10, 11], 'motorino'],
  motorino: [1.84, 0.602, 9.13, [2, 4, 5, 7, 8, 9], 'motorino'],
  bici: [1.796, 0.58, 4.76, [2, 4, 5, 7, 8, 9], ''],
  trattore: [3.51, 1.91, 4.21, [1, 3, 11], 'tractor'],
  furgone: [4.78, 1.928, 9.4, [1, 3, 11], 'motor'],
  bus: [6.858, 2.1, 8.6, [1], 'tractor'],
  camion: [6.36, 2.081, 8.24, [1], 'tractor'],
};
export const TRAFFIC = {
  day: 22,
  limit: 30,
  reaction: 17.2,
  stopTime: 1.14,
  parkDelay: [9, 26],
  parkShift: 2.7,
  parkingChance: 0.54,
  near: 124,
  far: 182,
  distantTick: 0.126,
  parkingLoot: 0.57,
};
// I primi dodici cambiano le regole durante la notte. Gli altri hanno
// un tempo di recupero (secondi), anche quando non sono stati estratti a caso.
export const MODIFIERS = [
  ['blackout', 'Blackout', 5, 7, 'Gli infetti vedono meno. I generatori alimentano le rimesse.', 'bolt'],
  ['mist', 'Nebbia padana fuori sede', 4, 7, 'Visibilità ridotta anche per gli infetti.', 'wind'],
  ['fair', 'Sagra del Mugello', 3, 9, 'Piovono provviste. Segui le casse che atterrano.', 'bread'],
  ['purple', 'Pioggia viola', 6, 8, 'La pioggia mette in risalto gli infetti bagnati.', 'shock'],
  [
    'pigeons',
    'Invasione dei piccioni',
    3,
    6,
    'Uno stormo dopo l’altro. I richiami distraggono gli infetti.',
    'wind',
  ],
  ['bloody', 'Luna rossa', 7, 9, 'Gli infetti sono più veloci e resistenti.', 'life'],
  ['gravity', 'Gravità ridotta', 4, 9, 'Salti più alti, traiettorie più lunghe.', 'jump'],
  ['strike', 'Sciopero degli zombie', 3, 5, 'Gli arrivi rallentano per un minuto.', 'wind'],
  ['sale', 'Saldi dal Valeri', 3, 8, 'Prezzi dimezzati nelle botteghe finché durano i saldi.', 'clover'],
  [
    'market',
    'È arrivato il mercato',
    4,
    9,
    'Ritira le borse alle bancarelle segnate sulla carta.',
    'bread',
  ],
  [
    'three',
    'Triangolo d’emergenza',
    5,
    9,
    'Scattano gli antifurti delle carcasse. Sfrutta il rumore per deviare l’orda.',
    'bolt',
  ],
  ['sunday', 'La domenica mattina', 6, 7, 'Le campane richiamano il 30% di infetti in più.', 'shock'],
].map(([id, name, from, weight, hint, icon]) => ({ id, name, from, weight, hint, icon }));
export const WORLD_EVENTS = [
  ['trattore', 'Trattore', 8, 172],
  ['motorino', 'Motorino', 9, 143],
  ['dog', 'Cane da guardia', 10, 95],
  ['alarm', 'Antifurto', 8, 154],
  ['bells', 'Campane', 8, 109],
  ['power', 'Guasto alla rete', 5, 170],
  ['storm', 'Temporale', 7, 204],
  ['heli', 'Elicottero', 8, 144],
  ['message', 'Radio Mugello', 11, 94],
  ['window', 'Voci alla finestra', 11, 114],
].map(([id, name, weight, cooldown]) => ({ id, name, weight, cooldown }));
export const FLIGHTS = [
  // quota rispetto al centro abitato, velocità, semilunghezza del tratto visibile
  ['liner', 'Aereo di linea', 8, 144, 154, 73, 522],
  ['tour', 'Aereo da turismo', 11, 137, 70, 35, 356],
  ['heli', 'Elicottero', 0, 144, 43, 26, 320],
  ['birds', 'Stormo', 15, 61, 32, 13, 168],
  ['balloon', 'Mongolfiera', 4, 268, 67, 4.9, 166],
  ['night', 'Cassa nella foschia', 10, 147, 38, 23, 281],
].map(([id, name, weight, cooldown, height, speed, span]) => ({
  id,
  name,
  weight,
  cooldown,
  height,
  speed,
  span,
}));
Object.assign(RANDOM, {
  airMin: 34,
  airMax: 76,
  repeatAfter: 3,
  lateAt: 11,
  powerTime: 13,
  stormTime: 41,
  gravityScale: 0.56,
  sundayCadence: 0.78,
  foodInterval: 13,
  maxSupplies: 5,
});
