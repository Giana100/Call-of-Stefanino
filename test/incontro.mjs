import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { caratteri } from '../src/notte/Carattere.js';
const out = 'dist/incontro/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1440, 810, { opt: { preset: 'high', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#orePiccole');
    await p.wait('L.mode==="play"');
    await p.ev('L.play(); L.c.run.timer("grace",115);true');
    const ev = (code) =>
      p.ev('(()=>{const {s,c,z,engine,manager}=L,g=c.game,b=g.state.boss,i=c.incontro;' + code + '})()');
    const snap = async (name) => {
      const { data } = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      await writeFile(out + name + '.jpg', Buffer.from(data, 'base64'));
    };
    await p.sleep(1340);
    for (const id of Object.keys(caratteri)) {
      await ev(
        's.x=68.45;s.z=-137.8;s.yaw=-2.314;s.pitch=-.026;i.reset();c.terrore.reset();g.start(5,"' +
          id +
          '",L.profile);g.spawn=180;g.summon("' +
          id +
          '",s);return true',
      );
      await p.wait('L.c.incontro.storia?.scorso>1.42', 5100);
      await snap(id + '-ombra');
      const partenza = await ev(
        'return [z.count,z.presagio?.id,i.storia.oscurate,i.storia.a.velo,engine.scene.fog.density, g.pending,s.x,s.z,z.rig.visible.length]',
      );
      console.log(id, partenza);
      assert.equal(partenza[0], 0);
      assert.equal(partenza[1], id);
      assert(partenza[2] > 0 && partenza[3] > 0.42);
      await p.wait('L.c.incontro.storia?.scorso>3.26', 5100);
      await snap(id + '-voce');
      const n = await ev(
        'return [i.storia.passi,i.storia.a.velo,i.storia.a.motion?.jaw,i.foschia,z.rig.visible.length]',
      );
      assert.equal(n[0], caratteri[id].passi.length);
      assert(n[1] < 0.03 && Number.isFinite(n[2]) && n[3] === 1 && n[4] === 1);
      await p.wait('L.c.game.state.phase==="boss"&&L.c.game.state.boss.age>1.53', 5200);
      const attore = await ev(
        'let q=[z.count,b.id,z.presagio,!!engine.scene.userData.rintocchi,b.maxHp,Math.hypot(s.x-b.x,s.z-b.z)];z.limbs.apply(b,0.54*b.maxHp,1);return q',
      );
      console.log('Battuta', n, 'Ingresso', attore);
      assert.deepEqual(attore.slice(0, 4), [1, id, null, false]);
      await p.sleep(598);
      await snap(id + '-ferita');
      const fasi = await ev('const st=b.film.stage;z.limbs.apply(b,12000,1);return st');
      assert(fasi >= 1);
      await p.wait('L.c.incontro.finale?.t>0.52', 3000);
      await snap(id + '-fine');
      assert(await ev('return i.resti.visible&&i.resti.instanceMatrix.array.every(Number.isFinite)'));
      await p.wait('!L.c.incontro.finale&&L.c.incontro.foschia===0', 3400);
      assert(await ev('return !i.resti.visible && !z.presagio && !i.storia'));
      await p.wait('L.view==="cards"&&L.c.run.hand?.special', 2500);
      await p.hit('[data-do=card0]');
      await p.wait('L.mode==="play"');
      await p.ev('L.play();true');
    }
  }),
);
