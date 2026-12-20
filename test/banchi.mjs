import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { banchi } from '../src/paese/Atlante.js';
import { LISTA } from '../src/sistemi/Fiorini.js';

const out = 'dist/botteghe/';
await mkdir(out, { recursive: true });
await laboratorio((origin) =>
  browser(origin, async ({ open }) => {
    const p = await open('', 1440, 810, {
      profile: { name: 'Stefanino' },
      opt: { preset: 'high', dynamic: false, goal: 0 },
    });
    const visita = async (b) => {
      await p.key('KeyM', 'm');
      await p.wait('!document.getElementById("mapBox").hidden');
      await p.hit('#meteBotteghe');
      await p.hit('[data-meta=' + b.banco + ']');
      await p.wait('L.mode==="play"');
      await p.sleep(425);
      assert.equal(await p.ev('L.c.interactions.near?.banco||null'), null);
      const cammina = (type) => p.send('Input.dispatchKeyEvent', { type, code: 'KeyW', key: 'w' });
      await cammina('rawKeyDown');
      try {
        await p.wait(
          `L.c.interactions.near?.banco==="${b.id}" && Math.hypot(L.s.x-(${b.x}),L.s.z-(${b.z})) < 1.59`,
          4800,
        );
      } catch (err) {
        console.log(
          b.id,
          await p.ev(
            '[L.mode,L.s.x,L.s.z,L.s.yaw,L.c.interactions.prompt,document.pointerLockElement?.id]',
          ),
        );
        await p.snap(out + 'errore-' + b.id);
        throw err;
      } finally {
        await cammina('keyUp');
      }
      await p.sleep(370);
      assert.equal(await p.ev('L.c.notte.dentro(L.s.x,L.s.z)?.name'), b.banco);
      console.log(b.banco, await p.ev('L.c.interactions.prompt'));
      await p.key('KeyF', 'f', 70);
      await p.wait('L.c.gui.page==="banco"&&!!document.querySelector(".fiera")');
      await p.sleep(260);
      if ((await p.ev('L.c.diary.data.dayKit')) !== 40) await p.snap(out + b.id);
    };
    const act = (a) => p.hit('[data-do=' + a + ']');
    const attesa = async (s) => {
      await p.wait('document.getElementById("saldo").textContent==="' + s + '"', 2400);
    };
    const torna = async () => {
      await p.key('Escape');
      await p.wait('L.mode==="play"');
      await p.sleep(200);
    };
    const spazio = async () => {
      const ritaglio = await p.ev(
        'Array.from(document.querySelectorAll(".fiera, .fiera button, .fiera h3, .fiera article, .fiera .fine-banco")).filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className+" "+e.textContent.slice(0,18))',
      );
      assert.deepEqual(ritaglio, []);
      assert(
        await p.ev(
          'document.querySelector(".testata-banco").getBoundingClientRect().bottom<=document.querySelector(".vendita").getBoundingClientRect().top+1',
        ),
      );
    };
    const start = async () => {
      await p.wait('!!window.L', 43000);
      await p.hit('#play');
      await p.wait('L.mode==="play"');
      await p.sleep(810);
    };
    await start();
    const prima = await p.ev('[L.c.loadout.items,L.s.weapon]');
    await visita(banchi[0]);
    await attesa(0);
    await act('ritira');
    await attesa(120);
    assert(await p.ev('document.querySelector("[data-do=ritira]").disabled'));
    await torna();
    await visita(banchi[1]);
    await attesa(120);
    await spazio();
    await act('ricetta-7');
    assert(await p.ev('document.querySelector("[data-do=scegli]").disabled'));
    await p.key('Digit1', '1');
    await act('scegli');
    await act('annulla');
    await attesa(120);
    await act('scegli');
    await p.snap(out + 'conferma');
    await act('conferma-40');
    await attesa(45);
    await p.snap(out + 'acquisto');
    await act('dotazione');
    await p.wait('L.c.diary.data.dayKit===40');
    await p.snap(out + 'equipaggiata');
    assert.deepEqual(await p.ev('[L.c.loadout.items,L.s.weapon]'), prima);
    for (const [w, h] of [
      [390, 844],
      [320, 568],
      [844, 390],
      [1280, 720],
    ]) {
      await p.size(w, h, w < 1000);
      await spazio();
      await p.snap(out + 'negozio-' + w);
    }
    await p.size(1440, 810);
    for (let i = 0; i < LISTA.length; i++) {
      await act('ricetta-' + i);
      assert.equal(await p.ev('document.querySelector(".fiera h3").textContent'), LISTA[i].arma.name);
      await spazio();
    }
    await p.send('Page.reload');
    await p.wait('!!document.querySelector("#attesa.scegli") && !window.L', 27000);
    await p.ready();
    await start();
    assert.deepEqual(await p.ev('[L.c.loadout.items,L.s.weapon]'), [[40, 22], 40]);
    await p.snap(out + 'rientro');
    await visita(banchi[1]);
    await attesa(45);
    assert(await p.ev('document.querySelector("[data-do=dotazione]").disabled'));
    assert.equal(
      await p.ev('document.querySelector(".carta small").textContent.trim().replace(/ +/g," ")'),
      'Posseduta / Equipaggiata',
    );
    await p.snap(out + 'ricevuta');
    await torna();
    await visita(banchi[0]);
    await attesa(45);
    assert(await p.ev('document.querySelector("[data-do=ritira]").disabled'));
    console.log('Chrome · Due porte a piedi, 120 − 75 = 45 anche dopo il reload. Equipaggiata al rientro.');
    await p.close();
  }),
);
