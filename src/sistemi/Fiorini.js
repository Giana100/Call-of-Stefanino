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
// Un Web Lock serializza i callback, ma il processo che subentra può
// vedere ancora la copia precedente di localStorage. Tenere l'ultima
// ricevuta nella stessa transazione usata per le due finestre permette
// di recuperarla anche prima della notifica "storage".
function sportello(fn, haLock) {
  return new Promise((resolve, reject) => {
    let req,
      annullata = false,
      esito;
    const negato = () => {
      if (annullata) return;
      annullata = true;
      if (!haLock) return reject(new Error('Archivio non disponibile'));
      try {
        resolve(fn());
      } catch (err) {
        reject(err);
      }
    };
    try {
      req = indexedDB.open(CHIAVE_FIORINI, 1);
    } catch {
      return negato();
    }
    req.onupgradeneeded = () => req.result.createObjectStore('sportello');
    req.onerror = req.onblocked = negato;
    req.onsuccess = () => {
      const db = req.result;
      if (annullata) return db.close();
      try {
        const tr = db.transaction('sportello', 'readwrite');
        const banco = tr.objectStore('sportello');
        tr.oncomplete = () => resolve(esito);
        // La ricevuta su localStorage è già definitiva se la copia di
        // sincronizzazione supera la quota disponibile in IndexedDB.
        tr.onabort = () => (esito === undefined ? reject(tr.error) : resolve(esito));
        const get = banco.get(0);
        get.onsuccess = () => {
          try {
            let copia;
            esito = fn(get.result, (x) => {
              copia = x;
            });
            if (copia) banco.put(copia, 0);
          } catch (err) {
            if (esito === undefined) reject(err);
            else resolve(esito);
          }
        };
      } catch (err) {
        reject(err);
      } finally {
        db.close();
      }
    };
  });
}
async function esclusiva(fn) {
  if (typeof window === 'undefined') return fn();
  if (navigator.locks?.request) return navigator.locks.request(CHIAVE_FIORINI, () => sportello(fn, true));
  return sportello(fn, false);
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
  aggiorna(ultima) {
    try {
      this.diario.allineaCollezione();
      const { store, data } = this.diario;
      const raw = store.getItem(CHIAVE_FIORINI);
      let x = raw == null ? iniziale() : JSON.parse(raw);
      if (!convalida(x)) throw new Error('Registro incompatibile');
      // Un registro più vecchio non deve mai sostituire una vendita
      // già completata con un browser che aveva IndexedDB disabilitato.
      if (
        convalida(ultima) &&
        (!x.ritirato || ultima.ritirato) &&
        x.acquisti.every((k) => ultima.acquisti.includes(k)) &&
        (ultima.acquisti.length > x.acquisti.length || (ultima.ritirato && !x.ritirato))
      )
        x = ultima;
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
      return await esclusiva((ultima, copia) => {
        if (!this.aggiorna(ultima)) return 'memoria';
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
        copia?.(x);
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
