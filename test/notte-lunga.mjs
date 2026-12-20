// Esegue la partita in tempo reale con grafica e audio, senza impartire
// comandi di collaudo al mondo. Con un seme diverso è possibile anche perdere.
import assert from 'node:assert/strict';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { passeggiata } from './passeggiata.mjs';
import { android, schermo } from './Schermo.mjs';

const durante = Number(process.argv[2] || 1800),
  preset = process.argv[3] || 'high',
  mobile = preset.startsWith('mobile');
if (!Number.isFinite(durante) || durante < 5 || durante > 7200) throw Error('Durata da 5 a 7200 secondi');
await laboratorio((host) =>
  browser(
    host,
    async ({ open, errors, sleep }) => {
      const p = await open(
        '',
        mobile ? 844 : 1440,
        mobile ? 390 : 810,
        { opt: { preset, dynamic: mobile, goal: 60, combattimento: 2, rapidaCarte: true } },
        null,
        mobile ? { ...android, dpr: 2, avvio: 'subito' } : undefined,
      );
      const { wait, ev } = p,
        tocca = mobile ? schermo(p).tap : p.hit;
      const seed = Number(process.env.LUCO_SEME || 0);
      if (seed > 0 && Number.isSafeInteger(seed) && seed < 4294967296) {
        await ev(`{ const start=L.c.start.bind(L.c); L.c.start=(n,q)=>start(n,{...q,seed:${seed}}); }true`);
      }
      await tocca('#night');
      await wait('L.mode==="intro"');
      await tocca('#skip');
      await wait('L.mode==="play"');
      if (!mobile) await ev('L.play();true');
      await ev('(' + passeggiata.toString() + ')(0,2);true');
      const inizio = performance.now();
      let ultimo = -60,
        precedente,
        phase = -1;
      do {
        await sleep(1000);
        const [t, chapitre, mode] = await ev('[L.c.game.state.seconds,L.c.game.state.chapter,L.mode]');
        if (t >= ultimo + 14.4 || phase !== chapitre || mode !== 'play' || t >= durante || errors.length) {
          const r = await ev('leggiNotte()');
          console.log(JSON.stringify(r));
          if (precedente) {
            assert(
              r.t >= precedente.t &&
                r.livello >= precedente.livello &&
                r.carte >= precedente.carte &&
                r.uccisi >= precedente.uccisi,
            );
          }
          precedente = r;
          phase = chapitre;
          ultimo = t;
          assert.equal(r.mode, 'play', 'Il giocatore è stato eliminato o la prova si è interrotta');
          assert.deepEqual(errors, []);
          assert(performance.now() - inizio < durante * 1700 + 80000, 'Simulazione troppo lenta');
        }
      } while (ultimo < durante);
      const r = precedente;
      assert(r.ms >= durante * 980, 'Il tempo di gioco non può superare il tempo reale');
      assert(r.metri > 6 && r.rifiuti === 0);
      if (durante >= 900) {
        assert.deepEqual(r.fasi.slice(0, 8), [0, 1, 2, 3, 4, 5, 6, 7]);
        assert(r.capi.length >= 2 && r.carte >= r.livello - 1 - r.attesa);
      }
      if (durante >= 1200) assert(r.finale && r.scelta === 2 && r.fasi.includes(8));
      assert.equal(await ev('L.engine.renderer.getContext().isContextLost()'), false);
      console.log('Partita verificata', durante, preset, r.seed);
    },
    1440,
    810,
    { source: 'void 0;' },
  ),
);
