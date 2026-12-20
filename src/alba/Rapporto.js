import { icon as illustrazione } from '../sistemi/Emblemi.js';
import { CARDS } from '../sistemi/PowerUpManager.js';
import { RARITIES } from '../sistemi/bilanciamento.js';
import { COMBINAZIONI } from '../sistemi/SynergyManager.js';
import { PRODUCTS, cooperativi } from '../sistemi/ShopManager.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { provino } from '../dispensa/Provino.js';
import { NOMI } from '../boscaioli/Nomi.js';
import { ritratto } from '../boscaioli/Officina.js';
import { OGGETTI } from './Cimeli.js';
import { personali, classifiche } from './Bilancio.js';
import { orologio } from './Tempo.js';

const titoli = {
  tempo: 'Tempo',
  livello: 'Livello',
  zombie: 'Eliminati',
  boss: 'Boss',
  serie: 'Serie migliore',
  danno: 'Danno inflitto',
  metri: 'Distanza',
  velocita: 'Velocità max',
  altezza: 'Altezza max',
  oggetti: 'Oggetti raccolti',
  incontri: 'Incontri',
  reclute: 'Reclutamenti',
  tesori: 'Tesori aperti',
  eventi: 'Incarichi',
  premi: 'Ricompense',
  soldi: 'Stefanini',
};
const cifre = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 });
const interi = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 });
function leggi(k, n) {
  switch (k) {
    case 'tempo':
      return orologio(n);
    case 'velocita':
      return cifre.format(n * 3.6) + ' km/h';
    case 'altezza':
      return cifre.format(n) + ' m';
    case 'metri':
      return n >= 1000 ? cifre.format(n / 1000) + ' km' : interi.format(n) + ' m';
    default:
      return interi.format(n);
  }
}
function foglio(radice, titolo, v, vuoto) {
  const sezione = document.createElement('div');
  sezione.className = 'sezioneAlba';
  const h = document.createElement('div');
  h.className = 'occhielloAlba';
  h.textContent = titolo + '   /   ' + v.length;
  sezione.append(h);
  const o = document.createElement('div');
  o.className = 'distintiviAlba';
  sezione.append(o);
  if (!v.length) o.textContent = vuoto;
  radice.append(sezione);
  return o;
}
function distintivo(radice, v, n, titolo) {
  if (!v) return;
  const el = document.createElement('div');
  el.className = 'sigilloAlba';
  el.style.setProperty('--colore', RARITIES[v.rarity]?.color || '#a1d9c9');
  const label = document.createElement('span');
  label.textContent = v.name;
  const rank = document.createElement('strong');
  rank.textContent = n ? '×' + n : '';
  el.innerHTML = illustrazione(v.icon || 'coin');
  el.append(label, rank);
  el.title = titolo || v.description || v.name;
  radice.append(el);
}
function gruppo(root, d, c) {
  const lista = d.strumenti.filter(([id]) => EQUIPMENT[id]);
  const attive = foglio(root, 'Dispensa™', lista, 'Nessun ritrovamento');
  attive.classList.add('attrezziAlba');
  for (const [id, grado, inUso] of lista) {
    const w = EQUIPMENT[id];
    const el = document.createElement('div'),
      t = document.createElement('span'),
      a = document.createElement('canvas');
    t.textContent = w.name;
    el.className = 'attrezzoAlba';
    el.classList.toggle('passato', !inUso);
    el.title = inUso ? 'Equipaggiata' : 'Usata nella partita';
    el.style.setProperty('--colore', RARITIES[grado || w.rarity]?.color || '#aec5ab');
    el.append(a, t);
    attive.append(el);
    provino(a, w, c?.diary?.scheda(id)?.variante ?? 0, 1);
  }
  if (d.alleati.length) {
    const amici = foglio(root, 'Boscaioli', d.alleati, '');
    for (const id of d.alleati) {
      const v = NOMI[id];
      if (!v) continue;
      const e = document.createElement('div');
      e.className = 'sigilloAlba amicoAlba';
      const f = document.createElement('img');
      f.src = ritratto(id);
      f.alt = '';
      e.append(f, v.nome);
      e.style.setProperty('--colore', RARITIES[v.grado].color);
      amici.append(e);
    }
  }
  const sin = d.sinergie.map((k) => COMBINAZIONI.find((q) => q.id === k)).filter(Boolean);
  const ab = foglio(root, 'Sinergie', sin, 'Nessuna combinazione attiva');
  for (const v of sin) distintivo(ab, v);
  const voluti = d.poteri;
  const fin = foglio(root, 'Potenziamenti', voluti, 'Nessuna carta scelta');
  for (const [id, n] of voluti) {
    const v = CARDS[id];
    if (v) distintivo(fin, v, n, v.detail(n));
  }
  const ogg = foglio(
    root,
    'Cimeli e acquisti',
    [...d.oggettiUsati, ...d.acquisti],
    'Nessun cimelio o acquisto',
  );
  for (const [k, v] of d.oggettiUsati) distintivo(ogg, OGGETTI[k], v);
  for (const [k, v] of d.acquisti)
    distintivo(
      ogg,
      [...PRODUCTS, ...cooperativi].find((o) => o.id === k),
      v,
    );
}
export function rapporto(root, d, c, { online = false, valido = true } = {}) {
  const { record, nuovi } = personali(d, online, valido);
  root.replaceChildren();
  root.classList.add('rapportoAlba');
  const colonna = document.createElement('div'),
    build = document.createElement('div');
  colonna.className = 'sintesiAlba';
  build.className = 'assettoAlba';
  root.append(colonna, build);
  const header = document.createElement('div');
  header.className = 'occhielloAlba';
  header.textContent =
    (online ? 'Cooperativa' : 'In solitaria') +
    '    /    ' +
    (valido ? (nuovi.size ? 'Nuovi record   ' + nuovi.size : 'Record personali') : 'Prova senza record');
  colonna.append(header);
  const elenco = document.createElement('div');
  elenco.className = 'numeriAlba';
  for (const k of classifiche) {
    const el = document.createElement('div');
    el.className = 'misuraAlba';
    el.classList.toggle('migliore', nuovi.has(k));
    const l = document.createElement('span');
    l.textContent = titoli[k];
    const a = document.createElement('strong');
    a.textContent = leggi(k, d[k] || 0);
    const e = document.createElement('small');
    e.textContent = nuovi.has(k) ? '◆  Record' : 'Max  ' + leggi(k, record[k]);
    el.append(l, a, e);
    elenco.append(el);
  }
  colonna.append(elenco);
  gruppo(build, d, c);
  root.scrollTop = 0;
}
