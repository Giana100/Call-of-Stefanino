import { EMOTE, PING, DUE } from './Protocollo.js';
import { node } from './Pagella.js';
const $ = (id) => document.getElementById(id);
const { cos, sin, PI, hypot, atan2, round, min, max } = Math;
const short = [
  'Qui',
  'Aiuto',
  'Oggetto',
  'Pericolo',
  'Boss',
  'Negozio',
  'Interesse',
  'Rianima',
  'Seguimi',
  'Aspetta',
  'Grazie',
  'Ma che…',
];
const events = [
  'Saluto',
  'Pollice',
  'Applauso',
  'Facepalm',
  'Risata',
  'Indica',
  'Ballo',
  'Caffè',
  'Schiacciata',
  'Ma che vuoi?',
  'Sedia',
  'A terra',
  'Orologio',
  'Esulta',
  'Bacio',
  'Telefono',
  'Ispezione',
  'Sguardo',
  'Batti cinque',
  'Stretta',
  'Abbraccio',
  'Brindisi',
  'Selfie',
];
const plates = ['Gesti', 'Azioni', 'In gruppo'];
const stops = [0, 9, 18, EMOTE.length];
const titles = ['↘', '+', '◇', '!', '♛', 'S', '⌖', '✚', '➜', 'Ⅱ', '✓', '?'];
export class Ruota {
  constructor(host) {
    this.host = host;
    document.body.insertAdjacentHTML(
      'beforeend',
      `
      <div id="wheel" hidden>
       <div id="disc">
         <div id="sectors"></div>
         <div class="core"><small></small><strong></strong><span></span></div>
         <i id="pickAt"></i>
       </div>
       <div id="wheelTip"></div>
      </div>`,
    );
    $('gesturesRoom').hidden = false;
    $('gesturesRoom').onclick = () => this.open('emote');
    this.index = -1;
  }
  get touch() {
    return document.documentElement.classList.contains('telefono');
  }
  get openNow() {
    return !!this.mode;
  }
  open(mode) {
    if (this.openNow) this.close();
    if (this.host.playing && this.host.replica.me?.life !== 'up' && mode === 'emote') return;
    this.mode = mode;
    this.since = performance.now();
    this.x = this.y = this.page = 0;
    this.host.ui.resetInput();
    const self = this.host.replica?.me;
    const options = this.host.room.players.filter((q) => q.id !== this.host.net.me && q.online);
    const dist = (p) => {
      const s = this.host.replica?.members.get(p.id)?.last;
      if (!s || !self) return 0;
      return s.life !== 'up' ? Infinity : hypot(s.x - self.x, s.z - self.z, s.y - self.y);
    };
    this.others = options.sort((a, b) => dist(a) - dist(b));
    this.partner = 0;
    $('wheel').hidden = false;
    this.layout();
  }
  layout() {
    const emote = this.mode === 'emote';
    this.base = emote ? stops[this.page] : 0;
    this.count = emote ? stops[this.page + 1] - this.base : PING.length;
    const box = $('sectors');
    box.replaceChildren();
    this.pieces = [];
    for (let i = 0; i < this.count; i++) {
      const t = (i * 2 * PI) / this.count,
        idx = i + this.base;
      const b = node(box, 'button');
      b.style.left = 50 + sin(t) * 41 + '%';
      b.style.top = 50 - cos(t) * 41 + '%';
      const title = emote ? EMOTE[idx] : PING[idx];
      b.title = title;
      b.dataset.index = idx;
      b.setAttribute('aria-label', title);
      node(b, 'small', emote ? String(i + 1).padStart(2, '0') : titles[idx]);
      node(b, 'b', emote ? events[idx] : short[idx]);
      b.onmouseenter = () => {
        if (!document.pointerLockElement) this.select(i);
      };
      b.onclick = () => {
        this.select(i);
        this.confirm();
      };
      this.pieces.push(b);
    }
    const tip = $('wheelTip');
    tip.replaceChildren();
    if (emote)
      for (const [i, name] of plates.entries()) {
        const b = node(tip, 'button', name, i === this.page ? 'active' : '');
        b.onclick = () => {
          this.page = i;
          this.layout();
        };
      }
    node(
      tip,
      'span',
      emote
        ? 'Rotella / ' + this.host.nomeTasto('cycle') + '   ·   Invio per confermare'
        : 'Rilascia per segnalare',
    );
    const off = node(tip, 'button', 'Annulla');
    off.onclick = () => this.close();
    if (emote && this.page === 2 && this.others.length > 1) {
      const b = node(
        tip,
        'button',
        this.touch ? 'Cambia compagno' : 'Cambia compagno · ' + this.host.nomeTasto('interact'),
      );
      b.onclick = () => this.change();
    }
    this.x = this.y = 0;
    this.select(-1);
  }
  select(index) {
    this.index = index;
    const k = this.base + index;
    const emote = this.mode === 'emote';
    const title = index < 0 ? (emote ? 'Scegli il gesto' : 'Segnala') : (emote ? EMOTE : PING)[k];
    const partner = this.others?.[this.partner];
    document.querySelector('#disc .core small').textContent = emote ? plates[this.page] : 'Squadra';
    document.querySelector('#disc .core strong').textContent = title;
    document.querySelector('#disc .core span').textContent =
      emote && this.page === 2
        ? k === 22
          ? 'Invita il gruppo'
          : partner?.profile.name || 'Servono due persone'
        : index < 0
          ? this.touch
            ? 'Tocca una voce'
            : 'Muovi il mouse'
          : '';
    this.pieces.forEach((b, i) => b.classList.toggle('selected', i === index));
    const cursor = $('pickAt');
    cursor.hidden = index < 0;
    if (index >= 0) cursor.style.transform = 'rotate(' + (index * 360) / this.count + 'deg)';
  }
  move(e) {
    if (!this.mode) return false;
    if (!document.pointerLockElement) {
      if (e.target.closest?.('button')) return true;
      this.x = e.clientX - innerWidth * 0.5;
      this.y = e.clientY - innerHeight * 0.482;
    } else {
      this.x += e.movementX;
      this.y += e.movementY;
    }
    const len = hypot(this.x, this.y);
    if (len > 90) {
      this.x *= 90 / len;
      this.y *= 90 / len;
    }
    const i =
      len < 15 ? -1 : (this.count + round((this.count * atan2(this.x, -this.y)) / (PI * 2))) % this.count;
    if (i !== this.index) this.select(i);
    return true;
  }
  change() {
    if (this.others.length) {
      this.partner = (this.partner + 1) % this.others.length;
      this.select(this.index);
    }
  }
  scroll(dir) {
    if (this.mode === 'emote') {
      this.page = (this.page + 3 + dir) % 3;
      this.layout();
    }
  }
  confirm() {
    if (this.index >= 0) {
      const id = this.base + this.index;
      if (this.mode === 'mark') this.host.send('mark', { kind: id });
      else {
        this.host.send('emote', { index: id, to: this.others?.[this.partner]?.id });
        if (id >= DUE)
          this.host.alert(id === 22 ? 'Invito alla foto inviato alla squadra' : 'In attesa del compagno');
      }
    }
    this.close();
  }
  close() {
    this.mode = '';
    this.index = -1;
    $('wheel').hidden = true;
  }
  key(e) {
    const code = e.code;
    if (this.mode) {
      e.preventDefault();
      if (e.repeat) return true;
      const n = this.count;
      if (code === 'Escape' || code === this.host.ui.binds.emote) this.close();
      else if (code === this.host.ui.binds.cycle) this.scroll(e.shiftKey ? -1 : 1);
      else if (code === this.host.ui.binds.interact) this.change();
      else if (code === 'ArrowRight' || code === 'ArrowDown') this.select((this.index + 1) % n);
      else if (code === 'ArrowLeft' || code === 'ArrowUp')
        this.select(this.index < 0 ? n - 1 : (this.index + n - 1) % n);
      else if (code === 'Enter' || code === 'Space') this.confirm();
      else if (/^Digit[0-9]$/.test(code)) {
        const i = (+code.at(-1) || 10) - 1;
        if (i < n) {
          this.select(i);
          this.confirm();
        }
      }
      return true;
    }
    if (e.code === this.host.ui.binds.emote) {
      e.preventDefault();
      if (!e.repeat) this.open('emote');
      return true;
    }
    return false;
  }
}
