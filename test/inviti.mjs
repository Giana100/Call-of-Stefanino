// Riproduce gli stati del messaggio di anteprima sullo schermo. Il test
// crossplay.mjs controlla a parte il collegamento reale e l'ingresso in gioco.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, iphone } from './Schermo.mjs';
const dir = mkdtempSync('dist/inviti-') + '/';
console.log('Inviti ·', dir);
function prepara(stato) {
  const o = L.online;
  o.cancelPreview();
  document.querySelector('#rejoinRoom').disabled = stato !== 'rientro';
  document.querySelector('#pickServer').hidden = stato !== 'rientro';
  if (stato === 'rientro') document.querySelector('#newServer').replaceChildren(new Option('Europa', 'E'));
  if (stato === 'inizio' || stato === 'rientro') return;
  const code = 'AZX123';
  o.inquiry = code;
  const n = stato === 'piena' ? 8 : stato === 'rinforzo' ? 7 : 2;
  const players = Array.from({ length: n }, (_, i) => ({
    name: n === 2 ? ['Elia', 'Dino'][i] : 'Stefanino#' + (i + 1),
    online: i !== 4,
  }));
  o.receive({
    t: 'preview',
    code,
    players,
    settings: { difficulty: 1, max: 8, late: true },
    phase: stato === 'rinforzo' ? 'play' : 'lobby',
    level: stato === 'rinforzo' ? 21 : 0,
    elapsed: 300,
  });
}
function misura() {
  const e = document.querySelector('#entrance'),
    r = e.getBoundingClientRect();
  const v = [...e.querySelectorAll('button,input,select')].filter((x) => x.getClientRects().length);
  const problemi = [];
  for (const el of v) {
    const b = el.getBoundingClientRect(),
      x = b.x + b.width / 2,
      y = b.y + b.height / 2;
    const label = el.id || el.innerText;
    if (
      b.x < r.x - 1 ||
      b.y < r.y - 1 ||
      b.bottom > r.bottom + 1 ||
      b.right > r.right + 1 ||
      (!el.disabled && !el.contains(document.elementFromPoint(x, y))) ||
      b.height < 33 ||
      b.width < 40
    )
      problemi.push([label, Math.round(x), Math.round(y), b.width, b.height]);
  }

  const testi = [
    ...e.querySelectorAll('h2, #peekCode, #peekText, #lateRoom legend, #lateRoom small, #findRoom label'),
  ].filter((x) => x.getClientRects().length);
  const boxes = [...v, ...testi].map((x) => [x.id || x.tagName, x.getBoundingClientRect()]);
  for (const el of testi) {
    const b = el.getBoundingClientRect();
    if (
      b.top < r.top - 1 ||
      b.bottom > r.bottom + 1 ||
      b.left < r.left - 1 ||
      b.right > r.right + 1 ||
      (el.scrollHeight > el.clientHeight + 1 && el.clientHeight)
    )
      problemi.push(['testo', el.id || el.tagName, b.y, b.height, el.scrollHeight, el.clientHeight]);
  }
  for (let i = 0; i < boxes.length; i++)
    for (const [id, b] of boxes.slice(i + 1)) {
      const [nome, c] = boxes[i];
      if (
        Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top) > 1 &&
        Math.min(b.right, c.right) - Math.max(b.left, c.left) > 1
      )
        problemi.push(['sovrapposti', nome, id]);
    }
  return {
    w: innerWidth,
    h: innerHeight,
    scroll: [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight],
    pulsanti: v.length,
    problemi,
  };
}
await laboratorio((origin) =>
  browser(origin, async ({ open, errors, sleep }) => {
    const p = await open('', 844, 280, { opt: { preset: 'mobileLow' } }, null, {
      ...iphone,
      avvio: 'subito',
    });
    const { tap, dimensione, centro, tocca } = schermo(p);
    await tap('#multi');
    await p.wait('L.online.page==="entrance"');
    const errori = [];
    for (const [w, h, sx, giu] of [
      [844, 280, 47, 20],
      [667, 284, 0, 0],
      [568, 254, 0, 0],
      [740, 320, 32, 15],
      [932, 430, 59, 21],
      [390, 766, 0, 21],
    ]) {
      await p.send('Emulation.setSafeAreaInsetsOverride', {
        insets: { top: 0, left: sx, right: sx, bottom: giu },
      });
      await dimensione(w, h);
      for (const stato of ['inizio', 'rientro', 'invito', 'piena', 'rinforzo']) {
        await p.ev('(' + prepara + ')(' + JSON.stringify(stato) + ');true');
        await sleep(95);
        const a = await p.ev('(' + misura + ')()');
        if (a.pulsanti < 3 || a.problemi.length || a.scroll.some((d) => d > 1)) errori.push([stato, a]);
        if (w === 844 || w === 568) await p.snap(dir + stato + w);
        if (stato === 'piena' && w === 844) {
          const q = await centro('#peekPlayers');
          await tocca('Start', q);
          for (let i = 1; i <= 6; i++) await tocca('Move', { ...q, x: q.x - i * 20 });
          await tocca('End');
          await p.wait('document.querySelector("#peekPlayers").scrollLeft>10');
          await centro('#otherCode');
        }
      }
    }
    console.log('Difetti', errori.length, JSON.stringify(errori).slice(0, 1450));
    assert.deepEqual(errors, []);
    assert.deepEqual(errori, []);
    console.log('Inviti · tutti i pulsanti raggiungibili in 30 configurazioni');
  }),
);
