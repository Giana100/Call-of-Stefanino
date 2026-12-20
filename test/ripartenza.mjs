import assert from 'node:assert/strict';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, iphone } from './Schermo.mjs';

await laboratorio((host) =>
  browser(host, async ({ open, errors }) => {
    const p = await open('', 844, 390, { opt: { preset: 'mobileHigh' } }, null, {
      ...iphone,
      avvio: 'attendi',
    });
    const { wait, ev } = p,
      { tap, centro } = schermo(p);
    const avviso = 'document.getElementById("fail")';
    await ev('window.prima=true;true');
    await tap('#preRapido');
    await wait('parseInt(document.getElementById("attesaPerc").textContent)>=60', 45000);
    await ev(
      'document.getElementById("game").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext();true',
    );
    await wait('!' + avviso + '.hidden');
    await p.sleep(600);
    assert.equal(await ev('!!document.getElementById("recuperoVideo")'), false);
    assert.match(await ev(avviso + '.textContent'), /Riprova/);
    assert(await centro('#attesaRiprova'));
    await tap('#attesaRiprova');
    await wait('!window.prima&&!!document.querySelector("#attesa.scegli")', 45000);
    assert.equal(await ev('document.getElementById("avvioVideo").value'), 'mobileLow');
    await tap('#preRapido');
    await wait('window.L?.assets.ready', 73000);
    const stats = await ev(
      '[L.opt.preset,L.assets.shaderMs,L.assets.programs,L.engine.renderer.getContext().isContextLost()]',
    );
    assert.equal(stats[0], 'mobileLow');
    assert.equal(stats[3], false);
    assert(stats[2] > 10);
    console.log('Riprova dalla cache, profilo, shader ms e programmi', stats);
    assert.deepEqual(
      errors.filter((e) => !/CONTEXT_LOST|context lost|context is lost|context was lost/i.test(e)),
      [],
    );
  }),
);
