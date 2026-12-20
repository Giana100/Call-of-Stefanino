import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
const out = 'dist/presagi/';
await mkdir(out, { recursive: true });
const casi = [
  ['finestra', 68.35, -137.96, -0.776, 0.146],
  ['porta', 71.8499, -140.4829, -0.9855, 0.0029, 2],
  ['bussano', 68.35, -137.96, -0.776, 0.015],
  ['risata', 68.35, -137.96, -0.776, 0.015],
  ['persiana', 64.638, -129.5112, -0.9908, 0.3832],
  ['strada', 68.45, -137.8, -2.314, -0.052],
  ['balcone', 58.7041, -158.9467, 4.79, 0.3378],
  ['lampione', 60.43, -129.11, -2.379, 0.414],
  ['osservatore', 68.45, -137.8, -2.314, -0.052],
  ['fari', 74.8, -136.51, 2.1, -0.04],
  ['telefono'],
  ['radio'],
  ['silenzio'],
  ['campane'],
  ['voce'],
];
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1440, 810, { opt: { preset: 'high', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#orePiccole');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.run.timer("grace",123);true');
    const run = (code) => p.ev('(()=>{const {c,s,z,manager,engine}=L;const t=c.terrore;' + code + '})()');
    await p.key('KeyL', 'l');
    await p.wait('L.s.torcia');
    await p.wait('L.c.terrore.evento?.k==="corsa"', 14500);
    assert(await run('return t.preannuncio>0'));
    await p.key('KeyL', 'l');
    await p.snap(out + 'corsa');
    const avvio = await run(
      'return [s.ammo,c.loadout.quantita,c.loadout.items.length,manager.env.state.visibilita,c.audio.battute.numero,z.count,c.game.state.ritmo.fase]',
    );
    console.log('Valeri, a digiuno', avvio);
    assert.deepEqual(avvio.slice(0, 5), [4, 1, 1, 30, 11]);
    await run('c.game.spawn=600;t.calendario.reset(43);t.fine();t.calendario.prossimo=800;return true');
    let ok = 0;
    for (const [k, x = 68.35, z = -137.96, yaw = -0.776, pitch = 0.066, attesa = 0.615] of casi) {
      await run('t.fine();c.player.moveTo(' + [x, z, yaw, pitch].join() + ');return true');
      await p.sleep(320);
      const esito = await run(`
      const k='${k}',a=t.attiva(k,s);
      if(!a)return false;
      t.calendario.prossimo=800;
      const o=t.evento.origine;
      if(o&&['strada','osservatore','balcone','persiana','finestra'].includes(k)){
        const x=o.x+(o.dx||0)*.5, z=o.z+(o.dz||0)*.5;
        s.yaw=Math.atan2(x-s.x,s.z-z);
        s.pitch=Math.atan2(o.y+(k==='finestra'||k==='persiana'?0:1)-s.feet-s.eye,Math.hypot(x-s.x,z-s.z));
      }
      return o?[o.x,o.y,o.z,o.tipo]:true;
    `);
      if (!esito) {
        console.log('Escluso', k);
        continue;
      }
      await p.sleep(attesa * 1000);
      await p.snap(out + k);
      const osservato = await run(
        'return [t.evento?.k,z.count,z.figura?.id,c.audio.canali.attivi,c.game.piazza.buio.size,t.vista.spentoLocale]',
      );
      console.log(k, esito, osservato);
      assert.equal(osservato[1], 0);
      assert.equal(osservato[4], 0);
      assert.equal(osservato[0], k);
      if (['strada', 'osservatore', 'balcone'].includes(k)) assert.ok(osservato[2]);
      if (k === 'lampione') assert.ok(Number.isInteger(osservato[5]));
      if (k === 'finestra') {
        await run('t.evento.t=5.6;return true');
        await p.snap(out + 'buio');
      }
      ok++;
    }
    assert.equal(ok, casi.length);
    assert.ok(
      await run('t.fine();return !t.vista.spentoLocale&&!z.figura&&!c.game.piazza.buio.size&&!t.silenzio'),
    );
  }),
);
