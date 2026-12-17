import { luci } from '../catalogo.js';

export const OFFSET = luci.length;
// Identità, famiglia, effetto, scorta, intervallo, potenza, ricarica, tinta, rarità minima, impulso.
export const FOOD = [
  [
    'pane',
    'Pagnotta',
    'Granata',
    'Scoppia in una nuvola di crosta e mollica.',
    3,
    0.8,
    132,
    1.86,
    0xf8c373,
    0,
    0.09,
  ],
  [
    'schiaccio',
    'Schiacciatina',
    'Lancio',
    'Rimbalza quattro volte sui muri e tra i nemici.',
    8,
    0.31,
    67,
    1.33,
    0xd5ad65,
    0,
    0.041,
  ],
  [
    'pizza',
    'Pizzetta',
    'Incendiaria',
    'Una scia di mozzarella rovente brucia per 3 secondi.',
    6,
    0.58,
    72,
    1.76,
    0xff6431,
    1,
    0.045,
  ],
  [
    'filone',
    'Lanciafiloncini',
    'Pesante',
    'Filoncini autopropulsi con scia di farina e onda d’urto.',
    3,
    0.91,
    194,
    2.62,
    0xffd387,
    2,
    0.108,
  ],
  [
    'mortadella',
    'Lanciamortadelle',
    'Superarma',
    'Un solo lancio. Svuota le strade e stordisce i boss.',
    1,
    8,
    1,
    0,
    0xff698d,
    5,
    0.167,
  ],
  [
    'viola',
    'Bomboletta spray viola',
    'Mischia',
    'Colora, rallenta e rende vulnerabili per 6 secondi.',
    70,
    0.072,
    10,
    1.38,
    0xc867ff,
    0,
    0.009,
  ],
  [
    'pala',
    'Pala',
    'Mischia pesante',
    'Un arco ampio che respinge anche i gruppi.',
    1,
    0.82,
    112,
    0,
    0xbedcdd,
    0,
    0.067,
  ],
  [
    'uvetta',
    'Mitragliatrice a uvetta',
    'Automatica',
    'Rosario di chicchi. Ricarica versando la confezione.',
    48,
    0.083,
    29,
    2.06,
    0xc996df,
    1,
    0.024,
  ],
  [
    'fionda',
    'Fionda',
    'Precisione',
    'Tieni premuto per tendere gli elastici. Rilascia per tirare.',
    8,
    0.39,
    52,
    1.19,
    0xf2c665,
    0,
    0.027,
  ],
  [
    'cantucci',
    'Sparacantucci',
    'Rosata',
    'Otto biscotti alla volta. Ottimo da vicino.',
    6,
    0.59,
    23,
    1.83,
    0xffab59,
    1,
    0.082,
  ],
  [
    'pecorino',
    'Pecorino rotolante',
    'Rotolante',
    'Attraversa l’orda e cambia direzione sui muri.',
    3,
    0.91,
    133,
    1.94,
    0xe8bd63,
    2,
    0.047,
  ],
  [
    'grissini',
    'Balestra di grissini',
    'Precisione',
    'Un grissino gigante può infilare quattro infetti.',
    5,
    0.73,
    148,
    1.97,
    0xe4ba78,
    2,
    0.054,
  ],
  [
    'prosciutto',
    'Prosciutto boomerang',
    'Lancio',
    'Colpisce due volte sulla traiettoria di ritorno.',
    1,
    1.45,
    129,
    0,
    0xe7876c,
    3,
    0.067,
  ],
  [
    'zuppa',
    'Lancia-ribollita',
    'Area',
    'Un mestolo bollente lascia una pozza che frena il passo.',
    4,
    0.72,
    92,
    1.93,
    0x9fac54,
    1,
    0.047,
  ],
  [
    'salame',
    'Salame tattico',
    'Mischia',
    'Serie di tre colpi. Il terzo stordisce.',
    1,
    0.3,
    52,
    0,
    0xe75b4c,
    0,
    0.038,
  ],
  [
    'fagioli',
    'Sparafagioli',
    'Automatica',
    'Una raffica di borlotti con una cadenza esagerata.',
    40,
    0.062,
    21,
    1.45,
    0xef9654,
    0,
    0.019,
  ],
  [
    'caffe',
    'Macchina del caffè portatile',
    'Getto',
    'Espresso continuo ad alta pressione che attraversa tre bersagli.',
    64,
    0.078,
    34,
    2.14,
    0xf4b979,
    3,
    0.014,
  ],
  [
    'chianti',
    'Fiasco del Chianti',
    'Speciale',
    'Rovescia il fiasco per confondere un gruppo per 6 secondi.',
    4,
    1.04,
    53,
    2.21,
    0xd65179,
    2,
    0.05,
  ],
  [
    'parmigiano',
    'Forma di parmigiano',
    'Scudo',
    'Tieni premuta la mira per parare. Attacca per respingere.',
    1,
    0.67,
    57,
    0,
    0xffd76c,
    2,
    0.044,
  ],
  [
    'lampredotto',
    'Lampredotto proibito',
    'Leggendaria',
    'Un’aureola richiama un impulso che stordisce e rigenera.',
    3,
    1.21,
    248,
    2.75,
    0xffde72,
    4,
    0.11,
  ],
].map(([key, name, family, description, capacity, cycle, power, reload, color, rarity, force], index) => ({
  key,
  name,
  family,
  description,
  capacity,
  cycle,
  power,
  color,
  rarity,
  force,
  food: true,
  index,
  id: OFFSET + index,
  duration: [reload, reload + 0.21],
  renewable: reload > 0,
  oneUse: key === 'mortadella',
  melee: ['pala', 'salame', 'parmigiano'].includes(key),
  compact: [0, 1, 2, 5, 8, 10, 12, 14, 17, 18, 19].includes(index),
}));
export const PRODUCTS_BY_ID = Object.fromEntries(FOOD.map((v) => [v.key, v]));
export const EQUIPMENT = [...luci, ...FOOD];
export const STARTERS = [PRODUCTS_BY_ID.uvetta.id, PRODUCTS_BY_ID.salame.id];
export function isFood(id) {
  return !!EQUIPMENT[id]?.food;
}
export function foodUnlocked(diary, id) {
  return STARTERS.includes(id) || !!diary?.data.equipment.includes(EQUIPMENT[id]?.key);
}
export function mealCards(diary, current, items) {
  return FOOD.map((a) => {
    const found = foodUnlocked(diary, a.id),
      worn = current === a.id;
    const usable = found && (!a.oneUse || !!items?.includes(a.id));
    return {
      id: a.id,
      name: a.name,
      found,
      worn,
      usable,
      stato: worn
        ? 'In uso'
        : usable
          ? 'Disponibile'
          : a.oneUse && found
            ? 'Lancio singolo'
            : 'Da scoprire',
    };
  });
}
export class Loadout {
  constructor(diary, night = true) {
    this.diary = diary;
    this.items = [...STARTERS];
    this.levels = new Map();
    this.consumed = false;
    // I ritrovamenti rimangono esposti nel diario. Una partita riparte sempre dalla dotazione comune.
    if (!night)
      for (const a of FOOD)
        if (!a.oneUse && diary?.data.equipment.includes(a.key) && !this.items.includes(a.id))
          this.items.push(a.id);
  }
  pickup(item, player, run) {
    const v = EQUIPMENT[item.id];
    if (!v?.food) return false;
    const s = player.s;
    if (!this.items.includes(v.id)) this.items.push(v.id);
    if (v.oneUse) this.consumed = false;
    this.levels.set(v.id, Math.max(item.rank ?? v.rarity, this.levels.get(v.id) || 0));
    if (v.key === 'parmigiano') run.shield = Math.max(run.shield, 180);
    s.mag[v.id] = v.capacity;
    if (s.weapon !== v.id) player.equip(v.id);
    else {
      s.reload = -1;
      s.ammo = v.capacity;
    }
    this.diary?.add('equipment', v.key);
    this.diary?.save();
    return true;
  }
  consume(id) {
    if (!EQUIPMENT[id]?.oneUse) return;
    this.consumed = true;
    this.items = this.items.filter((w) => w !== id);
  }
  modifier(id) {
    return 1 + (this.levels.get(id) || 0) * 0.12;
  }
}
