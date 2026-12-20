import { laboratorio } from '../locale.mjs';
import { Compagno } from '../partecipanti.mjs';
import { browser } from '../BrowserLocale.mjs';
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PROFILI } from '../../src/video/Profili.js';
const root = process.argv[2] || 'dist/misure/prova';
const duration = Number(process.env.DUR || 11000),
  warm = Number(process.env.WARM || 2300),
  only = process.env.ONLY || '';
const preset = process.env.PRESET || 'high';
assert(PROFILI.includes(preset));
const source =
  'window.preset13=' +
  JSON.stringify(preset) +
  ';' +
  readFileSync(new URL('strumenti.js', import.meta.url), 'utf8');
const free = process.env.FREE === '1';
let commit = 'copia locale';
try {
  commit = execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {}

const sel = (id) => !only || only.split(',').includes(id);
mkdirSync(root, { recursive: true });
function save(k, r) {
  writeFileSync(root + '/' + k + '.json', JSON.stringify(r));
}
const avg = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const q = (v, n) => [...v].sort((a, b) => a - b)[Math.floor(n * (v.length - 1))];
function stats(r) {
  const f = r.frames.slice(1),
    col = (k) => f.map((row) => row[k]),
    ms = col(0),
    t = avg(ms);
  return {
    name: r.kind,
    n: f.length,
    slow33: ms.filter((t) => t > 33).length,
    slow50: ms.filter((t) => t > 50).length,
    links: r.compiles.filter(([key]) => key === 'linkProgram').length,
    fps: +(1000 / t).toFixed(1),
    low: +(
      1000 /
      avg(
        ms
          .slice()
          .sort((a, b) => b - a)
          .slice(0, Math.ceil(ms.length * 0.01)),
      )
    ).toFixed(1),
    p95: +q(ms, 0.95).toFixed(1),
    max: Math.round(Math.max(...ms)),
    cpu: +avg(col(1)).toFixed(2),
    gpu: r.gputime.length ? +avg(r.gputime).toFixed(2) : null,
    calls: Math.round(avg(col(2))),
    tri: Math.round(avg(col(3))),
    z: [Math.min(...col(4)), Math.max(...col(4))],
    width: r.inventory.width,
    comp: r.compiles.length,
    req: r.requests.length,
    mem: Math.round(r.memory.heap / 1048576),
    mode: r.mode,
  };
}
function rss(r) {
  try {
    const ids = r.processInfo.map((x) => String(x.id)).join(',');
    return execFileSync('ps', ['-p', ids, '-o', 'pid=,rss=,%cpu='], { encoding: 'utf8' })
      .trim()
      .split('\n')
      .map((line) => {
        const [pid, rs, cpu] = line.trim().split(/\s+/).map(Number);
        return [r.processInfo.find((x) => x.id === pid)?.type, rs, cpu];
      });
  } catch {
    return [];
  }
}
const width = 1920,
  height = 1080;
const dev = (p, op, data = {}) => p.ev("L.online.send('dev'," + JSON.stringify({ op, ...data }) + ')');
const yaw = (basis, range, pitch = 0) =>
  'f=>{L.s.yaw=' +
  basis +
  '+(' +
  range +
  ')*Math.sin(2*Math.PI*f);L.s.pitch=' +
  pitch +
  '+0.038*Math.sin(4*Math.PI*f)}';
const street = yaw(-0.786, 0.73, 0.04),
  combat = yaw(-0.73, 1.65, -0.035);
const cam = '[...L.engine.cam.position.toArray(),L.s.yaw,L.s.pitch,L.s.groundY,L.s.feet,L.s.weapon]';
await laboratorio((origin) =>
  browser(
    origin,
    async ({ open, sleep, command, endpoint, errors, events }) => {
      const browserInfo = await command('Browser.getVersion', {}, null);
      save('versione', {
        browserInfo,
        date: new Date(),
        width,
        height,
        duration,
        warm,
        free,
        preset,
        commit,
      });
      const p = await open();
      const system = async () => rss(await command('SystemInfo.getProcessInfo', {}, null));
      const cpu = async () =>
        Object.fromEntries((await p.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
      const snap = async (name) => {
        if (process.env.SHOTS !== '0') await p.snap(root + '/' + name);
      };
      const info = async (name) => {
        await p.wait('!!window.L', 30000);
        const r = await p.ev('prof13.init();prof13.report()');
        r.rss = await system();
        r.cdp = await cpu();
        save(name, r);
        console.log(
          name,
          Math.round(r.now),
          r.gpu,
          r.gpuTimer,
          r.inventory.width,
          r.opt.quality,
          r.requests.length,
          r.requests.reduce((a, b) => a + b[2], 0),
        );
      };
      const reload = async () => {
        await p.send('Page.reload', { ignoreCache: false });
        await sleep(125);
        await p.ready();
        await p.wait('!!window.L', 30000);
        await p.ev('prof13.init()');
      };
      const measure = async (name, path = 'null', ms = duration, saveName = name) => {
        const before = await cpu();
        const res = await p.ev('prof13.run(' + ms + ',"' + name + '",' + path + ')');
        res.before = before;
        res.after = await cpu();
        res.rss = await system();
        res.end = await p.ev(cam);
        if (saveName) save(saveName, res);
        if (saveName) console.log(JSON.stringify(stats(res)));
        return res;
      };
      await info('freddo');
      await sleep(640);
      await reload();
      await info('cache');
      await sleep(400);
      await p.ev('prof13.inizio=performance.now()');
      if (sel('menu')) {
        await sleep(warm);
        await measure('menu');
        await snap('menu');
      }
      async function play() {
        await p.wait("L.mode==='play'", 17000);
        await p.ev('if(!document.pointerLockElement)L.play();void 0');
        await sleep(200);
      }
      if (['libera', 'centro', 'tetto', 'dettaglio', 'traccia'].some(sel)) {
        await p.hit('#play');
        await play();
        await p.ev('L.c.player.moveTo(68.35661,-137.95406,-.786,.04)');
        if (sel('libera')) {
          await sleep(warm);
          await measure(
            'libera',
            'f=>{const x=68.35661-6.42*Math.sin(Math.PI*f),z=-137.95406-6.02*Math.sin(Math.PI*f);L.c.player.moveTo(x,z,-.786+.385*Math.sin(2*Math.PI*f),.04)}',
          );
          await snap('libera');
        }
        if (sel('centro')) {
          await p.ev('L.c.player.moveTo(68.35661,-137.95406,-.786,.04)');
          await sleep(warm);
          await measure('centro', street);
          await snap('centro');
        }
        if (sel('dettaglio')) {
          const spots = [
            ['valeri', 68.35, -137.95, -0.18, 0.085],
            ['ingresso', 68.35, -137.95, -0.68, 0.06],
            ['strada', 68.35, -137.95, 2.56, -0.035],
            ['incrocio', 68.35, -137.95, 1.22, 0.037],
            ['intonaco', 68.35, -137.95, -2.43, 0.106],
            ['manto', 68.35, -137.95, -0.726, -0.85],
          ];
          for (const [id, ...a] of spots) {
            await p.ev('L.c.player.moveTo(' + a.join(',') + ')');
            await sleep(490);
            await snap(id);
          }
        }
        if (sel('tetto')) {
          const place = await p.ev(
            '(()=>{const {hi:a}=L.c.ladders.list.find(k=>k.id==="104405")||L.c.ladders.list[0];L.c.player.moveTo(a.x,a.z,.84,-.159);L.s.layer=a.layer;L.s.feet=L.s.groundY=a.y;return [a.x,a.z,a.y,L.level.alt(a.x,a.z)]})()',
          );
          console.log('Tetto Jimmy', place);
          await sleep(warm);
          const r = await measure('tetto', yaw(0.84, 1.45, -0.225));
          console.log(r.end);
          await snap('tetto');
        }
        if (sel('traccia')) {
          events.length = 0;
          await command(
            'Tracing.start',
            {
              categories: 'v8,disabled-by-default-v8.gc,devtools.timeline,blink.user_timing',
              transferMode: 'ReportEvents',
            },
            null,
          );
          await measure('traccia', yaw(0.84, 2.68, -0.225), Math.min(6300, duration));
          await command('Tracing.end', {}, null);
          for (let i = 0; i < 85 && !events.includes('fine'); i++) await sleep(60);
          save(
            'gc',
            events.filter((v) => v !== 'fine').map((e) => [e.name, e.ts, e.dur, e.ph, e.pid, e.tid]),
          );
          console.log('GC', events.length);
        }
        await info('tragitto');
        await p.ev('L.online.ui.toMenu()');
        await sleep(350);
      }
      async function horde(n, food = false) {
        const choose = await p.ev(
          '(()=>{const el=document.getElementById("sampleWeapon"); const o=Array.from(el.options).find(o=>/lanciamortadelle/i.test(o.textContent)); return o?.value})()',
        );
        const value = food ? +choose : -1;
        if (food) assert(Number.isInteger(value) && value >= 0);
        const r = await p.ev(
          '(()=>{const g=L.manager.game;if(!g._begin){g._begin=g.begin;g.begin=function(...a){this._begin(...a);this.waiting=window.N;this.state.remaining=this.state.total=window.N}}window.N=' +
            n +
            '; g.director.capacity=()=>window.N;document.getElementById("sampleWeapon").value="' +
            value +
            '";document.getElementById("benchmark").click();L.c.run.timer("grace",240);return [L.z.count,L.s.weapon,L.z.pool.length,L.mode]})()',
        );
        console.log('orda', n, r);
        await play();
        await p.wait('L.z.count>=' + n, 16000);
        await p.ev('L.s.yaw=-.73;L.s.pitch=-.035');
        if (food) assert.equal(await p.ev('L.s.weapon'), value);
      }
      for (const n of [50, 100, 150, 200]) {
        if (!sel('z' + n)) continue;
        await horde(n);
        await sleep(warm);
        const r = await measure('z' + n, combat);
        if (n === 200) {
          await p.send('Profiler.enable');
          await p.send('Profiler.setSamplingInterval', { interval: 320 });
          await p.send('Profiler.start');
          await measure('calcolo', combat, Math.min(4000, duration));
          save('cpu', (await p.send('Profiler.stop')).profile);
          await p.send('Profiler.disable');
        }
        assert.equal(r.mode, 'play');
        await snap('z' + n);
        await p.ev('L.online.ui.toMenu()');
        await sleep(360);
      }
      if (sel('mortadella')) {
        await horde(100, true);
        await sleep(warm);
        await snap('prima-evento');
        const r = await measure(
          'mortadella',
          'f=>{if(!window.aperto){window.aperto=1;L.action(L.binds.fire,true)} else if(f>.064&&window.aperto===1){window.aperto=2;L.action(L.binds.fire,false)}window.evt=Math.max(window.evt||0,L.c.combat.catastrophe)}',
          5500,
        );
        const event = await p.ev('window.evt');
        console.log('evento', event);
        assert(event > 0);
        await snap('mortadella');
        await p.ev('L.online.ui.toMenu()');
        await sleep(360);
      }
      await info('singola');
      if (sel('online') || (sel('durata') && process.env.LONG)) {
        await reload();
        await p.hit('#multi');
        await p.hit('#createRoom');
        await p.wait('L.online.room&&L.online.net.dev');
        const code = await p.ev('L.online.room.code');
        const peers = Array.from(
          { length: 7 },
          (_, i) => new Compagno(i + 1, endpoint, code, { audio: false }),
        );
        let move,
          ts,
          measurements = [];
        try {
          await p.wait(
            'L.online.room.players.length===8&&L.online.room.players.filter(q=>q.ready).length===7',
            14500,
          );
          await p.hit('#readyRoom');
          await p.hit('#startRoom');
          await p.wait('L.online.playing&&L.r?.me?.ready', 27000);
          await p.ev('L.play()');
          await dev(p, 'load', { seconds: 690, count: 100 });
          ts = performance.now();
          move = setInterval(() => peers.forEach((b) => b.step(performance.now() - ts)), 31);
          await p.wait('L.z.count>=100', 16500);
          await sleep(warm);
          if (sel('online')) {
            const res = await measure('online', combat);
            await snap('online');
            console.log(
              'WS',
              res.net,
              await p.ev('[L.r.last.chapter,L.r.last.boss?.id,L.s.weapon,L.online.room.players.length]'),
            );
          }
          if (process.env.LONG) {
            const t0 = performance.now(),
              len = +process.env.LONG * 1000;
            let index = 0;
            writeFileSync(root + '/lunga.jsonl', '');
            while (performance.now() - t0 < len) {
              const m = await measure('durata', combat, 10000, null);
              const report = {
                ts: performance.now() - t0,
                stats: stats(m),
                memory: m.memory,
                rss: m.rss,
                net: m.net,
                inventory: m.inventory,
                extra: await p.ev(
                  '[L.r.last.chapter,L.r.last.boss?.id,L.online.room.players.length,L.z.count,L.online.net.stats.ping,L.r.n,L.online.metrics?.hz,L.r.sky?.state?.weather,L.online.net.stats.errors]',
                ),
              };
              appendFileSync(root + '/lunga.jsonl', JSON.stringify(report) + '\n');
              if (index % 6 === 0)
                console.log(
                  'stabilita',
                  Math.round(report.ts / 1000),
                  report.stats.fps,
                  report.stats.low,
                  report.stats.mem,
                  report.stats.req,
                  report.extra,
                );
              assert.equal(m.mode, 'play');
              assert.equal(report.extra[2], 8);
              if (index % 59 === 0) await snap('lunga-' + index);
              index++;
            }
          }
          const tests = peers.map((b) => [b.frames, b.inB, b.outB, b.errors]);
          save('ws', tests);
          assert(tests.every((q) => !q[3].length));
        } finally {
          clearInterval(move);
          for (const b of peers) b.close();
          await p.ev('L.online.ui.toMenu()').catch(() => {});
        }
      }
      await info('finale');
      console.log('fine', errors);
    },
    width,
    height,
    { free, source },
  ),
);
