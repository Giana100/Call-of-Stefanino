import { squadra } from '../supporto12.js';
import { prova, autoInput } from '../../net/Collaudo.js';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
const f = process.argv[2] || 'dist/misure/prova';
const stats = {};
mkdirSync(f, { recursive: true });
const avg = (l) => l.reduce((s, x) => s + x, 0) / l.length;
const pc = (l, p) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * p)];
const n = (x) => +x.toFixed(3);
for (const [team, count] of [
  [1, 100],
  [4, 150],
  [8, 100],
  [8, 200],
]) {
  const { hub, g, room, step, list } = squadra(team, 1974);
  hub.debug = true;
  prova(list[0].player, { op: 'load', count, seconds: 690 });
  const accum = {},
    total = {},
    rows = [];
  function meter(o, name, k) {
    const fn = o?.[name];
    if (!fn) return;
    o[name] = function (...a) {
      const t = performance.now();
      const v = fn.apply(this, a);
      accum[k] = (accum[k] || 0) + performance.now() - t;
      return v;
    };
  }
  meter(g, 'tick', 'tick');
  meter(g.orda, 'advance', 'orda');
  meter(g.world, 'advance', 'mondo');
  meter(g.climate, 'advanceWorld', 'clima');
  meter(g.z, 'collect', 'decisioni');
  meter(g.z, 'update', 'movimento');
  meter(g.z, 'separate', 'separazione');
  meter(g.orda, 'prepare', 'preparazione');
  for (const a of g.people) {
    meter(a, 'update', 'giocatori');
    meter(a.c.combat, 'tick', 'combattimento');
  }
  let begin = 0;
  for (let i = 0; i < 690; i++) {
    const now = performance.now();
    if (i === 90) {
      begin = list.reduce((s, q) => s + q.bytes, 0);
    }
    for (const k of Object.keys(accum)) accum[k] = 0;
    for (const q of list) autoInput(q.player, i);
    step(1);
    if (i >= 90) {
      rows.push(performance.now() - now);
      for (const k of Object.keys(accum)) total[k] = (total[k] || 0) + accum[k];
    }
  }
  const out = list.reduce((s, q) => s + q.bytes, 0) - begin;
  const r = {
    players: team,
    seconds: g.state.seconds,
    boss: g.state.boss?.id,
    size: g.z.count,
    ticks: rows.length,
    mean: n(avg(rows)),
    p95: n(pc(rows, 0.95)),
    p99: n(pc(rows, 0.99)),
    max: n(Math.max(...rows)),
    late: rows.filter((q) => q > 1000 / 30).length,
    KB: n(out / 20000),
    mem: n(process.memoryUsage().rss / 1048576),
    detail: Object.fromEntries(Object.entries(total).map(([k, v]) => [k, n(v / rows.length)])),
  };
  stats[team + 'p' + count] = r;
  console.log(team, count, JSON.stringify(r));
  assert.ok(g.state.seconds >= 690);
  assert.equal(room.phase, 'play');
  assert(g.z.count >= count - 2);
  for (const a of list) hub.leave(a);
}
writeFileSync(f + '/server.json', JSON.stringify(stats, null, 2));
