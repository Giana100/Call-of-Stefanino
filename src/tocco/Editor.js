import { disposizione, posizione, pagina, nomi } from './Schema.js';
import { pulsante } from './Simboli.js';
import { padAttivo, preferenze } from './Dispositivo.js';

const righe = [
  [
    'modalita',
    'Comandi',
    { auto: 'Automatici', touch: 'Touch', mouse: 'Mouse e tastiera', pad: 'Controller' },
  ],
  ['layout', 'Disposizione', { 2: 'Due dita', 3: 'Tre dita', 4: 'Quattro dita' }],
  ['mancino', 'Mancino'],
  ['autoScatto', 'Sprint a fine corsa del joystick'],
  ['blocco', 'Blocco corsa · trascina oltre il disco'],
  ['sensibilita', 'Sensibilità touch', 0.15, 2.8],
  ['verticale', 'Moltiplicatore verticale', 0.2, 2],
  ['pad', 'Sensibilità controller', 0.2, 2.6],
  ['invertiX', 'Inverti asse orizzontale'],
  ['invertiY', 'Inverti asse verticale'],
  ['vibra', 'Vibrazione al tocco'],
  ['gyro', 'Mira con il giroscopio'],
  ['forzaGyro', 'Sensibilità giroscopio', 0.1, 2.5],
];
const pct = (n) => Math.round(n * 100) + '%';
const add = (p, tag, text = '') => {
  const b = document.createElement(tag);
  b.textContent = text;
  p.append(b);
  return b;
};
export class Editor {
  constructor(h) {
    this.h = h;
    this.scelto = 'fire';
  }
  get aperto() {
    return !!this.box?.open;
  }
  impostazioni(body) {
    const h = this.h,
      p = h.config,
      d = h.dispositivo;
    const gl = h.c.engine.renderer.capabilities;
    const intro = add(body, 'div');
    intro.className = 'configT';
    const blocco = add(intro, 'div');
    add(blocco, 'strong', 'Controlli di gioco');
    const po = [];
    if (d.touch) po.push('touch');
    if (d.mouse) po.push('mouse');
    if (h.tastiera) po.push('tastiera');
    if (padAttivo()) po.push('controller');
    add(
      blocco,
      'p',
      d.tipo +
        '　·　' +
        d.width +
        ' × ' +
        d.height +
        '　·　' +
        po.join(', ') +
        (d.memoria ? '　·　' + d.memoria + ' GB RAM stimati' : '') +
        '　·　WebGL 2　·　texture ' +
        gl.maxTextureSize +
        ' px',
    );
    const edita = add(intro, 'button', 'Modifica layout');
    edita.id = 'modificaTocco';
    edita.onclick = () => this.apri();
    for (const [k, n, min, max] of righe) {
      const tr = add(body, 'label', n);
      tr.className = 'setting toccoRiga';
      const sel = typeof min === 'object',
        out = add(tr, 'output');
      const el = add(tr, sel ? 'select' : 'input');
      el.setAttribute('aria-label', n);
      el.dataset.opzione = k;
      if (sel) {
        for (const [a, b] of Object.entries(min)) el.add(new Option(b, a));
        el.value = p[k];
      } else if (max) {
        Object.assign(el, { type: 'range', min, max, step: 0.05, value: p[k] });
        out.textContent = pct(p[k]);
      } else {
        el.type = 'checkbox';
        el.checked = !!p[k];
        if (
          (k === 'gyro' || k === 'forzaGyro') &&
          (!globalThis.DeviceOrientationEvent || !isSecureContext)
        ) {
          el.disabled = true;
          out.textContent = 'Non disponibile';
        }
        if (k === 'vibra' && !navigator.vibrate) {
          el.disabled = true;
          out.textContent = 'Non disponibile';
        }
      }
      if (k === 'forzaGyro' && (!globalThis.DeviceOrientationEvent || !isSecureContext)) el.disabled = true;
      if (k === 'gyro' && p.gyro && !h.gyro.attivo) {
        el.checked = false;
        out.textContent = 'Autorizza';
      }
      el.oninput = async () => {
        if (k === 'gyro' && !el.checked) out.textContent = '';
        if (k === 'gyro' && el.checked) {
          const ok = await h.gyro.abilita(true);
          el.checked = ok;
          out.textContent = ok ? 'Attivo' : 'Permesso assente';
        }
        if (sel) p[k] = k === 'layout' ? +el.value : el.value;
        else if (max) {
          p[k] = +el.value;
          out.textContent = pct(p[k]);
        } else p[k] = el.checked;
        h.imposta();
        h.salva();
      };
    }
    const guida = add(body, 'section');
    guida.className = 'guidaT';
    add(guida, 'b', 'Touch');
    add(
      guida,
      'p',
      'Trascina a sinistra per muoverti. Ruota la visuale a destra o sul pulsante di fuoco. Tocca la mappa per ingrandirla, i quattro quadrati per lo zaino e le azioni di squadra. La modalità mancino scambia i lati.',
    );
    add(guida, 'b', 'Controller Bluetooth · mappatura standard');
    add(
      guida,
      'p',
      'Stick sinistro e destro per muoverti e guardare. A salta, B si abbassa, X interagisce o ricarica, Y cambia arma. LT mira, RT attacca, LB scatta, RB lancia. Premi lo stick destro per la mischia.',
    );
    add(
      guida,
      'p',
      'Croce direzionale su per potenziamenti o squadra, giù per ricaricare, sinistra per la torcia, destra per cambiare granata. Start mette in pausa, Select apre la mappa. Dopo il boss usa su per l’estrazione, sinistra per l’infinita e destra per Inferno. Tieni premuto LT per usare i comandi abituali dopo la scelta. In cooperativa, LT e Select aprono i gesti, X conferma il pronto in stanza.',
    );
    add(
      guida,
      'p',
      'In Gioco puoi configurare mira, fuoco automatico, ricarica, cambio arma, scavalcamento e selezione rapida delle carte.',
    );
  }
  apri() {
    if (this.aperto) return;
    const h = this.h;
    this.p = preferenze(h.config);
    this.p.disposizioni = JSON.parse(JSON.stringify(h.config.disposizioni));
    const box = (this.box = add(document.body, 'dialog'));
    box.id = 'editorT';
    box.setAttribute('aria-label', 'Modifica la disposizione dei comandi');
    box.innerHTML = `<div class="spazioEditor"></div><div class="barraEditor">
   <div><select aria-label="Pulsante da modificare">${Object.entries(nomi)
     .map(([a, b]) => '<option value="' + a + '">' + b + '</option>')
     .join('')}</select>
   <label>Dimensioni <input type="range" min="64" max="180" step="2"><output></output></label>
   <label>Opacità <input type="range" min="15" max="100"><output></output></label></div>
   <div><small>Trascina un pulsante</small><button>Ripristina</button><button>Annulla</button><button>Salva</button></div></div>`;
    const [reset, annulla, salva] = box.querySelectorAll('button');
    this.lista = box.querySelector('select');
    this.barra = box.querySelector('.barraEditor');
    this.area = box.querySelector('.spazioEditor');
    this.pulsanti = {};
    this.presa = null;
    this.lista.onchange = () => this.seleziona(this.lista.value);
    this.valori = Array.from(box.querySelectorAll('input'));
    this.valori.forEach(
      (el, i) =>
        (el.oninput = () => {
          this.cambia({ [i ? 'alpha' : 'scala']: el.value / 100 });
          el.nextElementSibling.textContent = el.value + '%';
        }),
    );
    for (const k in nomi) {
      const b = (this.pulsanti[k] = pulsante(k, true));
      this.area.append(b);
      b.addEventListener('click', (e) => {
        if (!e.detail) this.seleziona(k);
      });
      b.onpointerdown = (e) => {
        if (this.presa || e.button !== 0) return;
        e.preventDefault();
        this.seleziona(k);
        const q = this.rect[k];
        this.presa = { id: e.pointerId, x: e.clientX - q.x, y: e.clientY - q.y };
        b.setPointerCapture(e.pointerId);
      };
      b.onpointermove = (e) => {
        const t = this.presa;
        if (!t || t.id !== e.pointerId) return;
        const x = (e.clientX - t.x) / this.w,
          y = (e.clientY - t.y) / this.h;
        this.cambia({
          x: Math.min(1, Math.max(0, this.p.mancino ? 1 - x : x)),
          y: Math.min(1, Math.max(0, y)),
        });
      };
      b.onlostpointercapture =
        b.onpointerup =
        b.onpointercancel =
          (e) => {
            if (this.presa?.id === e.pointerId) {
              this.presa = null;
              this.seleziona(k);
            }
          };
    }
    reset.onclick = () => {
      delete this.p.disposizioni[this.chiave];
      this.ridisegna();
    };
    annulla.onclick = () => box.close();
    salva.onclick = () => {
      h.config.disposizioni = this.p.disposizioni;
      h.salva();
      h.posiziona();
      box.close();
    };
    box.onclose = () => box.remove();
    box.showModal();
    this.ridisegna();
  }
  cambia(mod) {
    const t = (this.p.disposizioni[this.chiave] ??= {});
    Object.assign((t[this.scelto] ??= {}), mod);
    this.rect = disposizione(this.p, this.w, this.h).rect;
    posizione(this.pulsanti[this.scelto], this.rect[this.scelto]);
  }
  ridisegna() {
    if (!this.aperto) return;
    this.presa = null;
    this.w = this.area.clientWidth;
    this.h = this.area.clientHeight;
    this.chiave = pagina(this.p, this.w, this.h);
    const { u, rect } = disposizione(this.p, this.w, this.h);
    this.rect = rect;
    this.box.style.setProperty('--u', u + 'px');
    for (const [k, b] of Object.entries(this.pulsanti)) posizione(b, rect[k]);
    this.seleziona(this.scelto);
  }
  seleziona(k) {
    this.pulsanti[this.scelto].classList.remove('selezionato');
    this.scelto = k;
    this.lista.value = k;
    this.pulsanti[k].classList.add('selezionato');
    const t = this.rect[k];
    this.barra.classList.toggle('giu', t.y < this.h * 0.5);
    this.valori.forEach((el, i) => {
      el.value = Math.round((i ? t.alpha : t.k) * 100);
      el.nextElementSibling.textContent = el.value + '%';
    });
  }
}
