import { icon } from '../sistemi/Emblemi.js';
import { RARITIES } from '../sistemi/bilanciamento.js';

// La mano appartiene sempre alla partita. Cambiare interfaccia, morire
// o perdere il focus non consuma una carta.
export class Rapide {
  constructor(controlli) {
    this.h = controlli;
    this.box = document.createElement('aside');
    this.box.id = 'sceltaVeloce';
    this.box.hidden = true;
    document.getElementById('hud').append(this.box);
    this.box.addEventListener('click', (e) => {
      const k = e.target.closest('button')?.dataset.rapida;
      if (k != null) this.premi(k);
    });
  }
  nascondi() {
    this.box.hidden = true;
    this.vista = null;
  }
  tasto(e) {
    const h = this.h;
    if (e.metaKey || e.ctrlKey || e.altKey || !h.gioco || !h.c.run.hand) return false;
    if (!this.box.hidden && /^(Digit|Numpad)[1-5]$/.test(e.code)) {
      e.preventDefault();
      if (!e.repeat) this.conferma(+e.code.at(-1) - 1);
      return true;
    }
    if (e.code === h.ui.binds.cards && h.opt.rapidaCarte) {
      e.preventDefault();
      if (!e.repeat) h.premi('cards');
      return true;
    }
    return false;
  }
  aggiorna() {
    const h = this.h,
      c = h.c,
      r = c.run;
    if (
      !r.hand ||
      !h.gioco ||
      h.pad ||
      !h.opt.rapidaCarte ||
      (c.coop && c.coop.me?.life !== 'up') ||
      this.rimandata === r.hand.cards ||
      c.game.piazza?.proposte ||
      (c.game.state.finale && !c.game.state.scelta) ||
      (h.touch && h.azione()?.tipo === 'quiz')
    ) {
      if (!this.box.hidden) this.nascondi();
      return;
    }
    if (this.vista === r.hand.cards && !this.box.hidden) return;
    this.vista = r.hand.cards;
    this.box.hidden = false;
    this.scelta = -1;
    this.attesa = 0;
    const carte = r.hand.cards.map(
      (a, i) => `<button data-rapida="${i}" style="--offerta:${RARITIES[a.rarity].color}">
  <kbd>${i + 1}</kbd>${icon(a.icon)}<b>${a.name}</b><i>${r.siCombina(a.id) ? '✦ ' : ''}${a.rank}→${a.next}</i></button>`,
    );
    this.box.innerHTML = `<div>${carte.join('')}<button data-rapida="apri" aria-label="Mostra tutte le carte">＋</button></div>
  <footer><span>Livello ${r.hand.level}　·　${h.touch ? 'Tocca un potere' : '1–5 scegli　/　' + h.ui.pretty(h.ui.binds.cards) + ' dettagli'}</span><button data-rapida="dopo">Più tardi</button><button data-rapida="si" hidden>Conferma</button></footer>`;
    this.box.querySelector('[data-rapida="dopo"]').hidden = !h.touch;
  }
  premi(k) {
    const h = this.h;
    if (k === 'apri') return h.premi('cards');
    if (k === 'dopo') {
      this.rimandata = this.vista;
      return this.nascondi();
    }
    if (k === 'si') return this.conferma(this.scelta);
    if (!this.vista?.[k]) return;
    this.scelta = Number(k);
    const a = this.vista[k];
    for (const b of this.box.querySelectorAll('div button'))
      b.classList.toggle('presa', b.dataset.rapida === k);
    this.box.querySelector('footer span').textContent = RARITIES[a.rarity].name + ' · ' + a.description;
    this.box.querySelector('[data-rapida="si"]').hidden = false;
    this.box.querySelector('[data-rapida="dopo"]').hidden = true;
  }
  conferma(i) {
    const h = this.h,
      c = h.c,
      r = c.run;
    if (!h.gioco || !this.vista?.[i] || this.vista !== r.hand?.cards || performance.now() < this.attesa)
      return;
    if (c.coop) {
      c.coop.host.panelAction('card' + i);
      this.attesa = performance.now() + 500;
    } else if (r.choose(i)) {
      r.deal();
      this.nascondi();
    }
  }
}
export function dettaglio(c, pane, hand, i) {
  const a = hand.cards[i],
    b = pane.querySelector('.confermaT');
  if (!b || !a) return;
  const evo = c.run.siCombina(a.id);
  b.hidden = false;
  b.style.setProperty('--rango', RARITIES[a.rarity].color);
  b.querySelector('b').textContent = a.name + '   ' + a.rank + ' → ' + a.next;
  b.querySelector('span').textContent = a.description + (evo ? '　✦ ' + evo.name : '');
  for (const q of pane.querySelectorAll('.offer'))
    q.setAttribute('aria-pressed', String(q.dataset.do === 'card' + i));
  b.querySelector('button').dataset.do = 'scegli' + i;
}
