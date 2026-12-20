import { CAMBIO, CIMELIO, COFANETTO, LISTA } from '../sistemi/Fiorini.js';
import { FOOD, foodUnlocked } from '../sistemi/Dispensa.js';

const $ = (s) => document.getElementById(s);
const voci = [
  'play',
  'multi',
  'armamento',
  'boscaioli',
  'preferenze',
  'person',
  'records',
  'guida',
  'night',
  'orePiccole',
  'listen',
];
const avvioNotte = new Set(['night', 'orePiccole', 'multi']);
const focus = (n) => n?.focus({ preventScroll: true });
const file = globalThis.location?.protocol === 'file:';

// Curve tratte dalla griglia di quota del gioco, tracciate una sola volta.
function rilievo(alt) {
  const canvas = $('curveLuco'),
    w = (canvas.width = 1920),
    h = (canvas.height = 1080);
  const g = canvas.getContext('2d');
  if (!g) return;
  g.lineWidth = 1.1;
  g.strokeStyle = 'rgba(201,234,183,.105)';
  g.beginPath();
  for (let x = 0; x <= w; x += 72) {
    g.moveTo(x, 0);
    g.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += 72) {
    g.moveTo(0, y);
    g.lineTo(w, y);
  }
  g.stroke();
  const n = 96,
    m = 54,
    step = w / n;
  const z = Array.from({ length: m + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => alt((i - n * 0.5) * 9, (j - m * 0.5) * 9)),
  );
  g.strokeStyle = 'rgba(206,230,158,.255)';
  g.beginPath();
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = [z[j][i], z[j][i + 1], z[j + 1][i + 1], z[j + 1][i]];
      const top = Math.max(...q);
      for (let k = 2 * Math.ceil(Math.min(...q) / 2); k < top; k += 2) {
        let unisci = false;
        for (let c = 0; c < 4; c++) {
          const a = q[c],
            b = q[(c + 1) % 4];
          if (a <= k === b <= k) continue;
          const s = (k - a) / (b - a),
            x = (i + [s, 1, 1 - s, 0][c]) * step,
            y = (j + [0, s, 1, 1 - s][c]) * step;
          if (unisci) g.lineTo(x, y);
          else g.moveTo(x, y);
          unisci = !unisci;
        }
      }
    }
  g.stroke();
}
function testo(id, c) {
  const diario = c.diary,
    d = diario.data,
    f = diario.fiorini;
  switch (id) {
    case 'night':
      return [
        'Singolo   /   Sopravvivenza',
        'Luco fino all’alba',
        'Parti dal Valeri, recluta i Boscaioli e sopravvivi 15 minuti. Dopo il boss scegli se fuggire o restare.',
        'Gioca',
      ];
    case 'orePiccole':
      return [
        'Singolo   /   Sfida',
        'A digiuno',
        'Davanti al Valeri hai quattro cantucci, una pagnotta e la nebbia al tramonto.',
        'Gioca',
      ];
    case 'multi':
      return [
        'Squadra   /   1–8 giocatori',
        'Cooperativa',
        file
          ? 'Per giocare in squadra apri la versione del gioco su un server. Questo file funziona in solitaria.'
          : 'Crea una stanza o entra con un codice. Condividi le scorte e parla con la squadra.',
        'Apri lobby',
      ];
    case 'person':
      return [
        'Profilo locale',
        'Operatore',
        'Scegli nome, volto, divisa e accessori. Trascina il modello per vederlo da ogni lato.',
        'Personalizza',
      ];
    case 'records':
      return [
        'Diario personale',
        'Statistiche',
        `${d.games} partite   ·   ${d.kills} eliminazioni   ·   Record ${Math.floor((d.survival || 0) / 60)} min. Consulta tutti i tuoi record. `,
        'Apri diario',
      ];
    case 'preferenze':
      return [
        'Sistema',
        'Opzioni',
        'Regola grafica, audio e comandi. Personalizza la mira e il movimento della visuale.',
        'Modifica',
      ];
    case 'boscaioli':
      return [
        'Collezione   /   ' + $('totaliB').textContent,
        'I Boscaioli',
        'Scopri chi hai incontrato a Luco. Ruota il modello, ascolta le battute e scegli la divisa per la prossima notte.',
        'Sfoglia',
      ];
    case 'armamento':
      return [
        f.disponibile ? `Dispensa   /   ${f.saldo} fiorini` : 'Dispensa',
        'Armeria',
        `${FOOD.filter((w) => foodUnlocked(diario, w.id)).length} ricette su ${FOOD.length}. Scegli la dotazione diurna. Per gli acquisti visita Il Cambio.`,
        'Apri armeria',
      ];
    case 'guida':
      return [
        'Mappa   /   Botteghe',
        'Guida di Luco',
        `Trova il cofanetto e scopri dove acquistare le ${LISTA.length} ricette dell’officina.`,
        'Apri guida',
      ];
    default:
      return [
        'Giocatore singolo',
        'Esplorazione libera',
        'Esplora le cinque contrade, visita le botteghe e cerca i cimeli nascosti a Luco.',
        'Gioca',
      ];
  }
}
export function ingresso({ stato, binds, pretty, opt }) {
  const menu = $('menu'),
    guida = $('libretto'),
    indizi = $('aiutiMenu');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  let c,
    scelto = 'play',
    pad = false,
    prima = '',
    ultimo = '',
    ripeti = 0,
    ritorno = false;
  const ridotto = () => opt.riduci || quieto.matches;
  const hub = () =>
    c &&
    !menu.hidden &&
    !menu.inert &&
    !$('hub').hidden &&
    !guida.open &&
    !stato().view &&
    stato().mode === 'menu';

  function suggerisci(azione) {
    const tasti = pad
      ? [
          ['D-pad', 'Naviga'],
          ['A', azione],
          ['B', 'Indietro'],
        ]
      : touch.matches
        ? []
        : [
            ['↑ ↓', 'Naviga'],
            ['Invio', azione],
            ['G', 'Guida'],
          ];
    indizi.replaceChildren();
    for (const [comando, spiega] of tasti) {
      const r = document.createElement('span');
      for (const lettera of comando.split(' ')) {
        const key = document.createElement('kbd');
        key.textContent = lettera;
        r.append(key);
      }
      r.append(spiega);
      indizi.append(r);
    }
    menu.dataset.input = pad ? 'pad' : touch.matches ? 'touch' : 'tastiera';
  }
  function scegli(id, forza = false) {
    if (!c || !voci.includes(id) || (!forza && scelto === id)) return;
    $(scelto).classList.remove('attuale');
    scelto = id;
    $(id).classList.toggle('attuale', id !== 'listen');
    const [label, titolo, desc, azione] = testo(id, c);
    $('modalita').textContent = label;
    $('titoloModo').textContent = titolo;
    $('testoModo').textContent = desc;
    suggerisci(id === 'listen' ? 'Audio' : azione);
  }
  function cambia(usoPad) {
    if (usoPad === pad) return;
    pad = usoPad;
    scegli(scelto, true);
  }
  function apri() {
    if (!hub()) return;
    const f = c.diary.fiorini;
    f.aggiorna();
    $('tastoBanco').textContent = pretty(binds.interact);
    $('tastoMappa').textContent = pretty(binds.map);
    $('doteGuida').textContent = COFANETTO;
    $('saldoGuida').textContent = f.disponibile
      ? `${f.saldo} fiorini   ·   +${CIMELIO} per cimelio   ·   +1 ogni ${CAMBIO} Stefanini guadagnati`
      : 'Salvataggio non disponibile in questo browser.';
    guida.showModal();
    guida.scrollTop = 0;
  }
  $('guida').onclick = apri;
  for (const id of voci) {
    const btn = $(id);
    btn.addEventListener('pointerenter', (e) => {
      if (!hub() || e.pointerType === 'touch') return;
      prima = 'mouse';
      cambia(false);
      scegli(id);
    });
    btn.addEventListener('focus', () => {
      if (hub()) scegli(id, true);
    });
    btn.addEventListener(
      'click',
      () => {
        if (!hub()) return;
        scegli(id);
        ritorno = true;
      },
      true,
    );
  }
  guida.addEventListener('close', () => {
    if (hub()) focus($(scelto));
  });
  touch.addEventListener('change', () => scegli(scelto, true));

  function muovi(tasto) {
    const i = voci.indexOf(scelto);
    let j = i;
    if (tasto === 'ArrowDown' || tasto === 'ArrowUp')
      j = (i + (tasto === 'ArrowDown' ? 1 : -1) + voci.length) % voci.length;
    if (tasto === 'ArrowRight') j = [8, 8, 8, 8, 8, 6, 7, 8, 9, 0, 0][i];
    if (tasto === 'ArrowLeft') j = [9, 9, 9, 9, 9, 4, 5, 6, 0, 8, 9][i];
    if (tasto === 'Home') j = 0;
    if (tasto === 'End') j = voci.length - 1;
    scegli(voci[j]);
    focus($(voci[j]));
  }
  function tasto(e) {
    if (!c || e.metaKey || e.ctrlKey || e.altKey) return false;
    if (guida.open) {
      if (e.code === 'Escape' || e.code === 'KeyG') {
        e.preventDefault();
        if (!e.repeat) guida.close();
      }
      return true;
    }
    if (!hub()) return false;
    cambia(false);
    if (e.code === 'Tab') {
      const idx = voci.indexOf(document.activeElement.id);
      const j =
        idx === -1
          ? e.shiftKey
            ? voci.length - 1
            : 0
          : (idx + (e.shiftKey ? -1 : 1) + voci.length) % voci.length;
      e.preventDefault();
      focus($(voci[j]));
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.code)) {
      e.preventDefault();
      muovi(e.code);
    } else if (e.code === 'KeyG') {
      e.preventDefault();
      if (!e.repeat) apri();
    } else if (['Enter', 'NumpadEnter', 'Space'].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) $(scelto).click();
    } else if (e.code === 'Escape' && scelto !== 'play') {
      e.preventDefault();
      muovi('Home');
    } else return false;
    return true;
  }

  function pannello(k) {
    const { mode, view } = stato();
    if (guida.open) {
      if (k === 'B' || k === 'A') guida.close();
      else guida.scrollBy({ top: k === 'ArrowUp' ? -72 : k === 'ArrowDown' ? 72 : 0 });
      return;
    }
    const sotto =
      mode === 'menu'
        ? view
          ? $(view)
          : $('wardrobe')
        : mode === 'squad'
          ? document.querySelector('#entrance:not([hidden]),#book:not([hidden])')
          : null;
    if (!sotto || sotto.hidden) return;
    if (k === 'B') {
      if (mode === 'squad') sotto.querySelector('[data-leave]')?.click();
      else if (view) sotto.querySelector('.close')?.click();
      else $('doneEdit').click();
      return;
    }
    const tutti = [
      ...sotto.querySelectorAll('button:enabled,input:enabled:not([type=hidden]),select:enabled'),
    ].filter((b) => b.tabIndex >= 0 && b.getClientRects().length);
    if (!tutti.length) return;
    const at = tutti.indexOf(document.activeElement),
      elemento = tutti[at];
    if (k === 'A' && elemento) {
      elemento.click();
      return;
    }
    const avanti = k === 'ArrowRight' || k === 'ArrowDown';
    if (
      elemento &&
      ((elemento.closest('.families') && ['ArrowLeft', 'ArrowRight'].includes(k)) ||
        (elemento.closest('#cards') && ['ArrowUp', 'ArrowDown'].includes(k)))
    ) {
      elemento.dispatchEvent(
        new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true }),
      );
      return;
    }
    if (elemento && (k === 'ArrowRight' || k === 'ArrowLeft')) {
      if (elemento.type === 'range' || elemento.tagName === 'SELECT') {
        if (elemento.type === 'range') {
          if (avanti) elemento.stepUp();
          else elemento.stepDown();
        } else
          elemento.selectedIndex = Math.max(
            0,
            Math.min(elemento.options.length - 1, elemento.selectedIndex + (avanti ? 1 : -1)),
          );
        elemento.dispatchEvent(new Event('input', { bubbles: true }));
        elemento.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
    }
    const prossimo = tutti[at === -1 ? 0 : (at + (avanti ? 1 : -1) + tutti.length) % tutti.length];
    focus(prossimo);
    prossimo.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function frame(ora) {
    if (stato().mode === 'squad' && c?.controlli?.pad) return;
    if (!c || document.hidden || (menu.inert && $('overlay').hidden) || !document.hasFocus()) return;
    const home = hub();
    if (menu.classList.contains('quieto') !== ridotto()) menu.classList.toggle('quieto', ridotto());
    if (home && ritorno) {
      ritorno = false;
      scegli(scelto, true);
      if (pad || prima === 'tastiera') focus($(scelto));
    }
    let rilevati;
    try {
      rilevati = navigator.getGamepads?.();
    } catch {
      return;
    }
    if (!rilevati) return;
    let k = '';
    for (const p of rilevati) {
      if (!p?.connected || p.mapping !== 'standard') continue;
      const t = (i) => p.buttons[i]?.pressed;
      k = t(1)
        ? 'B'
        : t(0)
          ? 'A'
          : t(12) || p.axes[1] < -0.62
            ? 'ArrowUp'
            : t(13) || p.axes[1] > 0.62
              ? 'ArrowDown'
              : t(14) || p.axes[0] < -0.62
                ? 'ArrowLeft'
                : t(15) || p.axes[0] > 0.62
                  ? 'ArrowRight'
                  : '';
      if (k) break;
    }
    if (!k) {
      ultimo = '';
      return;
    }
    if (k === ultimo && (ora < ripeti || k === 'A' || k === 'B')) return;
    ripeti = ora + (k === ultimo ? 185 : 410);
    ultimo = k;
    cambia(true);
    if (home) {
      if (k === 'A') $(scelto).click();
      else muovi(k === 'B' ? 'Home' : k);
    } else pannello(k);
  }
  return {
    inizia(session) {
      c = session;
      rilievo(c.engine.alt);
      if (file) $('multi').querySelector('span').textContent = 'Richiede server';
      scegli('play', true);
    },
    notturno: () => avvioNotte.has(scelto),
    ridotto,
    tasto(e) {
      prima = 'tastiera';
      return tasto(e);
    },
    frame,
  };
}
