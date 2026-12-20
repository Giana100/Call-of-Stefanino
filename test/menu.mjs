import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
const out = 'dist/menu/';
await mkdir(out, { recursive: true });
await laboratorio((origin) =>
  browser(origin, async ({ open }) => {
    const p = await open('', 1440, 810, {
      profile: { name: 'Stefanino' },
      opt: { preset: 'high', dynamic: false, goal: 60 },
    });
    const { ev, send, sleep, wait, snap, key } = p;
    await wait('!!window.L');
    const qui = (id) => wait(`document.activeElement?.id==='${id}'`, 1800);
    const premuto = (c, n) => key(c, c, n);
    const esc = () => premuto('Escape', 27);
    const tap = async (sel) => {
      const [x, y] = await ev(
        `(()=>{const el=document.querySelector('${sel}');el.scrollIntoView({block:'nearest',inline:'nearest'});const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`,
      );
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sleep(203);
    };
    const misura = async () => {
      const errori = await ev(`(()=>{
     const e=[],el=id=>document.getElementById(id);
     const box=id=>el(id).getBoundingClientRect();
     for(const b of document.querySelectorAll("#hub button,#fascia button,#extra,#titoloModo,#marchio,#firma,#principali,#testoModo,.segnoLuco")){
       const r=b.getBoundingClientRect();
       if(!r.height)continue;
       if(r.x<-.5||r.y<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5||b.clientWidth<b.scrollWidth-2)e.push(['dimensioni',b.id,r.width,r.top,r.bottom]);
       if(b.matches("button")&&!b.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))e.push(['coperto',b.id]);
     }
     if(box('fascia').bottom>box('marchio').top+1)e.push(['titolo contro fascia',box('fascia').bottom,box('marchio').top]);
     if(innerWidth>innerHeight&&box('extra').bottom>box('tastiLuco').top+1&&box('tastiLuco').height)e.push(['suggerimenti coperti']);
     if(innerWidth<=innerHeight&&box('marchio').bottom>box('testoModo').top+1)e.push(['sovrapposizione testo',box('marchio').bottom,box('testoModo').top]);
     return e;
   })()`);
      assert.deepEqual(
        errori,
        [],
        (await ev('[innerWidth,innerHeight]')).join('×') + ' ' + JSON.stringify(errori),
      );
    };
    await sleep(740);
    await misura();
    await snap(out + 'principale');
    assert.deepEqual(
      await ev("Array.from(document.querySelectorAll('#principali b')).map(a=>a.textContent)"),
      ['Gioca', 'Cooperativa', 'Armeria', 'I Boscaioli', 'Opzioni'],
    );
    assert.equal(await ev('L.c.audio.context?.state==="running"'), false);
    await premuto('Tab', 9);
    await qui('play');
    await premuto('ArrowDown', 40);
    await qui('multi');
    await sleep(1620);
    await snap(out + 'cooperativa');
    assert.equal(await ev('document.querySelector("#titoloModo").textContent'), 'Cooperativa');
    await premuto('ArrowDown', 40);
    await qui('armamento');
    await premuto('Enter', 13);
    await wait('L.view==="arsenal"');
    assert.equal(await ev('document.querySelectorAll("#cards [data-item]").length'), 84);
    assert(await ev('document.getElementById("menu").inert'));
    await premuto('Tab', 9);
    assert(await ev('document.activeElement.matches(".families button:first-child")'));
    await premuto('End', 35);
    assert(await ev('document.activeElement.matches(".families button:last-child")'));
    await premuto('Tab', 9);
    assert(await ev('document.activeElement.matches("#cards .worn")'));
    await premuto('ArrowDown', 40);
    assert(await ev('document.activeElement.matches("#cards [data-item=\\\"22\\\"]")'));
    await premuto('Tab', 9);
    await qui('campione');
    await esc();
    await qui('armamento');
    await premuto('ArrowDown', 40);
    await qui('boscaioli');
    await premuto('Enter', 13);
    await wait('L.c.album.aperto');
    assert.equal(await ev('document.querySelectorAll("#grigliaB>button").length'), 21);
    await esc();
    await qui('boscaioli');
    await premuto('ArrowDown', 40);
    await qui('preferenze');
    await premuto('Space', 32);
    await wait('L.view==="settings"');
    await esc();
    await qui('preferenze');
    await key('KeyG', 'g', 71);
    await wait('document.getElementById("libretto").open');
    await snap(out + 'guida');
    await esc();
    await wait('!document.getElementById("libretto").open');
    console.log('Tastiera, navigazione di ritorno, guida, audio silenzioso all’avvio');
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await wait('document.getElementById("menu").classList.contains("quieto")');
    const posa = '[L.manager.clock,L.engine.cam.position.toArray(),L.engine.cam.rotation.toArray()]';
    const posizione = await ev(posa);
    await sleep(390);
    assert.deepEqual(await ev(posa), posizione);
    await send('Emulation.setEmulatedMedia', { features: [] });
    await sleep(240);
    assert.notDeepEqual(await ev(posa), posizione);
    await ev('L.opt.riduci=true;true');
    await sleep(110);
    const senza = await ev(posa);
    await sleep(235);
    assert.deepEqual(await ev(posa), senza);
    await ev('L.opt.riduci=false;true');
    console.log('Movimento ridotto da sistema e da opzioni, posizione della camera invariata');
    await premuto('Home', 36);
    await ev(
      `window.padTest={mapping:'standard',connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.padTest]});true`,
    );
    const premi = async (n) => {
      await ev('padTest.buttons[' + n + '].pressed=true');
      await sleep(117);
      await ev('padTest.buttons[' + n + '].pressed=false');
      await sleep(111);
    };
    await premi(13);
    await qui('multi');
    await premi(13);
    await qui('armamento');
    await premi(0);
    await wait('L.view==="arsenal"');
    await premi(1);
    await qui('armamento');
    await premi(1);
    await qui('play');
    await premi(15);
    await qui('night');
    await premi(15);
    await qui('orePiccole');
    await premi(12);
    await qui('night');
    assert.equal(await ev('document.querySelector("#menu").dataset.input'), 'pad');
    await sleep(900);
    await snap(out + 'pad');
    await premi(1);
    await qui('play');
    await ev('delete navigator.getGamepads');
    await premuto('Home', 36);
    await sleep(1190);
    console.log('Controller standard simulato · D-pad, conferma, indietro e suggerimenti');
    for (const [w, h] of [
      [1920, 1080],
      [1366, 768],
      [1280, 720],
      [1024, 640],
      [1024, 768],
      [960, 540],
      [800, 600],
      [640, 360],
    ]) {
      await p.size(w, h);
      await misura();
    }
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    for (const [w, h] of [
      [390, 844],
      [360, 740],
      [320, 568],
      [412, 915],
      [768, 1024],
      [820, 1180],
      [1024, 1366],
      [844, 390],
      [667, 375],
      [568, 320],
      [1024, 614],
    ]) {
      await p.size(w, h, true);
      await misura();
      if ([390, 768, 844, 320].includes(w)) await snap(out + w);
    }
    await p.size(390, 844, true);
    await tap('#guida');
    assert(await ev('document.getElementById("libretto").open'));
    await snap(out + 'guida390');
    await tap('#libretto .guidaT button');
    await wait('!document.getElementById("libretto").open');
    await tap('#person');
    await wait('!document.getElementById("wardrobe").hidden');
    await snap(out + 'operatore390');
    await tap('#doneEdit');
    await wait('!document.getElementById("hub").hidden');
    await tap('#armamento');
    await wait('L.view==="arsenal"');
    const visibile = async (sel) => {
      const [libero, box] =
        await ev(`(()=>{const el=document.querySelector('${sel}'), r=el.getBoundingClientRect(),a=document.querySelector('#arsenal').getBoundingClientRect();
      return [r.top>=a.top-1 && r.bottom<=a.bottom+1&&r.x>=a.left-1&&r.right<=a.right+1&&r.width&&r.height&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),[innerWidth,innerHeight,r.x,r.y,r.width,r.height,a.bottom]]})()`);
      assert(libero, sel + ' non visibile in ' + box.join(' '));
      return box;
    };
    await snap(out + 'arma390');
    for (const [w, h] of [
      [390, 844],
      [320, 568],
      [768, 1024],
      [844, 390],
      [568, 320],
      [390, 844],
    ]) {
      await p.size(w, h, true);
      if ([320, 844].includes(w)) await snap(out + 'arma' + w);
      await visibile('#campione');
      await visibile('#cards .worn');
      await visibile('#esaminaProd');
      await visibile('#arsenal .close');
      if (w < h) await visibile('#equip');
    }
    await tap('#arsenal .families button:last-child');
    await wait(
      'document.querySelector("#arsenal .families button:last-child").getAttribute("aria-pressed")==="true"',
    );
    await tap('#cards [data-item="22"]');
    await wait('document.querySelector("#objName").textContent.toUpperCase().includes("UVETTA")');
    const [, , l, t, w, h] = await visibile('#campione');
    const punto = (type, n) =>
      send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ id: 9, x: l + w * n, y: t + h * 0.5 }],
      });
    await punto('touchStart', 0.4);
    await punto('touchMove', 0.76);
    await punto('touchEnd', 0);
    await tap('#equip');
    await wait('document.querySelector("#equip").classList.contains("worn")');
    await snap(out + 'uvetta390');
    console.log('Vetrina 3D visibile, filtro Disponibili, rotazione e scelta Uvetta al tocco');
    await tap('#arsenal .close');
    await wait('!L.view');
    await tap('#preferenze');
    await wait('L.view==="settings"');
    await snap(out + 'opzioni390');
    await tap('#settings .close');
    await wait('!L.view');
    await tap('#records');
    await wait('!document.getElementById("book").hidden');
    await tap('#book [data-leave]');
    await wait('L.mode==="menu"');
    await tap('#multi');
    await wait('!document.getElementById("entrance").hidden');
    await snap(out + 'coop390');
    await tap('#entrance [data-leave]');
    await wait('L.mode==="menu"');
    console.log(
      '19 dimensioni · tocco reale emulato su guida, operatore, armeria, opzioni, statistiche e cooperativa',
    );
    await p.close();
  }),
);
