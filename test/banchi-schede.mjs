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
        // Ogni gara usa un nuovo profilo, anche per la copia transazionale.
        await a.ev(`new Promise((ok, ko) => {
          const r = indexedDB.deleteDatabase('luco.fiorini.1');
          r.onsuccess = () => ok(true); r.onerror = r.onblocked = () => ko(Error('Reset dello sportello'));
        })`);
        // Prima di ciascuna gara i due processi devono avere ricevuto
        // *entrambi* gli azzeramenti di localStorage della prova precedente.
        // Usare un profilo iniziale distinto permette di osservare tale passaggio.
        const serie = (secondario ? 8 : 0) + i + 1;
        const base = JSON.stringify({
          edizione: 14,
          dayKit: -1,
          games: serie,
          equipment: ['rigatoni', 'uvetta', 'salame'],
        });
        await a.ev(
          'localStorage.removeItem("luco.fiorini.1");localStorage.setItem("luco.diario.1",' +
            JSON.stringify(base) +
            ');true',
        );
        await insieme((p) =>
          p.wait(
            'localStorage.getItem("luco.diario.1")===' +
              JSON.stringify(base) +
              '&&localStorage.getItem("luco.fiorini.1")===null',
          ),
        );
        await insieme((p) =>
          p.ev(`(()=>{
          const d=L.c.diary;
          d.data.games=${serie};
          d.data.dayKit=-1;
          d.data.equipment=['rigatoni','uvetta','salame'];
          d.dirty=false;
          return ${registro}.aggiorna();
        })()`),
        );
        const esiti = await insieme((p) => p.ev(`${registro}.registra("ritira")`));
        assert.deepEqual(esiti.sort(), ['ok', 'ritirato']);
        // Riproduce una seconda scheda che non ha ancora ricevuto il
        // messaggio storage, anche dopo che il Web Lock è stato restituito.
        if (i === 0) {
          assert.equal(
            await b.ev(`(async()=>{
            const d=L.c.diary, store=d.store;
            d.store={
              getItem:k=>k==='luco.fiorini.1'?null:store.getItem(k),
              setItem:(k,v)=>store.setItem(k,v)
            };
            try { return await ${registro}.registra('ritira') }
            finally { d.store=store }
          })()`),
            'ritirato',
          );
        }
        for (const kit of await insieme((p) => p.ev('L.c.diary.data.equipment')))
          assert.deepEqual(kit, ['rigatoni', 'uvetta', 'salame']);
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
      // Una finestra con una vendita pronta e l'altra che sblocca la stessa
      // ricetta sul campo. La vecchia ricevuta e la scelta restano utilizzabili.
      const prova = await a.ev(
        `${registro}.aggiorna(); ${registro}.registro.acquisti[0]==='tortello'?[40,24,55,'cantucci']:[24,40,75,'tortello']`,
      );
      const [inUso, id, costo, chiave] = prova;
      assert(await a.ev('L.c.diary.carry(' + inUso + ')'));
      await b.ev('L.c.diary.add("equipment",' + JSON.stringify(chiave) + ');L.c.diary.save()');
      assert.equal(await a.ev(`${registro}.registra('compra',${id},${costo})`), 'presente');
      assert.equal(await b.ev('JSON.parse(localStorage.getItem("luco.diario.1")).dayKit'), inUso);
      console.log(
        'Due finestre, un profilo, 8 riscossioni e acquisti in concorrenza',
        secondario ? 'IndexedDB' : 'Web Locks',
      );
    }
  }),
);
