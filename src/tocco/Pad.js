import { assi, padAttivo } from './Dispositivo.js';
const mappa = [
  'jump',
  'crouch',
  'interact',
  'cycle',
  'dash',
  'grenade',
  'aim',
  'fire',
  'map',
  'pause',
  'sprint',
  'melee',
  'cards',
  'reload',
  'torch',
  'selectGrenade',
];
const frecce = [12, 13, 14, 15];
const pulsanti = (p) =>
  p.buttons.reduce((m, b, i) => (i <= 16 && (b.pressed || b.value > 0.48) ? m | (1 << i) : m), 0);
export class Pad {
  constructor(c) {
    this.c = c;
    this.ultimo = 0;
    this.azioni = new Map();
    this.collegato = false;
  }
  reset() {
    this.azioni.clear();
    this.ultimo = 0;
    this.escludi = true;
  }
  menu(i) {
    const u = this.c.ui,
      { view, online } = u;
    const radio = online?.radio,
      w = radio?.wheel;
    if (w?.openNow) {
      if (i === 0) w.confirm();
      else if (i === 1 || i === 9) w.close();
      else if (i === 2) w.change();
      else if (i === 4 || i === 5) w.scroll(i === 4 ? -1 : 1);
      else if (frecce.includes(i))
        w.select(
          (Math.max(i === 13 || i === 15 ? -1 : 0, w.index) + (i === 13 || i === 15 ? 1 : -1) + w.count) %
            w.count,
        );
      return;
    }
    if (radio?.writing) {
      if (i === 1 || i === 9) radio.releaseChat();
      return;
    }
    const dialogo = online?.lobby?.expanded ? 'roomSettings' : online?.voice?.opened ? 'voice' : '';
    const sala = u.mode === 'squad' && online?.page;
    if (u.mode === 'intro') {
      if (i === 0 || i === 9) u.skipIntro();
      return;
    }
    if (!view && !sala && !dialogo) return;
    const pane = document.getElementById(
      dialogo ||
        sala ||
        {
          cards: 'survivalPanel',
          journal: 'survivalPanel',
          shop: 'survivalPanel',
          banco: 'survivalPanel',
          team: 'board',
        }[view] ||
        view,
    );
    if (!pane) return;
    if (i === 1 || i === 9) {
      if (dialogo === 'roomSettings') return online.lobby.close();
      if (dialogo === 'voice') return online.voice.close();
      if (sala) {
        if (['entrance', 'book'].includes(sala)) pane.querySelector('[data-leave]')?.click();
        else if (sala === 'lineup') pane.querySelector('[data-leave]')?.focus();
        return;
      }
      if (view === 'cards' && !this.c.c.coop) return;
      if (view === 'team') u.online.hudTeam.close();
      else if (['cards', 'shop', 'journal', 'banco'].includes(view)) this.c.c.gui.leave();
      else if (view === 'pause') u.play();
      else u.closePanel();
      return;
    }
    const buttons = [...pane.querySelectorAll('button:enabled,input:enabled,select:enabled')].filter(
      (o) => o.getClientRects().length,
    );
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement),
      obj = buttons[at];
    if (sala === 'lineup' && !dialogo && i === 2) {
      document.getElementById('readyRoom').click();
      return;
    }
    if (i === 0) {
      const btn =
        obj || (sala === 'lineup' && !dialogo ? document.getElementById('readyRoom') : buttons[0]);
      if (btn.type === 'text' || btn.type === 'number') btn.focus();
      else btn.click();
      return;
    }
    if (i === 2 && view === 'cards') {
      this.c.c.gui.action('reroll');
      return;
    }
    if (!frecce.includes(i)) return;
    const paso = i === 13 || i === 15 ? 1 : -1;
    if ((i === 14 || i === 15) && obj && (obj.type === 'range' || obj.tagName === 'SELECT')) {
      if (obj.type === 'range') paso > 0 ? obj.stepUp() : obj.stepDown();
      else obj.selectedIndex = Math.max(0, Math.min(obj.options.length - 1, obj.selectedIndex + paso));
      obj.dispatchEvent(new Event('input', { bubbles: true }));
      obj.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const prossimo = buttons[at < 0 ? 0 : (at + paso + buttons.length) % buttons.length];
    prossimo.focus({ preventScroll: true });
    prossimo.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  frame(dt) {
    const p = padAttivo(),
      c = this.c;
    if (!p) {
      if (this.collegato && c.pad) {
        c.ui.resetInput();
        if (c.gioco) c.ui.pause();
        c.ultimo = null;
        c.rileva();
      }
      this.collegato = false;
      return;
    }
    this.collegato = true;
    const [mx, my] = assi(p.axes[0], p.axes[1]),
      [rx, ry] = assi(p.axes[2], p.axes[3], 0.12);
    let ora = pulsanti(p);
    if (!c.gioco) {
      if (my < -0.61) ora |= 1 << 12;
      if (my > 0.61) ora |= 1 << 13;
      if (mx < -0.61) ora |= 1 << 14;
      if (mx > 0.61) ora |= 1 << 15;
    }
    if (document.hidden || !document.hasFocus() || c.editor?.aperto) {
      this.ultimo = ora;
      return;
    }
    if (this.escludi) {
      this.escludi = false;
      this.ultimo = ora;
      return;
    }
    const diff = ora ^ this.ultimo;
    this.ultimo = ora;
    if (diff & ora || Math.max(Math.abs(mx), Math.abs(my), Math.abs(rx), Math.abs(ry)) > 0.34)
      c.seleziona('pad');
    if (!c.pad) return;
    if (!c.gioco) {
      if (c.ui.mode === 'menu') return;
      for (let i = 0; i <= 15; i++)
        if (diff & ora & (1 << i)) {
          this.menu(i);
          break;
        }
      return;
    }
    c.assi(mx, -my, (c.config.autoScatto && my < 0 && Math.hypot(mx, my) > 0.87) || !!(ora & 1024));
    if (rx || ry) c.guarda(rx, ry, dt * 3.81 * c.config.pad * (0.4 + 0.6 * Math.hypot(rx, ry)));
    if (!diff) return;
    for (let i = 0; i < mappa.length && c.gioco; i++) {
      if (!(diff & (1 << i))) continue;
      if (ora & (1 << i)) {
        let k = mappa[i];
        if (k === 'sprint') continue;
        if (i === 2 && !c.azione()) k = 'reload';
        else if (i === 2 && ora & 64) k = 'alt';
        if (i >= 12 && c.c.game.state.finale && c.c.fiera.guida && i !== 13 && !(ora & 64)) {
          c.c.fiera.scegli(i === 12 ? 1 : i === 14 ? 2 : 3);
          continue;
        }
        if (i === 12 && !c.c.run.hand && c.c.coop) k = 'team';
        if (i === 8 && ora & 64 && c.c.coop) k = 'emote';
        const a = c.premi(k);
        if (a) this.azioni.set(i, a);
      } else {
        const a = this.azioni.get(i);
        if (a) c.lascia(a);
        this.azioni.delete(i);
      }
    }
  }
}
