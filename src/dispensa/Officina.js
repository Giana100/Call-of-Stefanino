import { impostaLente } from './Mirino.js';
import { BancoOttico } from './BancoOttico.js';
import { LUCI, ANGOLI, LIVELLI } from './Set.js';
import { identita } from './Identita.js';
import { disegna } from './Etichetta.js';
import { FOOD } from '../sistemi/Dispensa.js';
import { VARIANTI } from './Ricette.js';

const elenco = FOOD.slice().sort((a, b) => a.number - b.number);
const livelli = [
  'Hero · Armeria',
  'Prima persona',
  'LOD 0 · Vicino',
  'LOD 1 · Medio',
  'LOD 2 · Lontano',
  'Oggetto a terra',
  'Inventario',
];
const cifra = (n) => n.toLocaleString('it-IT');
const numero = (n) => String(n).padStart(2, '0');
const disegni = {
  avanti: 'M9 5l7 7-7 7',
  indietro: 'M15 5l-7 7 7 7',
  chiudi: 'M5 5l14 14M19 5L5 19',
  centra: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 12h8M12 8v8',
  cubo: 'M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10',
  gioca: 'M6 4l14 8-14 8Z',
  pausa: 'M8 5v14M16 5v14',
  rifai: 'M4 3v6h6M4 9a9 9 0 1 1 1 9',
  ruota: 'M12 3v18M18 8q6 1 4 6t-18 0q-5-4 2-6M18 4l-3 4 3 4',
  cerca: 'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6',
  sole: 'M12 5V2M12 22v-3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
  espandi: 'M4 11V4h7M20 13v7h-7M4 4l5 5M20 20l-5-5',
};
const icona = (k) =>
  `<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${disegni[k]}"></path></svg>`;
const bottone = (k, label, ic = k) =>
  `<button type="button" data-k="${k}" title="${label}" aria-label="${label}">${icona(ic)}</button>`;
const scelta = (k, label, op) =>
  `<label class="dsCampo"><span>${label}</span><select data-k="${k}">${op.map((o, i) => `<option value="${i}">${o}</option>`).join('')}</select></label>`;
const segno = (k, label) =>
  `<button type="button" class="dsSpunta" data-k="${k}" aria-pressed="false"><i></i>${label}</button>`;
const modello = () => `
 <header>
   <div class="dsTitolo"><strong>DISPENSA<sup>™</sup></strong><small>STUDIO TECNICO</small></div>
   <div class="dsSfoglia">${bottone('indietro', 'Modello precedente')}<select data-k="articolo" aria-label="Articolo"></select>${bottone('avanti', 'Modello successivo')}</div>
   <div class="dsEsci"><small>ESC</small>${bottone('chiudi', 'Chiudi lo studio')}</div>
 </header>
 <div class="dsPiano" data-k="piano">
  <canvas data-k="canvas" aria-label="Modello ispezionabile in tre dimensioni" tabindex="0"></canvas>
  <div class="dsOttica" data-k="ottica" hidden></div>
  <div class="dsMisure" data-k="misure"><small data-k="divisione"></small><h2 data-k="titolo"></h2><span data-k="dati"></span></div>
  <div class="dsVelo" data-k="velo" hidden><div data-k="stampa"></div></div>
  <div class="dsNav" data-k="nav">
   <div data-k="angoli">${ANGOLI.map(([nome], i) => `<button type="button" data-vista="${i}" title="${nome}" aria-label="${nome}">${i < 6 ? nome : i === 6 ? '¾ A' : '¾ P'}</button>`).join('')}</div>
   ${bottone('centra', 'Ricomponi la vista')}${bottone('ruota', 'Rotazione automatica')}
  </div>
  <div class="dsScala" data-k="scala"><span></span> <small data-k="misuraL"></small></div>
  <div class="dsRiepilogo" data-k="statistiche"><b data-k="triangoli">—</b> triangoli <em></em> <b data-k="chiamate">—</b> draw call</div>
 </div>
 <aside>
  <nav aria-label="Strumenti del banco" data-k="tabs">
   <button type="button" data-page="0">Scena</button><button type="button" data-page="1">Analisi</button><button type="button" data-page="2">Etichette</button>
  </nav>
  <section data-box="0">
    <div class="dsModulo">
     ${scelta(
       'luce',
       'Illuminazione',
       LUCI.map((x) => x[0]),
     )}
     <div class="dsLuci">${LUCI.map(([name, a, b], i) => `<button type="button" data-light="${i}" style="background:linear-gradient(155deg,${a},${b})" title="${name}" aria-label="${name}"></button>`).join('')}</div>
     ${scelta(
       'variante',
       'Confezione',
       VARIANTI.map((x) => x[0]),
     )}
     ${scelta('livello', 'Geometria', livelli)}
    </div>
    <div class="dsModulo">
     <h3>Proiezione</h3>
     <div class="dsCoppia"><button data-k="prosp">Prospettica</button><button data-k="orto">Ortogonale</button></div>
     <label class="dsCampo"><span>Vista esplosa <output data-k="percento">0%</output></span><input type="range" min="0" max="100" value="0" data-k="apri"></label>
    </div>
    <div class="dsModulo"><h3>Strumenti</h3><div class="dsGriglia">
    ${segno('filo', 'Wireframe')}${segno('normali', 'Normali')}${segno('perni', 'Pivot')}${segno('ingombro', 'Ingombro')}
    </div></div>
    <p class="dsInfo">Trascina per ruotare. Usa la rotella per lo zoom e il tasto destro per spostare la vista. Seleziona un dettaglio con un clic.</p>
  </section>
  <section data-box="1" hidden>
    <div class="dsModulo">
     <h3>Gruppi <output data-k="numero"></output></h3>
     <div class="dsElenco" data-k="gruppi"></div>
     ${segno('ricambi', 'Mostra le riserve')}
    </div>
    <div class="dsModulo">
     <h3>Selezione</h3><p data-k="nomeParte" class="dsSelezione"></p>
     <div class="dsCoppia"><button data-k="sola">Isola</button><button data-k="fuoco">Centra</button></div>
     <button class="dsIntero" data-k="azzera">Mostra tutto</button>
    </div>
    <div class="dsModulo">
     <h3>Contatto tra superfici</h3>
     <p class="dsInfo">La scansione controlla le intersezioni tra componenti nella posa corrente. Include gli incastri intenzionali.</p>
     <button class="dsIntero dsArancio" data-k="analizza">${icona('cerca')} Controlla la posa</button>
     <p aria-live="polite" data-k="risposta"></p>
     <div data-k="eventi" class="dsElenco"></div>
     <button data-k="altri" class="dsIntero" hidden>Altri contatti</button>
    </div>
  </section>
  <section data-box="2" hidden>
    <div class="dsModulo">
      ${scelta('foglio', 'Lastra di stampa', ['Marchio', 'Ingredienti e lotto', 'Targa e strumenti'])}
      <label class="dsCampo"><span>Ingrandimento <output data-k="lente"></output></span><input type="range" data-k="zoom" min="100" max="410" value="100"></label>
      <p class="dsInfo">Trascina la stampa ingrandita per leggerne ogni dettaglio.</p>
    </div>
    <div class="dsModulo dsProd"><h3>Scheda di produzione</h3><dl data-k="scheda"></dl><p data-k="avviso"></p></div>
  </section>
 </aside>
 <footer>
  <button type="button" data-k="visore">${icona('cubo')}<span>Vista FPS</span></button>
  <select data-k="gesto" aria-label="Animazione"></select>
  ${bottone('avvia', 'Riproduci', 'gioca')}
  <input data-k="tempo" aria-label="Posizione nella clip" type="range" min="0" max="10000" value="0">
  <small data-k="cronometro"></small>
  <select data-k="velocita" aria-label="Velocità"><option value="1">1×</option><option value=".5">0,5×</option><option value=".25">0,25×</option></select>
  ${bottone('reset', 'Azzera il gesto', 'rifai')}
 </footer>`;

const acceso = (b, ok) => b.setAttribute('aria-pressed', String(!!ok));
function pulsanti(el, chiave, value) {
  for (const btn of el.querySelectorAll('[data-' + chiave + ']'))
    acceso(btn, +btn.dataset[chiave] === value);
}
const scrivi = (el, v) => {
  if (el.textContent !== String(v)) el.textContent = v;
};
const testoGesto = (g) => g.name.slice(g.name.indexOf(' · ') + 3);
const pulsante = (name, label, conta) => {
  const b = document.createElement('button');
  b.type = 'button';
  const n = document.createElement('span'),
    o = document.createElement('output');
  n.textContent = label;
  o.textContent = conta;
  b.append(n, o);
  b.title = name;
  return b;
};
export class Officina {
  constructor(profilo, esci) {
    const d = (this.d = document.createElement('dialog'));
    d.id = 'dso';
    d.setAttribute('aria-label', 'Studio DISPENSA');
    d.innerHTML = modello();
    const f = (this.f = Object.fromEntries(
      Array.from(d.querySelectorAll('[data-k]'), (a) => [a.dataset.k, a]),
    ));
    for (const w of elenco) f.articolo.add(new Option(numero(w.number) + '   /   ' + w.name, w.number));
    document.body.append(d);
    d.showModal();
    const b = (this.b = new BancoOttico(f.canvas, profilo));
    const nuova = () => this.carica(+f.articolo.value);
    f.indietro.onclick = () => this.prossima(-1);
    f.avanti.onclick = () => this.prossima(1);
    f.chiudi.onclick = esci;
    d.oncancel = (e) => {
      e.preventDefault();
      esci();
    };
    f.articolo.onchange = f.variante.onchange = f.livello.onchange = nuova;
    f.luce.onchange = () => this.luce(+f.luce.value);
    for (const el of d.querySelectorAll('[data-light]')) el.onclick = () => this.luce(+el.dataset.light);
    f.luce.value = '1';
    pulsanti(d, 'light', 1);
    for (const el of d.querySelectorAll('[data-page]')) el.onclick = () => this.pagina(+el.dataset.page);
    for (const el of d.querySelectorAll('[data-vista]')) el.onclick = () => this.angolo(+el.dataset.vista);
    f.centra.onclick = () => this.angolo(b.proiezione);
    f.ruota.onclick = () => {
      b.giro = !b.giro;
      this.stato();
    };
    b.set.controlli.addEventListener('start', () => {
      b.giro = false;
      pulsanti(d, 'vista', -1);
      acceso(f.ruota, false);
    });
    for (const [el, tipo] of [
      [f.prosp, false],
      [f.orto, true],
    ])
      el.onclick = () => {
        if (b.orto !== tipo) b.proietta(tipo);
        this.stato();
      };
    for (const k of Object.keys(b.flags))
      f[k].onclick = () => {
        b.flags[k] = !b.flags[k];
        b.aggiorna = true;
        if (k === 'ricambi') this.svuota();
        this.stato();
      };
    f.apri.oninput = () => {
      b.esplodi(+f.apri.value / 100);
      this.svuota();
      this.stato();
    };
    f.fuoco.onclick = () => b.centra();
    f.azzera.onclick = () => {
      this.scegli([]);
      this.angolo(b.proiezione);
    };
    f.analizza.onclick = () => this.controlla();
    f.altri.onclick = () => this.altreRighe();
    let xy;
    f.canvas.addEventListener('pointerdown', (e) => {
      xy = e.button === 0 && !b.fps && e.isPrimary ? [e.clientX, e.clientY] : null;
    });
    f.canvas.addEventListener('pointerup', (e) => {
      if (!xy || Math.hypot(e.clientX - xy[0], e.clientY - xy[1]) > 4) return;
      xy = null;
      const h = b.indica(e.clientX, e.clientY);
      this.scegli(h ? [h] : []);
      if (h) this.pagina(1);
    });
    f.visore.onclick = () => {
      this.pagina(0);
      this.visualizza(!b.fps);
    };
    f.gesto.onchange = () => {
      b.inMoto = false;
      b.gesto = b.gesti[+f.gesto.value];
      b.posa(0);
      this.avvia();
    };
    f.avvia.onclick = () => this.avvia();
    f.reset.onclick = () => {
      b.ferma();
      this.svuota();
      this.stato();
    };
    f.velocita.onchange = () => (b.velocita = +f.velocita.value);
    f.tempo.oninput = () => {
      b.inMoto = false;
      b.gesto = b.gesti[+f.gesto.value];
      b.posa(+f.tempo.value / 10000);
      this.svuota();
      this.stato();
    };
    d.addEventListener('keydown', (e) => {
      if (e.target.matches('select,input,button') || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') this.prossima(e.code === 'ArrowLeft' ? -1 : 1);
      else if (e.code === 'Space' && this.tab !== 2) this.avvia();
      else return;
      e.preventDefault();
    });
    f.foglio.onchange = () => this.stampa();
    f.zoom.oninput = () => this.posiziona();
    f.velo.onwheel = (e) => {
      e.preventDefault();
      f.zoom.value = +f.zoom.value + (e.deltaY > 0 ? -17 : 17);
      this.posiziona();
    };
    let pan = null;
    f.velo.onpointerdown = (e) => {
      pan = [e.clientX - this.x, e.clientY - this.y];
      f.velo.setPointerCapture(e.pointerId);
    };
    f.velo.onpointermove = (e) => {
      if (!pan || !f.velo.hasPointerCapture(e.pointerId)) return;
      this.x = e.clientX - pan[0];
      this.y = e.clientY - pan[1];
      this.posiziona();
    };
    f.velo.onlostpointercapture = () => (pan = null);
    this.ro = new ResizeObserver(() => {
      b.misura();
      if (this.tab === 2) this.posiziona();
    });
    this.ro.observe(f.canvas);
    b.misura();
    this.carica(75);
    this.pagina(0);
    f.canvas.focus({ preventScroll: true });
  }
  prossima(senso) {
    const i = this.f.articolo.selectedIndex;
    this.carica(elenco[(i + senso + elenco.length) % elenco.length].number);
  }
  carica(n) {
    const w = elenco.find((x) => x.number === n),
      { b, f } = this;
    f.articolo.value = n;
    const analisi = this.tab === 1;
    const gesto = b.gesti?.[+f.gesto.value]?.mode || 'esamina';
    b.mostra(w, +f.variante.value, LIVELLI[+f.livello.value]);
    const { divisione, modello, prod, lotto, avviso } = identita(w);
    scrivi(f.divisione, 'N° ' + numero(w.number) + '  /  ' + divisione);
    scrivi(f.titolo, w.name);
    const a = b.set.extent;
    const l = ['z', 'x', 'y'].map((k) => Math.round(1000 * (a.max[k] - a.min[k])));
    scrivi(f.dati, modello + '    •    ' + l.join(' × ') + ' mm');
    scrivi(f.avviso, avviso);
    f.scheda.replaceChildren();
    for (const [k, v] of [
      ['Serie', w.serial],
      ['Peso netto', cifra(w.grams) + ' g'],
      ['Lotto', lotto],
      ['Prodotto il', prod],
      ['Scadenza', w.date],
      ['Origine', 'Luco di Mugello'],
    ]) {
      const dt = document.createElement('dt'),
        dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      f.scheda.append(dt, dd);
    }
    f.gesto.replaceChildren(...b.gesti.map((g, i) => new Option(testoGesto(g), i)));
    f.gesto.selectedIndex = Math.max(
      0,
      b.gesti.findIndex((g) => g.mode === gesto),
    );
    this.svuota();
    f.gruppi.replaceChildren();
    for (const p of b.parti) {
      const et = p.m.name;
      const el = pulsante(et + ' · ' + p.elementi.length + ' componenti', et, cifra(p.elementi.length));
      el.dataset.indice = p.indice;
      el.onclick = () => {
        if (!p.m.visible) {
          b.ferma();
          b.flags.ricambi = true;
          b.stato();
          this.svuota();
        }
        this.scegli([[p.indice, null]]);
      };
      f.gruppi.append(el);
    }
    scrivi(f.numero, cifra(b.parti.reduce((n, p) => n + p.elementi.length, 0)) + ' componenti');
    pulsanti(this.d, 'vista', b.proiezione);
    if (analisi) f.gruppi.closest('section').scrollTop = 0;
    if (this.tab === 2) this.stampa();
    this.stato();
  }
  luce(i) {
    this.f.luce.value = i;
    pulsanti(this.d, 'light', i);
    this.f.piano.classList.toggle('chiaro', i === 0 || i === 2);
    this.b.set.luce(i);
    this.b.aggiorna = true;
  }
  angolo(i) {
    this.b.giro = false;
    this.b.vista(i);
    pulsanti(this.d, 'vista', i);
    this.stato();
  }
  visualizza(on) {
    const { b, f } = this;
    b.visuale(on);
    if (on) {
      if (b.separazione) b.esplodi(0);
      b.giro = false;
      this.scegli([]);
    }
    this.svuota();
    this.stato();
  }
  pagina(i) {
    const { f, d, b } = this;
    this.tab = i;
    if (i === 1 && b.fps) this.visualizza(false);
    pulsanti(d, 'page', i);
    for (const sec of d.querySelectorAll('[data-box]')) sec.hidden = +sec.dataset.box !== i;
    f.velo.hidden = i !== 2;
    d.querySelector('footer').inert = i === 2;
    if (i === 2) {
      b.inMoto = b.giro = false;
      this.stampa();
    }
    this.stato();
  }

  stampa() {
    const { f, b } = this,
      n = 1536;
    const img = disegna(b.w, b.stile, n);
    const c = document.createElement('canvas');
    c.width = c.height = n;
    c.getContext('2d').drawImage(img, n * +f.foglio.value, 0, n, n, 0, 0, n, n);
    f.stampa.replaceChildren(c);
    this.x = this.y = 0;
    f.zoom.value = 100;
    this.posiziona();
  }
  posiziona() {
    const { f } = this;
    const r = f.velo.getBoundingClientRect(),
      m = +f.zoom.value / 100;
    const w = Math.min(r.width, r.height) * 0.92;
    const clamp = (a, v) => Math.sign(a) * Math.min(Math.abs(a), Math.max(0, (w * m - v) / 2 + 8));
    this.x = clamp(this.x, r.width);
    this.y = clamp(this.y, r.height);
    f.stampa.style.width = w + 'px';
    f.stampa.style.transform = `translate(${this.x}px,${this.y}px) scale(${m})`;
    scrivi(f.lente, m.toFixed(2).replace('.', ',') + '×');
  }
  avvia() {
    const b = this.b;
    if (!b.gesto) b.gesto = b.gesti[+this.f.gesto.value];
    b.inMoto = !b.inMoto;
    if (b.inMoto) this.svuota();
    this.stato();
  }
  svuota() {
    this.righe = [];
    this.f.eventi.replaceChildren();
    scrivi(this.f.risposta, '');
    this.f.altri.hidden = true;
  }
  scegli(c) {
    this.b.evidenzia(c);
    this.stato();
  }
  controlla() {
    const { b, f } = this;
    this.svuota();
    this.scegli([]);
    this.righe = b.verifica();
    const n = this.righe.length;
    const p = this.righe.filter((e) => e.piani > 0).length;
    const m = this.righe.filter((e) => !e.piani && e.tagli > 0).length;
    scrivi(
      f.risposta,
      n
        ? `${cifra(n)} coppie · ${p} sullo stesso piano · ${m} con intersezioni · ${n - p - m} in battuta`
        : 'Nessun contatto rilevato.',
    );
    this.altreRighe();
    this.stato();
  }
  altreRighe() {
    const { f, b } = this,
      el = f.eventi;
    const i = el.childElementCount;
    for (const x of this.righe.slice(i, i + 28)) {
      const a = x.a,
        z = x.b;
      const t = b.nome(a) + ' ↔ ' + b.nome(z);
      const titolo = x.piani ? 'Complanari' : x.tagli ? 'Intersezione' : 'Battuta';
      const btn = pulsante(
        t,
        titolo + '   ' + a[0] + '.' + (a[1] + 1) + ' ↔ ' + z[0] + '.' + (z[1] + 1),
        cifra(x.piani || x.tagli || x.battute),
      );
      if (x.piani) btn.classList.add('sospetto');
      btn.dataset.riga = el.childElementCount;
      btn.onclick = () => {
        b.flags.sola = true;
        this.scegli([a, z]);
        b.centra();
        f.nomeParte.scrollIntoView({ block: 'nearest' });
      };
      el.append(btn);
    }
    f.altri.hidden = el.childElementCount >= this.righe.length;
  }
  stato() {
    const { b, f } = this,
      scelta = b.selezione;
    const foglio = this.tab === 2;
    for (const k of Object.keys(b.flags)) acceso(f[k], b.flags[k]);
    f.apri.value = Math.round(100 * b.separazione);
    scrivi(f.percento, f.apri.value + '%');
    for (const el of [f.orto, f.prosp, f.apri, f.filo, f.normali, f.perni, f.ingombro, f.livello])
      el.disabled = b.fps;
    f.sola.disabled = f.fuoco.disabled = !scelta.length;
    f.ricambi.disabled = !!b.gesto;
    f.nav.hidden = f.scala.hidden = b.fps || foglio;
    f.misure.hidden = f.statistiche.hidden = foglio;
    f.piano.classList.toggle('primaPersona', b.fps);
    acceso(f.orto, b.orto);
    acceso(f.prosp, !b.orto);
    acceso(f.visore, b.fps);
    acceso(f.ruota, b.giro);
    scrivi(
      f.nomeParte,
      scelta.length
        ? scelta.map((q) => b.nome(q)).join('   ↔   ')
        : 'Clicca sul modello o scegli un gruppo.',
    );
    for (const btn of f.gruppi.children)
      acceso(
        btn,
        scelta.some((q) => q[0] === +btn.dataset.indice),
      );
    for (const btn of f.eventi.children) acceso(btn, this.righe[+btn.dataset.riga].a === scelta[0]);
    f.avvia.innerHTML = icona(b.inMoto ? 'pausa' : 'gioca');
    f.avvia.title = b.inMoto ? 'Pausa' : 'Riproduci';
    f.avvia.setAttribute('aria-label', f.avvia.title);
    this.orologio();
  }
  orologio() {
    const { f, b } = this;
    const g = b.gesto || b.gesti[+f.gesto.value];
    f.tempo.value = Math.round(b.t * 10000);
    scrivi(
      f.cronometro,
      ((b.t * g.seconds).toFixed(2) + ' / ' + g.seconds.toFixed(2) + ' s').replaceAll('.', ','),
    );
  }
  frame(dt) {
    if (this.tab === 2) return;
    const { b, f } = this;
    const info = b.frame(dt);
    if (!info) return;
    this.orologio();
    scrivi(f.triangoli, cifra(info.triangles));
    scrivi(f.chiamate, cifra(info.calls));
    f.ottica.hidden = true;
    if (b.fps) {
      if (b.w.zoom && b.gesto?.mode === 'zoom') {
        const mirare = Math.min(1, 1.16 * Math.sin(b.t * Math.PI) ** 2);
        const alpha = Math.min(1, (mirare - 0.56) / 0.34);
        if (alpha > 0) impostaLente(f.ottica, b.w, 1 + (b.w.zoom - 1) * mirare, alpha);
      }
      return;
    }
    const s = b.set,
      c = s.cam;
    const mm =
      (2000 *
        (c.isPerspectiveCamera
          ? Math.tan((c.fov * Math.PI) / 360) * c.position.distanceTo(s.controlli.target)
          : 1)) /
      (c.zoom * f.canvas.clientHeight);
    if (!isFinite(mm) || !mm) return;
    const div = Math.pow(10, Math.floor(Math.log10(105 * mm)));
    const largo = div * [5, 2, 1].find((m) => m * div <= 105 * mm);
    f.scala.firstElementChild.style.width = largo / mm + 'px';
    scrivi(f.misuraL, cifra(largo) + ' mm');
  }
  chiudi() {
    this.ro.disconnect();
    this.b.chiudi();
    this.d.close();
    this.d.remove();
  }
}
