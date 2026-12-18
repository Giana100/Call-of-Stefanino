import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const out = 'dist/evacuazione/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1376, 774, { opt: { preset: 'medium', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    const stato = async () =>
      p.ev(
        '(()=>{const c=L.c,a=c.parking.cars[0];return {auto:c.traffic.driver.fleet.length,voli:c.events.air.live(),civili:c.stores.stores.filter(o=>o.body.visible&&o.node.visible).map(o=>o.name),ante:c.interactions.solids.filter(x=>x.kind==="portiera"&&!x.disabled).length,abbandonate:c.parking.cars.filter(o=>o.rottame?.visible).length,luci:a.fascio?.visible||false}})()',
      );
    const vai = async (i, u, v) => {
      await p.ev(
        '(()=>{const c=L.c,b=c.parking.cars[' +
          i +
          '],u=' +
          u +
          ',v=' +
          v +
          ',x=b.x+b.m*u+b.n*v,z=b.z-b.n*u+b.m*v; c.player.moveTo(x,z,Math.atan2(b.x-x,z-b.z),-.234)})()',
      );
      await p.sleep(613);
    };
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.run.timer("grace",85); true');
    await p.sleep(1160);
    const event = await p.ev(
      '["trattore","heli","liner","tour","motorino","night","window","balloon"].map(id=>L.c.events.trigger(id))',
    );
    assert.deepEqual(event, [false, false, false, false, false, true, false, false]);
    await p.sleep(1744);
    await p.snap(out + 'cassa');
    const a = await stato();
    console.log('Valeri', a);
    assert.equal(a.civili.length, 0);
    assert.equal(a.ante, 5);
    assert.equal(a.auto, 0);
    assert.deepEqual(a.voli, []);
    await vai(0, -3.45, 2.85);
    await p.snap(out + 'sinistro');
    const b = await stato();
    console.log('Fari nella notte', b);
    assert(b.luci);
    await p.key('F4', 'F4');
    await p.snap(out + 'volumi');
    await p.key('F4', 'F4');
    await vai(2, 4.03, 1.61);
    await p.snap(out + 'piazza');
    await vai(0, -3.18, -0.61);
    await p.snap(out + 'anta');
    await p.ev('L.pause()');
    await p.hit('#pause .return');
    await p.wait('L.mode==="menu"');
    await p.hit('#play');
    await p.wait('L.mode==="play"');
    await p.ev('L.play()');
    await p.sleep(704);
    const d = await stato();
    console.log('Di giorno', d);
    assert(d.civili.includes('Valeri') || d.civili.length > 0);
    assert(d.auto > 0 && d.ante === 0 && d.abbandonate === 0);
    await vai(0, -3.45, 2.85);
    await p.snap(out + 'diurna');
    assert(!(await stato()).luci);
  }),
);
