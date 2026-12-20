import { ricordi } from '../paese/Atlante.js';
import { PRODUCTS_BY_ID, foodUnlocked } from './Dispensa.js';

// Prezzi dell'edizione 1. I totali derivano dalle ricevute uniche, non da
// eventi cumulati dal client o da un saldo trasmesso durante la partita.
export const COFANETTO = 120,
  CIMELIO = 30,
  CAMBIO = 50;
export const LISTA = [
  ['tortello', 75],
  ['cantucci', 55],
  ['mattarello', 65],
  ['chianti', 90],
  ['tornio', 110],
  ['cinghiale', 130],
  ['pinguino', 150],
  ['meganavi', 185],
].map(([key, prezzo]) => ({ arma: PRODUCTS_BY_ID[key], prezzo }));
const iniziale = () => ({ v: 1, ritirato: false, guadagni: 0, cimeli: [], acquisti: [] });
export const CHIAVE_FIORINI = 'luco.fiorini.1';
const ids = ricordi.map((q) => q.id);
function validi(arr, accetta) {
  return Array.isArray(arr) && arr.length === new Set(arr).size && arr.every(accetta);
}
function convalida(x) {
  return (
    x?.v === 1 &&
    typeof x.ritirato === 'boolean' &&
    Number.isSafeInteger(x.guadagni) &&
    x.guadagni >= 0 &&
    validi(x.acquisti, (k) => LISTA.some((r) => r.arma.key === k)) &&
    validi(x.cimeli, (k) => ids.includes(k)) &&
    saldo(x) >= 0
  );
}
function saldo(r) {
  return (
    (r.ritirato ? COFANETTO : 0) +
    CIMELIO * r.cimeli.length +
    Math.floor(r.guadagni / CAMBIO) -
    LISTA.reduce((s, p) => s + (r.acquisti.includes(p.arma.key) ? p.prezzo : 0), 0)
  );
}
// Le schede dello stesso sito possono operare in contemporanea. Dove manca
// Web Locks una transazione readwrite su una chiave comune serializza la
// sezione sincrona di lettura, validazione e scrittura della singola ricevuta.
async function esclusiva(fn) {
  if (typeof window === 'undefined') return fn();
  if (navigator.locks?.request) return navigator.locks.request(CHIAVE_FIORINI, fn);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(CHIAVE_FIORINI, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('sportello');
    let annullata = false;
    req.onerror = req.onblocked = () => {
      annullata = true;
      reject(new Error('Archivio non disponibile'));
    };
    req.onsuccess = () => {
      const db = req.result;
      if (annullata) return db.close();
      try {
        const tr = db.transaction('sportello', 'readwrite');
        tr.onabort = () => reject(tr.error);
        tr.objectStore('sportello').get(0).onsuccess = () => {
          try {
            resolve(fn());
          } catch (err) {
            reject(err);
          }
        };
      } catch (e) {
        reject(e);
      } finally {
        db.close();
      }
    };
  });
}
export class Fiorini {
  constructor(diario) {
    this.diario = diario;
    this.registro = iniziale();
    this.aggiorna();
  }
  get saldo() {
    return saldo(this.registro);
  }
  posseduta(key) {
    return this.registro.acquisti.includes(key);
  }
  importa(x) {
    this.registro = x;
    for (const k of x.acquisti) this.diario.add('equipment', k);
    for (const k of x.cimeli) this.diario.add('ricordi', k);
  }
  aggiorna() {
    try {
      this.diario.allineaCollezione();
      const { store, data } = this.diario;
      const raw = store.getItem(CHIAVE_FIORINI);
      const x = raw == null ? iniziale() : JSON.parse(raw);
      if (!convalida(x)) throw new Error('Registro incompatibile');
      x.cimeli = ids.filter((id) => x.cimeli.includes(id) || data.ricordi.includes(id));
      if (Number.isSafeInteger(data.earned)) x.guadagni = Math.max(x.guadagni, data.earned);
      this.importa(x);
      this.disponibile = true;
    } catch {
      this.disponibile = false;
    }
    return this.disponibile;
  }
  async registra(operazione, id, prezzo) {
    try {
      return await esclusiva(() => {
        if (!this.aggiorna()) return 'memoria';
        const x = { ...this.registro };
        if (operazione === 'ritira') {
          if (x.ritirato) return 'ritirato';
          x.ritirato = true;
        } else if (operazione === 'compra') {
          const p = LISTA.find((b) => b.arma.id === id);
          if (!p || prezzo !== p.prezzo) return 'assente';
          if (this.posseduta(p.arma.key) || foodUnlocked(this.diario, id)) return 'presente';
          if (this.saldo < p.prezzo) return 'fondi';
          x.acquisti = [...x.acquisti, p.arma.key];
        } else return 'assente';
        // Scrittura atomica prima di sbloccare la ricetta. Se il secondo
        // archivio è pieno, importa() la recupera dalla ricevuta all'avvio.
        this.diario.store.setItem(CHIAVE_FIORINI, JSON.stringify(x));
        this.importa(x);
        this.diario.save();
        return 'ok';
      });
    } catch {
      this.disponibile = false;
      return 'memoria';
    }
  }
}
