import assert from 'node:assert/strict';
import { mkdtempSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { Compagno } from './partecipanti.mjs';

const span = Number(process.argv[2] || 57) * 1000;
assert(Number.isFinite(span) && span >= 45000 && span <= 7200000);
const name = join(mkdtempSync('dist/partita-'), 'prova');
console.log('Risultati e immagini', name);
const step = span / 3;
await laboratorio((origin) =>
  browser(origin, async ({ open, sleep, errors, endpoint }) => {
    const covered = new Set();
    const a = await open();
    await a.ev('L.profile.name="Francesco"');
    await a.hit('#multi');
    await a.hit('#createRoom');
    await a.wait('L.online.room&&L.online.net.dev');
    const code = await a.ev('L.online.room.code');
    const b = await open('join/' + code);
    await b.ev('L.profile.name="Gloria"');
    await b.hit('#joinRoom');
    await b.wait('L.online.room');
    const peers = Array.from({ length: 6 }, (_, i) => new Compagno(i + 2, endpoint, code));
    const both = (fn) => Promise.all([a, b].map(fn));
    let t0;
    let id;
    try {
      await a.wait(
        'L.online.room.players.length===8&&L.online.room.players.filter(q=>q.ready).length===6',
        13000,
      );
      await both(async (p) => {
        await p.hit('#voiceRoom');
        await p.hit('#micEnable');
        await p.wait('L.online.voice.stream');
        await p.hit('#voiceClose');
        await p.hit('#readyRoom');
      });
      await a.snap(name + '-sala');
      await a.hit('#startRoom');
      await both((p) => p.wait('L.online.playing', 22000));
      await both(async (p, i) => {
        await p.ev('L.play();L.online.net.delay=' + (i ? 200 : 0));
        await p.send('Input.dispatchKeyEvent', {
          type: 'rawKeyDown',
          key: 'k',
          code: 'KeyK',
          windowsVirtualKeyCode: 75,
          nativeVirtualKeyCode: 75,
        });
        await p.ev(`window.intervalli=[];window.oldFrame=performance.now();window.scatti=0;
          const snap=L.r.packet.bind(L.r);L.r.packet=m=>{scatti++;snap(m)};
          const sample=()=>{const t=performance.now();intervalli.push(t-oldFrame);window.oldFrame=t;requestAnimationFrame(sample)};requestAnimationFrame(sample)`);
      });
      const read = async (p) =>
        p.ev(`(()=>{
     let list=intervalli.splice(0);let avg=list.reduce((s,a)=>s+a,0)/list.length;
     const hz=scatti;scatti=0;list.sort((a,b)=>a-b);
     const o=L.online,r=L.r,v=o.voice,t=o.net.stats,m=r.last,sky=r.sky?.state;
     return {phase:o.room?.phase,players:o.room?.players.filter(q=>q.online).length,n:r.n,round:r.round,sim:m?.time,frames:list.length,fps:+(1000/avg).toFixed(1),p95:+(list[Math.floor(.95*list.length)]||0).toFixed(1),snap:hz,size:t.size,rx:t.rx,tx:t.tx,ping:t.ping,jit:Math.round(t.jitter),maxError:r.maxError,corrections:r.corrections,errors:t.errors,link:t.linkErrors,voiceTx:v.tx,voiceRx:v.rx,badAudio:v.failures,z:r.horde.size,alive:m?.active,boss:m?.boss?.id,weather:sky?.weather,radar:m?.market?.radar?.[0],draw:L.engine.renderer.info.render.calls,particles:L.manager.env.weather.motes.geometry.instanceCount,jsMB:Math.round((performance.memory?.usedJSHeapSize||0)/1048576),geo:L.engine.renderer.info.memory.geometries,server:o.metrics}
   })()`);
      t0 = performance.now();
      id = setInterval(() => {
        const elapsed = performance.now() - t0;
        for (const p of peers) p.step(elapsed);
      }, 33);
      const loads = [100, 150, 200];
      let current = -1,
        drop = false,
        photo = false,
        last = 0,
        period = span < 130000 ? 2400 : 10000;
      while (true) {
        const duration = performance.now() - t0,
          j = Math.min(2, Math.floor(duration / step));
        if (j !== current) {
          current = j;
          drop = photo = false;
          await a.ev("L.online.send('dev',{op:'load',seconds:402,count:" + loads[j] + '})');
        }
        if (!drop && duration - j * step > step * 0.47) {
          drop = true;
          peers[j].reconnect(span < 130000 ? 700 : 6800);
          peers[5 - j].reconnect(span < 130000 ? 1100 : 12800);
        }
        if (!photo && duration - j * step > Math.min(6500, step * 0.28)) {
          photo = true;
          await a.snap(name + '-' + loads[j]);
          console.log('screen', loads[j]);
        }
        if (duration - last >= period || duration >= span) {
          const samples = await both(read);
          const metrics = {
            at: new Date().toISOString(),
            ms: Math.round(duration),
            load: loads[j],
            samples,
            peers: peers.map((p) => [
              p.connected,
              p.last,
              p.ack,
              p.frames,
              p.voice,
              p.errors.length,
              p.inB,
              p.outB,
            ]),
          };
          appendFileSync(name + '.jsonl', JSON.stringify(metrics) + '\n');
          const x = samples[0];
          console.log(
            Math.round(duration / 1000) + 's',
            x.phase,
            x.n,
            x.alive,
            x.weather,
            x.boss,
            x.server?.hz,
            x.server?.cpu,
            x.server?.memoryMB,
            samples.map((p) => [p.fps, p.p95, p.errors, p.voiceTx, p.voiceRx]),
            metrics.peers.map((p) => p[5]),
          );
          last = duration;
          assert(
            samples.every(
              (x) =>
                x.phase === 'play' &&
                x.round === 1 &&
                !x.errors &&
                !x.link &&
                !x.badAudio &&
                !x.server?.errors,
            ),
          );
          if (
            samples.every(
              (x) =>
                x.players === 8 &&
                x.boss === 'specchio' &&
                x.alive >= loads[j] &&
                x.weather === 'temporale' &&
                x.radar &&
                x.particles > 0 &&
                x.voiceTx > 0 &&
                x.voiceRx > 0,
            )
          )
            covered.add(loads[j]);
          if (errors.length) throw Error('browser ' + JSON.stringify(errors.slice(-5)));
          if (duration >= span) break;
        }
        await sleep(135);
      }
      assert.deepEqual([...covered], loads);
      assert(peers.every((p) => p.connected >= 2 && p.frames > 100 && p.voice > 0 && !p.errors.length));
      console.log(
        'PASS',
        Math.round(performance.now() - t0),
        peers.map((p) => p.connected),
      );
    } finally {
      clearInterval(id);
      console.log(
        'errors',
        peers.map((p) => p.errors.slice(0, 4)),
      );
      for (const p of peers) p.close();
      await both((p) => p.ev('L.online.ui.toMenu()').catch(() => {}));
    }
  }),
);
