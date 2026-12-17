import { GRUPPO } from '../brigata/Registro.js';
import righe from './Formulario.json' with { type: 'json' };
import posti from './Depositi.json' with { type: 'json' };

export const MARCA = 'DISPENSA™';
export const PRODUTTORE = 'Industrie Alimentari Tattiche del Mugello';
export const MOTTO = 'Dal 1974, al servizio della fame.';
export const FAMIGLIE = [
  'Leggere',
  'Automatiche leggere',
  'Assalto',
  'Mitragliatrici',
  'Rosata',
  'Precisione',
  'Pesanti',
  'Elementali',
  'Da lancio',
  'Mischia',
  'Mitologiche',
  'Ricette storiche',
  'La compagnia',
  'Leggende del gruppo',
];
export const VARIANTI = [
  ['Classica', 0x8e2830, 0xf2ddb2],
  ['Integrale', 0x78513a, 0xd5b184],
  ['Senza glutine', 0x266899, 0xf8e498],
  ['Biologica', 0x336439, 0xd9e29b],
  ['DOP', 0x9b2720, 0xe5b340],
  ['IGP', 0x194480, 0xf1ce58],
  ['Riserva', 0x312039, 0xc8a671],
  ['Stagionata 36 mesi', 0x964b24, 0xeac083],
  ['Dorata', 0xda9b31, 0xffecb1],
  ['Edizione limitata Valeri', 0x245956, 0xf38b5f],
];
export const OTTICHE = {
  vinsanto: 8,
  usucapione: 6,
  occhio: 5,
  grissini: 4,
  magnum: 9,
  balsamico: 12,
  retro: 11,
};
export const PESO = (g) =>
  g < 1000 ? g + ' g' : (g / 1000).toLocaleString('it-IT', { maximumFractionDigits: 3 }) + ' kg';

// Gli ID numerici sono stabili nella partita e nei salvataggi. Il numero
// commerciale segue l'ordine nel catalogo. I tre valori finali del formulario
// sono carboidrati, proteine e grassi immaginari per 100 g.
export const LISTINO = righe.map(
  ([
    number,
    category,
    id,
    key,
    name,
    capacity,
    cycle,
    power,
    reload,
    color,
    rarity,
    impulse,
    range,
    grams,
    carbs,
    protein,
    fat,
    ingredients,
    description,
  ]) => {
    const batch =
      'LU-' + String(74 + id * 13).padStart(4, '0') + '-' + String(category + 1).padStart(2, '0');
    const serial = 'D' + String(number).padStart(2, '0') + '-' + String(197401 + id * 7919);
    const date =
      String(1 + ((number * 3) % 28)).padStart(2, '0') +
      '/' +
      String(1 + ((id * 5) % 12)).padStart(2, '0') +
      '/' +
      (2031 + category);
    const prefix = '9741974' + String(number * 503).padStart(5, '0');
    const sum = [...prefix].reduce((v, c, i) => v + Number(c) * (i % 2 ? 3 : 1), 0);
    const barcode = prefix + ((10 - (sum % 10)) % 10);
    return Object.freeze({
      id,
      index: id,
      number,
      gruppo: GRUPPO[key],
      key,
      name,
      family: FAMIGLIE[category],
      category,
      ingredients,
      description,
      capacity,
      power,
      cycle,
      range,
      color,
      rarity,
      duration: [reload, reload ? Math.round((reload + 0.21) * 100) / 100 : 0],
      force: impulse / 1000,
      zoom: OTTICHE[key] || 0,
      food: true,
      secondario: ['foto', 'mimetico', 'divano', 'nofly', 'yogurt', 'undici', 'proloco'].includes(key),
      carica: key === 'ceci' || key === 'fionda',
      renewable: reload > 0,
      oneUse: category === 10,
      melee: category === 9 || key === 'undici' || key === 'tornio',
      throwable: category === 8,
      compact:
        ['dado', 'foto', 'nonci', 'sondaggio'].includes(key) ||
        category === 0 ||
        (category === 11 && key !== 'balestra') ||
        category === 8 ||
        [2, 20, 23, 29, 32, 33, 34, 36, 39, 60, 62, 71, 72, 76, 78].includes(id),
      batch,
      serial,
      date,
      grams,
      barcode,
      nutrition: { carbs, protein, fat, kcal: (carbs + protein) * 4 + fat * 9 },
      ...posti[id],
    });
  },
);
export const RICETTE = [...LISTINO].sort((a, b) => a.id - b.id);
