import { assi } from './Dispositivo.js';
const { max, min, hypot, abs } = Math;
export class Dita {
  constructor(c, base) {
    this.c = c;
    this.base = base;
    this.tocchi = new Map();
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'])
      base.addEventListener(k, (e) => this.fine(e));
    base.addEventListener('pointerdown', (e) => this.inizio(e));
    base.addEventListener('pointermove', (e) => this.muovi(e));
    // I contatti di gioco sono distinti dai tocchi iniziati nei pannelli.
    // Dopo il cambio scheda pointerup può finire su un pulsante del menu.
    document.addEventListener(
      'touchend',
      (e) => {
        if (e.cancelable && base.contains(e.target) && !e.target.closest('[data-extra]'))
          e.preventDefault();
      },
      { capture: true, passive: false },
    );
    const intercetta = new Set();
    document.addEventListener(
      'pointerdown',
      (e) => {
        intercetta.delete(e.pointerId);
        if (base.contains(e.target) && !e.target.closest('[data-extra]')) {
          if (intercetta.size > 30) intercetta.clear();
          intercetta.add(e.pointerId);
        }
      },
      true,
    );
    document.addEventListener('pointercancel', (e) => intercetta.delete(e.pointerId), true);
    document.addEventListener(
      'click',
      (e) => {
        if (intercetta.delete(e.pointerId)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
    // Il click sintetico successivo al rilascio non deve arrivare
    // al gioco o a un pulsante della finestra appena aperta.
    base.addEventListener('click', (e) => {
      if (e.target.closest('.tastoTouch')) e.preventDefault();
    });
  }
  reset() {
    const ids = Array.from(this.tocchi.keys());
    this.tocchi.clear();
    this.corsa = false;
    this.leva = null;
    for (const id of ids) {
      if (this.base.hasPointerCapture?.(id)) this.base.releasePointerCapture(id);
    }
    for (const k of Object.values(this.c.tasti)) k.classList.remove('premuto', 'bloccato', 'veloce');
    this.riposo();
  }
  riposo() {
    const el = this.c.tasti.stick;
    el.style.translate = '';
    el.firstElementChild.style.transform = '';
  }
  blocca(stato) {
    this.corsa = stato;
    this.c.tasti.sprint.classList.toggle('bloccato', stato);
    if (!this.leva) this.c.assi(0, +stato, stato);
  }
  inizio(e) {
    const c = this.c;
    if (!c.gioco || !c.touch || e.button !== 0 || this.tocchi.has(e.pointerId)) return;
    const b = e.target.closest('[data-comando]');
    if (e.target.closest('[data-extra],.menuAzioni')) return;
    e.preventDefault();
    if (!c.extra.hidden) {
      c.extra.hidden = true;
      return;
    }
    const x = e.clientX - c.l,
      y = e.clientY - c.t;
    let k = b?.dataset.comando;
    const stick = c.pos.stick;
    if (!k) {
      const parte = c.config.mancino ? c.w - x : x;
      k =
        !this.leva &&
        (hypot(x - stick.x, y - stick.y) < stick.w * 0.83 || (parte < c.w * 0.406 && y > c.h * 0.31))
          ? 'stick'
          : 'guarda';
    }
    for (const t of this.tocchi.values()) if (t.k === k) return;
    const t = { k, b, x, y, id: e.pointerId };
    this.tocchi.set(t.id, t);
    try {
      this.base.setPointerCapture(t.id);
    } catch {}
    (b || c.tasti[k])?.classList.add('premuto');
    if (k === 'stick') {
      this.leva = t;
      this.blocca(false);
      this.c.assi(0, 0, false);
      // Chi tocca il bordo del disco per correre parte subito. Se il pollice
      // si posa altrove, il punto di partenza segue la mano.
      const r = stick.w / 2,
        d = hypot(x - stick.x, y - stick.y);
      if (d < r) {
        t.x = stick.x;
        t.y = stick.y;
      } else {
        t.x = max(r, min(c.w - r, x));
        t.y = max(r, min(c.h - r, y));
        c.tasti.stick.style.translate = `${t.x - stick.x}px ${t.y - stick.y}px`;
      }
      this.muovi(e);
    } else if (k === 'sprint') this.blocca(!this.corsa);
    else if (k !== 'guarda') {
      t.azione = c.premi(k);
      if (k === 'crouch') this.blocca(false);
    }
  }
  muovi(e) {
    const t = this.tocchi.get(e.pointerId),
      c = this.c;
    if (!t || !c.gioco || !c.touch) return;
    const x = e.clientX - c.l,
      y = e.clientY - c.t;
    const dx = x - t.x,
      dy = y - t.y;
    if (t.k === 'stick') {
      const r = c.pos.stick.w * 0.365;
      const [a, b] = assi(dx / r, -dy / r, 0.105);
      const corsa = c.config.autoScatto && b > 0.23 && hypot(a, b) > 0.92;
      c.assi(a, b, corsa);
      c.tasti.stick.firstElementChild.style.transform = `translate(${a * r}px,${-b * r}px)`;
      c.tasti.stick.classList.toggle('veloce', corsa);
      if (c.config.blocco && dy < -1.82 * r && abs(dx) < r) this.blocca(true);
      else if (this.corsa && dy > -0.65 * r) this.blocca(false);
    } else if (
      t.k === 'guarda' ||
      ((t.k === 'fire' || t.k === 'aim') && !Array.from(this.tocchi.values()).some((p) => p.k === 'guarda'))
    ) {
      t.x = x;
      t.y = y;
      if (abs(dx) + abs(dy) > 0)
        c.guarda(dx, dy, (c.config.sensibilita * 3.75) / min(650, max(295, min(c.h, c.w))));
    }
  }
  fine(e) {
    const t = this.tocchi.get(e.pointerId);
    if (!t) return;
    this.tocchi.delete(t.id);
    const c = this.c;
    (t.b || c.tasti[t.k])?.classList.remove('premuto', 'veloce');
    if (t.k === 'stick') {
      this.leva = null;
      this.blocca(this.corsa && e.type === 'pointerup');
      this.riposo();
    }
    if (t.azione) c.lascia(t.azione);
  }
}
