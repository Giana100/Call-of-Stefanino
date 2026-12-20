import { Fiorini } from './Fiorini.js';
import { precedenti } from '../brigata/Registro.js';
const traduci = (key) => (Object.hasOwn(precedenti, key) ? precedenti[key] : key);
import { EQUIPMENT, PRODUCTS_BY_ID, STARTERS, GIORNO } from './Dispensa.js';
// Le edizioni 13E e 13F avevano accorpato alcune ricette storiche.
// Alla prima apertura restituiamo entrambe senza duplicare le statistiche.
const ereditati = [
  ['fionda', 'ceci'],
  ['viola', 'gorgonzola'],
  ['chianti', 'lambrusco'],
  ['balestra', 'grissini'],
  ['brodo', 'lampredotto'],
];
const prodotto = (key) => Object.hasOwn(PRODUCTS_BY_ID, key);
const intero = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const KEY = 'luco.diario.1';
const empty = () => ({
  games: 0,
  survival: 0,
  level: 1,
  kills: 0,
  bosses: 0,
  combo: 0,
  earned: 0,
  minutes: 0,
  events: 0,
  dayKit: -1,
  equipment: [],
  prodotti: {},
  edizione: 0,
  ultimaPartita: 0,
  contatori: {},
  evolutions: [],
  achievements: [],
  places: [],
  secrets: [],
  ricordi: [],
  bestiary: [],
});
export const MILESTONES = [
  ['prima', 'Primo turno', (d) => d.kills >= 1],
  ['cinque', 'Suona la quinta', (d) => d.bosses >= 1],
  ['venti', 'L’ultima corriera', (d) => d.survival >= 900],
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
      this.copia = this.store.getItem(KEY);
      const raw = JSON.parse(this.copia ?? 'null');
      for (const k in this.data) {
        const v = raw?.[k];
        if (k === 'contatori') {
          for (const [id, pair] of Object.entries(v ?? {})) {
            if (!Array.isArray(pair) || !Number.isInteger(+id) || !EQUIPMENT[+id]) continue;
            this.data.contatori[+id] = [intero(pair[0]), intero(pair[1])];
          }
        } else if (k === 'prodotti') {
          for (const [key, stats] of Object.entries(v ?? {})) {
            const p = traduci(key);
            if (prodotto(p))
              this.data.prodotti[p] = {
                usi: intero(stats?.usi),
                eliminati: intero(stats?.eliminati),
                variante: intero(stats?.variante) % 10,
              };
          }
        } else if (Array.isArray(this.data[k])) {
          if (Array.isArray(v))
            this.data[k] = [...new Set(v.filter((x) => typeof x === 'string' && x.length < 98))];
        } else if (Number.isFinite(v) && v >= 0) this.data[k] = v;
      }
    } catch {}
    if (this.data.dayKit === 1) {
      this.data.dayKit = GIORNO[0];
      this.dirty = true;
    }
    const keys = this.data.equipment;
    const presenti = new Set(keys.map(traduci).filter(prodotto));
    if (this.data.edizione < 14) {
      for (const [storica, nuova] of ereditati) {
        if (presenti.has(storica) || presenti.has(nuova)) {
          presenti.add(storica);
          presenti.add(nuova);
        }
      }
    }
    this.data.equipment = [...presenti];
    if (this.data.equipment.some((k, i) => k !== keys[i]) || keys.length !== this.data.equipment.length)
      this.dirty = true;
    this.fiorini = new Fiorini(this);
  }
  importa(prima) {
    const d = this.data;
    for (const id of [...GIORNO, ...STARTERS, ...(prima?.found || [])]) {
      const a = EQUIPMENT[id];
      if (Number.isInteger(id) && a && !a.oneUse) this.add('equipment', a.key);
    }
    if (d.edizione < 13) {
      const id = prima?.current;
      if (d.dayKit === -1 && Number.isInteger(id) && prima.found.includes(id) && !EQUIPMENT[id]?.oneUse)
        d.dayKit = id;
      if (d.dayKit !== -1) {
        const vecchia = ereditati.find(
          ([a, b]) => PRODUCTS_BY_ID[b].id === d.dayKit && d.equipment.includes(a),
        );
        if (vecchia) d.dayKit = PRODUCTS_BY_ID[vecchia[0]].id;
      }
      d.edizione = 13;
      this.dirty = true;
    }
    if (d.edizione === 13) {
      d.edizione = 14;
      this.dirty = true;
    }
    if (
      d.dayKit !== -1 &&
      (!Number.isInteger(d.dayKit) ||
        EQUIPMENT[d.dayKit]?.oneUse ||
        !d.equipment.includes(EQUIPMENT[d.dayKit]?.key))
    ) {
      d.dayKit = -1;
      this.dirty = true;
    }
    this.save();
  }
  scheda(id) {
    const k = EQUIPMENT[id]?.key;
    if (!k) return;
    return (this.data.prodotti[k] ??= { usi: 0, eliminati: 0, variante: 0 });
  }
  conta(id, campo, n = 1) {
    if ((campo !== 'usi' && campo !== 'eliminati') || !intero(n)) return;
    const p = this.scheda(id);
    if (!p) return;
    p[campo] += n;
    this.dirty = true;
  }
  ricevi(partita, conteggi) {
    const d = this.data;
    if (partita !== d.ultimaPartita) {
      d.ultimaPartita = partita;
      d.contatori = {};
      this.dirty = true;
      this.prossimo = 0;
    }
    for (const [id, n] of Object.entries(conteggi)) {
      if (!Number.isInteger(+id) || !EQUIPMENT[+id]) continue;
      const old = (d.contatori[id] ??= [0, 0]);
      for (let i = 0; i < 2; i++)
        if (n[i] > old[i]) {
          this.conta(+id, i ? 'eliminati' : 'usi', n[i] - old[i]);
          old[i] = n[i];
        }
    }
    const ora = Date.now();
    if (this.dirty && ora >= (this.prossimo || 0)) {
      this.save();
      this.prossimo = ora + 4900;
    }
  }
  variante(id, n) {
    const p = this.scheda(id);
    if (!p || n !== intero(n) || n >= 10) return;
    p.variante = n;
    this.dirty = true;
    this.save();
  }
  add(key, value) {
    if (key === 'equipment' && !prodotto(value)) return false;
    const list = this.data[key];
    if (!Array.isArray(list) || typeof value !== 'string' || list.includes(value)) return false;
    list.push(value);
    this.dirty = true;
    return true;
  }
  carry(id) {
    if (!Number.isInteger(id) || !EQUIPMENT[id] || EQUIPMENT[id].oneUse) return false;
    try {
      this.allineaCollezione();
    } catch {
      return false;
    }
    const precedente = this.data.dayKit;
    this.data.dayKit = id;
    this.dirty = true;
    if (this.save(true)) return true;
    this.data.dayKit = precedente;
    return false;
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
  // Le schede condividono il profilo ma possono trovarsi in partite diverse.
  // Una scrittura automatica non può annullare una scelta esplicita più recente.
  // Uniamo gli sblocchi per chiave senza sommare due volte le entrate registrate.
  allineaCollezione(cambiaArma = false) {
    const copia = this.store?.getItem(KEY);
    if (!copia || copia === this.copia) return;
    const altro = JSON.parse(copia);
    if (!altro || typeof altro !== 'object') return;
    const d = this.data;
    for (const campo of ['equipment', 'ricordi']) {
      if (!Array.isArray(altro[campo])) continue;
      for (const k of altro[campo]) {
        if (typeof k === 'string' && k.length < 98) this.add(campo, campo === 'equipment' ? traduci(k) : k);
      }
    }
    d.earned = Math.max(d.earned, intero(altro.earned));
    const id = altro.dayKit;
    if (
      !cambiaArma &&
      Number.isInteger(id) &&
      EQUIPMENT[id] &&
      !EQUIPMENT[id].oneUse &&
      d.equipment.includes(EQUIPMENT[id].key)
    )
      d.dayKit = id;
    this.copia = copia;
  }
  save(cambiaArma = false) {
    if (!this.dirty) return;
    try {
      this.allineaCollezione(cambiaArma);
    } catch {
      return false;
    }
    for (const [key, name, when] of MILESTONES)
      if (when(this.data) && this.add('achievements', key)) this.notify('achievement', { name, key });
    try {
      const dati = JSON.stringify(this.data);
      this.store?.setItem(KEY, dati);
      this.copia = dati;
      this.dirty = false;
      return true;
    } catch {
      return false;
    }
  }
}
