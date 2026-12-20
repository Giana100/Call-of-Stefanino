// Prova locale con rendering reale. Su telefono si emulano schermo, DPR,
// touch e user agent. CPU e GPU rimangono quelle della macchina di prova.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cpus, totalmem, platform, arch } from 'node:os';
import { laboratorio } from '../locale.mjs';
import { browser } from '../BrowserLocale.mjs';
import { schermo, android } from '../Schermo.mjs';
import { passeggiata } from '../passeggiata.mjs';

const dir = process.argv[2] || 'dist/campioni';
const secondi = Number(process.argv[3] || 25);
assert(secondi >= 5 && secondi <= 40);
const profili = ['high', 'mobileLow', 'mobileMedium', 'mobileHigh'];
await mkdir(dir, { recursive: true });
const risultati = [];
function installa() {
  const e = L.engine,
    render = e.draw;
  const campioni = [];
  let prima = 0,
    orda = false,
    inizio = 0;
  e.draw = function (...args) {
    const ora = performance.now();
    const r = render.apply(this, args);
    if (L.mode !== 'play' || !inizio) return r;
    const gl = e.renderer,
      info = gl.info,
      b = gl.domElement;
    if (prima > 0)
      campioni.push([
        ora - prima,
        performance.now() - ora,
        L.c.game.state.seconds,
        L.z.count,
        b.width,
        b.height,
        e.video.step,
        info.render.calls,
        info.render.triangles,
        info.memory.geometries,
        info.memory.textures,
        performance.memory.usedJSHeapSize,
      ]);
    prima = ora;
    if (orda) {
      L.s.yaw = -0.69 + Math.sin(0.00045 * (ora - inizio)) * 2.43;
      L.s.pitch = -0.026;
    }
    return r;
  };
  const gl = e.renderer.getContext(),
    dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
  window.avviaCampione = (prova) => {
    prima = 0;
    campioni.length = 0;
    inizio = performance.now();
    orda = prova;
  };
  window.leggiCampione = () => {
    const ms = performance.now() - inizio;
    inizio = 0;
    orda = false;
    const r = L.c.run;
    return {
      ms,
      mode: L.mode,
      seed: L.c.seed,
      interrotto: gl.isContextLost(),
      errore: gl.getError(),
      gpu,
      profilo: L.opt.preset,
      goal: L.opt.goal,
      schermo: [innerWidth, innerHeight, devicePixelRatio],
      dinamica: L.opt.dynamic,
      livello: r.level,
      uccisi: r.kills,
      carte: r.storia.length,
      campioni,
      materiali: [L.assets.materiali.format, L.assets.materiali.bytes],
      reti: performance.getEntriesByType('resource').reduce((n, e) => n + e.transferSize, 0),
    };
  };
}
function calcola(d, scena) {
  const colonne = (i) => d.campioni.map((q) => q[i]);
  const totale = (a) => a.reduce((p, v) => p + v, 0);
  const media = (i) => Math.round(totale(colonne(i)) / d.campioni.length);
  const dec = (x) => Math.round(x * 10) / 10;
  const range = (i) => [Math.min(...colonne(i)), Math.max(...colonne(i))];
  const f = colonne(0).sort((a, b) => a - b);
  const q = (n) => dec(f[Math.ceil(n * f.length) - 1]);
  return {
    scena,
    profilo: d.profilo,
    obiettivo: d.goal,
    secondi: dec(d.ms / 1000),
    frames: f.length,
    fps: dec((1000 * f.length) / totale(f)),
    mediana: q(0.5),
    p95: q(0.95),
    p99: q(0.99),
    larghezza: range(4),
    altezza: range(5),
    passo: range(6),
    draw: media(7),
    triangoli: media(8),
    infetti: range(3),
    heapMiB: Math.round(range(11)[1] / 1048576),
    livello: d.livello,
  };
}

const scheda = {
  data: new Date(),
  sistema: platform() + ' ' + arch(),
  cpu: cpus()[0].model,
  core: cpus().length,
  ramGiB: Math.round(totalmem() / 2 ** 30),
  secondi,
};
const salva = (file, obj) => writeFile(join(dir, file + '.json'), JSON.stringify(obj) + '\n');
await laboratorio((host) =>
  browser(
    host,
    async ({ open, sleep, command, errors }) => {
      scheda.browser = (await command('Browser.getVersion', {}, null)).product;
      await salva('sistema', scheda);
      for (const preset of profili) {
        const mobile = preset.startsWith('mobile');
        for (const scena of ['valeri', 'assedio']) {
          const orda = scena === 'assedio';
          const p = await open(
            '',
            mobile ? 844 : 1440,
            mobile ? 390 : 810,
            { opt: { preset, dynamic: true, combattimento: orda ? 0 : 2, rapidaCarte: true } },
            null,
            mobile ? { ...android, dpr: 2.5, avvio: 'subito' } : null,
          );
          try {
            const { ev, wait } = p;
            await wait('!!window.L&&L.assets.ready', 45000);
            assert.equal(await ev('L.opt.preset'), preset);
            const avvio = await ev('performance.now()');
            await ev('(' + installa.toString() + ')()');
            if (orda) {
              // Stessa modalità di carico disponibile nel pannello di laboratorio.
              await ev(
                'L.manager.game.director.capacity=()=>200;document.querySelector("#benchmark").click();true',
              );
            } else {
              await ev('{const avvia=L.c.start.bind(L.c);L.c.start=(n,q)=>avvia(n,{...q,seed:15});}true');
              const tocca = mobile ? schermo(p).tap : p.hit;
              await tocca('#night');
              await wait('L.mode==="intro"');
              await tocca('#skip');
            }
            await wait('L.mode==="play"', 22000);
            if (!mobile) await ev('L.play();true');
            if (orda) {
              await wait('L.z.count>=200', 14000);
              await ev('L.s.yaw=-.69;L.s.pitch=-.026;L.opt.combattimento=0;L.c.run.timer("grace",90);true');
            } else await ev('(' + passeggiata.toString() + ')(0,2);true');
            await sleep(4100);
            await ev('avviaCampione(' + orda + ')');
            await sleep(secondi * 1000);
            const d = await ev('leggiCampione()');
            d.avvio = avvio;
            const file = preset + '-' + scena;
            await salva(file, d);
            await p.snap(join(dir, file));
            assert.equal(d.mode, 'play');
            assert.equal(d.errore, 0);
            assert.equal(d.interrotto, false);
            assert.deepEqual(errors, []);
            assert(d.campioni.length >= secondi * 4);
            const riepilogo = calcola(d, scena);
            if (orda) assert(riepilogo.infetti[1] >= 195);
            risultati.push(riepilogo);
            console.log(JSON.stringify(riepilogo));
            await salva('riepilogo', risultati);
          } finally {
            await p.close();
          }
        }
      }
    },
    1440,
    810,
    { source: 'void 0;' },
  ),
);
