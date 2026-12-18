import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { mete } from '../src/quartieri/Mete.js';

const out = 'dist/contrade/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    for (const notte of [false, true]) {
      const p = await open('', 1280, 720, {
        profile: { name: 'Stefanino' },
        opt: { preset: 'high', dynamic: false, goal: 0 },
      });
      await p.wait('!!window.L');
      await p.hit(notte ? '#night' : '#play');
      if (notte) await p.hit('#skip');
      await p.wait('L.mode==="play"');
      if (notte) await p.ev('L.c.run.timer("grace",90);L.c.game.spawn=95;true');
      await p.sleep(480);
      const apri = async () => {
        await p.key('KeyM', 'm');
        await p.wait('!document.getElementById("mapBox").hidden');
        await p.hit('#meteBotteghe');
        assert.equal(await p.ev('document.querySelectorAll("#meteArtigiani button").length'), 5);
      };
      const movimento = async (code, obiettivo) => {
        const tasto = (type) =>
          p.send('Input.dispatchKeyEvent', { type, code, key: code.slice(-1).toLowerCase() });
        await tasto('rawKeyDown');
        try {
          await p.wait(obiettivo, 4800);
        } finally {
          await tasto('keyUp');
        }
      };
      if (notte) await apri();
      for (const [id, meta] of Object.entries(mete)) {
        if (!notte) await apri();
        const pos = await p.ev('[L.s.x,L.s.z]');
        await p.hit('[data-meta=' + id + ']');
        if (notte) {
          assert.deepEqual(await p.ev('[L.s.x,L.s.z]'), pos);
          assert.deepEqual(await p.ev('[L.c.atlas.x,L.c.atlas.z,L.c.atlas.under]'), [
            meta.x,
            meta.z,
            false,
          ]);
          assert(await p.ev('!document.getElementById("mapBox").hidden'));
        } else {
          await p.wait('L.mode==="play"');
          await p.sleep(351);
          const [x, z] = await p.ev('[L.s.x,L.s.z]');
          assert(Math.hypot(x - meta.arrivo[0], z - meta.arrivo[1]) < 0.12, id);
          await p.snap(out + id);
          await movimento(
            'KeyW',
            'L.c.notte.dentro(L.s.x,L.s.z)?.name==="' +
              id +
              '"&&Math.hypot(L.s.x-(' +
              meta.x +
              '),L.s.z-(' +
              meta.z +
              '))>1.1',
          );
          await p.sleep(205);
          assert.equal(await p.ev('L.c.notte.dentro(L.s.x,L.s.z)?.name'), id);
          await p.snap(out + id + '-dentro');
          await movimento(
            'KeyS',
            '!L.c.notte.dentro(L.s.x,L.s.z)&&Math.hypot(L.s.x-(' +
              meta.x +
              '),L.s.z-(' +
              meta.z +
              '))>1.34',
          );
          await p.sleep(274);
          assert(await p.ev('!L.c.notte.dentro(L.s.x,L.s.z)'));
        }
        assert(await p.ev('!L.engine.renderer.getContext().isContextLost()'));
        console.log(
          meta.name,
          notte ? 'centratura sulla carta senza spostamento' : 'viaggio rapido, ingresso e uscita',
        );
      }
      await p.close();
    }
  }),
);
