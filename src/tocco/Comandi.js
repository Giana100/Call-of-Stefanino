import { attivo, periferiche, preferenze, Orientamento, angoli } from './Dispositivo.js';
import { Pad } from './Pad.js';
import { Dita } from './Dita.js';
import { nomi, disposizione, posizione } from './Schema.js';
import { pulsante } from './Simboli.js';
import { aggiornaTocco, schermo } from './Quadro.js';
import { contesto, agisci } from './Contesto.js';
import { Editor } from './Editor.js';
import { Rapide } from './Rapide.js';

const $ = (id) => document.getElementById(id);
const tra = (v, a, b) => Math.max(a, Math.min(b, v));
const extra = {
  journal: 'Zaino',
  torch: 'Torcia',
  inspect: 'Ispeziona',
  prone: 'Prono',
  discard: 'Lascia',
  album: 'Speciale',
  fullscreen: 'Schermo',
  cards: 'Potenziamenti',
  team: 'Squadra',
  chat: 'Chat',
  emote: 'Gesti',
  talk: 'Voce',
  accept: 'Accetta',
  decline: 'Rifiuta',
};

export class Comandi {
  constructor(c, ui) {
    this.c = c;
    this.ui = ui;
    this.opt = c.opt;
    this.config = preferenze(c.opt.tocco);
    this.touch = false;
    this.pad = false;
    this.tasti = {};
    this.prossimo = 0;
    this.portrait = 0;
    $('hud').insertAdjacentHTML(
      'beforeend',
      `<div id="tocco" hidden><div id="bordoTouch">${schermo}<div class="menuAzioni" hidden></div></div></div>`,
    );
    this.base = $('tocco');
    this.bordo = $('bordoTouch');
    this.extra = this.bordo.querySelector('.menuAzioni');
    for (const k in nomi) {
      const b = (this.tasti[k] = pulsante(k));
      this.bordo.append(b);
      b.hidden = ['alt', 'interact', 'cards', 'sprint', 'dash', 'pin'].includes(k);
    }
    for (const [k, v] of Object.entries(extra)) {
      const b = document.createElement('button');
      b.dataset.extra = k;
      b.textContent = v;
      b.onclick = () => {
        this.extra.hidden = true;
        const a = this.premi(k);
        if (a) this.lascia(a);
      };
      this.extra.append(b);
    }
    this.dita = new Dita(this, this.base);
    this.gyro = new Orientamento(this);
    this.gamepad = new Pad(this);
    // Anche senza controller connesso un'impostazione forzata non deve bloccare il telefono.
    this.tasti.pause.onpointerdown = (e) => {
      if (this.touch || !this.gioco) return;
      e.preventDefault();
      this.ui.pause();
    };
    this.rapide = new Rapide(this);
    this.editor = new Editor(this);
    this.rileva();
    this.imposta();
    this.osserva();
  }
  get gioco() {
    return (
      this.ui.mode === 'play' &&
      !this.c.coop?.host.radio.writing &&
      !this.c.coop?.host.radio.wheel.openNow &&
      !this.c.coop?.host.voice.opened
    );
  }
  get mouse() {
    return this.tipo === 'mouse';
  }
  get compatto() {
    return this.touch || this.dispositivo?.mobile;
  }
  salva() {
    this.opt.tocco = this.config;
    this.ui.save();
  }
  imposta() {
    if (this.config.gyro) this.gyro.abilita();
    else this.gyro.stop();
    this.ultimo = null;
    this.rileva();
    this.posiziona();
  }
  osserva() {
    // Su Safari e sui browser che richiedono un gesto, una preferenza
    // salvata riparte solo al tocco di un pulsante di ingresso in partita.
    document.addEventListener(
      'click',
      (e) => {
        if (!e.isTrusted || !this.touch || !this.config.gyro || this.gyro.attivo || this.gyroRichiesto)
          return;
        if (!e.target.closest?.('#play,#night,#joinRoom,#readyRoom,#rejoinRoom,#continue')) return;
        this.gyroRichiesto = true;
        this.gyro.abilita(true).then((ok) => {
          if (!ok) this.ui.display('Giroscopio non disponibile · controlla i permessi in Comandi');
          else if (!this.config.gyro) this.gyro.stop();
        });
      },
      true,
    );
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isTrusted || this.editor.aperto || this.config.modalita !== 'auto') return;
        if (e.pointerType === 'touch' || e.pointerType === 'pen') this.seleziona('touch');
        else if (e.pointerType === 'mouse' && e.buttons) this.seleziona('mouse');
      },
      true,
    );
    document.addEventListener(
      'keydown',
      (e) => {
        if (
          !e.isTrusted ||
          e.target?.closest?.('input,textarea,select,[contenteditable]') ||
          this.editor.aperto
        )
          return;
        if (e.code && e.code !== 'Unidentified' && !e.metaKey && !e.ctrlKey) this.tastiera = true;
        if (
          this.ui.mode === 'play' &&
          ['forward', 'left', 'right', 'back', 'jump', 'fire'].some((k) => this.ui.binds[k] === e.code)
        )
          this.seleziona('mouse');
      },
      true,
    );
    for (const evento of ['gesturestart', 'gesturechange', 'gestureend', 'touchmove']) {
      document.addEventListener(
        evento,
        (e) => {
          if (
            e.cancelable &&
            this.touch &&
            this.gioco &&
            e.target.closest?.('#game,#hud') &&
            !e.target.closest?.('input,textarea')
          )
            e.preventDefault();
        },
        { passive: false },
      );
    }
    const azzera = () => {
      if (this.ui.mode === 'play') this.ui.resetInput();
      this.gyro.azzera();
    };
    window.addEventListener('blur', azzera);
    window.addEventListener('pagehide', azzera);
    window.addEventListener('pageshow', () => {
      azzera();
      this.rileva();
    });
    window.addEventListener('orientationchange', azzera);
    screen.orientation?.addEventListener?.('change', azzera);
    for (const q of ['(pointer: coarse)', '(any-pointer: fine)', '(orientation: landscape)']) {
      matchMedia(q).addEventListener?.('change', () => this.rileva());
    }
    window.addEventListener('resize', () => {
      if (this.ui.mode === 'play' && (this.touch || this.pad)) azzera();
      this.rileva();
      this.posiziona();
      this.editor.ridisegna();
    });
  }
  seleziona(k) {
    if (this.config.modalita !== 'auto' || this.ultimo === k) return;
    this.ultimo = k;
    this.rileva();
  }
  rileva() {
    const d = (this.dispositivo = periferiche());
    const prima = this.tipo;
    this.tipo = attivo(d, this.config, this.ultimo);
    this.touch = this.tipo === 'touch';
    this.pad = this.tipo === 'pad';
    const doc = document.documentElement;
    doc.classList.toggle('telefono', this.compatto);
    doc.classList.toggle('mano', this.compatto);
    doc.classList.toggle('esterno', this.compatto && !this.touch);
    doc.classList.toggle('conPad', this.pad);
    doc.classList.toggle('sinistraT', this.config.mancino);
    doc.dataset.dita = String(this.config.layout);
    if (prima && prima !== this.tipo && this.ui.mode === 'play') this.ui.cambia(this.mouse);
    this.visibilita();
  }
  visibilita() {
    const mostra = this.compatto && this.gioco;
    if (mostra !== !this.base.hidden) {
      this.base.hidden = !mostra;
      if (mostra) {
        this.posiziona();
        this.prossimo = 0;
      } else this.dita.reset();
    }
    if (!this.gioco) this.rapide.nascondi();
    document.documentElement.classList.toggle('inCampo', this.ui.mode === 'play');
  }
  posiziona() {
    if (this.base.hidden) return;
    const { left, top, width, height } = this.bordo.getBoundingClientRect();
    if (!width || !height) return;
    this.l = left;
    this.t = top;
    this.w = width;
    this.h = height;
    const { u, rect } = disposizione(this.config, width, height);
    this.pos = rect;
    this.ultimaScheda = '';
    $('hud').style.setProperty('--u', u + 'px');
    for (const k in this.tasti) posizione(this.tasti[k], rect[k]);
    this.bordo.style.setProperty(
      '--bordo-mappa',
      (this.config.mancino ? width - rect.map.x : rect.map.x) + rect.map.w * 0.5 + u * 7 + 'px',
    );
    this.portrait = height > width ? 4 : 0;
    $('ruotaTouch').hidden = !this.portrait;
  }
  assi(x, y, scatto) {
    const k = this.ui.keys();
    k.asseX = tra(x, -1, 1);
    k.asseY = tra(y, -1, 1);
    // Scale, chiusini, scavalco automatico e rianimazione usano anche
    // gli stessi segnali digitali della tastiera.
    k.left = x < -0.22;
    k.right = x > 0.22;
    k.forward = y > 0.19;
    k.back = y < -0.19;
    k.sprint = !!scatto;
  }
  guarda(x, y, radianti) {
    const [dx, dy] = angoli(x, y, this.config);
    this.ui.guarda(dx, dy, radianti / 0.00172);
  }
  reset() {
    this.dita.reset();
    this.gamepad.reset();
    this.gyro.azzera();
    this.extra.hidden = true;
    this.visibilita();
  }
  azione() {
    return contesto(this.c, this.c.player.s, this.suggerimento);
  }
  apriExtra() {
    this.extra.hidden = !this.extra.hidden;
    if (this.extra.hidden) return;
    const net = this.c.coop?.host;
    for (const b of this.extra.children) {
      const k = b.dataset.extra;
      b.hidden =
        (['team', 'chat', 'talk', 'emote', 'accept', 'decline'].includes(k) && !net) ||
        (k === 'cards' && !this.c.run.hand) ||
        (['accept', 'decline'].includes(k) && !net?.radio.invitation) ||
        (k === 'fullscreen' && !(document.fullscreenEnabled || document.webkitFullscreenEnabled));
    }
  }
  premi(k) {
    const { c, ui } = this,
      r = c.run,
      s = c.player.s,
      net = c.coop?.host;
    if (!this.gioco) return;
    if (k === 'pause') return ui.pause();
    if (k === 'menu') return this.apriExtra();
    if (k === 'map') return ui.map();
    if (k === 'journal') return ui.pause('journal');
    if (k === 'fullscreen') {
      const el = document.documentElement;
      try {
        const pp =
          document.fullscreenElement || document.webkitFullscreenElement
            ? (document.exitFullscreen ?? document.webkitExitFullscreen).call(document)
            : (el.requestFullscreen ?? el.webkitRequestFullscreen).call(el);
        pp?.catch(() => ui.display('Schermo intero non disponibile'));
      } catch {}
      return;
    }
    if (k === 'cards') {
      if (r.hand && (!net || c.coop.me?.life === 'up')) ui.pause('cards');
      return;
    }
    if (k === 'interact' || k === 'alt') {
      k = agisci(c, this.azione(), k === 'alt');
      if (!k) return;
    }
    if (k === 'g0' || k === 'g1') {
      const i = k === 'g0' ? 0 : 1;
      if (c.loadout.selezione === i || c.loadout.granate[i] == null) return;
      k = 'selectGrenade';
    }
    if (net) {
      if (k === 'team') return net.hudTeam.open();
      if (k === 'pin') {
        if (net.radio.available) net.send('mark', { kind: 0 });
        return;
      }
      if (k === 'chat') {
        net.radio.open();
        return;
      }
      if (k === 'emote') {
        net.radio.wheel.open('emote');
        return;
      }
      if (k === 'talk') {
        net.voice.open();
        return;
      }
      if (k === 'accept' || k === 'decline') {
        net.radio.answer(k === 'accept');
        return;
      }
    }
    if ((k === 'one' && c.loadout.items[0] == null) || (k === 'two' && c.loadout.items[1] == null)) return;
    if (ui.binds[k]) {
      ui.action(ui.binds[k], true);
      if (this.ui.mode === 'play') return k;
    }
  }
  lascia(k) {
    if (this.ui.mode === 'play' && this.ui.binds[k]) this.ui.action(this.ui.binds[k], false);
  }
  frame(dt) {
    this.gamepad.frame(dt);
    if (this.compatto && this.base.hidden === this.gioco) this.visibilita();
    if (!this.gioco) return;
    if (this.compatto && this.portrait > 0 && (this.portrait -= dt) <= 0) $('ruotaTouch').hidden = true;
  }
  hud(dt, s, ctx) {
    this.suggerimento = ctx;
    if (!this.compatto || this.base.hidden) return;
    if ((this.prossimo -= dt) > 0) return;
    this.prossimo = 0.072;
    aggiornaTocco(this, s);
  }
}
