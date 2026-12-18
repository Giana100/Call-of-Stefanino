import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';

await laboratorio((origin) =>
  browser(origin, async ({ open }) => {
    const a = await open(),
      b = await open('', 960, 540, null, a);
    const insieme = (fn) => Promise.all([a, b].map(fn));
    const registro = 'L.c.diary.fiorini';
    await insieme((p) => p.wait('!!window.L'));
    for (const secondario of [false, true]) {
      if (secondario)
        await insieme((p) => p.ev('Object.defineProperty(navigator,"locks",{value:undefined});true'));
      for (let i = 0; i < 8; i++) {
        await a.ev('localStorage.removeItem("luco.fiorini.1");true');
        await insieme((p) =>
          p.ev(`L.c.diary.data.equipment=['rigatoni','uvetta','salame']; ${registro}.aggiorna()`),
        );
        const esiti = await insieme((p) => p.ev(`${registro}.registra("ritira")`));
        assert.deepEqual(esiti.sort(), ['ok', 'ritirato']);
        const esito = await insieme((p, j) =>
          p.ev(`${registro}.registra("compra",${j === 0 || i % 2 ? '40,75' : '24,55'})`),
        );
        assert.deepEqual(esito.sort(), i % 2 ? ['ok', 'presente'] : ['fondi', 'ok']);
        const stati = await insieme((p) =>
          p.ev(`${registro}.aggiorna();[${registro}.registro.acquisti,${registro}.saldo]`),
        );
        assert.deepEqual(...stati);
        assert.equal(stati[0][0].length, 1);
        assert.equal(stati[0][1], stati[0][0][0] === 'tortello' ? 45 : 65);
      }
      console.log(
        'Due finestre, un profilo, 8 riscossioni e acquisti in concorrenza',
        secondario ? 'IndexedDB' : 'Web Locks',
      );
    }
  }),
);
