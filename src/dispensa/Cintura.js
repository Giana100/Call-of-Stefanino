import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { RARITIES } from '../sistemi/bilanciamento.js';
import { FAMIGLIE, famiglia, lanciabile, pacco, confronto } from './Scorte.js';

const icone = {
  pane: 'M4 18C1 14 4 7 10 6S23 8 22 16Q21 20 13 20Q6 20 4 18ZM7 9l3 4m1-6 3 5m1-5 3 4',
  schiaccio: 'M3 10Q4 4 14 6Q21 6 22 13L20 18L7 19L2 15Z M2 14L7 16L21 14 M9 10h1m5 1h1',
  pizza: 'M2 12a10 9 0 1 0 20 0a10 9 0 1 0 -20 0 M5 12a7 6 0 1 0 14 0a7 6 0 1 0 -14 0 M9 10h1m4 1h1m-4 3h1',
  pecorino: 'M2 10C2 3 22 3 22 10V16C22 22 2 22 2 16Z M2 10C2 16 22 16 22 10 M7 15v4m4-4v5m5-5v4',
  farina: 'M8 7L6 3L12 4L18 3L16 7L20 16Q21 21 15 21H7Q2 21 4 15ZM8 7H16M12 18V11m0 4-2-2m2 3 2-2',
  uovo: 'M12 2C7 2 3 12 5 17Q7 22 12 22Q19 22 20 15C20 10 16 2 12 2Z M15 8l2 4',
  gazzosa: 'M10 2H15V9L18 12V21H7V12L10 9ZM10 5H15M7 14H18M7 18H18',
  burrata: 'M11 6L8 3L13 4L17 3L15 7Q24 10 20 18Q16 23 7 20Q1 18 4 11Q5 8 11 6Z M11 6H15M10 10Q7 12 8 16',
  anguria: 'M12 3a10 9 0 1 1 0 18a10 9 0 1 1 0-18Z M10 4Q3 12 10 20M14 4Q20 12 14 20M12 5V19',
  mozzarella: 'M4 11L7 6L16 5L21 10L20 18L14 21L6 19Z M11 7Q7 8 7 13M7 5L4 2L14 4L17 2L16 6',
  arma: 'M3 9H15L17 7H21V13H15L13 20H10L11 13H8V15H5V12H3ZM9 6H14M17 10H21',
  lama: 'M4 18L9 13L8 10L20 3L21 8L12 17L10 16L6 21ZM8 12L13 17',
  pesante: 'M2 8H7V6H16V9H21V15H17V17H7V15H2ZM5 11H11M5 13H9M14 8V14',
};
const piccolo = {
  pane: 'Pagnotta',
  schiaccio: 'Schiacciatina',
  pizza: 'Pizzetta',
  pecorino: 'Pecorino',
  farina: 'Farina',
  uovo: 'Uovo marcio',
  gazzosa: 'Gazzosa',
  burrata: 'Burrata',
  anguria: 'Anguria',
  mozzarella: 'Mozzarella',
};
export const icona = (w) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.65"><path d="' +
  (icone[w.key] ?? (w.melee ? icone.lama : w.oneUse || w.capacity >= 48 ? icone.pesante : icone.arma)) +
  '"/></svg>';
const q = (k) => document.getElementById(k);
const tasto = (k) => String(k).replace(/[<>&"']/g, '');
let signature = '',
  preview = '';
export function cintura(c, s, binds, pretty) {
  const l = c.loadout,
    w = EQUIPMENT[s.weapon];
  const G = tasto(pretty(binds.grenade)),
    H = tasto(pretty(binds.selectGrenade)),
    F = tasto(pretty(binds.interact));
  const key = [l.granate.join('-'), l.selezione, l.items.join('-'), s.weapon, G, H].join('/');
  if (signature !== key) {
    signature = key;
    const active = EQUIPMENT[l.selezionata];
    const other = l.items.find((k) => k !== s.weapon);
    const slot = l.items.indexOf(s.weapon);
    q('slotAttivo').textContent = slot < 0 ? '' : String(slot + 1).padStart(2, '0');
    q('altraArma').textContent =
      other == null ? '' : (slot === 0 ? '02  ' : '01  ') + EQUIPMENT[other].name;
    q('lanciabili').innerHTML =
      '<div>' +
      l.granate
        .map((id, i) => {
          const v = EQUIPMENT[id];
          return (
            '<span class="' +
            (v ? (i === l.selezione ? 'scelto' : '') : 'vuoto') +
            '">' +
            (v ? icona(v) : '–') +
            '<small>' +
            (i === l.selezione ? G : H) +
            '</small></span>'
          );
        })
        .join('') +
      '</div><small>' +
      (active ? piccolo[active.key] + ' · ' + l.quantita + '/2' : 'Vuoto · 0/2') +
      '</small>';
  }
  const o = (!s.action && !s.rapida && !s.climbing && c.interactions.near?.loot) || null;
  const visibile = o?.open && !o.taken && s.swap < 0.04 && (!c.coop?.me || c.coop.me.life === 'up');
  const box = q('ritrovamento');
  box.hidden = !visibile;
  if (!visibile) return false;
  const v = EQUIPMENT[o.id],
    tier = RARITIES[o.rank] || RARITIES[0];
  const sig = [key, o.id, o.rank, o.charge, o.reserve, o.guard, F].join(':');
  if (preview === sig) return true;
  preview = sig;
  const g = lanciabile(v),
    p = pacco(v, o),
    f = famiglia(v);
  const prev = g
    ? l.quantita === 2
      ? EQUIPMENT[l.selezionata]
      : null
    : l.items.includes(v.id)
      ? v
      : l.items.length === 2
        ? w
        : null;
  const charge = g
    ? '× 1'
    : f >= 0
      ? p.charge + ' / ' + p.reserve
      : v.oneUse
        ? 'Singolo'
        : v.key === 'parmigiano'
          ? p.guard + ' / 180'
          : 'Riuso';
  const comp = g
    ? 'Lanciabile   ·   ' + l.quantita + '/2 nello zaino'
    : confronto(v, w) || (f >= 0 ? FAMIGLIE[f].nome : v.family);
  box.style.setProperty('--classe', tier.color);
  box.innerHTML =
    '<div>' +
    icona(v) +
    '<section><small>' +
    tier.name +
    ' · ' +
    v.family +
    '</small><strong>' +
    v.name +
    '</strong></section><em>' +
    charge +
    '</em></div><p>' +
    comp +
    '</p><footer><kbd>' +
    F +
    '</kbd>' +
    (prev ? 'Scambia con ' + prev.name : 'Raccogli') +
    '</footer>';
  return true;
}
