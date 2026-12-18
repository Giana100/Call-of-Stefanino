import { ricordi } from './Atlante.js';
import { COFANETTO, CAMBIO, CIMELIO, LISTA, CHIAVE_FIORINI } from '../sistemi/Fiorini.js';
import { foodUnlocked, GIORNO } from '../sistemi/Dispensa.js';
import { provino } from '../dispensa/Provino.js';

const numero = (n) => String(n).padStart(2, '0');
const problemi = {
  memoria: 'Salvataggio non disponibile. Controlla lo spazio e i permessi del browser.',
  presente: 'Questa ricetta è già tua. Nessun addebito.',
  ritirato: 'Hai già riscosso la dote.',
  fondi: 'Fiorini insufficienti.',
  assente: 'Listino cambiato. Seleziona di nuovo la ricetta.',
};
const moneta = `<svg class="fiorino" viewBox="0 0 66 66" aria-hidden="true">
  <circle cx="33" cy="33" r="31"/><circle cx="33" cy="33" r="26" stroke-dasharray="1 4"/>
  <path fill="currentColor" stroke="none" d="M33 10C21 26 34 27 31 39 27 15 6 24 18 36 17 29 25 26 28 39H22V42H28L22 48 30 46 33 54 36 46 44 48 38 42H44V39H38C41 26 49 29 48 36 60 24 39 15 35 39 32 27 45 26 33 10"/>
  </svg>`;
export class Sportello {
  constructor(gui) {
    this.gui = gui;
    this.c = gui.ctx;
    this.pane = gui.pane;
    this.f = this.c.diary.fiorini;
    this.indice = 0;
    this.visita = 0;
    window.addEventListener('storage', (e) => {
      if ((e.key === CHIAVE_FIORINI || e.key === null) && !this.attesa) {
        this.f.aggiorna();
        if (this.attivo()) {
          this.conferma = false;
          this.disegna('Saldo aggiornato da un’altra scheda.');
        }
      }
    });
  }
  attivo() {
    return this.gui.page === 'banco' && !this.pane.hidden;
  }
  apri(id) {
    this.visita++;
    this.cassa = id === 'officina';
    this.f.aggiorna();
    this.conferma = false;
    this.c.foley.chord(this.cassa ? 0.71 : 0.62, [1, 1.5, 2.01]);
    this.disegna();
  }
  tasto(codice) {
    if (this.attesa || !this.cassa) return;
    const k = Number(codice.match(/^(?:Digit|Numpad)([1-8])$/)?.[1]);
    const dir = ['ArrowDown', 'ArrowRight'].includes(codice)
      ? 1
      : ['ArrowUp', 'ArrowLeft'].includes(codice)
        ? -1
        : 0;
    if (k || dir) this.azione('ricetta-' + (k ? k - 1 : (this.indice + dir + LISTA.length) % LISTA.length));
  }
  async azione(a) {
    if (!this.attivo() || this.attesa) return;
    const f = this.f,
      c = this.c;
    if (!c.run || c.run.ended || c.run.hp <= 0 || (c.coop && c.coop.me?.life !== 'up')) return;
    if (this.cassa && /^ricetta-[0-7]$/.test(a)) {
      this.conferma = false;
      this.indice = Number(a.slice(-1));
      this.disegna('', a);
      return;
    }
    const { arma: w, prezzo } = LISTA[this.indice];
    if (this.cassa && a === 'scegli') {
      this.conferma = true;
      this.disegna('', 'annulla');
      return;
    }
    if (this.cassa && a === 'annulla') {
      this.conferma = false;
      this.disegna('', 'scegli');
      return;
    }
    if (this.cassa && a === 'dotazione' && foodUnlocked(c.diary, w.id)) {
      const ok = f.disponibile && c.diary.carry(w.id);
      if (ok) c.foley.play('switch');
      this.disegna(ok ? 'Equipaggiata per la prossima esplorazione.' : problemi.memoria, 'leave');
      return;
    }
    const timbro = this.visita;
    const compra = this.cassa && this.conferma && a === 'conferma-' + w.id;
    if (!compra && (this.cassa || a !== 'ritira')) return;
    this.conferma = false;
    this.attesa = true;
    const r = await f.registra(compra ? 'compra' : 'ritira', w.id, prezzo);
    this.attesa = false;
    if (!this.attivo() || timbro !== this.visita) return;
    if (r === 'ok') c.foley.chord(1.22, [1, 1.25, 1.5, 2]);
    this.disegna(
      r === 'ok'
        ? compra
          ? `Acquisto salvato  ·  −${prezzo} fiorini`
          : `Dote riscossa  ·  +${COFANETTO} fiorini`
        : problemi[r],
      compra ? 'dotazione' : 'leave',
    );
  }
  stato(w) {
    const d = this.c.diary;
    const sbloccata = foodUnlocked(d, w.id),
      comprata = this.f.posseduta(w.key);
    const scelta = (d.data.dayKit === -1 ? GIORNO[0] : d.data.dayKit) === w.id;
    return {
      sbloccata,
      comprata,
      scelta,
      testo: scelta ? 'Equipaggiata' : comprata ? 'Posseduta' : sbloccata ? 'Sbloccata' : '',
    };
  }
  disegna(messaggio = '', focus) {
    const f = this.f;
    const nonSalva = !f.disponibile;
    const coop = this.c.coop;
    const scroll = this.pane.querySelector('.lotti')?.scrollLeft ?? 0;
    this.pane.innerHTML = `<section class="fiera ${this.cassa ? 'negozio' : 'legatoria'}" role="dialog" aria-modal="true" aria-labelledby="titoloBanco">
      <div class="testata-banco">
        <div><small>${this.cassa ? 'Il Cambio  /  Officina' : 'Carte di Luco  /  Legatoria'}</small>
        <h2 id="titoloBanco">${this.cassa ? 'Armeria <span>Dispensa</span>' : 'Il cofanetto'}</h2></div>
        <div class="monete">${moneta}<strong id="saldo">${nonSalva ? '–' : f.saldo}</strong>Fiorini</div>
        <button data-do="leave" aria-label="Riprendi la partita" title="Esc · Riprendi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4L20 20M4 20L20 4"/></svg></button>
      </div>
      <div class="scontrino" role="status" ${messaggio || nonSalva ? '' : 'hidden'}>${nonSalva ? problemi.memoria : messaggio}</div>
      ${this.cassa ? this.ricette() : this.dote()}
      <div class="fine-banco">
        <div><b>${coop ? 'Partita in corso · In co-op il tempo scorre' : 'Profilo locale'}</b>
          <p>${coop ? '' : 'Salvataggio solo in questo browser, sullo stesso sito o file. '}Le scelte valgono dalla prossima esplorazione. Lo zaino attuale resta invariato.${coop ? ' Acquisti salvati in questo browser e sito.' : ''}</p>
        </div>
        <button data-do="leave"><kbd>Esc</kbd> Riprendi</button>
      </div>
    </section>`;
    if (this.cassa) {
      const { arma } = LISTA[this.indice];
      provino(
        this.pane.querySelector('.incisione canvas'),
        arma,
        this.c.diary.data.prodotti[arma.key]?.variante ?? 0,
        coop ? 1 : 2,
      );
      this.pane.querySelector('.lotti').scrollLeft = scroll;
    }
    const sel = (a) => this.pane.querySelector('[data-do="' + a + '"]:not(:disabled)');
    const btn = sel(focus) ?? sel(this.cassa ? 'ricetta-' + this.indice : 'ritira') ?? sel('leave');
    // panel() rende visibile l'overlay solo dopo aver preparato il contenuto.
    queueMicrotask(() => {
      if (!btn.isConnected || !this.attivo()) return;
      btn.focus({ preventScroll: true });
      if (focus?.startsWith('ricetta-')) btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  dote() {
    const f = this.f,
      r = f.registro;
    return `<div class="dote">
        <article>
          <small>Una volta per profilo</small>
          <div>${moneta}${COFANETTO} <span>fiorini</span></div>
          <p>La tua dote per l’armeria. Cercala sul banco dell’officina <b>Il Cambio</b>, accanto alla bicicletta.</p>
          <button data-do="ritira" class="incassa" ${r.ritirato || !f.disponibile ? 'disabled' : ''}>${r.ritirato ? 'Dote già ritirata' : 'Ritira ' + COFANETTO + ' fiorini'}</button>
        </article>
        <aside><small>Cimeli   /   ${r.cimeli.length} di ${ricordi.length}</small>
        ${ricordi.map((o, i) => `<div><span>${numero(i + 1)}</span> ${o.ricordo} <strong>${r.cimeli.includes(o.id) ? '✓' : '—'}</strong></div>`).join('')}
        <p>${CIMELIO} fiorini per ogni nuovo cimelio e un fiorino ogni ${CAMBIO} Stefanini guadagnati nel diario.</p>
        </aside>
      </div>`;
  }
  ricette() {
    const f = this.f,
      { arma: w, prezzo } = LISTA[this.indice];
    const stato = this.stato(w);
    const disponibile = f.saldo >= prezzo;
    const elenco = LISTA.map(({ arma, prezzo: p }, i) => {
      const { testo } = this.stato(arma);
      return `<button data-do="ricetta-${i}" aria-pressed="${i === this.indice}">
      <span>${numero(i + 1)}</span><b>${arma.name}</b>
      <em>${testo || p + ' ƒ'}</em></button>`;
    }).join('');
    const etichetta = stato.sbloccata
      ? (stato.comprata ? 'Posseduta' : 'Sbloccata') + (stato.scelta ? '   /   Equipaggiata' : '')
      : 'Prezzo   /   ' + prezzo + ' fiorini';
    const bloccato = !f.disponibile || (!stato.sbloccata && !disponibile);
    return `<div class="vendita">
      <div class="lotti" aria-label="Ricette in vendita">${elenco}</div>
      <article>
        <div class="lotto"><span>N° ${numero(w.number)}  /  ${w.family}</span><b>${w.batch}</b></div>
        <div class="incisione"><canvas aria-label="Modello di ${w.name}"></canvas></div>
        <div class="carta">
          <small>${etichetta}</small>
          <h3>${w.name}</h3>
          <p>${this.conferma ? `Spendendo ${prezzo} fiorini te ne resteranno ${f.saldo - prezzo}.` : w.description}</p>
        </div>
        <div class="spesa">
        ${
          stato.sbloccata
            ? `<button class="incassa" data-do="dotazione" ${stato.scelta || bloccato ? 'disabled' : ''}>${stato.scelta ? 'Equipaggiata per il giorno' : 'Equipaggia per il giorno'}</button>`
            : this.conferma
              ? `<button class="incassa" data-do="conferma-${w.id}">Conferma  ·  ${prezzo} fiorini</button><button data-do="annulla">Annulla</button>`
              : `<button class="incassa" data-do="scegli" ${bloccato ? 'disabled' : ''}>${!disponibile ? 'Mancano ' + (prezzo - f.saldo) + ' fiorini' : 'Acquista  ·  ' + prezzo + ' fiorini'}</button>`
        }
        </div>
        <p class="guidaF">${!f.registro.ritirato ? 'Ritira ' + COFANETTO + ' fiorini nel cofanetto di Carte di Luco.' : `+${CIMELIO} per cimelio  ·  +1 ogni ${CAMBIO} Stefanini guadagnati`}</p>
      </article>
    </div>`;
  }
}
