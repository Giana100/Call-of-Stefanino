import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dataset, csv } from './misure/riepilogo.mjs';

function temp(t) {
  const slot = mkdtempSync(join(tmpdir(), 'luco-misure-'));
  t.after(() => rmSync(slot, { recursive: true, force: true }));
  return slot;
}

test('Benchmark · esclude il primo intervallo, usa i tempi per l’1% low e distingue le due soglie', (t) => {
  const dir = temp(t);
  const save = (k, o) => writeFileSync(join(dir, k + '.json'), JSON.stringify(o));
  const data = {
    now: 1000,
    requests: [],
    nav: { duration: 1 },
    inventory: { width: 1920, height: 1080 },
    net: { tx: 0, rx: 0 },
    shader: {},
    memory: { texture: 1048576, buffer: 1048576, heap: 2097152 },
    rss: [],
    gputime: [],
    compiles: [],
    before: {},
    after: {},
    elapsed: 1000,
    frames: [800, ...Array(196).fill(10), 33, 34, 50, 80].map((ms) => [
      ms,
      1,
      2,
      4,
      100,
      ...Array(20).fill(0),
    ]),
  };
  save('versione', { free: true });
  save('freddo', data);
  save('cache', data);
  save('centro', data);
  const {
    runs: { centro: a },
    agg,
  } = dataset(dir);
  assert.equal(a.n, 200);
  assert.equal(a.fps, +(200000 / (1960 + 33 + 34 + 50 + 80)).toFixed(3));
  assert.equal(a.low, +(1000 / 65).toFixed(3));
  assert.equal(a.max, 80);
  assert.equal(agg.slow33, 3);
  assert.equal(agg.slow50, 1);
  assert.equal(a.log.at(-1), 80);
  assert.equal(a.gpu, null);
  assert.equal(a.memory, 2);
});

test('Benchmark · il CSV preserva colonne facoltative, zeri e virgolette', (t) => {
  const file = join(temp(t), 'dati.csv');
  csv(file, [
    { prova: 'A, "uno"', gpu: null, log: [5] },
    { prova: 'B', gpu: 4, err: 0 },
  ]);
  assert.equal(readFileSync(file, 'utf8'), 'prova,gpu,err\n"A, ""uno""",,\nB,4,0\n');
});
