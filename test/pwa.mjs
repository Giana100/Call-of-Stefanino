import assert from 'node:assert/strict';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, iphone } from './Schermo.mjs';
await laboratorio((host) =>
  browser(host, async ({ open, sleep, errors }) => {
    const p = await open('', 844, 390, { opt: { preset: 'mobileLow' } }, null, {
      ...iphone,
      dpr: 2,
      avvio: 'attendi',
      inset: { left: 42, right: 42, top: 0, bottom: 18 },
    });
    const { tap, dimensione } = schermo(p),
      { ev, wait, send } = p;
    for (const [w, h] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [844, 390],
    ]) {
      await dimensione(w, h);
      await sleep(150);
      assert(
        await ev(
          '[...document.querySelectorAll("#scaricamento button,#avvioVideo")].every(el=>{const r=el.getBoundingClientRect();return r.width>45&&r.height>=30&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})',
        ),
      );
    }
    const click = async (sel) => {
      await tap(sel);
      await wait('!!window.L&&!document.getElementById("night").disabled', 50000);
    };
    await click('#preRapido');
    const letta = await ev('L.assets.scelta');
    assert.equal(letta.modo, 'subito');
    assert.equal(letta.px, 512);
    await wait('!!L.assets.espansione?.finita', 21000);
    const a = await ev('L.assets');
    assert.equal(a.espansione.rete, letta.poi);
    assert.equal(a.espansione.pronti, 16);
    assert.equal(a.materiali.selected, 512);
    assert.equal(a.materiali.decoded, 16);
    await wait('!!navigator.serviceWorker.controller', 12000);
    const manifest = await send('Page.getAppManifest');
    assert.equal(manifest.errors.length, 0);
    assert.equal(JSON.parse(manifest.data).display, 'standalone');
    assert(
      await ev(
        '(async()=>!!(await caches.match("/"))&&!(await caches.match("/presenze"))&&!(await caches.match("/join/ABCDEF")))()',
      ),
    );
    console.log('Cache fredda, byte prima e dopo il menu', a.downloaded, a.espansione.rete);
    await send('Network.emulateNetworkConditions', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await send('Page.reload');
    await wait('!!document.querySelector("#attesa.scegli")&&!window.L', 20000);
    assert.equal(await ev('document.getElementById("preloadSpazio").innerText'), '0 MB');
    await click('#preCompleto');
    assert.deepEqual(
      await ev('[L.assets.online,L.assets.downloaded,L.assets.cache,L.assets.materiali.selected]'),
      [false, 0, a.downloaded + a.espansione.rete, 512],
    );
    await tap('#night');
    await wait('L.mode==="intro"');
    await tap('#skip');
    await wait('L.mode==="play"&&L.manager.t>2.2');
    assert.equal(await ev('L.engine.renderer.getContext().getError()'), 0);
    assert.deepEqual(errors, []);
    console.log(
      'Riapertura offline, stessa mappa, avvio della partita e timer',
      await ev('[L.assets.cache,L.manager.t]'),
    );
  }),
);
