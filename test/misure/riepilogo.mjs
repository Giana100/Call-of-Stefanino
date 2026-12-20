import { readFileSync, existsSync, writeFileSync } from 'node:fs';
export const tests = [
  'menu',
  'libera',
  'centro',
  'tetto',
  'z50',
  'z100',
  'z150',
  'z200',
  'online',
  'mortadella',
];
export const labels = [
  'Menu principale',
  'Esplorazione libera',
  'Centro · Valeri',
  'Tetto del Jimmy',
  '50 infetti',
  '100 infetti',
  '150 infetti',
  '200 infetti',
  '8 in rete e boss',
  'Lanciamortadelle',
];
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const b = 1048576,
  byCost = [
    'ms',
    'cpu',
    'draw',
    'tri',
    'z',
    'render',
    'anim',
    'systems',
    'chapter',
    'rag',
    'player',
    'combat',
    'shadow',
    'hands',
    'body',
    'heap',
    'horde',
    'nav',
    'traffic',
    'route',
    'vfx',
    'collect',
    'think',
    'logic',
    'avoidance',
  ];
export const mean = (v) => v.reduce((a, b) => a + b, 0) / (v.length || 1);
export const r = (x, d = 3) => (x == null ? null : +x.toFixed(d));
const rss = (rows, k) => Math.max(0, ...rows.filter((a) => a[0] === k).map((a) => a[1])) / 1024;
const cpuRSS = (rows) => rss(rows, 'renderer');
const measures = (rows, name) => {
  const v = rows.map((q) => q[name]);
  return [Math.min(...v), r(mean(v)), Math.max(...v)];
};
export function dataset(key, force = false) {
  const path = (k) => key + '/' + k + '.json',
    load = (k) => read(path(k));
  const version = load('versione');
  const runs = {};
  for (const id of tests) {
    if (!existsSync(path(id))) {
      if (force) throw Error(path(id));
      continue;
    }
    const data = load(id),
      frames = data.frames.slice(1),
      n = frames.length,
      t = frames.map((q) => q[0]),
      sorted = [...t].sort((x, y) => y - x),
      hz = 1000 / mean(t),
      low = 1000 / mean(sorted.slice(0, Math.ceil(0.01 * n))),
      q = (pc) => sorted[Math.floor((1 - pc) * n)],
      col = (k) => frames.map((row) => row[k]);
    const timings = Object.fromEntries(byCost.map((k, i) => [k, r(mean(col(i)))]));
    const diff = (k) => ((data.after[k] - data.before[k]) * 1000) / n;
    const buckets = Math.min(n, 164);
    const log = Array.from({ length: buckets }, (_, i) => {
      const a = Math.floor((n * i) / buckets),
        z = Math.floor((n * (i + 1)) / buckets);
      return r(Math.max(...t.slice(a, Math.max(a + 1, z))), 2);
    });
    const maxIndex = t.indexOf(sorted[0]) + 1;
    const rsrc = data.requests.filter((q) => !q[1].startsWith('blob:') && !q[1].startsWith('data:'));
    runs[id] = {
      ...timings,
      fps: r(hz),
      low: r(low),
      p95: r(q(0.95)),
      p99: r(q(0.99)),
      max: r(sorted[0]),
      slow33: t.filter((x) => x > 33).length,
      slow50: t.filter((x) => x > 50).length,
      n,
      elapsed: r(data.elapsed),
      gpu: data.gputime.length ? r(mean(data.gputime)) : null,
      queries: data.gputime.length,
      script: r(diff('ScriptDuration')),
      layout: r(diff('LayoutDuration')),
      task: r(diff('TaskDuration')),
      process: r(cpuRSS(data.rss)),
      gpuProcess: r(rss(data.rss, 'GPU')),
      peak: r(Math.max(...col(15)) / b),
      memory: r((data.memory.texture + data.memory.buffer) / b),
      memtex: r(data.memory.texture / b),
      rgbaEquivalent: r(((data.memory.rgba ?? data.memory.texture) + data.memory.buffer) / b),
      bc: r((data.memory.bc || 0) / b),
      membuf: r(data.memory.buffer / b),
      programs: data.inventory.programs,
      mats: data.inventory.mats,
      textures: data.inventory.textures,
      geometry: data.inventory.geometries,
      width: data.inventory.width,
      height: data.inventory.height,
      req: rsrc.length,
      compile: data.compiles.filter((a) => a[0] === 'compileShader').length,
      link: data.compiles.filter((a) => a[0] === 'linkProgram').length,
      withCompile: data.compiles.filter((a) => a[0] === 'linkProgram' && Math.abs(maxIndex - a[2]) <= 2)
        .length,
      up: r(data.net.tx / data.elapsed),
      down: r(data.net.rx / data.elapsed),
      packets: data.net.msg,
      log,
      draw: Math.round(timings.draw),
      tri: Math.round(timings.tri),
      zmin: Math.min(...col(4)),
      zmax: Math.max(...col(4)),
      heap: r(timings.heap / b),
    };
  }
  const resource = (k) => {
    const data = load(k);
    return {
      time: r(data.now / 1000),
      payload: data.requests.reduce((a, i) => a + i[2], data.nav.transferSize),
      assets: data.requests.filter((q) => !q[1].startsWith('blob:') && !q[1].startsWith('data:')).length,
      bytes: data.requests.reduce((a, i) => a + i[3], data.nav.encodedBodySize),
      ms: r(data.nav.duration),
      programs: data.shader.linked,
      compile: data.shader.compiled,
      dispatch: r(data.shader.cpu),
      rss: r(cpuRSS(data.rss)),
      memory: r((data.memory.texture + data.memory.buffer) / b),
      heap: r(data.memory.heap / b),
      width: data.inventory.width,
      reported: data.precache,
    };
  };
  const cold = resource('freddo'),
    hot = resource('cache'),
    last = existsSync(path('singola')) ? resource('singola') : hot;
  let gc = {};
  if (existsSync(path('gc'))) {
    const g = load('gc');
    for (const name of ['MinorGC', 'MajorGC', 'V8.GCScavenger']) {
      const a = g.filter((q) => q[0] === name && q[3] === 'X').map((q) => q[2] / 1000);
      gc[name] = { n: a.length, sum: r(a.reduce((a, b) => a + b, 0)), max: r(Math.max(0, ...a)) };
    }
  }
  const long = existsSync(key + '/lunga.jsonl')
    ? readFileSync(key + '/lunga.jsonl', 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((s) => {
          const m = JSON.parse(s);
          return {
            s: r(m.ts / 1000),
            frames: m.stats.n,
            slow33: m.stats.slow33,
            slow50: m.stats.slow50,
            links: m.stats.links,
            fps: m.stats.fps,
            low: m.stats.low,
            peak: m.stats.max,
            p95: m.stats.p95,
            cpu: m.stats.cpu,
            gpuTimer: m.stats.gpu,
            shader: m.stats.comp,
            ping: m.extra[4],
            mem: r(m.memory.heap / b, 1),
            rss: r(cpuRSS(m.rss), 1),
            gpu: r((m.memory.texture + m.memory.buffer) / b, 1),
            draw: m.stats.calls,
            tri: m.stats.tri,
            req: m.stats.req,
            prog: m.inventory.programs,
            geo: m.inventory.geometries,
            tex: m.inventory.textures,
            tx: m.net.tx,
            rx: m.net.rx,
            err: m.extra[8],
            ticks: m.extra[6],
            z: m.extra[3],
            team: m.extra[2],
            chapter: m.extra[0],
            boss: m.extra[1],
            sky: m.extra[7],
          };
        })
    : [];
  const pool = Object.entries(runs)
    .filter(([k]) => k !== 'menu')
    .map(([, r]) => r);
  const agg = {};
  for (const key of [
    'fps',
    'low',
    'draw',
    'tri',
    'gpu',
    'cpu',
    'slow33',
    'slow50',
    'peak',
    'process',
    'memory',
    'link',
    'max',
  ]) {
    const line = pool.map((q) => q[key]).filter((v) => Number.isFinite(v));
    const val = ['peak', 'process', 'memory', 'max'].includes(key)
      ? Math.max(...line)
      : ['slow33', 'slow50', 'link'].includes(key)
        ? line.reduce((s, v) => s + v, 0)
        : mean(line);
    agg[key] = line.length ? r(val) : null;
  }
  const stable = long.length
    ? {
        n: long.length,
        sec: long.at(-1).s,
        ...Object.fromEntries(
          ['frames', 'slow33', 'slow50', 'links'].map((k) => [
            k,
            long.every((q) => Number.isFinite(q[k])) ? long.reduce((s, q) => s + q[k], 0) : null,
          ]),
        ),
        mean: r(mean(long.map((q) => q.fps))),
        under45: long.filter((q) => q.fps < 45).length,
        under58: long.filter((q) => q.fps < 58).length,
        cpu: measures(long, 'cpu'),
        gpuTimer: measures(long, 'gpuTimer'),
        max: Math.max(...long.map((q) => q.peak)),
        ping: measures(long, 'ping'),
        low: r(mean(long.map((q) => q.low))),
        heap: measures(long, 'mem'),
        rss: measures(long, 'rss'),
        gpu: measures(long, 'gpu'),
        err: Math.max(...long.map((q) => q.err || 0)),
        http: long.reduce((s, q) => s + q.req, 0),
        ticks: measures(long, 'ticks'),
        start: r(mean(long.slice(6, 24).map((q) => q.rss))),
        end: r(mean(long.slice(-18).map((q) => q.rss))),
        mismatch: long.filter(
          (q) => q.team !== 8 || q.chapter < 5 || q.sky !== 'temporale' || q.boss !== 'specchio',
        ).length,
      }
    : null;
  return { key, version, runs, agg, cold, hot, last, gc, long, stable };
}
export function csv(p, rows) {
  const cols = [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((k) =>
    rows.every((row) => row[k] == null || typeof row[k] !== 'object'),
  );
  const cell = (value) => {
    const s = String(value ?? '');
    return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  writeFileSync(
    p,
    [cols, ...rows.map((row) => cols.map((k) => row[k]))].map((a) => a.map(cell).join(',')).join('\n') +
      '\n',
  );
}
