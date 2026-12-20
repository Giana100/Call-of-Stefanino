import { nomi } from './Schema.js';
// Pittogrammi originali in una griglia di 28 px. I bersagli tattili
// restano indipendenti dal tratto grafico.
const forme = {
  fire: 'M4 23l-1-4L17 5q5-4 8-2 2 3-2 8L9 25l-5-2Zm11-16 6 6M6 16l6 6M8 14l6 6M3 24l-1 2',
  aim: 'M14 4a10 10 0 1 0 .01 0M14 1v8m0 10v8M1 14h8m10 0h8M14 13v2',
  jump: 'M5 20l9-8 9 8M5 13l9-8 9 8M3 24h22',
  dash: 'M8 6l7 8-7 8m8-16 7 8-7 8M2 10h4m-5 4h8m-7 4h4',
  grenade:
    'M12 8l-1-4 6-2 7 4M7 12Q3 17 8 23T21 18L19 9 15 7 7 10Z M7 16l13-4M8 21l13-4M10 10l5 14M14 9l5 12',
  reload: 'M24 10A10 10 0 0 0 6 8L3 12m.4-7L3 12l7-.4M4 18a10 10 0 0 0 18 2l3-4m-.4 7 .4-7-7 .4',
  melee: 'M2 26l9-9m-4-4 8 8M9 15 22 2h4v5L13 19M5 21l2 2',
  crouch: 'M13 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M17 13l-5-4-6 7 2 2 9-1 3 8M11 12l4 3 8-3M8 19l4 3-9 2',
  pause: 'M10 5H7v18h3zM21 5h-3v18h3z',
  map: 'M4 6l7-3 7 3 6-3v19l-6 3-7-3-7 3zM11 3v19m7-16v19',
  menu: 'M4 5h7v7H4zM17 5h7v7h-7zM4 17h7v7H4zM17 17h7v7h-7z',
  pin: 'M14 26C12 23 5 16 5 11A9 9 0 1 1 23 11C23 16 16 23 14 26ZM11 11a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  interact:
    'M8 14V7a2 2 0 0 1 4 0v6V4a2 2 0 0 1 4 0v9-7a2 2 0 0 1 4 0v7-3a2 2 0 0 1 4 0v8l-4 7H10L3 15q-1-4 3-2l3 3',
  cards: 'M4 9l-3 2 3 11m20-13 3 2-3 11M7 5h14v19H7zM14 9l1 4 3 1-3 1-1 4-1-4-3-1 3-1z',
  sprint: 'M9 12V8a5 5 0 0 1 10 0v4M6 12h16v13H6zM14 17v4',
  speaker: 'M10 4v10a4 4 0 1 0 8 0V4a4 4 0 0 0-8 0M6 12v2a8 8 0 0 0 16 0v-2M14 22v4',
};
export const pict = (k) =>
  `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${forme[k] || forme.interact}"/></svg>`;
export const slot = (k) => ['one', 'two', 'g0', 'g1'].includes(k);
export function pulsante(k, edit = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.tabIndex = edit ? 0 : -1;
  b.setAttribute('aria-label', nomi[k]);
  b.dataset.comando = k;
  b.className =
    'tastoTouch ' +
    (slot(k)
      ? 'tascaTouch'
      : k === 'interact' || k === 'alt' || k === 'cards'
        ? 'azioneTouch'
        : 'cerchioTouch');
  if (k === 'stick') b.innerHTML = '<i class="pomello"></i><i class="riservaT"><b></b></i>';
  else if (k === 'map' && !edit) b.innerHTML = '<canvas id="mappaTouch" width="184" height="184"></canvas>';
  else if (slot(k))
    b.innerHTML =
      '<i>' +
      (k === 'one' || k === 'g0' ? '1' : '2') +
      '</i><b>' +
      (edit ? nomi[k] : '—') +
      '</b><span></span>';
  else
    b.innerHTML =
      pict(k) + '<span>' + (['interact', 'cards', 'alt'].includes(k) ? nomi[k] : '') + '</span>';
  return b;
}
