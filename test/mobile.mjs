import assert from 'node:assert/strict';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, iphone } from './Schermo.mjs';

await laboratorio((host) =>
  browser(host, async ({ open, sleep, command }) => {
    const p = await open('', 844, 390, null, null, {
      ...iphone,
      inset: { top: 0, left: 42, right: 42, bottom: 18 },
    });
    const { ev, wait, send } = p;
    const { dito, tap, tocca, tasto, centro, dimensione } = schermo(p);
    await wait('window.L&&L.controlli.touch');
    assert(await ev('L.opt.combattimento===1&&L.opt.scavalcaAuto&&L.opt.ricaricaAuto'));
    await tap('#preferenze');
    await tap('#sections button:nth-child(6)');
    await tap('#modificaTocco');
    const sel = '#editorT [data-comando=fire]',
      b = { x: 559, y: 234 };
    await tocca('Start', await centro(sel));
    await tocca('Move', b);
    await tocca('End');
    await tap('#editorT label:first-of-type input');
    await tap('#editorT .barraEditor button:last-child');
    assert(
      await ev(
        '!!JSON.parse(localStorage.getItem("stefanino.1")).opt.tocco.disposizioni["2-orizzontale"].fire.x',
      ),
    );
    await tap('#settings .closePanel');
    await tap('#night');
    await wait('L.mode==="intro"');
    await tap('#skip');
    await wait('L.mode==="play"');
    assert(await ev('!document.pointerLockElement && L.controlli.w<=764'));
    await ev('L.c.run.timer("grace",240);true');
    await sleep(1450);
    const f = await dito('fire', 1),
      j = await dito('stick', 2),
      a = await dito('jump', 3),
      v = { x: 430, y: 205, id: 4 };
    assert(Math.abs(f.x - b.x) < 1 && Math.abs(f.y - b.y) < 1);
    const stato = () =>
      ev(
        '({yaw:L.s.yaw,y:L.s.feet,shots:L.s.shots,x:L.s.x,z:L.s.z,t:L.controlli.dita.tocchi.size,f:L.keys().fire,r:L.keys().asseY,a:L.keys().jump})',
      );
    const prima = await stato();
    await tocca('Start', f, j, a, v);
    j.y -= 58;
    v.x += 47;
    await tocca('Move', f, j, a, v);
    await wait('L.s.shots>0&&L.s.feet>' + String(prima.y + 0.1), 3000);
    const durante = await stato();
    assert(
      durante.f &&
        durante.a &&
        durante.r > 0.8 &&
        durante.t === 4 &&
        Math.abs(prima.yaw - durante.yaw) > 0.2,
    );
    await sleep(250);
    await tocca('Cancel');
    await sleep(230);
    const dopo = await stato();
    assert(!dopo.f && !dopo.a && !dopo.t && !dopo.r);
    assert(Math.hypot(prima.x - dopo.x, prima.z - dopo.z) > 0.2);
    console.log('Quattro contatti, spostamento, mira, salto e sparo con annullamento', durante);
    await tocca('Start', f, j);
    await dimensione(390, 844);
    assert(await ev('!L.keys().fire&&!L.controlli.dita.tocchi.size&&L.mode==="play"'));
    await tocca('End');
    await dimensione(844, 390);
    await tasto('map');
    await wait('L.view==="mapBox"');
    const z = await ev('L.c.atlas.r'),
      m = await centro('#atlas');
    await tocca('Start', { id: 1, x: m.x - 15, y: m.y }, { id: 2, x: m.x + 15, y: m.y });
    await tocca('Move', { id: 1, x: m.x - 40, y: m.y }, { id: 2, x: m.x + 40, y: m.y });
    await tocca('End');
    assert(await ev('L.c.atlas.r>' + String(z)));
    await tap('#mapBox .close');
    await ev('L.c.run.pending.push(...[2,3,4].map(level=>({level,special:false})));true');
    await wait('L.view==="cards"');
    await sleep(630);
    const stop = await ev('L.c.game.state.seconds');
    for (let i = 0; i < 3; i++) {
      await tap('.offer:nth-child(3)');
      const r = await ev('[L.c.run.pending.length,L.c.game.state.seconds,L.c.run.storia.length]');
      assert.deepEqual(r, [3 - i, stop, i]);
      await tap('.confermaT button');
      await sleep(448);
      if (i === 0) await dimensione(680, 316);
      if (i === 1) await dimensione(390, 844);
    }
    await wait('L.mode==="play"&&L.c.run.storia.length===3');
    console.log('Tre mani mantenute attraverso due rotazioni. Pausa a', stop);
    await dimensione(844, 390);
    await ev('L.opt.rapidaCarte=true;L.c.run.pending.push({level:5,special:false});true');
    await wait('!document.getElementById("sceltaVeloce").hidden');
    await tap('[data-rapida="1"]');
    assert(await ev('L.mode==="play"&&L.c.run.pending.length===1'));
    await tap('[data-rapida=si]');
    await wait('!L.c.run.pending.length&&L.c.run.storia.length===4');
    // CDP cambia realmente visibilityState della scheda. Le asserzioni sul
    // motore rimangono quelle di una partita in singolo.
    console.log('Scelta rapida completata');
    await tocca('Start', f);
    console.log('Prima del background', await stato());
    const altra = await command(
      'Target.createTarget',
      { url: 'about:blank', browserContextId: p.browserContextId, newWindow: false, background: false },
      null,
    );
    await command('Target.activateTarget', { targetId: altra.targetId }, null);
    await wait('document.hidden', 2500);
    await sleep(650);
    await command('Target.activateTarget', { targetId: p.targetId }, null);
    await send('Page.bringToFront');
    await command('Target.closeTarget', { targetId: altra.targetId }, null);
    await wait('!document.hidden');
    await wait('L.view==="pause"&&!L.keys().fire');
    console.log('Dopo il background', await ev('[L.mode,document.visibilityState,document.hasFocus()]'));
    await tocca('End');
    await tap('#continue');
    await wait('L.mode==="play"');
    assert(await ev('L.c.run.storia.length===4&&!L.controlli.dita.tocchi.size'));
    console.log('Scelta rapida, background e ripresa conservano la build');
    await ev('L.c.game.state.finale=true;L.c.game.state.chapter=8;true');
    await wait('document.querySelector("#strada:not([hidden])")!==null');
    const visibili = '[...document.querySelectorAll("#strada button")].filter(b=>b.offsetWidth>0).length';
    assert.equal(await ev(visibili), 3);
    await tap('#strada button:nth-child(2)');
    await wait('L.c.game.state.scelta===2&&' + visibili + '===1');
    await tap('#strada button:nth-child(2)');
    assert.equal(await ev(visibili), 3);
    await tap('#strada button:first-child');
    await wait('L.c.game.state.scelta===1&&' + visibili + '===1');
    console.log('Il selettore di fine partita si riduce e consente di cambiare percorso.');
  }),
);
