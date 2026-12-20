import assert from 'node:assert/strict';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, android } from './Schermo.mjs';

await laboratorio((host) =>
  browser(host, async ({ open, errors, sleep }) => {
    const p = await open('', 844, 390, { opt: { preset: 'mobileHigh' } }, null, { ...android, dpr: 2.5 });
    const { ev, wait } = p;
    const { tap } = schermo(p);
    await wait('window.L&&L.controlli.touch');
    await tap('#preferenze');
    await tap('#sections button:nth-child(2)');
    assert.deepEqual(
      await ev('[...document.querySelectorAll("[data-profile]")].map(e=>e.dataset.profile)'),
      ['mobileLow', 'mobileMedium', 'mobileHigh', 'custom'],
    );
    assert.equal(await ev('document.querySelector("[data-video=textureSize]").options.length'), 3);
    for (const [k, goal, size, lights] of [
      ['mobileLow', 30, 759, 1],
      ['mobileMedium', 45, 1266, 2],
      ['mobileHigh', 60, 1872, 3],
    ]) {
      await tap('[data-profile=' + k + ']');
      assert.deepEqual(
        await ev(
          '[L.opt.goal,L.engine.renderer.domElement.width,L.engine.video.luci,L.engine.film.stats.portatile]',
        ),
        [goal, size, lights, true],
      );
    }
    await tap('#settings .closePanel');
    await tap('#night');
    await wait('L.mode==="intro"');
    await tap('#skip');
    await wait('L.mode==="play"');
    await ev('L.c.run.timer("grace",120);true');
    await wait('L.manager.t>1.9');
    const gl = () =>
      ev(
        '[L.engine.renderer.info.render.triangles,L.engine.renderer.getContext().getError(),L.engine.renderer.getContext().getError()]',
      );
    assert.deepEqual((await gl()).slice(1), [0, 0]);
    const pre = await ev('[L.c.run.level,L.manager.t,L.s.x,L.s.z,L.engine.video.resolution]');
    await ev(
      'window.ext=L.engine.renderer.getContext().getExtension("WEBGL_lose_context");ext.loseContext();true',
    );
    await wait('!!document.getElementById("recuperoVideo")');
    const t = await ev('L.manager.t');
    await sleep(380);
    assert.deepEqual(await ev('[L.mode,L.manager.t,L.s.x,L.s.z]'), ['pause', t, pre[2], pre[3]]);
    await ev('ext.restoreContext();true');
    await wait('L.assets.ripristini===1&&!document.getElementById("recuperoVideo")');
    assert(await ev('L.engine.video.step>=8&&L.engine.video.worldTextures<=1024'));
    assert.deepEqual((await gl()).slice(1), [0, 0]);
    await ev('L.play();true');
    await wait('L.mode==="play"&&L.manager.t>' + String(t + 1.1), 20000);
    assert.deepEqual((await gl()).slice(1), [0, 0]);
    assert(
      await ev(
        'L.engine.renderer.info.render.triangles>10000 && L.engine.renderer.getContext().getError()===0',
      ),
    );
    assert.deepEqual(await ev('[L.c.run.level,L.assets.interruzioni,L.assets.materiali.decoded]'), [
      pre[0],
      1,
      16,
    ]);
    assert.deepEqual(errors, []);
    console.log(
      'Tre preset, pausa automatica, ripristino e ripresa con la stessa sessione',
      await ev('[L.manager.t,L.engine.video.step,L.assets.materiali.bytes]'),
    );
  }),
);
