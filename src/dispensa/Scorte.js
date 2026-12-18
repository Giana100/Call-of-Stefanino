// Un pacco fisico segue l'arma. Un rifornimento compatibile viene ripartito
// fra i due pacchi, dando precedenza a quello più vuoto. Nessuna scorta
// implicita rimane sul giocatore quando posa l'ultima arma di una famiglia.
export const FAMIGLIE = [
  {
    nome: 'Legumi',
    breve: 'Legumi',
    tinta: 0x82b8a1,
    chiavi: 'pistacchio cannolo spicchi ceci doppi dado mimetico fionda',
  },
  {
    nome: 'Uvetta e cereali',
    breve: 'Cereali',
    tinta: 0xe4b86c,
    chiavi: 'pastina spuma popcorn uvetta fagioli pepe cinghiale',
  },
  {
    nome: 'Pasta secca',
    breve: 'Pasta',
    tinta: 0xeda149,
    chiavi: 'rigatoni tortello cavatappi teseo yogurt quattordici',
  },
  {
    nome: 'Biscotti',
    breve: 'Biscotti',
    tinta: 0xd98e72,
    chiavi: 'cantucci reggiano olio divano retro pinguino',
  },
  {
    nome: 'Grissini e cantucci',
    breve: 'Grissini',
    tinta: 0xffdb99,
    chiavi: 'vinsanto magnum grissini occhio balsamico balestra chianti usucapione foto',
  },
  {
    nome: 'Farina e panificati',
    breve: 'Panificati',
    tinta: 0xeae1ca,
    chiavi: 'filone guidato panettone cacciucco fune nofly',
  },
  { nome: 'Salumi', breve: 'Salumi', tinta: 0xd97071, chiavi: 'mulino lasagna meganavi viola' },
  {
    nome: 'Prodotti speciali',
    breve: 'Speciali',
    tinta: 0xbaa5eb,
    chiavi: 'gorgonzola zuppa caffe lambrusco nduja gelato prosecco miele brodo nonci sondaggio',
  },
];
const tabella = new Map(FAMIGLIE.flatMap((f, i) => f.chiavi.split(' ').map((k) => [k, i])));
// Il prosciutto è un boomerang che ritorna nella mano.
export const lanciabile = (w) => !!w?.throwable && w.key !== 'prosciutto';
export const famiglia = (w) =>
  !w || w.renewable === false || w.oneUse || lanciabile(w) || w.melee ? -1 : (tabella.get(w.key) ?? 7);
export const capienza = (w) =>
  famiglia(w) < 0 ? 0 : w.capacity * (w.capacity <= 6 ? 6 : w.capacity < 25 ? 5 : w.capacity >= 70 ? 3 : 4);
export const dotazione = (w, partenza = false) =>
  famiglia(w) < 0 ? 0 : Math.ceil(w.capacity * (partenza ? 2 : w.capacity <= 6 ? 2.25 : 1.5));
export const limita = (n, a, b) => Math.min(b, Math.max(a, Math.floor(n)));
export function pacco(w, item = {}, partenza = false) {
  return {
    id: w.id,
    rank: limita(item.rank ?? w.rarity ?? 0, 0, 5),
    charge: limita(item.charge ?? (lanciabile(w) ? 1 : w.capacity), 0, lanciabile(w) ? 1 : w.capacity),
    reserve: limita(item.reserve ?? dotazione(w, partenza), 0, capienza(w)),
    guard: w.key === 'parmigiano' ? limita(item.guard ?? 180, 0, 180) : 0,
  };
}
export function confronto(w, attuale) {
  if (!attuale || w.id === attuale.id) return '';
  const valore = (a, b) => (a > b * 1.09 ? '↑' : a < b * 0.91 ? '↓' : '=');
  return [
    'Danno ' + valore(w.power, attuale.power),
    'Portata ' + valore(w.range, attuale.range),
    'Ritmo ' + valore(attuale.cycle, w.cycle),
  ].join('   ');
}
