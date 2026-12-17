import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { PROFILI } from '../src/video/Profili.js';

await laboratorio((origin) =>
  browser(origin, async ({ open }) => {
    const p = await open('', 1440, 900);
    await p.wait('!!window.L');
    const select = async (k, v) =>
      p.ev(
        `(()=>{const el=document.querySelector('[data-video=${k}]');el.value='${v}';el.dispatchEvent(new Event('change'))})()`,
      );
    const profile = (id) => p.hit('[data-profile=' + id + ']');
    await p.hit('#menu .settings');
    await p.hit('#sections button:nth-child(2)');
    for (const [i, id] of PROFILI.entries()) {
      await profile(id);
      assert.deepEqual(await p.ev('[L.opt.preset,L.engine.ombre.stats.level,L.opt.distance,L.opt.lod]'), [
        id,
        i,
        i,
        i,
      ]);
    }
    await select('lod', 2);
    await select('textureSize', 1024);
    await select('goal', 0);
    assert.equal(await p.ev('L.opt.dynamic'), false);
    await select('dynamic', true);
    await profile('low');
    await profile('custom');
    assert.deepEqual(await p.ev('[L.opt.lod,L.opt.textureSize,L.opt.dynamic,L.opt.goal]'), [
      2,
      1024,
      true,
      60,
    ]);
    await profile('high');
    const before = await p.ev('JSON.stringify(L.opt)');
    await p.hit('.prova13');
    await p.wait('L.banco.acceso && L.banco.sagome.length===50');
    await p.key('Escape');
    await p.wait('!L.banco.acceso');
    assert.equal(await p.ev('JSON.stringify(L.opt)'), before);
    await p.hit('.prova13');
    await p.wait('L.banco.risultato?.voci.length===5&&!L.banco.acceso', 65000);
    assert.equal(await p.ev('JSON.stringify(L.opt)'), before);
    assert.equal(await p.ev('document.querySelectorAll(".esito13 tbody tr").length'), 5);
    await p.hit('#settings .closePanel');
    await p.hit('#play');
    await p.wait('L.mode==="play"');
    await p.ev('L.play()');
    await p.key('F10');
    await p.wait('L.diagnosi?.aperto && L.diagnosi.dati.frames.length>12');
    for (let i = 1; i <= 7; i++) {
      const frame = await p.ev('L.engine.video.frame');
      await p.key('PageDown', 'PageDown', 34);
      await p.wait('L.diagnosi.viste.id===' + i + '&&L.engine.video.frame>' + (frame + 4));
      if (i === 4) assert(await p.ev('L.diagnosi.viste.rete.geometry.drawRange.count>0'));
    }
    await p.key('F10');
    await p.wait(
      '!L.diagnosi.aperto && !L.engine.scene.userData.diagnosi && !L.engine.scene.overrideMaterial',
    );
    assert.equal(await p.ev('L.diagnosi.gpu.queue.length'), 0);
    assert.equal(await p.ev('L.assets.late'), 0);
    assert(await p.ev('document.getElementById("fail").hidden'));
    console.log(
      'Video · 5 preset, personalizzazione, annullamento, consiglio, F10 e ritorno al gioco verificati.',
    );
  }),
);
