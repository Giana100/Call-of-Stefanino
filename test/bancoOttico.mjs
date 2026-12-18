// Test end-to-end del banco nel bundle di gioco, attraverso il menu di sviluppo.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { FOOD } from '../src/sistemi/Dispensa.js';

const dir = process.env.STUDIO_OUT;
if (dir) await mkdir(dir, { recursive: true });

function sequenza(n) {
  const o = L.officina,
    { b, f } = o;
  o.carica(n);
  const gl = b.set.r.getContext(),
    fotogrammi = [];
  for (let i = 0; i < 7; i++) {
    o.luce(i);
    o.frame(1 / 60);
    const { triangles, calls } = b.set.r.info.render;
    fotogrammi.push([triangles, calls, gl.getError(), b.set.idxLuce]);
  }
  return {
    n: b.w.number,
    titolo: f.titolo.textContent,
    fotogrammi,
    gesti: b.gesti.map((g) => g.mode),
    componenti: b.parti.reduce((n, p) => n + p.elementi.length, 0),
  };
}
function lente(n) {
  const o = L.officina,
    { b, f } = o;
  o.carica(n);
  o.visualizza(true);
  f.gesto.selectedIndex = b.gesti.findIndex((g) => g.mode === 'zoom');
  f.tempo.value = 5000;
  f.tempo.dispatchEvent(new Event('input'));
  o.frame(1 / 60);
  const c = f.canvas.getBoundingClientRect(),
    a = f.ottica.getBoundingClientRect();
  return [
    f.ottica.hidden,
    a.width,
    Math.hypot(a.x + a.width / 2 - c.x - c.width / 2, a.y + a.height / 2 - c.y - c.height / 2),
    b.vm.kits[b.w.id].root.visible,
  ];
}
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1420, 856, {
      profile: { name: 'Stefanino' },
      opt: { preset: 'high', dynamic: false, goal: 0 },
    });
    const { hit, ev, wait, size, key } = p;
    const foto = (a) => dir && p.snap(join(dir, a));
    await wait('!!window.L');
    await key('F9');
    await hit('#dispensaDev');
    await wait('!!L.officina && !!document.querySelector("#dso[open]")');
    const B = 'L.officina.b',
      k = (a) => hit('[data-k=' + a + ']');
    const c = (a, v, e = 'change') =>
      ev(
        '(()=>{const x=L.officina.f.' +
          a +
          ';x.value=' +
          JSON.stringify(v) +
          ';x.dispatchEvent(new Event("' +
          e +
          '"));return x.value;})()',
      );
    assert.equal(await ev('L.officina.f.articolo.length'), FOOD.length);
    await foto('Banco');
    await hit("[data-vista='2']");
    await k('orto');
    await k('perni');
    await k('ingombro');
    await c('apri', 72, 'input');
    await k('centra');
    await wait(B + '.sagoma.visible&&' + B + '.asse.visible');
    assert.deepEqual(await ev('[L.officina.b.separazione,L.officina.b.set.cam.isOrthographicCamera]'), [
      0.72,
      true,
    ]);
    await foto('Esploso');
    await c('apri', 0, 'input');
    await k('perni');
    await k('ingombro');
    await k('centra');
    for (const tipo of ['normali', 'filo']) {
      await k(tipo);
      await wait(B + '.flags.' + tipo);
      await foto(tipo);
      await k(tipo);
    }
    await hit("[data-page='1']");
    await k('analizza');
    await foto('Analisi');
    await hit("[data-riga='0']");
    await wait(B + '.flags.sola && ' + B + '.over.length===2');
    await foto('Contatto');
    await k('azzera');
    await hit("[data-page='2']");
    await c('foglio', 1);
    await foto('Carta');
    await c('zoom', 203, 'input');
    await foto('Zoom');
    await hit("[data-page='0']");
    await c('articolo', 20);
    await k('prosp');
    await hit("[data-vista='7']");
    await hit("[data-light='2']");
    await foto('Uva');
    await k('visore');
    await c('velocita', '.25');
    await c('tempo', 5420, 'input');
    await foto('FPS');
    assert.equal(await ev(B + '.velocita'), 0.25);
    await k('avvia');
    await wait(B + '.t>0.553');
    await k('avvia');
    await k('reset');
    await k('visore');
    for (let idx = 0; idx < 7; idx++) {
      await c('livello', idx);
      await wait('!L.officina.b.aggiorna');
      assert.ok(await ev(B + '.set.r.info.render.triangles>30'));
    }
    await c('livello', 0);
    console.log('Proiezioni, selezione, isolamento, etichetta, livelli e riproduzione a 0,25× verificati.');
    const dati = [];
    for (const w of [...FOOD].sort((a, b) => a.number - b.number)) {
      const r = await ev('(' + sequenza.toString() + ')(' + w.number + ')');
      assert.equal(r.n, w.number);
      assert.equal(r.titolo, w.name);
      assert.ok(r.componenti > 0);
      assert.ok(r.gesti.includes('esamina') && r.gesti.includes('ricarica'));
      for (const [i, [t, d, g, l]] of r.fotogrammi.entries()) {
        assert.ok(t > 50 && d > 0, 'nessuna geometria per ' + w.number);
        assert.equal(g, 0, 'errore WebGL per ' + w.number);
        assert.equal(i, l);
      }
      dati.push(r);
    }
    console.log(dati.length, 'articoli', dati.length * 7, 'combinazioni di luce');
    if (dir) await writeFile(join(dir, 'studio.json'), JSON.stringify(dati));
    await ev('L.officina.luce(2);true');
    for (const [w, h] of [
      [960, 540],
      [1440, 900],
      [1920, 1080],
      [2520, 1080],
      [3840, 1080],
    ]) {
      await size(w, h);
      await p.sleep(100);
      for (let n = 31; n <= 37; n++) {
        const [nascosta, d, delta, visibile] = await ev('(' + lente.toString() + ')(' + n + ')');
        assert.ok(
          !nascosta && d > 120 && delta < 1,
          'Lente ' + n + ' a ' + w + ' × ' + h + ' scarto ' + delta + ' diametro ' + d,
        );
        if (n === 31) await foto('Vinsanto-' + w);
      }
    }
    console.log('35 misure di centratura della lente');
    await k('visore');
    for (const [w, h] of [
      [1024, 576],
      [390, 844],
      [733, 387],
    ]) {
      await size(w, h);
      await foto('schermo' + w);
    }
    await key('Escape');
    await wait('!document.getElementById("dso") && !L.officina', 2500);
    await size(1280, 720);
    await hit('#dispensaDev');
    await wait('!!L.officina');
    await key('Escape');
    await wait('!L.officina');
    console.log('Chiusura e riapertura riuscite.');
  }),
);
