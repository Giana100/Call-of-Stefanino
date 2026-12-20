import assert from 'node:assert/strict';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, iphone } from './Schermo.mjs';

function controllo() {
  const div = document.getElementById('compagniHud');
  const r = div.getBoundingClientRect();
  const insieme = [...div.querySelectorAll('.compagnoHud')];
  const incroci = [];
  const numeri = document.getElementById('valoriTouch').getBoundingClientRect();
  if (
    Math.min(r.right, numeri.right) > Math.max(r.left, numeri.left) + 1 &&
    Math.min(r.bottom, numeri.bottom) > Math.max(r.top, numeri.top) + 1
  )
    incroci.push('vita');
  for (const id of ['hpTouch', 'lvTouch', 'soldiTouch']) {
    const el = document.getElementById(id);
    if (el.getBoundingClientRect().height > parseFloat(getComputedStyle(el).lineHeight) + 1)
      incroci.push(id);
  }
  if (L.mode !== 'play') incroci.push(L.mode);
  for (const [id, b] of Object.entries(L.controlli.tasti)) {
    const v = b.getBoundingClientRect();
    if (!v.width || !v.height || b.hidden) continue;
    if (
      Math.min(r.right, v.right) > Math.max(r.left, v.left) + 1 &&
      Math.min(r.bottom, v.bottom) > Math.max(r.top, v.top) + 1
    )
      incroci.push(id);
  }
  return {
    incroci,
    numero: insieme.length,
    forma: div.dataset.forma,
    visibili:
      r.width > 0 &&
      r.height > 0 &&
      r.left >= -0.6 &&
      r.top >= -0.6 &&
      r.bottom <= innerHeight + 0.6 &&
      r.right <= innerWidth + 0.6,
    testi: insieme
      .flatMap((b) => [...b.querySelectorAll('b,small,output,em')])
      .filter((t) => !t.textContent.trim() || !t.offsetWidth || t.scrollWidth > t.offsetWidth + 1)
      .map((t) => t.textContent),
  };
}

// Al cambio di fase del minuto 10 l'orologio, il miniboss e il titolo
// rimangono sullo schermo insieme. Misuriamo le righe prima del prossimo frame.
function arrivoCapo() {
  const hud = document.getElementById('hud');
  const capo = document.getElementById('boss'),
    annuncio = document.getElementById('cue');
  const r = capo.cloneNode(true),
    a = annuncio.cloneNode(true);
  const prima = hud.classList.contains('coopView');
  const errore = [];
  capo.replaceWith(r);
  annuncio.replaceWith(a);
  try {
    r.firstElementChild.textContent = 'Il re della merenda · eco lungo';
    a.className = '';
    a.firstElementChild.textContent = 'Luco fino all’alba';
    a.querySelector('strong').textContent = 'Il contagio';
    a.querySelector('span').textContent = 'Stanno cambiando. E il bar ha finito il ghiaccio.';
    r.hidden = a.hidden = false;
    for (const coop of [false, true]) {
      hud.classList.toggle('coopView', coop);
      const orologio = document.getElementById('tempoTouch').getBoundingClientRect();
      const barra = r.getBoundingClientRect(),
        titolo = a.getBoundingClientRect();
      if (
        orologio.bottom > barra.top ||
        barra.bottom + 2 > titolo.top ||
        titolo.bottom > innerHeight / 2 - 2 ||
        !titolo.height ||
        !barra.height
      ) {
        errore.push({
          coop,
          t: orologio.bottom,
          b: [barra.top, barra.bottom],
          a: [titolo.top, titolo.bottom],
        });
      }
    }
  } finally {
    r.replaceWith(capo);
    a.replaceWith(annuncio);
    hud.classList.toggle('coopView', prima);
  }
  return errore;
}

function avvisoIncarico() {
  const h = L.controlli;
  const v = document.getElementById('notices'),
    o = document.getElementById('obiettivo');
  const n = v.cloneNode(false),
    m = o.cloneNode(true);
  n.innerHTML =
    '<div class="gainNote rare"><svg></svg><span><b>Primo taglio</b>Francesco · 1/21</span></div>';
  m.hidden = false;
  m.querySelector('b').textContent = 'L’edizione della sera';
  m.querySelector('output').textContent = '04:26';
  m.querySelector('span').textContent = 'Trova e accompagna il superstite';
  v.replaceWith(n);
  o.replaceWith(m);
  const problemi = [];
  try {
    h.ultimaScheda = '';
    h.hud(1, L.s, h.suggerimento);
    const area = n.getBoundingClientRect();
    if (!area.width || !area.height) problemi.push('nascosto');
    for (const el of [m, document.getElementById('compagniHud'), ...Object.values(h.tasti)]) {
      const r = el.getBoundingClientRect();
      if (
        Math.min(area.right, r.right) - Math.max(area.left, r.left) > 1 &&
        Math.min(area.bottom, r.bottom) - Math.max(area.top, r.top) > 1
      )
        problemi.push(el.id || el.dataset.comando);
    }
  } finally {
    n.replaceWith(v);
    m.replaceWith(o);
    h.ultimaScheda = '';
  }
  return problemi;
}
function coppia() {
  const c = L.c.bosco,
    s = L.s;
  L.c.run.timer('grace', 120);
  L.c.run.level = 110;
  L.c.run.lives = 2;
  L.c.run.lv.hp = 10;
  L.c.run.hp = 300;
  L.c.run.economy.balance = 327456;
  // Isoliamo la disposizione del campo di gioco anche se gli alleati
  // accumulano EXP a sufficienza per aprire il pannello di scelta.
  Object.defineProperty(L.c.run, 'threshold', { value: 10000 });
  c.punti = [];
  c.lista = [];
  c.riservato = '';
  const a = c.membro(s);
  return ['francesco', 'simone'].map((id, i) => {
    const x = s.x + 1.25 - i * 2,
      z = s.z + 2;
    const o = c.nuovo(id, { x, z, y: L.engine.alt(x, z), layer: 0, tipo: 'attesa', yaw: 0 }, false);
    return c.recluta(o, a);
  });
}
await laboratorio((host) =>
  browser(host, async ({ open, sleep, errors }) => {
    const p = await open('', 844, 280, { opt: { preset: 'mobileMedium' } }, null, {
      ...iphone,
      inset: { left: 44, right: 44, top: 0, bottom: 15 },
      dpr: 2,
      avvio: 'subito',
    });
    const { ev, wait } = p,
      { tap, dimensione } = schermo(p);
    await tap('#night');
    await wait('L.mode==="intro"');
    await tap('#skip');
    await wait('L.mode==="play"&&L.manager.t>1');
    assert.deepEqual(await ev('(' + coppia.toString() + ')()'), [true, true]);
    await wait('document.querySelectorAll("#compagniHud .compagnoHud").length===2');
    const problemi = [];
    for (const [w, h] of [
      [844, 280],
      [568, 320],
      [844, 390],
      [915, 412],
      [1024, 768],
      [390, 844],
    ]) {
      await dimensione(w, h, 2);
      for (const layout of [2, 3, 4])
        for (const mancino of [false, true]) {
          await ev(
            `{const h=L.controlli; Object.assign(h.config,{layout:${layout},mancino:${mancino}});document.documentElement.classList.toggle('sinistraT',h.config.mancino);document.documentElement.dataset.dita=String(h.config.layout);h.posiziona();}true`,
          );
          await sleep(240);
          const r = await ev('(' + controllo.toString() + ')()');
          const id = [w, h, layout, mancino ? 'sx' : 'dx'].join('-');
          if (w > h) {
            const collisioni = await ev('(' + arrivoCapo.toString() + ')()');
            if (collisioni.length) problemi.push({ id, collisioni });
            const nota = await ev('(' + avvisoIncarico.toString() + ')()');
            if (nota.length) problemi.push({ id, nota });
          }
          if (process.env.LUCO_FOTO) await p.snap(process.env.LUCO_FOTO + id);
          if (r.incroci.length || r.testi.length || !r.visibili || r.numero !== 2)
            problemi.push({ id, ...r });
        }
    }
    assert.deepEqual(problemi, []);
    assert.deepEqual(errors, []);
    console.log('Due alleati e tutti gli indicatori leggibili in 36 configurazioni touch.');
  }),
);
