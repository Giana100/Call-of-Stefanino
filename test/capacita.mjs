import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { Compagno } from './partecipanti.mjs';
import { laboratorio } from './locale.mjs';
const avg = (a) => a.reduce((t, x) => t + x, 0) / a.length;
const round = (x) => Math.round(x * 100) / 100;
const sum = (a, k) => a.reduce((s, p) => s + p[k], 0);

async function sample(origin, rooms, size, horde, audio, span) {
  const peers = [],
    leaders = [],
    observations = [];
  let active = false,
    timer;
  const client = (n, code) => {
    const metric =
      peers.length === 0
        ? (x) => {
            if (active) observations.push(x);
          }
        : undefined;
    const c = new Compagno(n, origin, code, { audio, metric });
    peers.push(c);
    return c;
  };
  const check = () => {
    for (const c of peers) assert.deepEqual(c.errors, []);
  };
  const until = async (label, ready) => {
    const limit = performance.now() + 16000;
    while (!ready()) {
      check();
      if (performance.now() > limit) throw Error('Tempo esaurito per ' + label);
      await wait(30);
    }
  };
  try {
    for (let i = 0; i < rooms; i++) leaders.push(client(0));
    await until('creazione', () => leaders.every((p) => p.ready));
    for (const leader of leaders) for (let n = 1; n < size; n++) client(n, leader.code);
    await until('pronti', () =>
      leaders.every((p) => p.info.players.filter((x) => x.ready).length === size),
    );
    const go = performance.now();
    for (const p of leaders) p.send({ t: 'start' });
    await until('avvio', () => peers.every((p) => p.live));
    const introMs = Math.round(performance.now() - go);
    for (const p of leaders) p.send({ t: 'dev', op: horde ? 'load' : 'safe', count: horde, seconds: 402 });
    const play = performance.now();
    timer = setInterval(() => {
      const ms = performance.now() - play;
      for (const c of peers) c.step(ms);
    }, 33);
    await until('infetti', () => peers.every((p) => p.z >= Math.max(1, horde)));
    await wait(4100);
    const baseline = ['inB', 'outB', 'voice', 'frames'].map((k) => sum(peers, k)),
      ticks = leaders.map((p) => p.last);
    active = true;
    const start = performance.now();
    await wait(span);
    const seconds = (performance.now() - start) * 0.001;
    active = false;
    const [outgoing, incoming, voice, frames] = ['inB', 'outB', 'voice', 'frames'].map(
      (k, i) => sum(peers, k) - baseline[i],
    );
    const m = (k) => observations.map((x) => x[k]);
    check();
    assert(observations.length >= 2);
    assert(
      observations.every(
        (x) => x.rooms === rooms && x.players === peers.length && x.errors === 0 && x.running === rooms,
      ),
    );
    assert(peers.every((x) => x.live && x.ack > 0 && x.frames > 80));
    if (audio && size > 1) assert(peers.every((x) => x.voice > 0));
    else assert.equal(voice, 0);
    return {
      rooms,
      perRoom: size,
      horde: horde || 'tramonto',
      audio,
      seconds: round(seconds),
      introMs,
      meanZ: round(avg(m('zombies')) / rooms),
      hz: round(avg(leaders.map((p, i) => p.last - ticks[i])) / seconds),
      snap: round(frames / (peers.length * seconds)),
      cpu: round(avg(m('cpu'))),
      maxCpu: Math.max(...m('cpu')),
      msP95: round(avg(m('msP95'))),
      maxP99: Math.max(...m('msP99')),
      gcMax: Math.max(...m('gcMax')),
      delayMax: Math.max(...m('delayMax')),
      rssMiB: Math.max(...m('memoryMB')),
      lastMiB: m('memoryMB').at(-1),
      heapMiB: Math.max(...m('heapMiB')),
      externalMiB: Math.max(...m('externalMiB')),
      txKBs: round(outgoing / seconds / 1000),
      rxKBs: round(incoming / seconds / 1000),
      clientKBs: round(outgoing / seconds / 1000 / peers.length),
      gbHour: round((outgoing / seconds) * 0.0000036),
      slips: m('slips').at(-1) - m('slips')[0],
      samples: observations.length,
      voice,
      errors: 0,
    };
  } finally {
    clearInterval(timer);
    for (const c of peers) c.close();
  }
}
const span = 1000 * Number(process.env.LUCO_SECONDS || 30);
assert(Number.isFinite(span) && span >= 7000 && span <= 600000);
const tests = [
  [1, 1, 0, false],
  [1, 4, 0, false],
  [1, 8, 0, false],
  [1, 8, 100, false],
  [1, 8, 100, true],
  [1, 8, 150, true],
  [1, 8, 200, true],
  [2, 8, 100, false],
  [2, 8, 200, true],
];
for (const conf of tests) {
  if (process.env.LUCO_CASE && process.env.LUCO_CASE !== conf.join(',')) continue;
  const result = await laboratorio((origin) => sample(origin, ...conf, span));
  console.log(JSON.stringify(result));
}
