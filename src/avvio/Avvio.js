import { Dettagli } from './Dettagli.js';
import { preparaPBR } from './Strati.js';
import { scegliAvvio, impronte } from './Scelta.js';
import { deposito, spazio, scarica } from './archivio.js';
import { preparaGeometria } from './lavoro.js';
import { PROTOCOLLO } from '../online/Protocollo.js';

const labels = [
  'Verifica aggiornamenti',
  'Verifica cache locale',
  'Download degli asset mancanti',
  'Preparazione della mappa',
  'Preparazione delle texture',
  'Preparazione delle animazioni',
  'Compilazione degli shader',
  'Preparazione della fisica',
  'Preparazione dell’intelligenza artificiale',
  'Sincronizzazione multiplayer',
  'Pronto per giocare',
];
// Punti per attività concluse. L'avanzamento interno a ogni fase viene
// dal lavoro misurato (byte, oggetti o passaggi), mai da un cronometro.
const soglie = [0, 2, 8, 60, 72, 78, 82, 93, 96, 98, 100, 100];
const quotes = [
  'Impastando le munizioni…',
  'Stagionando le armi leggendarie…',
  'Convincendo Stefanino a partecipare…',
  'Controllando la temperatura della mortadella…',
  'Caricando 47 kg di glutine…',
  'Verificando la disponibilità del Valeri…',
  'Compilando le bestemmie…',
  'Ottimizzando i cinghiali…',
  'Rimuovendo i canditi dal panettone…',
  'Richiedendo l’autorizzazione al Comune di Borgo San Lorenzo…',
];
const tips = [
  'Le scale portano sui tetti. Dall’alto puoi seguire i movimenti dell’orda.',
  'Con la mappa puoi trovare le botteghe aperte e segnare una destinazione.',
  'Tieni premuta la mira con la forma di parmigiano per parare.',
  'In cooperativa puoi segnalare un pericolo anche senza microfono.',
  'Usa i tombini per cercare una via di fuga sotto il paese.',
  'Una carta può completare una sinergia. Guarda le combinazioni nel diario.',
  'La pioggia modifica il terreno e la visibilità. Osserva i riflessi sulle strade.',
];
const el = (id) => document.getElementById(id);
const mb = (n) => ((n || 0) / 1e6).toFixed(1).replace('.', ',');
const put = (id, v) => {
  const node = el('attesa' + id);
  if (node.textContent !== v) node.textContent = v;
};
const pause = () =>
  new Promise((resolve) => {
    // Un timeout permette anche a una scheda in background di completare l'avvio.
    const timer = setTimeout(resolve, 82);
    requestAnimationFrame(() => {
      clearTimeout(timer);
      resolve();
    });
  });
async function presenza() {
  if (navigator.onLine === false) return;
  const stop = new AbortController(),
    timer = setTimeout(() => stop.abort(), 4700);
  try {
    const r = await fetch('presenze', { cache: 'no-store', signal: stop.signal });
    if (!r.ok) return;
    const info = await r.json();
    if (Number.isInteger(info.players) && info.players >= 0) {
      put('Rete', info.players + ' ' + (info.players === 1 ? 'giocatore connesso' : 'giocatori connessi'));
      return info;
    }
  } catch {
  } finally {
    clearTimeout(timer);
  }
}
export class Avvio {
  constructor(preferenze = {}) {
    this.preferenze = preferenze;
    this.overlay = el('attesa');
    this.host = document.querySelector('meta[name="luco-rete"]')?.content;
    this.stats = { steps: [], ready: false, phase: 1 };
    this.start = performance.now();
    this.percent = 0;
    this.present = null;
    this.update = this.update.bind(this);
    el('menu').inert = true;
    let quote = Math.floor(Math.random() * quotes.length),
      tip = Math.floor(Math.random() * tips.length);
    const rotate = () => {
      put('Messaggio', quotes[quote++ % quotes.length]);
      put('Consiglio', tips[tip++ % tips.length]);
    };
    rotate();
    this.interval = setInterval(rotate, 4200);
  }
  update(n, f = 0) {
    if (this.interrotto) return;
    const a = this.stats,
      idx = n - 1;
    if (n !== this.last) {
      this.last = n;
      const ms = performance.now() - this.start;
      if (a.steps.length) a.steps.at(-1).duration = Math.round(ms - a.steps.at(-1).start);
      a.steps.push({ stage: n, start: Math.round(ms) });
      a.phase = n;
      this.overlay.dataset.step = n;
      put('Indice', String(n).padStart(2, '0') + ' / 11');
      put(
        'Fase',
        n === 3 && (a.offline || !a.required)
          ? a.offline
            ? 'Lettura dell’archivio'
            : 'Risorse già disponibili'
          : labels[idx],
      );
    }
    const value = Math.min(
      n === 11 ? 100 : 99,
      Math.floor(soglie[idx] + (soglie[n] - soglie[idx]) * Math.max(0, Math.min(1, f))),
    );
    if (value > this.percent) {
      this.percent = value;
      put('Perc', value + '%');
      el('attesaBarra').style.setProperty('--n', value + '%');
      el('attesaBarra').setAttribute('aria-valuenow', value);
    }
    if (a.total) {
      const source = a.offline ? 'HTML autonomo' : a.reduced ? 'Cache ridotta' : a.source;
      put('Cache', source + ' · ' + mb(a.offline ? a.cache : a.cache + a.saved) + ' MB');
      put('Volume', mb(a.downloaded) + ' / ' + mb(a.required ?? a.total) + ' MB');
      const rate = n === 3 && a.elapsed > 0.04 ? a.network / a.elapsed : 0;
      put(
        'Rate',
        rate > 0 ? mb(rate) + ' MB/s' : n > 3 && a.network ? mb(a.network / a.elapsed) + ' MB/s' : '— MB/s',
      );
      const eta = rate > 0 ? Math.ceil((a.required - a.downloaded) / rate) : null;
      put(
        'Tempo',
        n > 3 || eta === 0
          ? 'Completato'
          : eta != null
            ? '~ ' + Math.floor(eta / 60) + ' min ' + (eta % 60) + ' s'
            : 'Calcolo…',
      );
      put('Stato', a.verified + ' / ' + a.files + ' blocchi · ' + mb(a.total) + ' MB');
    }
  }
  async fase(n) {
    if (this.interrotto) throw Error('Contesto grafico interrotto');
    this.update(n, 0);
    await pause();
  }
  async assets(opt, renderer) {
    await this.fase(1);
    const manifest = JSON.parse(el('manifesto').textContent);
    if (this.host && this.host !== manifest.version)
      throw Error('La versione di Luco è cambiata. Ricarica la pagina.');
    this.stats.version = manifest.version;
    const payload = el('payload');
    const embedded = payload.textContent.length ? JSON.parse(payload.textContent) : null;
    payload.remove();
    el('manifesto').remove();
    this.present = this.host ? presenza() : null;
    if (!this.host) put('Rete', embedded ? 'Gioco offline' : 'Gioco locale');
    await this.fase(2);
    const [cache, free] = embedded ? [null, Infinity] : await Promise.all([deposito(), spazio()]);
    let files = embedded || this.host ? manifest.web : manifest.statico;
    this.conserva = impronte(manifest);
    if (!embedded && this.host && manifest.ridotti) {
      const start = performance.now();
      const { modo, cap, piano } = await scegliAvvio({
        manifest,
        cache,
        free,
        opt,
        renderer,
        salvato: this.preferenze.salvato,
      });
      const pausa = performance.now() - start;
      this.start += pausa;
      this.manifest = manifest;
      this.lati = new Map(
        manifest.web
          .filter((f) => f.name.startsWith('pbr/'))
          .map((f) => [f.name, manifest.ridotti[1024].some((g) => g.name === f.name) ? 2048 : 1024]),
      );
      this.cap = cap;
      this.piano = piano;
      this.stats.scelta = {
        modo,
        pausa: Math.round(pausa),
        spazioLibero: free,
        atlante: piano.atlante,
        px: piano.px,
        ora: modo === 'tutto' ? piano.completo : piano.veloce,
        poi: modo === 'subito' ? piano.aggiunte.rete : 0,
      };
      this.preferenze.save?.();
      files = piano[modo];
      this.futuri = modo === 'subito' ? piano.dopo : [];
      if (pausa > 9000) this.present = presenza();
    }
    const buffers = await scarica({
      files,
      conserva: this.conserva,
      embedded,
      cache,
      free,
      block: manifest.block,
      stats: this.stats,
      update: this.update,
      limit: navigator.connection?.saveData ? 2 : 5,
    });
    await this.fase(4);
    const decoder = el('decoder');
    const source = decoder.textContent;
    decoder.remove();
    const data = await preparaGeometria(
      {
        mappa: buffers.get('mappa'),
        atlante: buffers.get('atlante'),
        settori: buffers.get('settori'),
        livelli: buffers.get('livelli'),
        formato: files[0].format,
        gzip: files[1].format === 'json.gz',
      },
      this.stats,
      source,
    );
    buffers.delete('mappa');
    buffers.delete('atlante');
    buffers.delete('settori');
    buffers.delete('livelli');
    this.update(4, 0.52);
    this.basi = preparaPBR(buffers);
    this.extra = buffers;
    return data;
  }
  async sync() {
    await this.fase(10);
    const info = await this.present;
    this.stats.players = info?.players ?? null;
    this.stats.online = !!info && info.v === PROTOCOLLO && info.version === this.stats.version;
    if (info && !this.stats.online) throw Error('Versione della squadra cambiata. Ricarica la pagina.');
    if (!info && this.host) put('Rete', 'Server non raggiungibile');
    await this.fase(11);
  }
  finish(engine, opt) {
    clearInterval(this.interval);
    this.overlay.hidden = true;
    el('menu').inert = false;
    const a = this.stats;
    a.ready = true;
    if (this.manifest) {
      this.dettagli = new Dettagli(this, engine, opt);
      if (this.futuri.length) this.dettagli.programma(120);
      addEventListener('online', () => this.dettagli.programma());
    }
    a.time = Math.round(performance.now() - this.start);
    if (typeof PerformanceObserver === 'function') {
      try {
        const monitor = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (
              /^https?:/.test(e.name) &&
              (/\/(?:assets|risorse)\//.test(e.name) || e.name.endsWith('/src/settori.json'))
            )
              a.late++;
          }
        });
        monitor.observe({ type: 'resource' });
      } catch {}
    }
  }
  fail() {
    clearInterval(this.interval);
    el('attesaRiprova').hidden = false;
    el('attesaRiprova').onclick = () => location.reload();
    put('Fase', 'Caricamento interrotto');
  }
}
