import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';

export async function stanzaProva(lavoro) {
  await laboratorio((origin) =>
    browser(origin, async ({ open, sleep }) => {
      const a = await open();
      await a.hit('#multi');
      await a.hit('#createRoom');
      await a.wait('L.online.room&&L.online.net.dev');
      const code = await a.ev('L.online.room.code'),
        b = await open('join/' + code);
      await b.hit('#joinRoom');
      await b.wait('L.online.room');
      const entrambi = (fn) => Promise.all([a, b].map(fn));
      const leggi = (expr) => entrambi((p) => p.ev(expr));
      const uguali = async (expr) => {
        const [x, y] = await leggi(expr);
        assert.deepEqual(x, y);
        return x;
      };
      const dev = (op, data = {}) => a.ev("L.online.send('dev'," + JSON.stringify({ op, ...data }) + ')');
      await entrambi((p) => p.hit('#readyRoom'));
      await a.hit('#startRoom');
      await entrambi((p) => p.wait('L.online?.playing&&L.r?.me?.ready', 30000));
      await entrambi((p) => p.ev('L.play()'));
      await dev('safe');
      await entrambi((p) => p.wait('L.mode==="play"&&L.r.me.life==="up"'));
      console.log('Stanza attiva, seed condiviso', await uguali('L.c.seed'));
      await lavoro({ a, b, dev, sleep, leggi, uguali, entrambi });
    }),
  );
}
