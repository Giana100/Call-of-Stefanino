import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { EQUIPMENT, STARTERS } from '../src/sistemi/Dispensa.js';
import { pacco } from '../src/dispensa/Scorte.js';
const out = 'dist/scambio/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1440, 810, { opt: { preset: 'medium', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.run.timer("grace",120);L.c.game.spawn=600;true');
    await p.sleep(920);
    assert.deepEqual(await p.ev('L.c.loadout.items'), [STARTERS[0]]);
    const stato = () =>
      p.ev(
        '({id:L.s.weapon,armi:L.c.loadout.items,granate:L.c.loadout.granate,car:L.s.ammo,r:L.c.loadout.reserve[L.s.weapon],aTerra:L.c.loot.dropped.map(d=>[d.id,d.rank,d.charge,d.reserve]),prompt:L.c.interactions.prompt})',
      );
    const wait = async (exp) => {
      try {
        await p.wait(exp, 3300);
      } catch (e) {
        console.log(await stato());
        await p.snap(out + 'errore');
        throw e;
      }
    };
    const key = (k) => p.key('Key' + k, k.toLowerCase());
    // L'harness dispone soltanto gli oggetti di prova. Ogni transazione viene
    // attivata dagli eventi di input del browser, passando per il gesto e il raycast.
    const disponi = async (id, angolo, rank) => {
      const pack = pacco(EQUIPMENT[id], { rank });
      const ok = await p.ev(
        '(()=>{const a=' +
          angolo +
          ',s=L.s,x=s.x+1.29*Math.sin(a),z=s.z-1.29*Math.cos(a);s.yaw=a;s.pitch=-.824;return L.c.loot.rilascia(' +
          JSON.stringify(pack) +
          ',{x,z,y:L.c.traversal.ground(x,z)+.023,layer:0,appoggio:true})})()',
      );
      assert(ok);
      await wait('L.c.interactions.near?.loot?.id===' + id);
    };
    const prendi = async (id, arma = true) => {
      await key('F');
      await wait(
        arma
          ? 'L.s.weapon===' + id + '&&!L.s.swap&&!L.s.action'
          : 'L.c.loadout.selezionata===' + id + '&&!L.s.action',
      );
    };
    await p.ev('L.s.yaw=0;L.s.pitch=-.12');
    await key('X');
    await wait('L.c.loadout.items.length===1&&!L.s.action');
    await disponi(0, -1.58, 2);
    await prendi(0);
    await disponi(9, 1.58, 4);
    await p.snap(out + 'confronto');
    await prendi(9);
    await p.ev('L.s.pitch=0');
    const clic = (type) =>
      p.send('Input.dispatchMouseEvent', { type, button: 'left', x: 720, y: 405, clickCount: 1 });
    await clic('mousePressed');
    await p.sleep(75);
    await clic('mouseReleased');
    await wait('L.s.ammo<6');
    await key('R');
    await wait('L.s.reload>=0');
    await wait('L.s.reload<0');
    await clic('mousePressed');
    await p.sleep(69);
    await clic('mouseReleased');
    await wait('L.s.ammo<6');
    const prima = await stato();
    console.log('Prima', prima);
    assert(prima.r < 14 && prima.r > 0);
    await p.ev('L.s.pitch=.16;L.s.yaw=2.32');
    await key('G');
    await wait('L.c.loadout.quantita===0&&!L.s.rapida');
    await disponi(66, 0.78, 1);
    await prendi(66, false);
    await disponi(64, -0.78, 2);
    await prendi(64, false);
    assert.equal((await stato()).granate.length, 2);
    assert.equal((await stato()).armi.length, 2);
    await disponi(13, 3.14, 3);
    await prendi(13);
    const poi = await stato();
    assert.equal(poi.armi.length, 2);
    assert.deepEqual(
      poi.aTerra.find((v) => v[0] === 9),
      [9, 4, prima.car, prima.r],
    );
    await wait('L.c.interactions.near?.loot?.id===9');
    await p.snap(out + 'a-terra');
    await prendi(9);
    const dopo = await stato();
    console.log('Recupero', dopo);
    assert.equal(dopo.car, prima.car);
    assert.equal(dopo.r, prima.r);
    assert.deepEqual(dopo.granate, [66, 64]);
    assert(!(await p.ev('L.c.loot.dropped.some(d=>d.id===9)')));
    await p.ev('L.s.pitch=0');
    await key('Q');
    await wait('L.s.weapon===' + STARTERS[0] + '&&!L.s.swap');
    await p.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 720, y: 405, deltaY: 72, deltaX: 0 });
    await wait('L.s.weapon===9&&!L.s.swap');
    await key('H');
    await wait('L.c.loadout.selezionata===66');
    await p.ev('L.s.pitch=0;L.s.yaw=2.61');
    await p.snap(out + 'cintura');
    await key('G');
    await p.sleep(126);
    await p.snap(out + 'lancio');
    await wait('L.c.loadout.selezionata===64&&!L.s.rapida');
    assert.equal(await p.ev('L.c.loadout.quantita'), 1);
    await key('V');
    await wait('L.s.rapida?.kind==="melee"');
    await wait('!L.s.rapida');
    assert.deepEqual((await stato()).armi, dopo.armi);
    console.log('PASS · scambio, riserva, rotella, Q, due granate diverse e spinta', await stato());
    const lotti = await p.ev(
      '({armi:L.c.loot.ordinari,granate:L.c.loot.items.length-L.c.loot.ordinari,scorte:L.c.loot.riserve.length})',
    );
    assert.deepEqual(lotti, { armi: 1080, granate: 360, scorte: 720 });
    await p.ev(
      '(()=>{let c=L.c,q=c.provviste.frigo[0];c.loadout.reserve[9]=0;c.player.moveTo(q.x+q.n*1.73,q.z+q.m*1.73,-Math.atan2(q.n,q.m),-.351);return true})()',
    );
    await wait('L.c.interactions.near?.kind==="frigo"');
    await p.snap(out + 'frigo');
    await key('L');
    await wait('L.s.torcia&&L.c.torce.io.intensity>1&&!!L.c.torce.io.shadow.map');
    await p.snap(out + 'frigo-torcia');
    await key('F');
    await wait('L.c.loadout.reserve[9]>0&&!L.s.action');
    await p.snap(out + 'frigo-aperto');
    await key('L');
    await wait('!L.s.torcia&&L.c.torce.io.intensity===0');
    const b = await stato();
    console.log('Frigo', b.prompt, b.r);
    const lotto = await p.ev(
      '(()=>{let c=L.c,q=c.provviste.all.filter(o=>o.tipo==="pacco"&&o.f===4&&c.passaggi.line(o.x,o.z+1.87,o.x,o.z)&&!c.passaggi.blocked(o.x,o.z+1.815)).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[0];c.player.moveTo(q.x,q.z+1.815,0,-.724);return q.code})()',
    );
    await wait('L.c.interactions.near?.kind==="scorta"');
    await p.snap(out + 'grissini');
    const muovi = (type) =>
      p.send('Input.dispatchKeyEvent', {
        type,
        key: 'w',
        code: 'KeyW',
        windowsVirtualKeyCode: 87,
        nativeVirtualKeyCode: 87,
      });
    await muovi('rawKeyDown');
    await wait('L.c.loadout.reserve[9]>' + b.r);
    await muovi('keyUp');
    assert.equal((await stato()).r, b.r + 6);
    assert.equal(await p.ev('L.c.provviste.all[' + lotto + '].quanti'), 0);
    console.log('PASS · frigo al Valeri e raccolta automatica di grissini camminando', lotti);
  }),
);
