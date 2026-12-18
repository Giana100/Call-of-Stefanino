import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
const out = 'dist/botteghe/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1440, 810, { opt: { preset: 'high', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.game.spawn=901;L.c.run.timer("grace",500);true');
    await p.sleep(1200);
    const w = (down) =>
      p.send('Input.dispatchKeyEvent', {
        type: down ? 'rawKeyDown' : 'keyUp',
        key: 'w',
        code: 'KeyW',
        windowsVirtualKeyCode: 87,
        nativeVirtualKeyCode: 87,
      });
    await p.log('[L.engine.ingressi.stats,L.c.notte.locali.length]');
    for (let i = 0; i < 3; i++) {
      const pos = (vetrina) =>
        p.ev(
          `(()=>{const b=window.b=L.c.notte.locali[${i}],o=b.porte.find(o=>o.kind${vetrina ? '===' : '!=='}'window'),v=${vetrina ? 0.98 : 1.42};L.c.player.moveTo(o.x+b.n*v,o.z+b.m*v,Math.atan2(-b.n,b.m),-.063);return b.name})()`,
        );
      const n = await pos(false);
      await p.wait('L.c.interactions.near===b.infissi.find(o=>!o.window)');
      await p.key('KeyF', 'f');
      await p.wait('b.infissi.find(o=>!o.window).t===1');
      await p.snap(out + n + '-aperto');
      await w(true);
      try {
        await p.wait('L.c.notte.dentro(L.s.x,L.s.z)===b && (L.s.x-b.x)*b.n+(L.s.z-b.z)*b.m<-1.04', 3200);
      } finally {
        await w(false);
      }
      await p.sleep(270);
      assert(await p.ev('L.c.notte.dentro(L.s.x,L.s.z)===b'), n);
      await p.snap(out + n + '-banco');
      await pos(true);
      await p.wait('L.c.interactions.near===b.infissi.find(o=>o.window)');
      await p.key('KeyF', 'f');
      await p.wait('b.infissi.find(o=>o.window).t===1');
      await p.key('Space', ' ', 32);
      await p.wait('L.c.notte.dentro(L.s.x,L.s.z)===b&&!L.s.vault&&!L.s.traverse', 3500);
      console.log(n, '✓ ingresso con F e W, salto dalla finestra con Spazio');
    }
  }),
);
