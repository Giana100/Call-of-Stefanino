import { elenco } from './Scelta.js';
import { unisciPBR } from './Strati.js';
import { deposito, scarica, spazio } from './archivio.js';
import { HD, apriBoscaioli } from '../boscaioli/Officina.js';

const respiro = () =>
  new Promise((done) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(done, { timeout: 125 });
    else setTimeout(done, 37);
  });
const mb = (n) => (n / 1e6).toFixed(1).replace('.', ',');
export class Dettagli {
  constructor(avvio, engine, opt) {
    this.a = avvio;
    this.e = engine;
    this.opt = opt;
    this.ui = document.querySelector('#finitureAvvio');
    this.serial = 0;
    this.ciclo = null;
    this.traffico = 0;
    this.numero = 0;
  }
  programma(delay = 320) {
    if (!this.a.manifest || !this.a.basi) return;
    this.serial++;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.lavora(), delay);
  }
  get target() {
    const piano = elenco(this.a.manifest, this.opt, this.a.cap.limite);
    return {
      piano,
      px: Math.min(piano.px, this.e.video.fascia != null ? this.e.video.worldTextures : piano.px),
    };
  }
  async lavora() {
    if (this.ciclo) return;
    const n = this.serial;
    this.ciclo = this.scarica(n);
    try {
      await this.ciclo;
    } catch (err) {
      // Restano giocabili gli asset di base anche perdendo la connessione.
      if (this.a.stats.espansione) this.a.stats.espansione.errore = err.message;
      this.ui.textContent = 'Dettagli di base';
      clearTimeout(this.avviso);
      this.avviso = setTimeout(() => this.mostra(false), 3500);
    } finally {
      this.ciclo = null;
      if (n !== this.serial) this.programma();
    }
  }
  mostra(stato) {
    this.ui.hidden = !stato;
    this.ui.parentElement.classList.toggle('aggiunte', stato);
  }
  async scarica(n) {
    const { a, e } = this;
    const pbr = e.pbr;
    const { px, piano } = this.target;
    // Il cambio profilo non tocca la mappa in corso. Il nuovo atlante
    // geografico viene usato al prossimo caricamento.
    const preferito = elenco(a.manifest, this.opt, px);
    const lista = preferito.tutto.filter((f) =>
      f.name === 'vicini'
        ? !HD() && piano.hd
        : f.name.startsWith('pbr/') &&
          !pbr.info.error &&
          pbr.larghezza(f.name) < Math.min(px, a.lati.get(f.name)),
    );
    if (!lista.length) {
      this.mostra(false);
      return;
    }
    const stats = (a.stats.espansione = {
      inizio: performance.now(),
      totale: lista.length,
      pronti: 0,
      rete: 0,
      cache: 0,
      finita: false,
      peso: lista.reduce((v, x) => v + x.size, 0),
    });
    if (navigator.onLine === false) {
      stats.errore = 'Offline';
      return;
    }
    clearTimeout(this.avviso);
    this.mostra(true);
    let decoder,
      letti = 0;
    const scrivi = (prossimi = 0) => {
      const quota = Math.min(99, Math.floor(((letti + prossimi) * 100) / stats.peso));
      this.ui.textContent = 'Dettagli ' + quota + '%';
      const tempo = Math.max(0.001, (performance.now() - stats.inizio) / 1000);
      const rate = (stats.rete + prossimi) / tempo;
      this.ui.title =
        mb(letti + prossimi) +
        ' / ' +
        mb(stats.peso) +
        ' MB · ' +
        mb(rate) +
        ' MB/s' +
        (rate ? ' · ~ ' + Math.round((stats.peso - letti - prossimi) / rate) + ' s' : '');
    };
    scrivi();
    try {
      // Gruppi piccoli per limitare contemporaneamente traffico, heap e stallo
      // della GPU. Niente richieste aggiuntive con il pacchetto completo.
      while (lista.length && n === this.serial) {
        const files = lista.splice(0, 3);
        const [cache, free] = await Promise.all([deposito(), spazio()]);
        const t = {};
        const buffers = await scarica({
          cache,
          free,
          files,
          block: a.manifest.block,
          conserva: a.conserva,
          limit: 2,
          stats: t,
          update: () => scrivi(t.downloaded || 0),
        });
        this.traffico += t.network;
        stats.rete += t.network;
        stats.cache += t.cache;
        for (const f of files) {
          if (n !== this.serial) return;
          await respiro();
          if (n !== this.serial) return;
          const key = f.name;
          if (key === 'vicini') await apriBoscaioli(buffers.get(key));
          else {
            decoder ??= await pbr.apri();
            if (decoder) await decoder.aggiorna(key, unisciPBR(a.basi.get(key), buffers.get(key)), px);
          }
          buffers.delete(key);
          stats.pronti++;
          letti += f.size;
          scrivi();
        }
      }
      stats.finita = stats.pronti === stats.totale;
      stats.ms = Math.round(performance.now() - stats.inizio);
      this.mostra(false);
    } finally {
      decoder?.chiudi();
    }
  }
}
