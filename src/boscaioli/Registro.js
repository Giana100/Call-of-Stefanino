import { BOSCAIOLI, NOMI } from './Nomi.js';
const CHIAVE = 'luco.boscaioli.1';
const n = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
const righe = [
  ['Primo taglio', 1],
  ['Tavolo da sei', 6],
  ['Tutta la compagnia', BOSCAIOLI.length],
];
export class Registro {
  constructor(storage) {
    this.valori = {};
    this.ultimi = {};
    this.spunte = [];
    this.conto = 0;
    this.salvato = true;
    this.modificato = false;
    try {
      this.storage = storage || globalThis.localStorage;
      const d = JSON.parse(this.storage.getItem(CHIAVE) || '{}');
      this.ultimi = d.ultimi || {};
      for (const a of BOSCAIOLI) {
        const v = d.valori?.[a.id];
        if (!v?.incontri) continue;
        this.valori[a.id] = Object.fromEntries(
          ['incontri', 'decimi', 'uccisi', 'rianimati', 'frasi', 'variante', 'assunti'].map((k) => [
            k,
            n(v[k]),
          ]),
        );
      }
    } catch {
      this.salvato = false;
    }
    this.traguardi();
  }
  scheda(id) {
    return this.valori[id];
  }
  get totale() {
    return Object.keys(this.valori).length;
  }
  variante(id) {
    return this.scheda(id)?.variante || 0;
  }
  get attivi() {
    return Object.fromEntries(
      Object.entries(this.valori)
        .map(([k, v]) => [k, v.variante])
        .filter(([, q]) => q),
    );
  }
  cambia(id, v) {
    if (!this.valori[id] || ![0, 1, 2].includes(v)) return;
    this.valori[id].variante = v;
    this.modificato = true;
    this.salva();
  }
  traguardi() {
    this.spunte = righe.map(([nome, n]) => ({ nome, n, ok: this.totale >= n }));
  }
  aggiungi(seed, o, osservatore) {
    if (!NOMI[o.id] || !o.visti.has(osservatore)) return;
    const q = (this.valori[o.id] ??= {
      incontri: 0,
      decimi: 0,
      uccisi: 0,
      rianimati: 0,
      frasi: 0,
      variante: 0,
      assunti: 0,
    });
    const key = [seed, o.serial, o.id].join('-'),
      u = this.ultimi[key];
    const vals = [Math.round(o.tempoSquadra * 10), o.uccisi, o.rianimati, +(o.totale > 0)].map(n);
    if (!u) {
      q.incontri++;
      const keys = Object.keys(this.ultimi);
      if (keys.length >= 140) delete this.ultimi[keys[0]];
    }
    let differenza = false;
    for (const [i, k] of ['decimi', 'uccisi', 'rianimati', 'assunti'].entries()) {
      const prima = n(u?.[i]);
      vals[i] = Math.max(prima, vals[i]);
      const d = vals[i] - prima;
      if (!d) continue;
      q[k] += d;
      differenza = true;
    }
    const t = q.frasi | (o.frasi & 15) | 1;
    if (!u || differenza || t !== q.frasi) {
      this.ultimi[key] = vals;
      q.frasi = t;
      this.modificato = true;
    }
    if (u || q.incontri !== 1) return;
    this.traguardi();
    this.salva();
    return this.spunte.find((v) => v.n === this.totale)?.nome || 'Nuovo ritratto';
  }
  salva() {
    if (!this.modificato) return;
    try {
      this.storage.setItem(CHIAVE, JSON.stringify({ valori: this.valori, ultimi: this.ultimi }));
      this.salvato = true;
      this.modificato = false;
    } catch {
      this.salvato = false;
    }
  }
}
